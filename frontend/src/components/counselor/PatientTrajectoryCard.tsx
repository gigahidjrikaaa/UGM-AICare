"use client";

// Counselor-facing wellbeing trajectory for one patient: conversation risk
// levels + formal instrument scores on the shared 0-4 scale, with the
// aggregate direction from the early-warning engine.
// Data: GET /counselor/patients/{user_hash}/trajectory (assigned-case scoped).
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { TrajectoryData } from "@/services/trajectoryApi";

const DIRECTION_CHIP: Record<string, { label: string; className: string }> = {
  improving: { label: "Improving", className: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
  stable: { label: "Stable", className: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  worsening: { label: "Worsening", className: "bg-orange-500/20 text-orange-300 border-orange-500/30" },
  insufficient: { label: "Not enough data", className: "bg-white/10 text-white/60 border-white/20" },
};

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { date: string; risk?: number; screening?: number; label?: string } }>;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const dateLabel = new Date(p.date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <div className="rounded-lg border border-white/20 bg-[#001a47]/90 px-3 py-2 backdrop-blur-md">
      <p className="text-[10px] text-white/50">{dateLabel}</p>
      <p className="text-xs font-medium text-white">{p.label}</p>
      {typeof p.risk === "number" && (
        <p className="text-[10px] text-[#75BFFF]">Conversation risk: {p.risk.toFixed(1)} / 4</p>
      )}
      {typeof p.screening === "number" && (
        <p className="text-[10px] text-[#FFCA40]">Formal instrument: {p.screening.toFixed(1)} / 4</p>
      )}
    </div>
  );
}

export default function PatientTrajectoryCard({
  loading,
  denied,
  data,
}: {
  loading: boolean;
  denied: boolean;
  data: TrajectoryData | null;
}) {
  // Hidden entirely while loading, on access denial, or when there is nothing
  // to chart — the card must never invent signal.
  if (loading || denied || !data || data.points.length === 0) return null;

  const direction = data.trajectory.direction;
  const chip = DIRECTION_CHIP[direction] ?? DIRECTION_CHIP.insufficient;
  const chartData = data.points.map((p) => ({
    date: p.date,
    risk: p.kind === "conversation_risk" ? p.value : null,
    screening: p.kind === "formal_screening" ? p.value : null,
    label: p.label,
  }));

  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">Wellbeing trajectory</h2>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${chip.className}`}>
          {chip.label}
        </span>
      </div>
      <p className="mt-1 text-xs text-white/50">
        Conversation risk assessments + formal instruments over the last 90 days, on a
        shared 0-4 scale. Provenance: assigned-case scope only.
      </p>

      <div className="mt-4 h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
              tickFormatter={(d: string) =>
                new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short" })
              }
              tickLine={false}
              axisLine={{ stroke: "rgba(255,255,255,0.15)" }}
            />
            <YAxis
              domain={[0, 4]}
              ticks={[0, 1, 2, 3, 4]}
              tickFormatter={(v: number) =>
                ["None", "Mild", "Moderate", "Severe", "Critical"][v] ?? String(v)
              }
              tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={70}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="risk"
              name="Conversation risk"
              stroke="#75BFFF"
              strokeWidth={2}
              dot={{ fill: "#75BFFF", r: 3 }}
              connectNulls
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="screening"
              name="Formal instrument"
              stroke="#FFCA40"
              strokeWidth={2}
              dot={{ fill: "#FFCA40", r: 3 }}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-white/45">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded-full bg-[#75BFFF]" aria-hidden />
          Conversation risk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded-full bg-[#FFCA40]" aria-hidden />
          Formal instrument
        </span>
        {direction === "insufficient" && (
          <span>Minimum 4 data points for trend direction — {data.trajectory.n} so far.</span>
        )}
      </div>
    </div>
  );
}
