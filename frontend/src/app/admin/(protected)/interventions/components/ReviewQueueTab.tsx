'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiRefreshCw } from 'react-icons/fi';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import NoteInputDialog from '@/components/ui/NoteInputDialog';
import { apiCall } from '@/utils/adminApi';
import type { InterventionExecution } from './interventionTypes';

const ExecutionRow = memo(function ExecutionRow({
  execution,
  isActioning,
  onApprove,
  onReject,
  onSend,
}: {
  execution: InterventionExecution;
  isActioning: boolean;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onSend: (id: number) => void;
}) {
  return (
    <div className="p-4 transition-colors hover:bg-white/5">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="truncate font-semibold text-white">
            {execution.campaign_title || 'Campaign'}
            <span className="font-normal text-white/40"> #{execution.id}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
            <span>User: {execution.user_name || `#${execution.user_id}`}</span>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <span>{execution.user_email || 'No email'}</span>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <span>Scheduled: {new Date(execution.scheduled_at).toLocaleString()}</span>
          </div>
          {execution.notes && (
            <div className="mt-2 text-sm text-white/70">
              <span className="text-white/40">Notes: </span>
              {execution.notes}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 self-start lg:self-center">
          <span className="rounded border border-yellow-500/30 bg-yellow-500/20 px-2 py-1 text-xs text-yellow-300">
            {execution.status}
          </span>
          <button
            type="button"
            onClick={() => onApprove(execution.id)}
            disabled={isActioning || execution.status !== 'pending_review'}
            className="rounded-md border border-[#FFCA40]/30 bg-[#FFCA40]/20 px-3 py-2 text-sm font-medium text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/30 disabled:cursor-not-allowed disabled:opacity-50"
            title="Approve (required before send)"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => onReject(execution.id)}
            disabled={isActioning || execution.status !== 'pending_review'}
            className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            title="Reject"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => onSend(execution.id)}
            disabled={isActioning || execution.status !== 'approved'}
            className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            title="Send (requires approval)"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
});

interface ReviewQueueTabProps {
  executions: InterventionExecution[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function ReviewQueueTab({
  executions,
  loading,
  onRefresh,
}: ReviewQueueTabProps) {
  const [executionActioning, setExecutionActioning] = useState<number | null>(null);
  const [approveTargetId, setApproveTargetId] = useState<number | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);
  const [sendTargetId, setSendTargetId] = useState<number | null>(null);
  const [approveNote, setApproveNote] = useState('');

  const handleConfirmApprove = async () => {
    if (approveTargetId === null) return;
    const id = approveTargetId;
    setApproveTargetId(null);
    setExecutionActioning(id);
    try {
      const params = new URLSearchParams();
      if (approveNote.trim()) params.set('note', approveNote.trim());
      await apiCall(
        `/api/v1/admin/interventions/executions/${id}/approve${
          params.toString() ? `?${params.toString()}` : ''
        }`,
        { method: 'POST' },
      );
      toast.success('Execution approved');
      await onRefresh();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to approve execution');
    } finally {
      setExecutionActioning(null);
      setApproveNote('');
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (rejectTargetId === null || !reason.trim()) return;
    const id = rejectTargetId;
    setRejectTargetId(null);
    setExecutionActioning(id);
    try {
      const params = new URLSearchParams({ reason: reason.trim() });
      await apiCall(
        `/api/v1/admin/interventions/executions/${id}/reject?${params.toString()}`,
        { method: 'POST' },
      );
      toast.success('Execution rejected');
      await onRefresh();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to reject execution');
    } finally {
      setExecutionActioning(null);
    }
  };

  const handleConfirmSend = async () => {
    if (sendTargetId === null) return;
    const id = sendTargetId;
    setSendTargetId(null);
    setExecutionActioning(id);
    try {
      await apiCall(`/api/v1/admin/interventions/executions/${id}/send`, {
        method: 'POST',
      });
      toast.success('Execution sent');
      await onRefresh();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to send execution');
    } finally {
      setExecutionActioning(null);
    }
  };

  const handleApproveRow = useCallback((id: number) => {
    setApproveNote('');
    setApproveTargetId(id);
  }, []);

  const handleCancelApprove = useCallback(() => setApproveTargetId(null), []);
  const handleCancelReject = useCallback(() => setRejectTargetId(null), []);
  const handleCancelSend = useCallback(() => setSendTargetId(null), []);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm duration-500">
      <div className="flex items-center justify-between border-b border-white/10 p-4">
        <div>
          <div className="font-semibold text-white">Review Queue</div>
          <div className="text-sm text-white/60">
            Approve first, then send. Rejected items will not be sent.
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <FiRefreshCw className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-white/60">Loading review queue...</div>
      ) : executions.length === 0 ? (
        <div className="p-8 text-center text-white/60">No pending executions.</div>
      ) : (
        <div className="divide-y divide-white/10">
          {executions.map((ex) => (
            <ExecutionRow
              key={ex.id}
              execution={ex}
              isActioning={executionActioning === ex.id}
              onApprove={handleApproveRow}
              onReject={setRejectTargetId}
              onSend={setSendTargetId}
            />
          ))}
        </div>
      )}

      <NoteInputDialog
        isOpen={rejectTargetId !== null}
        title="Reject Execution"
        message="Provide a reason for rejecting this intervention execution."
        inputLabel="Rejection Reason"
        inputPlaceholder="Enter rejection reason..."
        confirmLabel="Reject"
        cancelLabel="Cancel"
        onConfirm={(reason) => void handleConfirmReject(reason)}
        onCancel={handleCancelReject}
      />

      <ConfirmDialog
        isOpen={sendTargetId !== null}
        title="Send Intervention Message"
        message="Send this message to the student now?"
        confirmLabel="Send Now"
        variant="warning"
        onConfirm={() => void handleConfirmSend()}
        onCancel={handleCancelSend}
      />

      <ApproveExecutionDialog
        isOpen={approveTargetId !== null}
        note={approveNote}
        onNoteChange={setApproveNote}
        onConfirm={() => void handleConfirmApprove()}
        onCancel={handleCancelApprove}
      />
    </div>
  );
}

function ApproveExecutionDialog({
  isOpen,
  note,
  onNoteChange,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => {
      clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancelRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-[#000c24]/80 backdrop-blur-sm transition-opacity"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
        <div
          className="pointer-events-auto w-full max-w-md rounded-xl border border-white/10 bg-[#00153A] shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-dialog-title"
        >
          <div className="p-6">
            <h3 id="approve-dialog-title" className="text-lg font-medium text-white">
              Approve Execution
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              Approve this execution so it is queued and eligible to send?
            </p>

            <div className="mt-4">
              <label
                htmlFor="approve-note-input"
                className="mb-2 block text-sm font-medium text-white"
              >
                Approval Note (Optional)
              </label>
              <input
                ref={inputRef}
                id="approve-note-input"
                type="text"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onConfirm();
                  }
                }}
                placeholder="Add an optional note..."
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white placeholder:text-white/60 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40]/50 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              />
            </div>

            <div className="mt-8 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/20"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="rounded-lg border border-blue-500/30 bg-blue-500/20 px-4 py-2 text-sm font-medium text-blue-300 transition-colors hover:bg-blue-500/30 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 focus:ring-offset-[#00153A]"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
