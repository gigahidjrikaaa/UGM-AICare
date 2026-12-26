/**
 * CaseAssignment Component
 * Handles case assignment and reassignment
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { assignCase } from '@/services/adminCaseApi';
import { listAgentUsers } from '@/services/adminAgentApi';
import type { AgentUserSummary } from '@/types/admin/agentUsers';
import toast from 'react-hot-toast';

interface CaseAssignmentProps {
  caseId: string;
  currentAssignee: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CaseAssignment({
  caseId,
  currentAssignee,
  isOpen,
  onClose,
  onSuccess,
}: CaseAssignmentProps) {
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [customAssignee, setCustomAssignee] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [agentUsers, setAgentUsers] = useState<AgentUserSummary[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSelectedOption('');
      setCustomAssignee('');
      setReason('');
      return;
    }

    setSelectedOption(currentAssignee ?? '');
    setCustomAssignee('');
    setReason('');
    setAgentsLoading(true);

    listAgentUsers()
      .then((agents) => {
        setAgentUsers(agents);
      })
      .catch((error) => {
        console.error('Failed to load agent users:', error);
        toast.error('Unable to load counselor list. You can still enter an ID manually.');
        setAgentUsers([]);
      })
      .finally(() => setAgentsLoading(false));
  }, [isOpen, currentAssignee]);

  const availableAgentOptions = useMemo(() => {
    const ids = new Set(agentUsers.map((agent) => agent.id));
    const options = [...agentUsers];
    if (currentAssignee && !ids.has(currentAssignee)) {
      options.push({ id: currentAssignee, role: 'unknown', created_at: new Date().toISOString() });
    }
    return options;
  }, [agentUsers, currentAssignee]);

  const hasValidAssignee = (() => {
    if (selectedOption === '__unassign__') return true;
    if (selectedOption === '__custom__') return customAssignee.trim().length > 0;
    return selectedOption.trim().length > 0;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let targetAssignee: string | null;
    if (selectedOption === '__unassign__') {
      targetAssignee = null;
    } else if (selectedOption === '__custom__') {
      const trimmed = customAssignee.trim();
      if (!trimmed) {
        toast.error('Please enter an agent ID');
        return;
      }
      targetAssignee = trimmed;
    } else if (selectedOption.trim()) {
      targetAssignee = selectedOption.trim();
    } else {
      toast.error('Please choose an assignee');
      return;
    }

    setSubmitting(true);
    try {
      await assignCase(caseId, {
        assigned_to: targetAssignee,
        reason: reason.trim() || undefined,
      });
      const actionLabel = targetAssignee
        ? currentAssignee
          ? `reassigned to ${targetAssignee}`
          : `assigned to ${targetAssignee}`
        : 'unassigned';
      toast.success(`Case ${actionLabel}`);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to assign case:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to assign case');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const disableSubmit = submitting || !hasValidAssignee;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#06183D] border border-white/15 rounded-2xl shadow-2xl max-w-md w-full text-white">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10">
          <h3 className="text-xl font-bold text-white">
            {currentAssignee ? 'Reassign Case' : 'Assign Case'}
          </h3>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {currentAssignee && (
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Current Assignee
              </label>
              <div className="px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white">
                {currentAssignee}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="case-assignee" className="block text-sm font-medium text-white/80 mb-2">
              Assign To <span className="text-red-400">*</span>
            </label>
            {agentsLoading && (
              <p className="text-xs text-white/50 mb-2">Loading counselors...</p>
            )}
            <select
              id="case-assignee"
              value={selectedOption}
              onChange={(e) => setSelectedOption(e.target.value)}
              className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              required
            >
              <option value="" className="bg-[#06183D] text-white">Select counselor...</option>
              {availableAgentOptions.map((agent) => (
                <option key={agent.id} value={agent.id} className="bg-[#06183D] text-white">
                  {agent.id} ({agent.role})
                </option>
              ))}
              <option value="__custom__" className="bg-[#06183D] text-white">Enter custom ID...</option>
              {currentAssignee && <option value="__unassign__" className="bg-[#06183D] text-white">Unassign case</option>}
            </select>
          </div>

          {selectedOption === '__custom__' && (
            <div>
              <label htmlFor="case-custom-assignee" className="block text-sm font-medium text-white/80 mb-2">
                Counselor ID/Username
              </label>
              <input
                id="case-custom-assignee"
                type="text"
                value={customAssignee}
                onChange={(e) => setCustomAssignee(e.target.value)}
                placeholder="Enter counselor ID or username"
                className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
                required
              />
            </div>
          )}

          {currentAssignee && (
            <div>
              <label htmlFor="case-reassign-reason" className="block text-sm font-medium text-white/80 mb-2">
                Reason for Reassignment {currentAssignee && <span className="text-red-400">*</span>}
              </label>
              <textarea
                id="case-reassign-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why the case is being reassigned..."
                rows={3}
                className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
                required={!!currentAssignee}
              />
            </div>
          )}

          {!currentAssignee && (
            <div>
              <label htmlFor="case-assign-note" className="block text-sm font-medium text-white/80 mb-2">
                Assignment Note (optional)
              </label>
              <textarea
                id="case-assign-note"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Add any notes about this assignment..."
                rows={2}
                className="w-full px-3 py-2 border border-white/15 rounded-xl bg-[#001D58] text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              />
            </div>
          )}

          {/* Info Box */}
          <div className="bg-[#FFCA40]/10 border border-[#FFCA40]/25 p-3 rounded-xl">
            <p className="text-xs text-[#FFE08C]">
              <strong>Note:</strong> Assignment history is tracked for audit purposes.
              {currentAssignee && ' Previous assignee will be recorded.'}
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
              disabled={disableSubmit}
              className="flex-1 px-4 py-2 bg-[#FFCA40] text-[#001D58] font-semibold rounded-xl hover:bg-[#FFCA40]/90 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
            >
              {submitting ? 'Processing...' : currentAssignee ? 'Reassign' : 'Assign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
