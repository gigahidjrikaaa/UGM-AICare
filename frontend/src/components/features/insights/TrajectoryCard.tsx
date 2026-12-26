"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { FiInfo } from "@/icons";
import { fetchMyTrajectory, type TrajectoryData } from "@/services/trajectoryApi";

// Y-axis ladder shared with the backend (screening_trajectory_service.RISK_LEVEL_VALUES).
const LEVEL_TICKS: Array<{ value: number; label: string }> = [
  { value: 0, label: "Aman" },
  { value: 1, label: "Ringan" },
  { value: 2, label: "Sedang" },
  { value: 3, label: "Berat" },
  { value: 4, label: "Kritis" },
];

const DIRECTION_CHIP: Record<
  string,
  { label: string; className: string }
> = {
  improving: { label: "Membaik", className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  stable: { label: "Stabil", className: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
  worsening: { label: "Perlu perhatian", className: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  insufficient: { label: "Belum cukup data", className: "bg-white/10 text-white/50 border-white/20" },
};

function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: { date: string; risk?: number; screening?: number; label?: string } }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const dateLabel = new Date(p.date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <div className="rounded-xl border border-white/20 bg-[#06183D]/95 px-3 py-2 text-white shadow-xl backdrop-blur-md">
      <p className="text-[10px] text-white/70">{dateLabel}</p>
      <p className="text-xs font-medium text-white">{p.label}</p>
      {typeof p.risk === "number" && (
        <p className="text-[10px] text-[#75BFFF]">Risiko percakapan: {p.risk.toFixed(1)} / 4</p>
      )}
      {typeof p.screening === "number" && (
        <p className="text-[10px] text-[#FFCA40]">Instrumen formal: {p.screening.toFixed(1)} / 4</p>
      )}
    </div>
  );
}

export default function TrajectoryCard() {
  const [data, setData] = useState<TrajectoryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchMyTrajectory(90)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // One row per point; risk/screening sit in separate nullable keys so the
  // two recharts series each connect only their own points.
  const chartData = useMemo(
    () =>
      (data?.points ?? []).map((p) => ({
        date: p.date,
        risk: p.kind === "conversation_risk" ? p.value : null,
        screening: p.kind === "formal_screening" ? p.value : null,
        label: p.label,
      })),
    [data]
  );

  const direction = data?.trajectory.direction ?? "insufficient";
  const chip = DIRECTION_CHIP[direction] ?? DIRECTION_CHIP.insufficient;
  const hasEnough = (data?.trajectory.n ?? 0) >= 4;
  const showChart = !isLoading && !failed && (data?.points.length ?? 0) > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">Perjalanan kondisimu</h2>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${chip.className}`}>
          {chip.label}
        </span>
      </div>
      <p className="mt-1 text-xs text-white/65">
        Gabungan hasil assessment percakapan dan instrumen formal (90 hari terakhir),
        pada skala 0-4. Bukan diagnosis — kalau terasa berat, hubungi konselor.
      </p>

      {isLoading && <p className="mt-4 text-sm text-white/60">Memuat…</p>}

      {!isLoading && failed && (
        <p className="mt-4 text-sm text-white/65">
          Grafik belum bisa dimuat. Coba muat ulang halaman nanti.
        </p>
      )}

      {!isLoading && !failed && (data?.points.length ?? 0) === 0 && (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#06183D]/60 p-4">
          <p className="flex items-start gap-2 text-sm text-white/70">
            <FiInfo className="mt-0.5 shrink-0 text-[#FFCA40]" aria-hidden />
            Belum ada data untuk digrafikkan. Grafik ini akan terisi otomatis setelah kamu
            rutin mengobrol dengan Aika atau mengisi instrumen formal di bawah.
          </p>
        </div>
      )}

      {showChart && (
        <>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "rgba(255,255,255,0.75)", fontSize: 10 }}
                  tickFormatter={(d: string) =>
                    new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short" })
                  }
                  tickLine={false}
                  axisLine={{ stroke: "rgba(255,255,255,0.25)" }}
                />
                <YAxis
                  domain={[0, 4]}
                  ticks={[0, 1, 2, 3, 4]}
                  tickFormatter={(v: number) => LEVEL_TICKS[v]?.label ?? String(v)}
                  tick={{ fill: "rgba(255,255,255,0.75)", fontSize: 10 }}
                  tickLine={false}
                  axisLine={{ stroke: "rgba(255,255,255,0.2)" }}
                  width={64}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="risk"
                  name="Risiko percakapan"
                  stroke="#75BFFF"
                  strokeWidth={2}
                  dot={{ fill: "#75BFFF", r: 3 }}
                  connectNulls
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="screening"
                  name="Instrumen formal"
                  stroke="#FFCA40"
                  strokeWidth={2}
                  dot={{ fill: "#FFCA40", r: 3 }}
                  connectNulls
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-white/65">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded-full bg-[#75BFFF]" aria-hidden />
              Risiko percakapan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded-full bg-[#FFCA40]" aria-hidden />
              Instrumen formal
            </span>
            {!hasEnough && (
              <span>Minimal 4 titik data untuk melihat arah tren — {data?.trajectory.n ?? 0} sejauh ini.</span>
            )}
          </div>
        </>
      )}
    </motion.section>
  );
}
