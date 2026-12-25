"""Laplace differential privacy engine and factory for IA."""
from __future__ import annotations

import math
import random
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Sequence

from .plans import QUERY_DP_PLANS, ColumnStrategy, _clamp


@dataclass
class DPResult:
    """Outcome of privatizing one query's rows."""

    rows: list[tuple]
    statistics_noised: int = 0
    epsilon_per_group: float = 0.0
    bounds_applied: dict[str, float] = field(default_factory=dict)


class DifferentialPrivacyEngine:
    """Adds calibrated Laplace noise to allow-listed query result rows."""

    def __init__(self, epsilon: float, rng: random.Random | None = None) -> None:
        if epsilon <= 0:
            raise ValueError("epsilon must be positive")
        self.epsilon = float(epsilon)
        self._rng = rng or random.Random()

    def _laplace(self, scale: float) -> float:
        """Draw Laplace(0, scale) via inverse-CDF transform of Uniform(0,1)."""
        if scale <= 0:
            return 0.0
        u = 0.0
        while u == 0.0:
            u = self._rng.random()
        shifted = u - 0.5
        return -scale * math.copysign(1.0, shifted) * math.log(1.0 - 2.0 * abs(shifted))

    def privatize_rows(self, question_id: str, rows: Sequence[Sequence[Any]]) -> DPResult:
        """Privatize all numeric columns of ``rows`` per the query's plan."""
        plan = QUERY_DP_PLANS.get(question_id)
        if plan is None:
            raise ValueError(f"No differential privacy plan for question_id: {question_id!r}")

        draws_per_row = plan.noise_draws_per_row
        if draws_per_row == 0:
            return DPResult(rows=[tuple(row) for row in rows])

        epsilon_per_stat = self.epsilon / draws_per_row

        noised_rows: list[tuple] = []
        statistics_noised = 0
        bounds: dict[str, float] = {}

        first_pass = (ColumnStrategy.PASSTHROUGH, ColumnStrategy.COUNT)
        second_pass = (ColumnStrategy.BOUNDED_MEAN, ColumnStrategy.DERIVED)

        for row in rows:
            if len(row) != len(plan.columns):
                raise ValueError(
                    f"Row width {len(row)} does not match DP plan width "
                    f"{len(plan.columns)} for {question_id!r}; refusing to release."
                )
            values: list[Any] = [None] * len(plan.columns)
            for strategies in (first_pass, second_pass):
                for col in plan.columns:
                    if col.strategy not in strategies:
                        continue
                    raw = row[col.index]
                    if col.strategy == ColumnStrategy.PASSTHROUGH:
                        values[col.index] = self._normalize_key(raw)
                    elif col.strategy == ColumnStrategy.COUNT:
                        values[col.index] = self._noisy_count(raw, epsilon_per_stat)
                        statistics_noised += 1
                    elif col.strategy == ColumnStrategy.BOUNDED_MEAN:
                        cardinality = values[col.cardinality_index]
                        values[col.index] = self._noisy_bounded_mean(
                            raw, cardinality, col.upper_bound, epsilon_per_stat
                        )
                        statistics_noised += 2
                        bounds[col.name] = col.upper_bound
                    elif col.strategy == ColumnStrategy.DERIVED:
                        assert col.derive is not None, col.name
                        values[col.index] = col.derive(values)
                    else:  # pragma: no cover - enum exhaustiveness
                        raise ValueError(f"Unknown column strategy: {col.strategy}")
            noised_rows.append(tuple(values))

        return DPResult(
            rows=noised_rows,
            statistics_noised=statistics_noised,
            epsilon_per_group=self.epsilon,
            bounds_applied=bounds,
        )

    @staticmethod
    def _normalize_key(raw: Any) -> Any:
        """Normalize passthrough group keys (datetime/date -> ISO string)."""
        if isinstance(raw, (datetime, date)):
            return raw.isoformat()
        return raw

    def _noisy_count(self, raw: Any, epsilon: float) -> int:
        """Laplace(1/epsilon) noise on a count, clamped >= 0 and rounded."""
        if raw is None:
            return 0
        value = float(raw)
        scale = 1.0 / epsilon
        return max(0, int(round(value + self._laplace(scale))))

    def _noisy_bounded_mean(
        self, raw: Any, cardinality: Any, upper_bound: float, epsilon: float
    ) -> float | None:
        """Release an average as noisy_sum / noisy_count."""
        if raw is None:
            return None
        n = float(cardinality) if cardinality else 0.0
        if n <= 0:
            return 0.0
        mean = _clamp(float(raw), 0.0, upper_bound)
        approx_sum = _clamp(mean * n, 0.0, upper_bound * n)
        scale = upper_bound / epsilon
        noisy_sum = max(0.0, approx_sum + self._laplace(scale))
        return round(_clamp(noisy_sum / n, 0.0, upper_bound), 4)


def build_engine(epsilon: float, seed: int | None = None) -> DifferentialPrivacyEngine:
    """Factory used by the service; injects a seed only for deterministic tests."""
    rng = random.Random(seed) if seed is not None else None
    return DifferentialPrivacyEngine(epsilon=epsilon, rng=rng)
