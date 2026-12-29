'use client';

import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';
import type { HistoricalDataPoint } from '@/types/admin/dashboard';

interface TrendChartProps {
  title: string;
  data: HistoricalDataPoint[];
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'cyan';
  suffix?: string;
  height?: number;
  showGrid?: boolean;
}

const colorConfig = {
  blue: {
    stroke: '#8BB8E8',
    fill: '#8BB8E8',
  },
  green: {
    stroke: '#6EC4A7',
    fill: '#6EC4A7',
  },
  purple: {
    stroke: '#FFCA40',
    fill: '#FFCA40',
  },
  orange: {
    stroke: '#E88D72',
    fill: '#E88D72',
  },
  red: {
    stroke: '#E88D72',
    fill: '#E88D72',
  },
  cyan: {
    stroke: '#6EC4A7',
    fill: '#6EC4A7',
  },
};

function CustomTooltip({
  active,
  payload,
  label,
  suffix,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-lg border border-white/15 bg-[#04112E] px-3 py-2 shadow-lg">
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm font-semibold tabular-nums text-[#F8FAFC]">
        {payload[0].value.toFixed(1)}{suffix}
      </p>
    </div>
  );
}

export function TrendChart({
  title,
  data,
  color = 'blue',
  suffix = '',
  height = 180,
  showGrid = false,
}: TrendChartProps) {
  const config = colorConfig[color];

  // Process and validate data
  const { chartData, stats } = useMemo(() => {
    const validData = data.filter(d => d.value !== null && d.value !== undefined);
    
    if (validData.length === 0) {
      return { chartData: [], stats: null };
    }

    const values = validData.map(d => d.value as number);
    const currentValue = values[values.length - 1];
    const previousValue = values.length > 1 ? values[values.length - 2] : values[0];
    const changePercent = previousValue !== 0
      ? ((currentValue - previousValue) / previousValue) * 100
      : 0;
    
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const avgValue = values.reduce((a, b) => a + b, 0) / values.length;

    // Format data for Recharts
    const formatted = validData.map(d => ({
      date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: d.value as number,
      fullDate: d.date,
    }));

    return {
      chartData: formatted,
      stats: {
        current: currentValue,
        change: changePercent,
        min: minValue,
        max: maxValue,
        avg: avgValue,
        isUp: changePercent >= 0,
      },
    };
  }, [data]);

  // No data state
  if (!stats || chartData.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
        <h4 className="text-sm font-medium text-slate-200 mb-4">{title}</h4>
        <div className="flex items-center justify-center h-32 text-slate-400 text-sm">
          No data available
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 overflow-hidden shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      {/* Header with stats */}
      <div className="px-5 py-4 border-b border-white/10">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-1">{title}</h4>
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold tabular-nums text-[#FFCA40]">
                {stats.current.toFixed(1)}{suffix}
              </span>
              {stats.change !== 0 && (
                <div
                  className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-lg border tabular-nums ${
                    stats.isUp
                      ? 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]'
                      : 'border-[#E88D72]/32 bg-[#E88D72]/13 text-[#E88D72]'
                  }`}
                >
                  {stats.isUp ? (
                    <ArrowTrendingUpIcon className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ArrowTrendingDownIcon className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span className="font-medium">
                    {stats.isUp ? '+' : ''}{stats.change.toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="text-right text-xs tabular-nums text-slate-400 space-y-0.5">
            <div>Max: <span className="text-slate-200">{stats.max.toFixed(1)}{suffix}</span></div>
            <div>Avg: <span className="text-slate-200">{stats.avg.toFixed(1)}{suffix}</span></div>
            <div>Min: <span className="text-slate-200">{stats.min.toFixed(1)}{suffix}</span></div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="px-2 py-4">
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={config.fill} stopOpacity={0.24} />
                <stop offset="95%" stopColor={config.fill} stopOpacity={0} />
              </linearGradient>
            </defs>

            {showGrid && (
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                vertical={false}
              />
            )}

            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgba(148,163,184,0.85)', fontSize: 10 }}
              tickMargin={8}
              interval="preserveStartEnd"
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgba(148,163,184,0.85)', fontSize: 10 }}
              tickFormatter={(value) => `${value}${suffix}`}
              domain={['dataMin - 5', 'dataMax + 5']}
              width={50}
            />

            <Tooltip
              content={<CustomTooltip suffix={suffix} />}
              cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeWidth: 1 }}
            />

            <Area
              type="monotone"
              dataKey="value"
              stroke={config.stroke}
              strokeWidth={2}
              fill={`url(#gradient-${color})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
