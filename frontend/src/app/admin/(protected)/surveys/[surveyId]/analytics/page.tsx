'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { FOCUS_RING } from '@/components/ui/a11y';
import { apiCall, authenticatedFetch } from '@/utils/adminApi';

interface AnalyticsQuestion {
  question_id: number;
  question_text: string;
  question_type: string;
  counts?: Record<string, number>; // multiple-choice
  histogram?: Record<string, number>; // rating
  average?: number | null; // rating
  responses?: number; // text
}

interface AnalyticsPayload {
  survey_id: number;
  total_responses: number;
  questions: AnalyticsQuestion[];
}

export default function SurveyAnalyticsPage() {
  const params = useParams<{ surveyId: string }>();
  const router = useRouter();
  const surveyId = parseInt(params.surveyId, 10);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    if (Number.isNaN(surveyId)) {
      setError('Invalid survey ID.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await apiCall<AnalyticsPayload>(`/api/v1/admin/surveys/${surveyId}/analytics`);
      setData(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load survey analytics';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [surveyId]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const handleDownloadCsv = async () => {
    if (Number.isNaN(surveyId) || exporting) return;
    try {
      setExporting(true);
      const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await authenticatedFetch(`${apiOrigin}/api/v1/admin/surveys/${surveyId}/responses/export`);
      if (!res.ok) {
        throw new Error(`Export failed (${res.status})`);
      }
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.setAttribute('download', `survey_${surveyId}_responses.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export CSV';
      toast.error(message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Survey Analytics</h1>
        <div className="flex gap-2">
          <Button variant="outline" className="text-white" onClick={() => router.back()}>Back</Button>
          <Button
            variant="primaryGold"
            onClick={() => void handleDownloadCsv()}
            disabled={exporting || Number.isNaN(surveyId)}
          >
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>
      </div>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-100"
        >
          <span>{error}</span>
          {!Number.isNaN(surveyId) && (
            <button
              type="button"
              onClick={() => void fetchAnalytics()}
              disabled={loading}
              className={`rounded-md border border-red-300/40 bg-red-500/20 px-3 py-1 text-xs font-medium text-red-100 hover:bg-red-500/30 disabled:opacity-50 ${FOCUS_RING}`}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {loading ? (
        <div className="text-white/70">Loading…</div>
      ) : !data ? (
        <div className="text-white/70">
          {error ? 'Unable to display analytics until the error is resolved.' : 'No analytics available.'}
        </div>
      ) : (
        <div className="bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 overflow-hidden">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="text-white">Total Responses</div>
              <div className="text-2xl font-bold text-white">{data.total_responses}</div>
            </div>
            {data.questions.map((q) => (
              <div key={q.question_id} className="border-t border-white/10 pt-4">
                <div className="text-white font-semibold">{q.question_text}</div>
                <div className="text-xs text-white/70 mb-2">Type: {q.question_type}</div>
                {q.counts && (
                  <ul className="space-y-1 text-white/90 text-sm">
                    {Object.entries(q.counts).map(([opt, cnt]) => (
                      <li key={opt} className="flex items-center justify-between"><span>{opt}</span><span className="text-white/70">{cnt}</span></li>
                    ))}
                  </ul>
                )}
                {q.histogram && (
                  <div className="space-y-1 text-white/90 text-sm">
                    <div>Average: <span className="font-semibold">{q.average ?? '-'}</span></div>
                    {Object.entries(q.histogram).map(([val, cnt]) => (
                      <div key={val} className="flex items-center justify-between"><span>{val}</span><span className="text-white/70">{cnt}</span></div>
                    ))}
                  </div>
                )}
                {typeof q.responses === 'number' && (
                  <div className="text-white/90 text-sm">Responses: {q.responses}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
