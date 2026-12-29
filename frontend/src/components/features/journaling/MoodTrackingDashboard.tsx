"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FiActivity, FiBarChart2, FiTrendingUp } from 'react-icons/fi';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { getJournalAnalytics } from '@/services/api';
import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryCard,
} from '@/components/ui/SanctuaryPrimitives';
import { SANCTUARY_COLORS } from '@/lib/designSystem';
import type { JournalAnalyticsResponse } from '@/types/api';

interface AffectiveTrackingDashboardProps {
  days?: number;
  className?: string;
}

type PadAxis = 'valence' | 'arousal' | 'inferred_dominance';
type PadBucket = 'very_low' | 'low' | 'neutral' | 'high' | 'very_high';

const AXIS_META: Record<PadAxis, { label: string; color: string }> = {
  valence: { label: 'Valence', color: SANCTUARY_COLORS.mist },
  arousal: { label: 'Arousal', color: SANCTUARY_COLORS.terracotta },
  inferred_dominance: { label: 'Dominance', color: SANCTUARY_COLORS.sage },
};

const PAD_BUCKETS: PadBucket[] = ['very_low', 'low', 'neutral', 'high', 'very_high'];
const PAD_BUCKET_LABELS: Record<PadBucket, string> = {
  very_low: 'Very Low',
  low: 'Low',
  neutral: 'Neutral',
  high: 'High',
  very_high: 'Very High',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#04112E',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: '12px',
  color: '#F8FAFC',
};

const formatPadValue = (value: number | null): string =>
  value === null ? 'N/A' : value.toFixed(2);

