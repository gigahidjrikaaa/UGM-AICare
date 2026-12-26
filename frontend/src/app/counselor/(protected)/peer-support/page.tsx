'use client';

/**
 * Peer Support oversight inbox (counselor portal).
 *
 * Assigned counselors supervise peer-support pairings, inspect messages,
 * reply when intervention is needed, and escalate pairings to the broader
 * counselor pool. Uses AccessibleDialog for escalation confirmation and
 * ChatThread for messaging.
 */

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import ChatThread, { type ChatThreadMessage } from '@/components/ui/admin/ChatThread';
import { apiCall } from '@/utils/adminApi';

interface PairingItem {
  id: number;
  status: string;
  created_at: string;
  student_hashed?: string | null;
  case_id?: string | null;
  close_reason?: string | null;
}

interface BackendMessage {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
}

export default function PeerSupportInboxPage() {
  const { data: session } = useSession();
  const [pairings, setPairings] = useState<PairingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatThreadMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [isEscalateDialogOpen, setIsEscalateDialogOpen] = useState(false);
  const [isEscalating, setIsEscalating] = useState(false);

  const loadPairings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await apiCall<PairingItem[]>('/api/v1/peer/assignments');
      setPairings(rows || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load peer assignments';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPairings();
  }, [loadPairings]);

  const loadThread = useCallback(async (pairingId: number, cancelledRef?: { current: boolean }) => {
    setMessagesLoading(true);
    setThreadError(null);
    try {
      const rows = await apiCall<BackendMessage[]>(
        `/api/v1/peer/threads/pairing/${pairingId}/messages`,
      );
      if (cancelledRef?.current) return;
      setMessages(
        (rows || []).map((m) => ({
          id: m.id,
          senderId: m.sender_id,
          content: m.content,
          createdAt: m.created_at,
        })),
      );
    } catch (err) {
      if (cancelledRef?.current) return;
      const message = err instanceof Error ? err.message : 'Failed to load thread';
      setThreadError(message);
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
      setThreadError(null);
      return;
    }
    const cancelledRef = { current: false };
    setMessages([]);
    void loadThread(selectedId, cancelledRef);
    const interval = window.setInterval(() => void loadThread(selectedId, cancelledRef), 10000);
    return () => {
      cancelledRef.current = true;
      window.clearInterval(interval);
    };
  }, [selectedId, loadThread]);

  const handleSend = useCallback(
    async (content: string): Promise<ChatThreadMessage | null> => {
      if (selectedId === null) return null;
      try {
        const sent = await apiCall<BackendMessage>(
          `/api/v1/peer/threads/pairing/${selectedId}/messages`,
          { method: 'POST', body: JSON.stringify({ content }) },
        );
        return {
          id: sent.id,
          senderId: sent.sender_id,
          content: sent.content,
          createdAt: sent.created_at,
        };
      } catch {
        toast.error('Failed to send');
        return null;
      }
    },
    [selectedId],
  );

  const handleConfirmEscalate = async () => {
    if (selectedId === null || isEscalating) return;
    setIsEscalating(true);
    try {
      await apiCall(`/api/v1/peer/threads/pairing/${selectedId}/escalate`, { method: 'POST' });
      toast.success('Escalated to counselors');
      setIsEscalateDialogOpen(false);
      setSelectedId(null);
      setMessages([]);
      await loadPairings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Escalation failed');
    } finally {
      setIsEscalating(false);
    }
  };

  const active = pairings.filter((p) => p.status === 'active');
  const closed = pairings.filter((p) => p.status !== 'active');
  const selected = pairings.find((p) => p.id === selectedId) ?? null;

  const threadTitle = selected?.student_hashed || `Pairing #${selected?.id ?? ''}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Peer Support Supervision</h1>
        <p className="mt-1 text-sm text-white/60">
          Monitor assigned peer-support pairings, step into threads when needed, or escalate a case to the counselor pool.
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
            onClick={() => void loadPairings()}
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
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white/50">
              Active ({active.length})
            </h2>
            {active.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-white/50">
                No active pairings assigned yet.
              </p>
            ) : (
              active.map((pairing) => (
                <button
                  key={pairing.id}
                  type="button"
                  onClick={() => setSelectedId(pairing.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING} ${
                    selectedId === pairing.id
                      ? 'border-[#FFCA40] bg-[#FFCA40]/10'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <p className="text-sm font-mono text-white/85">
                    {pairing.student_hashed || `Pairing #${pairing.id}`}
                  </p>
                  <p className="mt-1 text-xs text-white/50">
                    Since {new Date(pairing.created_at).toLocaleDateString()}
                  </p>
                </button>
              ))
            )}
            {closed.length > 0 && (
              <>
                <h2 className="pt-3 text-sm font-semibold uppercase tracking-wider text-white/50">
                  Closed ({closed.length})
                </h2>
                {closed.slice(0, 5).map((pairing) => (
                  <button
                    key={pairing.id}
                    type="button"
                    onClick={() => setSelectedId(pairing.id)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING} ${
                      selectedId === pairing.id
                        ? 'border-[#FFCA40]/60 bg-[#FFCA40]/10'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono text-white/60">
                      {pairing.student_hashed || `#${pairing.id}`}
                    </span>
                    <span className="ml-2 text-white/40">{pairing.status}</span>
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="lg:col-span-2">
            {selected === null ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center text-sm text-white/50">
                Select a pairing to inspect or join the conversation.
              </div>
            ) : (
              <div className="flex h-[70vh] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#001A4D]">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                  <p className="text-sm font-semibold text-white">
                    {threadTitle}
                    <span className="ml-2 text-xs font-normal text-white/50">{selected.status}</span>
                  </p>
                  {selected.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => setIsEscalateDialogOpen(true)}
                      className={`rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-300 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-orange-500/20 ${FOCUS_RING}`}
                    >
                      Escalate pairing
                    </button>
                  )}
                </div>
                {threadError && (
                  <div
                    role="alert"
                    className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-100"
                  >
                    <span>{threadError}</span>
                    <button
                      type="button"
                      onClick={() => void loadThread(selected.id)}
                      disabled={messagesLoading}
                      className={`rounded border border-red-300/40 bg-red-500/20 px-2.5 py-1 text-xs font-medium hover:bg-red-500/30 disabled:opacity-50 ${FOCUS_RING}`}
                    >
                      Retry
                    </button>
                  </div>
                )}
                <div className="min-h-0 flex-1">
                  <ChatThread
                    messages={messages}
                    currentUserId={session?.user?.id}
                    onSend={handleSend}
                    composerDisabled={selected.status !== 'active'}
                    composerPlaceholder="Reply as supervising counselor…"
                    emptyTitle={messagesLoading ? 'Loading messages…' : 'No messages yet.'}
                    emptyHint="Messages between the student, peer supporter, and supervising counselor appear here."
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <AccessibleDialog
        open={isEscalateDialogOpen}
        onClose={() => {
          if (!isEscalating) setIsEscalateDialogOpen(false);
        }}
        title="Escalate this pairing?"
        description="The peer-support thread will be closed and flagged for the professional counselor pool."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsEscalateDialogOpen(false)}
              disabled={isEscalating}
              className={`rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 hover:bg-white/10 disabled:opacity-50 ${FOCUS_RING}`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmEscalate()}
              disabled={isEscalating}
              className={`rounded-lg border border-orange-400/40 bg-orange-500/20 px-4 py-2 text-sm font-semibold text-orange-200 hover:bg-orange-500/30 disabled:opacity-50 ${FOCUS_RING}`}
            >
              {isEscalating ? 'Escalating…' : 'Escalate pairing'}
            </button>
          </>
        }
      >
        <p className="text-sm text-white/75">
          Confirm escalation for <span className="font-mono text-white">{threadTitle}</span>. This closes the current peer thread.
        </p>
      </AccessibleDialog>
    </div>
  );
}
