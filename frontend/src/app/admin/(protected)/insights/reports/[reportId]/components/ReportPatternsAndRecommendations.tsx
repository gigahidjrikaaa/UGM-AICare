'use client';

import { CheckCircle, TrendingUp } from 'lucide-react';
import type { InsightsReport } from '@/services/adminDashboardApi';

type SentimentData = NonNullable<InsightsReport['sentiment_data']>;
type ReportPattern = NonNullable<SentimentData['patterns']>[number];
type ReportRecommendation = NonNullable<SentimentData['recommendations']>[number];

export function ReportPatternsAndRecommendations({
  patterns,
  recommendations,
  trendingTopics,
}: {
  patterns: ReportPattern[];
  recommendations: ReportRecommendation[];
  trendingTopics: InsightsReport['trending_topics'];
}) {
  return (
    <>
      {patterns.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <TrendingUp size={18} className="text-purple-400" />
            Detected Patterns
          </h3>
          <div className="space-y-3">
            {patterns.map((pattern, index) => (
              <div
                key={`${pattern.title}-${index}`}
                className={`rounded-lg border-l-4 p-4 ${
                  pattern.severity === 'high'
                    ? 'border-red-500 bg-red-500/5'
                    : pattern.severity === 'medium'
                    ? 'border-yellow-500 bg-yellow-500/5'
                    : 'border-blue-500 bg-blue-500/5'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h4 className="mb-1 font-semibold text-white">
                      {pattern.title}
                    </h4>
                    <p className="text-sm text-white/70">{pattern.description}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded px-2 py-1 ${
                        pattern.trend === 'increasing'
                          ? 'bg-red-500/20 text-red-300'
                          : pattern.trend === 'decreasing'
                          ? 'bg-green-500/20 text-green-300'
                          : 'bg-blue-500/20 text-blue-300'
                      }`}
                    >
                      {pattern.trend}
                    </span>
                    <span
                      className={`rounded px-2 py-1 font-medium ${
                        pattern.severity === 'high'
                          ? 'bg-red-500/30 text-red-300'
                          : pattern.severity === 'medium'
                          ? 'bg-yellow-500/30 text-yellow-300'
                          : 'bg-blue-500/30 text-blue-300'
                      }`}
                    >
                      {pattern.severity}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <CheckCircle size={18} className="text-emerald-400" />
            Actionable Recommendations
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {recommendations.map((rec, index) => (
              <div
                key={`${rec.title}-${index}`}
                className={`rounded-lg border p-4 ${
                  rec.priority === 'high'
                    ? 'border-red-500/40 bg-red-500/5'
                    : rec.priority === 'medium'
                    ? 'border-yellow-500/40 bg-yellow-500/5'
                    : 'border-blue-500/40 bg-blue-500/5'
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      rec.priority === 'high'
                        ? 'bg-red-500/30 text-red-300'
                        : rec.priority === 'medium'
                        ? 'bg-yellow-500/30 text-yellow-300'
                        : 'bg-blue-500/30 text-blue-300'
                    }`}
                  >
                    {rec.priority.toUpperCase()}
                  </span>
                  <span className="text-xs uppercase tracking-wide text-white/50">
                    {rec.category}
                  </span>
                </div>
                <h4 className="mb-1 font-semibold text-white">{rec.title}</h4>
                <p className="text-sm text-white/70">{rec.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {trendingTopics && Object.keys(trendingTopics).length > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <TrendingUp size={18} className="text-[#FFCA40]" />
            Trending Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(trendingTopics).map(([topic, data], index) => (
              <div
                key={`${topic}-${index}`}
                className="rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/15 px-3 py-1.5 text-sm text-[#FFCA40]"
              >
                {typeof data === 'string'
                  ? data
                  : typeof data === 'object' &&
                    data !== null &&
                    'topic' in data &&
                    typeof (data as { topic?: unknown }).topic === 'string'
                  ? (data as { topic: string }).topic
                  : topic}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
