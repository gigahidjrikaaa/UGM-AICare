'use client';

import { AlertTriangle } from 'lucide-react';
import type { InsightsReport } from '@/services/adminDashboardApi';

type SentimentData = NonNullable<InsightsReport['sentiment_data']>;

export function ReportSentimentSection({
  sentimentData,
}: {
  sentimentData: SentimentData;
}) {
  const severityDist = sentimentData.severity_distribution;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {sentimentData.avg_sentiment !== undefined && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
            <h3 className="mb-4 text-base font-semibold text-white">
              Average Sentiment Score
            </h3>
            <div className="flex items-center gap-4">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-linear-to-r from-red-500 via-yellow-500 to-green-500 transition-[width] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  style={{ width: `${sentimentData.avg_sentiment * 100}%` }}
                />
              </div>
              <span className="w-16 text-right font-mono text-lg font-bold text-white">
                {(sentimentData.avg_sentiment * 100).toFixed(0)}%
              </span>
            </div>
            <p className="mt-2 text-xs text-white/50">
              Higher percentage indicates more positive sentiment
            </p>
          </div>
        )}

        {sentimentData.avg_risk !== undefined && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
            <h3 className="mb-4 text-base font-semibold text-white">
              Average Risk Level
            </h3>
            <div className="flex items-center gap-4">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    sentimentData.avg_risk < 0.3
                      ? 'bg-green-500'
                      : sentimentData.avg_risk < 0.6
                      ? 'bg-yellow-500'
                      : sentimentData.avg_risk < 0.8
                      ? 'bg-orange-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${sentimentData.avg_risk * 100}%` }}
                />
              </div>
              <span
                className={`w-16 text-right font-mono text-lg font-bold ${
                  sentimentData.avg_risk < 0.3
                    ? 'text-green-400'
                    : sentimentData.avg_risk < 0.6
                    ? 'text-yellow-400'
                    : sentimentData.avg_risk < 0.8
                    ? 'text-orange-400'
                    : 'text-red-400'
                }`}
              >
                {(sentimentData.avg_risk * 100).toFixed(0)}%
              </span>
            </div>
            <p className="mt-2 text-xs text-white/50">
              Lower percentage indicates lower risk
            </p>
          </div>
        )}
      </div>

      {severityDist && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <AlertTriangle size={18} className="text-orange-400" />
            Risk Severity Distribution
          </h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4">
              <p className="mb-1 text-sm text-green-300">Low</p>
              <p className="text-2xl font-bold text-white">{severityDist.low}</p>
            </div>
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
              <p className="mb-1 text-sm text-yellow-300">Medium</p>
              <p className="text-2xl font-bold text-white">{severityDist.medium}</p>
            </div>
            <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-4">
              <p className="mb-1 text-sm text-orange-300">High</p>
              <p className="text-2xl font-bold text-white">{severityDist.high}</p>
            </div>
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
              <p className="mb-1 text-sm text-red-300">Critical</p>
              <p className="text-2xl font-bold text-white">{severityDist.critical}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
