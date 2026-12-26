/**
 * ReportDetailClient Component
 * Client component for displaying IA insights report details
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Download,
  FileText,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getInsightsReport, type InsightsReport } from '@/services/adminDashboardApi';
import { exportReportAsText } from './components/reportExport';
import { ReportPatternsAndRecommendations } from './components/ReportPatternsAndRecommendations';
import { ReportSentimentSection } from './components/ReportSentimentSection';

interface ReportDetailClientProps {
  reportId: string;
}

export function ReportDetailClient({ reportId }: ReportDetailClientProps) {
  const [report, setReport] = useState<InsightsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getInsightsReport(reportId);
        setReport(data);
      } catch (err) {
        console.error('Failed to fetch report:', err);
        setError(err instanceof Error ? err.message : 'Failed to load report');
        toast.error('Failed to load report');
      } finally {
        setLoading(false);
      }
    };

    void fetchReport();
  }, [reportId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center space-y-6">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#FFCA40]/30 border-t-[#FFCA40]" />
          <p className="text-white/70">Loading report...</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex items-center justify-center space-y-6">
        <div className="max-w-md rounded-xl border border-red-500/30 bg-white/5 p-6 backdrop-blur-sm">
          <AlertTriangle className="mx-auto mb-4 text-red-400" size={48} />
          <h2 className="mb-2 text-center text-xl font-semibold text-white">
            Failed to Load Report
          </h2>
          <p className="text-center text-sm text-white/70">
            {error || 'The report could not be found or loaded.'}
          </p>
          <Link
            href="/admin/insights/reports"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-[#FFCA40]/40 bg-[#FFCA40]/20 px-4 py-2 text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/30"
          >
            <ArrowLeft size={16} />
            Back to Reports
          </Link>
        </div>
      </div>
    );
  }

  const sentimentData = report.sentiment_data;
  const patterns = sentimentData?.patterns || [];
  const recommendations = sentimentData?.recommendations || [];

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#FFCA40]/40 bg-[#FFCA40]/20">
                <FileText className="text-[#FFCA40]" size={24} />
              </div>
              <div>
                <div className="mb-1 flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-white">
                    {report.report_type.charAt(0).toUpperCase() +
                      report.report_type.slice(1)}{' '}
                    Insights Report
                  </h1>
                  {report.sentiment_data?.llm_powered && (
                    <span className="rounded-full border border-purple-500/40 bg-purple-500/20 px-2 py-0.5 text-xs font-semibold text-purple-300">
                      AI-Powered
                    </span>
                  )}
                </div>
                <p className="text-sm text-white/60">
                  Generated{' '}
                  {format(new Date(report.generated_at), 'PPPppp, dd MMMM yyyy')}
                </p>
              </div>
            </div>
            <Link
              href="/admin/insights/reports"
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white/80 transition-colors hover:bg-white/10"
            >
              <ArrowLeft size={16} />
              Back
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2 text-white/70">
              <span className="font-medium">Period:</span>
              <span className="text-white">
                {format(new Date(report.period_start), 'MMM dd, yyyy')} –{' '}
                {format(new Date(report.period_end), 'MMM dd, yyyy')}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-3">
              <Users className="text-blue-400" size={20} />
              <span className="text-sm text-white/70">Assessments</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {report.assessment_count}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-3">
              <AlertTriangle className="text-orange-400" size={20} />
              <span className="text-sm text-white/70">High Risk Cases</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {report.high_risk_count}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-3">
              <Brain className="text-[#FFCA40]" size={20} />
              <span className="text-sm text-white/70">AI Analysis</span>
            </div>
            <p className="text-lg font-semibold text-white">
              {report.sentiment_data?.llm_powered ? 'Gemini-Powered' : 'Standard'}
            </p>
          </div>
        </div>

        {report.summary && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-white">
              <FileText size={18} className="text-[#FFCA40]" />
              Executive Summary
            </h2>
            <p className="whitespace-pre-wrap leading-relaxed text-white/80">
              {report.summary}
            </p>
          </div>
        )}

        {sentimentData && <ReportSentimentSection sentimentData={sentimentData} />}

        <ReportPatternsAndRecommendations
          patterns={patterns}
          recommendations={recommendations}
          trendingTopics={report.trending_topics}
        />

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/admin/insights/reports"
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white/80 transition-colors hover:bg-white/10"
          >
            <ArrowLeft size={16} />
            Back to Reports
          </Link>
          <button
            type="button"
            onClick={() => exportReportAsText(report)}
            className="flex items-center gap-2 rounded-lg border border-[#FFCA40]/40 bg-[#FFCA40]/15 px-4 py-2 text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/25"
          >
            <Download size={16} />
            Export Report
          </button>
        </div>
      </div>
    </div>
  );
}
