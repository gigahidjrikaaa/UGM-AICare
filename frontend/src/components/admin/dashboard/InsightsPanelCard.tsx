'use client';

import { motion } from 'framer-motion';
import {
  ClockIcon,
  CalendarIcon,
  SparklesIcon,
  BellAlertIcon,
  LightBulbIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import { FOCUS_RING, SANCTUARY_EASING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { InsightsPanel, PatternInsight, RecommendationItem } from '@/types/admin/dashboard';

interface InsightsPanelProps {
  insights: InsightsPanel;
  onGenerateReport?: () => void;
  onGenerateCampaign?: () => void;
}

function TrendIcon({ trend }: { trend: PatternInsight['trend'] }) {
  switch (trend) {
    case 'increasing':
      return <ArrowTrendingUpIcon className="h-4 w-4 text-[#E88D72]" />;
    case 'decreasing':
      return <ArrowTrendingDownIcon className="h-4 w-4 text-[#6EC4A7]" />;
    default:
      return <MinusIcon className="h-4 w-4 text-[#FFCA40]" />;
  }
}

function getSeverityColor(severity: 'low' | 'medium' | 'high'): string {
  switch (severity) {
    case 'high':
      return 'border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]';
    case 'medium':
      return 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]';
    default:
      return 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]';
  }
}

function PriorityIcon({ priority }: { priority: RecommendationItem['priority'] }) {
  switch (priority) {
    case 'high':
      return <ExclamationTriangleIcon className="h-4 w-4 text-[#E88D72]" />;
    case 'medium':
      return <InformationCircleIcon className="h-4 w-4 text-[#FFCA40]" />;
    default:
      return <CheckCircleIcon className="h-4 w-4 text-[#6EC4A7]" />;
  }
}

function getCategoryColor(category: RecommendationItem['category']): string {
  switch (category) {
    case 'intervention':
      return 'border-[#E88D72]/30 bg-[#E88D72]/12 text-[#E88D72]';
    case 'resource':
      return 'border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]';
    case 'communication':
      return 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]';
    case 'monitoring':
      return 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]';
    default:
      return 'border-white/10 bg-white/[0.04] text-slate-300';
  }
}

export function InsightsPanelCard({
  insights,
  onGenerateReport,
  onGenerateCampaign,
}: InsightsPanelProps) {
  const hasInsights = insights.ia_summary && insights.ia_summary.trim().length > 0;
  const hasPatterns = insights.patterns && insights.patterns.length > 0;
  const hasRecommendations = insights.recommendations && insights.recommendations.length > 0;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      {/* Header */}
      <div className="border-b border-white/10 px-5 sm:px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">AI Insights</h3>
              {insights.llm_powered && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#8BB8E8]">
                  <SparklesIcon className="h-3 w-3" aria-hidden="true" />
                  Gemini
                </span>
              )}
            </div>
            {insights.report_generated_at && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs tabular-nums text-slate-400">
                <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Updated {new Date(insights.report_generated_at).toLocaleDateString()}</span>
              </div>
            )}
            {insights.report_period && (
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                <CalendarIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Period: {insights.report_period}</span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onGenerateReport && (
              <button
                type="button"
                onClick={onGenerateReport}
                className={`min-h-9 rounded-xl bg-[#FFCA40] px-3.5 py-1.5 text-xs font-semibold text-[#000B1F] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                title="Generate new AI-powered IA report"
              >
                Generate
              </button>
            )}

            {onGenerateCampaign && hasInsights && (
              <button
                type="button"
                onClick={onGenerateCampaign}
                className={`min-h-9 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-transparent px-3.5 py-1.5 text-xs font-medium text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                title="Create campaign based on these insights"
              >
                <BellAlertIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Campaign
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
        <div>
          <h4 className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">Summary</h4>
          <p className="text-sm leading-relaxed text-[#EFE6D5]">
            {insights.ia_summary || 'No insights available yet. Generate a report to see AI-powered analysis.'}
          </p>
        </div>

        {hasPatterns && (
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              <LightBulbIcon className="h-3.5 w-3.5 text-[#FFCA40]" aria-hidden="true" />
              Identified Patterns
            </h4>
            <div className="space-y-2.5">
              {insights.patterns!.map((pattern, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-white/[0.06] bg-[#021029]/70 p-3.5"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TrendIcon trend={pattern.trend} />
                      <span className="text-sm font-medium text-[#F8FAFC]">{pattern.title}</span>
                    </div>
                    <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${getSeverityColor(pattern.severity)}`}>
                      {pattern.severity}
                    </span>
                  </div>
                  <p className="pl-6 text-xs leading-relaxed text-slate-300">
                    {pattern.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasRecommendations && (
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              <CheckCircleIcon className="h-3.5 w-3.5 text-[#6EC4A7]" aria-hidden="true" />
              Actionable Recommendations
            </h4>
            <div className="space-y-2.5">
              {insights.recommendations!.map((rec, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-white/[0.06] bg-[#021029]/70 p-3.5"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PriorityIcon priority={rec.priority} />
                      <span className="text-sm font-medium text-[#F8FAFC]">{rec.title}</span>
                    </div>
                    <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${getCategoryColor(rec.category)}`}>
                      {rec.category}
                    </span>
                  </div>
                  <p className="pl-6 text-xs leading-relaxed text-slate-300">
                    {rec.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {insights.trending_topics && insights.trending_topics.length > 0 && (
          <div>
            <h4 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Trending Topics
            </h4>
            <div className="space-y-2.5">
              {insights.trending_topics.map((topic, index) => {
                const maxCount = Math.max(...insights.trending_topics.map((t) => t.count));
                const percentage = (topic.count / maxCount) * 100;

                return (
                  <div key={topic.topic} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{topic.topic}</span>
                      <span className="tabular-nums text-slate-400">{topic.count} mentions</span>
                    </div>
                    <div className="relative h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: percentage / 100 }}
                        style={{ transformOrigin: 'left' }}
                        transition={{ duration: 0.35, ease: SANCTUARY_EASING, delay: Math.min(index * 0.04, 0.2) }}
                        className="absolute inset-0 rounded-full bg-[#FFCA40]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {insights.severity_distribution && (
          <div>
            <h4 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Severity Distribution
            </h4>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(insights.severity_distribution).map(([level, count]) => (
                <div
                  key={level}
                  className={`rounded-xl border p-2.5 text-center ${
                    level === 'critical'
                      ? 'border-[#E88D72]/35 bg-[#E88D72]/13'
                      : level === 'high'
                        ? 'border-[#E88D72]/28 bg-[#E88D72]/10'
                        : level === 'medium'
                          ? 'border-[#FFCA40]/30 bg-[#FFCA40]/12'
                          : 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12'
                  }`}
                >
                  <div
                    className={`text-lg font-semibold tabular-nums ${
                      level === 'critical'
                        ? 'text-[#F7C6B6]'
                        : level === 'high'
                          ? 'text-[#E88D72]'
                          : level === 'medium'
                            ? 'text-[#FFCA40]'
                            : 'text-[#6EC4A7]'
                    }`}
                  >
                    {count}
                  </div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-400">{level}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
