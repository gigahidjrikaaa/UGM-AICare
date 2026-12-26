/**
 * CaseStatusWorkflow Component
 * Handles case status updates with validation
 */

'use client';

import { useState } from 'react';
import { updateCaseStatus } from '@/services/adminCaseApi';
import type { CaseStatus } from '@/types/admin/cases';
import toast from 'react-hot-toast';

interface CaseStatusWorkflowProps {
  caseId: string;
  currentStatus: CaseStatus;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CaseStatusWorkflow({
  caseId,
  currentStatus,
  isOpen,
  onClose,
  onSuccess,
}: CaseStatusWorkflowProps) {
  const [newStatus, setNewStatus] = useState<CaseStatus>(currentStatus);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getAvailableStatuses = (): CaseStatus[] => {
    const transitions: Record<CaseStatus, CaseStatus[]> = {
      new: ['in_progress', 'waiting', 'closed'],
      in_progress: ['waiting', 'resolved', 'closed'],
      waiting: ['in_progress', 'resolved', 'closed'],
      resolved: ['closed'],
      closed: [],
    };
    return transitions[currentStatus] || [];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newStatus === currentStatus) {
      toast.error('Please select a different status');
      return;
    }

    setSubmitting(true);
    try {
      await updateCaseStatus(caseId, {
        status: newStatus,
        note: note.trim() || undefined,
      });
      toast.success(`Case status updated to ${newStatus.replace('_', ' ')}`);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update case status:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const availableStatuses = getAvailableStatuses();

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#06183D] border border-white/15 rounded-2xl shadow-2xl max-w-md w-full text-white">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10">
          <h3 className="text-xl font-bold text-white">
            Update Case Status
          </h3>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/80 mb-2">
              Current Status
            </label>
            <div className="px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white capitalize">
              {currentStatus.replace('_', ' ')}
            </div>
          </div>

          <div>
            <label htmlFor="case-new-status" className="block text-sm font-medium text-white/80 mb-2">
              New Status <span className="text-red-400">*</span>
            </label>
            {availableStatuses.length === 0 ? (
              <p className="text-sm text-white/50 italic">
                No status transitions available. Case is already closed.
              </p>
            ) : (
              <select
                id="case-new-status"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as CaseStatus)}
                className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
                required
                aria-label="Select new case status"
              >
                <option value="" className="bg-[#06183D] text-white">Select new status...</option>
                {availableStatuses.map((status) => (
                  <option key={status} value={status} className="bg-[#06183D] text-white">
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label htmlFor="case-status-note" className="block text-sm font-medium text-white/80 mb-2">
              Note (optional)
            </label>
            <textarea
              id="case-status-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note explaining the status change..."
              rows={3}
              className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
            />
          </div>

          {/* Workflow Help */}
          <div className="bg-[#75BFFF]/10 border border-[#75BFFF]/25 p-3 rounded-xl">
            <p className="text-xs text-[#BFE2FF]">
              <strong>Workflow:</strong> new → in_progress → resolved → closed
              <br />
              <span className="text-white/70">Emergency closure available from any status</span>
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 px-4 py-2 border border-white/15 bg-white/5 text-white rounded-xl hover:bg-white/10 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || availableStatuses.length === 0 || newStatus === currentStatus}
              className="flex-1 px-4 py-2 bg-[#FFCA40] text-[#001D58] font-semibold rounded-xl hover:bg-[#FFCA40]/90 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
