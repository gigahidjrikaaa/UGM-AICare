'use client';

/**
 * Supervision (counselor portal) — read-only oversight of the peer-support
 * pairings this counselor supervises. Transcripts load per pairing; cases
 * link into the counselor case list.
 */

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FOCUS_RING } from '@/components/ui/a11y';
import { apiCall } from '@/utils/adminApi';

interface SupervisedPairing {
  id: number;
  status: string;
  created_at: string;
  student_hashed?: string | null;
  case_id?: string | null;
  close_reason?: string | null;
}

interface ThreadMessage {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
}

export default function SupervisionPage() {
  const [pairings, setPairings] = useState<SupervisedPairing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await apiCall<SupervisedPairing[]>('/api/v1/peer/supervision');
      setPairings(rows || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load supervised pairings';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const fetchTranscript = useCallback(async (pairingId: number, cancelledRef?: { current: boolean }) => {
    setMessagesLoading(true);
    setMessagesError(null);
    try {
      const rows = await apiCall<ThreadMessage[]>(
        `/api/v1/peer/threads/pairing/${pairingId}/messages`,
      );
      if (cancelledRef?.current) return;
      setMessages(rows || []);
    } catch (err) {
      if (cancelledRef?.current) return;
      const message = err instanceof Error ? err.message : 'Failed to load transcript';
      setMessagesError(message);
      toast.error(message);
    } finally {
      if (!cancelledRef?.current) {
        setMessagesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedId === null) {
      setMessages([]);
      setMessagesError(null);
      return;
    }
    const cancelledRef = { current: false };
    setMessages([]);
    void fetchTranscript(selectedId, cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
  }, [selectedId, fetchTranscript]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Supervision</h1>
        <p className="mt-1 text-sm text-white/60">
          Read-only oversight of the peer-support pairings you supervise.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-100"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={`rounded-lg border border-red-300/40 bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-100 hover:bg-red-500/30 disabled:opacity-50 ${FOCUS_RING}`}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-[#FFCA40]" />
        </div>
      ) : pairings.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center text-sm text-white/50">
          {error
            ? 'Unable to display supervised pairings until the error is resolved.'
            : 'No supervised pairings yet. Pairings appear here when peer supporters are assigned to students.'}
        </div>
      ) : (
        <div className="space-y-4">
          {pairings.map((pairing) => {
            const isExpanded = selectedId === pairing.id;
            return (
              <div key={pairing.id} className="rounded-2xl border border-white/10 bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setSelectedId(isExpanded ? null : pairing.id)}
                    className={`flex flex-1 flex-wrap items-center justify-between gap-3 rounded-lg text-left ${FOCUS_RING}`}
                  >
                    <div>
                      <p className="text-sm font-mono text-white/85">
                        {pairing.student_hashed || `Pairing #${pairing.id}`}
                      </p>
                      <p className="mt-1 text-xs text-white/50">
                        Started {new Date(pairing.created_at).toLocaleDateString()} ·{' '}
                        {pairing.status}
                      </p>
                    </div>
                    <span className="text-xs text-white/40">
                      {isExpanded ? 'Hide transcript' : 'Show transcript'}
                    </span>
                  </button>
                  {pairing.case_id && (
                    <Link
                      href={`/counselor/cases?highlight=${encodeURIComponent(pairing.case_id)}`}
                      className={`rounded text-xs text-[#FFCA40] underline-offset-2 hover:underline ${FOCUS_RING}`}
                    >
                      Linked case
                    </Link>
                  )}
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-white/10 p-5">
                    {messagesError ? (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-100"
                      >
                        <span>{messagesError}</span>
                        <button
                          type="button"
                          onClick={() => void fetchTranscript(pairing.id)}
                          disabled={messagesLoading}
                          className={`rounded border border-red-300/40 bg-red-500/20 px-2.5 py-1 text-xs font-medium hover:bg-red-500/30 disabled:opacity-50 ${FOCUS_RING}`}
                        >
                          Retry
                        </button>
                      </div>
                    ) : messagesLoading ? (
                      <p className="text-sm text-white/50">Loading transcript…</p>
                    ) : messages.length === 0 ? (
                      <p className="text-sm text-white/40">No messages in this thread.</p>
                    ) : (
                      messages.map((message) => (
                        <div
                          key={message.id}
                          className="rounded-xl border border-white/10 bg-black/20 p-3"
                        >
                          <p className="whitespace-pre-wrap text-sm text-white/85">
                            {message.content}
                          </p>
                          <p className="mt-1 text-[10px] text-white/40">
                            {new Date(message.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