export default function AffectiveTrackingDashboard({
  days = 30,
  className = '',
}: AffectiveTrackingDashboardProps) {
  const [analytics, setAnalytics] = useState<JournalAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getJournalAnalytics(days);
      setAnalytics(data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data.');
    } finally {
      setIsLoading(false);
    }
  }, [days]);

  const averagePad = useMemo(() => {
    const empty: Record<PadAxis, number | null> = {
      valence: null,
      arousal: null,
      inferred_dominance: null,
    };
    if (!analytics) return empty;

    const totals: Record<PadAxis, number> = { valence: 0, arousal: 0, inferred_dominance: 0 };
    const counts: Record<PadAxis, number> = { valence: 0, arousal: 0, inferred_dominance: 0 };

    analytics.pad_trend.forEach((point) => {
      (Object.keys(totals) as PadAxis[]).forEach((axis) => {
        const value = point[axis];
        if (typeof value === 'number') {
          totals[axis] += value;
          counts[axis] += 1;
        }
      });
    });

    return (Object.keys(totals) as PadAxis[]).reduce((acc, axis) => {
      acc[axis] = counts[axis] > 0 ? totals[axis] / counts[axis] : null;
      return acc;
    }, empty);
  }, [analytics]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (isLoading) {
    return (
      <SanctuaryCard padding="md" className={className}>
        <div className="flex h-64 items-center justify-center">
          <div
            className="h-9 w-9 animate-spin rounded-full border-2 border-[#FFCA40]/25 border-t-[#FFCA40] motion-reduce:animate-none"
            aria-label="Loading analytics"
          />
        </div>
      </SanctuaryCard>
    );
  }

  if (error || !analytics) {
    return (
      <SanctuaryCard padding="md" className={className}>
        <SanctuaryAlert tone="terracotta">
          <span>{error || 'No analytics data available yet.'}</span>
        </SanctuaryAlert>
      </SanctuaryCard>
    );
  }

  const padTrendData = analytics.pad_trend.map((item) => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    valence: item.valence,
    arousal: item.arousal,
    dominance: item.inferred_dominance,
  }));

  const padDistributionData = PAD_BUCKETS.map((bucket) => ({
    bucket: PAD_BUCKET_LABELS[bucket],
    valence: analytics.pad_distribution.valence[bucket],
    arousal: analytics.pad_distribution.arousal[bucket],
    dominance: analytics.pad_distribution.inferred_dominance[bucket],
  }));

  const writingFrequencyData = analytics.writing_frequency.map((item) => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    entries: item.count,
  }));

  const valencePositive = (averagePad.valence ?? 0) >= 0;

  return (
    <SanctuaryCard padding="md" className={className}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#F8FAFC] sm:text-2xl">
          Affective <span className="text-[#FFCA40]">Analytics</span>
        </h2>
        <span className="text-xs font-medium text-slate-400 tabular-nums">
          Last {days} days
        </span>
      </div>

      {/* KPI Wells — 1:1 Sanctuary mood palette */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-[#021029]/80 p-4">
          <p className="text-xs font-medium text-[#8BB8E8]">Avg Valence</p>
          <p className="mt-1 text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {formatPadValue(averagePad.valence)}
          </p>
          <p
            className={`mt-1.5 flex items-center gap-1 text-xs ${
              valencePositive ? 'text-[#6EC4A7]' : 'text-[#E88D72]'
            }`}
          >
            <FiTrendingUp size={13} aria-hidden="true" />
            {valencePositive ? 'Steady / positive' : 'Strained / heavy'}
          </p>
        </div>

        <div className="rounded-xl bg-[#021029]/80 p-4">
          <p className="text-xs font-medium text-[#E88D72]">Avg Arousal</p>
          <p className="mt-1 text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {formatPadValue(averagePad.arousal)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">Activation level in writing</p>
        </div>

        <div className="rounded-xl bg-[#021029]/80 p-4">
          <p className="text-xs font-medium text-[#6EC4A7]">Avg Dominance</p>
          <p className="mt-1 text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {formatPadValue(averagePad.inferred_dominance)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">Perceived agency &amp; calm</p>
        </div>

        <div className="rounded-xl bg-[#021029]/80 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#FFCA40]">Entries</p>
              <p className="mt-1 text-2xl font-bold text-[#F8FAFC] tabular-nums">
                {analytics.total_entries}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">this period</p>
            </div>
            <FiActivity className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-[#021029]/75 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <FiTrendingUp className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
            PAD Trend
          </h3>
          {padTrendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={padTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <YAxis domain={[-1, 1]} stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#F8FAFC' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'rgba(203,213,225,0.8)' }} />
                <Line
                  type="monotone"
                  dataKey="valence"
                  name="Valence"
                  stroke={AXIS_META.valence.color}
                  strokeWidth={2}
                  dot={{ fill: AXIS_META.valence.color, r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="arousal"
                  name="Arousal"
                  stroke={AXIS_META.arousal.color}
                  strokeWidth={2}
                  dot={{ fill: AXIS_META.arousal.color, r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="dominance"
                  name="Dominance"
                  stroke={AXIS_META.inferred_dominance.color}
                  strokeWidth={2}
                  dot={{ fill: AXIS_META.inferred_dominance.color, r: 3 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No PAD trend data yet</p>
          )}
        </div>

        <div className="rounded-xl bg-[#021029]/75 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <FiBarChart2 className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />
            PAD Distribution
          </h3>
          {padDistributionData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={padDistributionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="bucket" stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <YAxis stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'rgba(203,213,225,0.8)' }} />
                <Bar dataKey="valence" name="Valence" fill={AXIS_META.valence.color} radius={[3, 3, 0, 0]} />
                <Bar dataKey="arousal" name="Arousal" fill={AXIS_META.arousal.color} radius={[3, 3, 0, 0]} />
                <Bar dataKey="dominance" name="Dominance" fill={AXIS_META.inferred_dominance.color} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No PAD distribution data yet</p>
          )}
        </div>
      </div>

      {/* Frequency & Top Tags */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-[#021029]/75 p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#F8FAFC]">Writing Frequency</h3>
          {writingFrequencyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={writingFrequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <YAxis stroke="rgba(203,213,225,0.5)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="entries" fill={SANCTUARY_COLORS.gold} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No writing frequency data yet</p>
          )}
        </div>

        <div className="rounded-xl bg-[#021029]/75 p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#F8FAFC]">Top Reflection Tags</h3>
          <div className="space-y-2">
            {analytics.most_used_tags.slice(0, 5).map((tag) => (
              <div key={tag.tag} className="flex items-center justify-between gap-2">
                <SanctuaryBadge tone="mist">#{tag.tag}</SanctuaryBadge>
                <span className="text-xs font-semibold text-[#FFCA40] tabular-nums">
                  {tag.count}x
                </span>
              </div>
            ))}
            {analytics.most_used_tags.length === 0 && (
              <p className="text-sm text-slate-400">No tags yet</p>
            )}
            <div className="mt-3 border-t border-white/10 pt-2.5 text-xs text-slate-400 tabular-nums">
              Total words:{' '}
              <span className="font-medium text-[#EFE6D5]">
                {analytics.total_word_count.toLocaleString()}
              </span>
              {' · '}
              Avg/entry:{' '}
              <span className="font-medium text-[#EFE6D5]">
                {Math.round(analytics.avg_word_count)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </SanctuaryCard>
  );
}
