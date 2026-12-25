"""Data structures for validated psychological instrument domains."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List


@dataclass
class InstrumentDomain:
    """A domain assessed by a psychological instrument."""

    name: str
    description: str
    keywords_en: List[str]
    keywords_id: List[str]  # Indonesian keywords
    weight: float = 1.0  # Relative importance in the instrument
