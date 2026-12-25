'use client';

import React from 'react';
import { format } from 'date-fns';
import { AdminButton, StatusChip } from '@/components/ui/admin/kit';
import type { CaseDetailResponse, ConversationMessageSummary } from '@/types/admin/cases';
import { severityTone } from './CaseOverviewCard';

export type CaseDetailTab = 'overview' | 'notes' | 'assignments' | 'triage' | 'conversation';

interface CaseDetailTabsProps {
  caseDetail: CaseDetailResponse;
  activeTab: CaseDetailTab;
  onTabChange: (tab: CaseDetailTab) => void;
  showFullConversation: boolean;
  fullConversation: ConversationMessageSummary[] | null;
  onLoadFullConversation: () => void;
}

const TABS: CaseDetailTab[] = ['overview', 'notes', 'assignments', 'triage', 'conversation'];

export function CaseDetailTabs({
  caseDetail,
  activeTab,
  onTabChange,
  showFullConversation,
  fullConversation,
  onLoadFullConversation,
}: CaseDetailTabsProps) {
  return (
    <>
      <div className="border-b border-white/10">
        <nav className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange(tab)}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'border-[#FFCA40] text-[#FFCA40]'
                  : 'border-transparent text-white/50 hover:text-white'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'notes' && ` (${caseDetail.notes.length})`}
              {tab === 'assignments' && ` (${caseDetail.assignments.length})`}
              {tab === 'triage' && ` (${caseDetail.triage_assessments.length})`}
            </button>
          ))}
        </nav>
      </div>

      <div className="space-y-4">
        {activeTab === 'notes' && (
          <div className="space-y-3">
            {caseDetail.notes.length === 0 ? (
              <p className="italic text-white/40">No notes yet</p>
            ) : (
              caseDetail.notes.map((note) => (
                <div key={note.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-white/90">{note.note}</p>
                  <p className="mt-2 text-xs text-white/50">
                    {format(new Date(note.created_at), 'MMM dd, yyyy HH:mm')}
                    {note.author_id && ` • Author ID: ${note.author_id}`}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'assignments' && (
          <div className="space-y-3">
            {caseDetail.assignments.length === 0 ? (
              <p className="italic text-white/40">No assignment history</p>
            ) : (
              caseDetail.assignments.map((assignment) => (
                <div key={assignment.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-medium text-white/90">
                    Assigned to: {assignment.assigned_to ?? 'Unassigned'}
                    {assignment.assignee_role && (
                      <span className="ml-2 text-sm text-white/50">({assignment.assignee_role})</span>
                    )}
                  </p>
                  {assignment.previous_assignee && (
                    <p className="text-sm text-white/50">Previous: {assignment.previous_assignee}</p>
                  )}
                  {assignment.reassignment_reason && (
                    <p className="mt-1 text-sm text-white/70">
                      Reason: {assignment.reassignment_reason}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-white/50">
                    {format(new Date(assignment.assigned_at), 'MMM dd, yyyy HH:mm')}
                    {assignment.assigned_by && ` • By: ${assignment.assigned_by}`}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'triage' && (
          <div className="space-y-3">
            {caseDetail.triage_assessments.length === 0 ? (
              <p className="italic text-white/40">No triage assessments</p>
            ) : (
              caseDetail.triage_assessments.map((triage) => (
                <div key={triage.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-white/50">Risk Score</p>
                      <p className="text-lg font-semibold text-white">
                        {(triage.risk_score * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-white/50">Severity</p>
                      <StatusChip
                        tone={severityTone(triage.severity_level)}
                        label={triage.severity_level}
                        className="mt-0.5"
                      />
                    </div>
                    {triage.confidence_score !== null && (
                      <div>
                        <p className="text-xs uppercase tracking-wide text-white/50">Confidence</p>
                        <p className="text-white/90">{(triage.confidence_score * 100).toFixed(1)}%</p>
                      </div>
                    )}
                  </div>
                  {triage.risk_factors && triage.risk_factors.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs uppercase tracking-wide text-white/50">
                        Risk Factors
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {triage.risk_factors.map((factor, idx) => (
                          <span
                            key={idx}
                            className="rounded-full border border-red-500/20 bg-red-500/10 px-2 py-1 text-xs text-red-400"
                          >
                            {factor}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-white/50">
                    {format(new Date(triage.created_at), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'conversation' && (
          <div className="space-y-3">
            {!caseDetail.conversation_preview || caseDetail.conversation_preview.length === 0 ? (
              <p className="italic text-white/40">No conversation linked</p>
            ) : (
              <>
                {(showFullConversation ? fullConversation : caseDetail.conversation_preview)?.map(
                  (msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-4 ${
                        msg.role === 'user'
                          ? 'border-blue-500/20 bg-blue-500/5'
                          : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/50">
                        {msg.role === 'user' ? 'User' : 'Assistant'}
                      </p>
                      <p className="text-white/90">{msg.content}</p>
                      <p className="mt-2 text-xs text-white/40">
                        {format(new Date(msg.timestamp), 'MMM dd, yyyy HH:mm:ss')}
                      </p>
                    </div>
                  ),
                )}
                {!showFullConversation && caseDetail.conversation_id && (
                  <AdminButton
                    variant="secondary"
                    onClick={onLoadFullConversation}
                    className="w-full"
                  >
                    Load Full Conversation
                  </AdminButton>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
