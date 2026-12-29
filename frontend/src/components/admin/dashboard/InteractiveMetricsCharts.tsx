'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import type { DashboardOverview, TrendsResponse } from '@/types/admin/dashboard';
import { EASE } from './primitives';

const PIE_COLORS = ['#6EC4A7', '#FFCA40', '#8BB8E8', '#E88D72'];
const LINE_MUTED = 'rgba(255,255,255,0.22)';

function NumberTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name?: string }>; label?: string }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-xl border border-white/15 bg-[#04112E] px-3.5 py-2.5 text-xs text-[#F8FAFC] shadow-lg">
      {label && <p className="mb-1 text-slate-400">{label}</p>}
      {payload.map((item, index) => (
        <p key={`${item.name ?? 'metric'}-${index}`} className="tabular-nums">
          <span className="text-slate-400">{item.name ?? 'Value'}</span> · {item.value.toFixed(1)}
        </p>
      ))}
    </div>
  );
}

interface InteractiveMetricsChartsProps {
  overview: DashboardOverview;
  trends: TrendsResponse | null;
}

export function InteractiveMetricsCharts({ overview, trends }: InteractiveMetricsChartsProps) {
  const [caseMode, setCaseMode] = useState<'opened' | 'closed'>('opened');

  const severityData = useMemo(() => {
    const source = overview.insights.severity_distribution;
    if (!source) {
      return [];
    }

    return [
      { name: 'Low', value: source.low },
      { name: 'Medium', value: source.medium },
      { name: 'High', value: source.high },
      { name: 'Critical', value: source.critical },
    ].filter((item) => item.value > 0);
  }, [overview.insights.severity_distribution]);

  const topicData = useMemo(
    () => [...(overview.insights.trending_topics ?? [])].sort((a, b) => b.count - a.count).slice(0, 6),
    [overview.insights.trending_topics],
  );

  const lifecycleData = useMemo(() => {
    if (!trends) return [];

    const opened = trends.cases_opened_trend;
    const closed = trends.cases_closed_trend;

    return opened.map((point, index) => ({
      date: new Date(point.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      opened: point.value ?? 0,
      closed: closed[index]?.value ?? 0,
    }));
  }, [trends]);

  const selectedCaseSeries = caseMode === 'opened' ? 'opened' : 'closed';

  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-3" aria-label="Interactive dashboard charts">
      {/* Case Lifecycle */}
      <article className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] xl:col-span-2">
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Case Lifecycle Trend</h3>
            <div className="flex items-center rounded-xl border border-white/10 bg-[#071A42]/90 p-1">
              {(['opened', 'closed'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCaseMode(mode)}
                  className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
                    caseMode === mode
                      ? 'text-[#000B1F]'
                      : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
                  }`}
                >
                  {caseMode === mode && (
                    <motion.span
                      layoutId="case-mode-pill"
                      transition={{ duration: 0.2, ease: EASE }}
                      className="absolute inset-0 rounded-lg bg-[#FFCA40]"
                    />
                  )}
                  <span className="relative">{mode}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lifecycleData}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(148,163,184,0.85)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(148,163,184,0.85)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
                <Tooltip content={<NumberTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
                <Legend wrapperStyle={{ color: 'rgba(203,213,225,0.85)', fontSize: 12 }} iconType="plainline" />
                <Line type="monotone" dataKey="opened" stroke={LINE_MUTED} strokeWidth={1.5} dot={false} name="Opened" />
                <Line type="monotone" dataKey="closed" stroke={LINE_MUTED} strokeWidth={1.5} dot={false} name="Closed" />
                <Line
                  type="monotone"
                  dataKey={selectedCaseSeries}
                  stroke="#FFCA40"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: '#FFCA40', stroke: '#04112E', strokeWidth: 2 }}
                  name={caseMode === 'opened' ? 'Selected Opened' : 'Selected Closed'}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </article>

      {/* Risk Severity Mix */}
      <article className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
        <div className="h-full">
          <h3 className="mb-4 text-sm font-semibold tracking-tight text-[#F8FAFC]">Risk Severity Mix</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                  cornerRadius={6}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`${entry.name}-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<NumberTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs">
            {severityData.length > 0 ? (
              severityData.map((item, index) => (
                <li key={item.name} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-300">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                    {item.name}
                  </span>
                  <span className="tabular-nums text-slate-400">{item.value}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400">No severity data available</li>
            )}
          </ul>
        </div>
      </article>

      {/* Top Stressor Topics */}
      <article className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] xl:col-span-3">
        <div>
          <h3 className="mb-4 text-sm font-semibold tracking-tight text-[#F8FAFC]">Top Stressor Topics</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 6" horizontal={false} />
                <XAxis type="number" stroke="rgba(148,163,184,0.85)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  dataKey="topic"
                  type="category"
                  stroke="rgba(203,213,225,0.85)"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={130}
                />
                <Tooltip content={<NumberTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} name="Mentions">
                  {topicData.map((_, index) => (
                    <Cell
                      key={index}
                      fill={index === 0 ? '#FFCA40' : '#8BB8E8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </article>
    </section>
  );
}
