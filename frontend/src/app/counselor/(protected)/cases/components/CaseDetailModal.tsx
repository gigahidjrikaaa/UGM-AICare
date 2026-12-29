'use client';

import { FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import {
  formatCaseDate,
  isCaseClosable,
  isCaseReceivable,
  isCaseResolvable,
} from '../constants';
import type {
  Case,
  CaseAssessmentsResponse,
  CaseLatestAttestationResponse,
} from '../types';

const MINERAL_SEVERITY: Record<Case['severity'], string> = {
  critical: 'bg-[#E88D72]/15 text-[#F7C6B6] border-[#E88D72]/40',
  high: 'bg-[#E88D72]/12 text-[#E88D72] border-[#E88D72]/30',
  med: 'bg-[#FFCA40]/12 text-[#FFCA40] border-[#FFCA40]/30',
  low: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28',
};

interface CaseDetailModalProps {
  open?: boolean;
  selectedCase: Case;
  assessments: CaseAssessmentsResponse | null | undefined;
  isLoadingAssessments: boolean;
  latestAttestation: CaseLatestAttestationResponse | null | undefined;
  isLoadingLatestAttestation: boolean;
  lastAttestationMessage: string | null;
  actingCaseId: string | null;
  rejectNote: string;
  onRejectNoteChange: (value: string) => void;
  decisionMode: 'resolve' | 'close';
  onDecisionModeChange: (mode: 'resolve' | 'close') => void;
  onClose: () => void;
  onAcceptCase: () => void;
  onResolveCase: () => void;
  onCloseCase: () => void;
}

export default function CaseDetailModal({
  open = true,
  selectedCase,
  assessments,
  isLoadingAssessments,
  latestAttestation,
  isLoadingLatestAttestation,
  lastAttestationMessage,
  actingCaseId,
  rejectNote,
  onRejectNoteChange,
  decisionMode,
  onDecisionModeChange,
  onClose,
  onAcceptCase,
  onResolveCase,
  onCloseCase,
}: CaseDetailModalProps) {
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      title="Case Details"
      description={`Case #${selectedCase.id.substring(0, 8)} · ${selectedCase.status.replace('_', ' ')}`}
      closeLabel="Close case details"
      size="5xl"
      panelClassName="bg-[#04112E] border-white/10"
      bodyClassName="space-y-4 p-5"
    >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#021029]/70 p-3.5">
              <div className="text-xs text-slate-400">Severity</div>
              <div className="mt-1">
                <span
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${MINERAL_SEVERITY[selectedCase.severity]}`}
                >
                  {selectedCase.severity}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-[#021029]/70 p-3.5">
              <div className="text-xs text-slate-400">Patient Hash</div>
              <div className="mt-1 text-xs font-mono text-slate-200">{selectedCase.user_hash}</div>
            </div>
            <div className="rounded-xl bg-[#021029]/70 p-3.5">
              <div className="text-xs text-slate-400">Updated</div>
              <div className="mt-1 text-sm tabular-nums text-slate-200">
                {formatCaseDate(selectedCase.updated_at)}
              </div>
            </div>
          </div>

          <div className="bg-[#021029]/70 rounded-xl p-4">
            <div className="text-xs text-slate-400 mb-1.5">Case summary (redacted)</div>
            <div className="text-sm text-[#EFE6D5] leading-relaxed whitespace-pre-wrap">
              {selectedCase.summary_redacted || 'No summary available.'}
            </div>
          </div>

          {isLoadingAssessments ? (
            <div className="text-sm text-slate-400 flex items-center gap-2">
              <div className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white/15 border-t-[#FFCA40] motion-reduce:animate-none" />
              Loading risk assessment…
            </div>
          ) : assessments ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#021029]/70 rounded-xl p-4">
                <div className="text-xs text-slate-400 mb-2">Screening profile (aggregated)</div>
                {assessments.screening_profile ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-300">Overall risk</span>
                      <span className="text-sm font-semibold text-[#F8FAFC]">
                        {assessments.screening_profile.overall_risk}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-300">Requires attention</span>
                      <span className="text-sm text-[#F8FAFC]">
                        {assessments.screening_profile.requires_attention ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="text-sm text-slate-300">
                      <div className="text-xs text-slate-400">Primary concerns</div>
                      <div className="text-slate-200">
                        {(assessments.screening_profile.primary_concerns || [])
                          .slice(0, 6)
                          .join(', ') || '—'}
                      </div>
                    </div>
                    <div className="text-sm text-slate-300">
                      <div className="text-xs text-slate-400">Protective factors</div>
                      <div className="text-slate-200">
                        {(assessments.screening_profile.protective_factors || [])
                          .slice(0, 6)
                          .join(', ') || '—'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-400">No screening profile found.</div>
                )}
              </div>

              <div className="bg-[#021029]/70 rounded-xl p-4">
                <div className="text-xs text-slate-400 mb-2">Recent triage assessments (STA)</div>
                {(assessments.triage_assessments || []).length === 0 ? (
                  <div className="text-sm text-slate-400">No triage assessments available.</div>
                ) : (
                  <div className="space-y-3">
                    {assessments.triage_assessments.slice(0, 3).map((triage) => (
                      <div
                        key={triage.id}
                        className="bg-[#04112E]/90 border border-white/10 rounded-xl p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm text-[#F8FAFC] font-semibold">
                            {triage.severity_level} (score {triage.risk_score.toFixed(2)})
                          </div>
                          <div className="text-xs tabular-nums text-slate-400">
                            {triage.created_at ? formatCaseDate(triage.created_at) : ''}
                          </div>
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          intent: {triage.intent || '—'} | next: {triage.next_step || '—'} | action:{' '}
                          {triage.recommended_action || '—'}
                        </div>
                        <div className="text-xs text-slate-400 mt-2">
                          factors: {(triage.risk_factors || []).slice(0, 4).join(' | ') || '—'}
                        </div>
                        {triage.diagnostic_notes_redacted && (
                          <div className="text-xs text-slate-400 mt-2">
                            notes:{' '}
                            <span className="text-slate-200">{triage.diagnostic_notes_redacted}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div role="alert" className="text-sm text-[#F7C6B6]">Failed to load risk assessment details.</div>
          )}

          {lastAttestationMessage && (
            <div role="status" className="rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 p-3 text-sm text-[#B8E6D6]">
              {lastAttestationMessage}
            </div>
          )}

          <div className="rounded-xl bg-[#021029]/70 p-4">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Latest Linked Attestation</h3>
            {isLoadingLatestAttestation ? (
              <p className="mt-2 text-xs text-slate-400">Loading attestation details...</p>
            ) : !latestAttestation?.found ? (
              <p className="mt-2 text-xs text-slate-400">No linked attestation yet for this case.</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
                <div className="rounded-xl border border-white/10 bg-[#04112E]/90 p-3">
                  <p>
                    Record ID: <span className="text-[#F8FAFC]">{latestAttestation.record_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Status: <span className="text-[#F8FAFC]">{latestAttestation.status ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Schema: <span className="text-[#F8FAFC]">{latestAttestation.schema ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Type:{' '}
                    <span className="text-[#F8FAFC]">{latestAttestation.attestation_type ?? '-'}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#04112E]/90 p-3">
                  <p>
                    Decision: <span className="text-[#F8FAFC]">{latestAttestation.decision ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Autopilot Action:{' '}
                    <span className="text-[#F8FAFC]">{latestAttestation.autopilot_action_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Chain ID: <span className="text-[#F8FAFC]">{latestAttestation.chain_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Tx Hash:{' '}
                    <span className="text-[#F8FAFC] break-all">{latestAttestation.tx_hash ?? '-'}</span>
                  </p>
                </div>
                {latestAttestation.feedback_redacted && (
                  <div className="md:col-span-2 rounded-xl border border-white/10 bg-[#04112E]/90 p-3">
                    <p className="text-slate-400">Feedback (redacted)</p>
                    <p className="mt-1 text-slate-200 whitespace-pre-wrap">
                      {latestAttestation.feedback_redacted}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedCase.status === 'resolved' && (
            <div className="rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 p-4">
              <h3 className="text-sm font-semibold text-[#6EC4A7]">Resolution</h3>
              <p className="mt-1 text-xs text-[#B8E6D6]/80">
                {selectedCase.resolved_at
                  ? `Resolved ${formatCaseDate(selectedCase.resolved_at)}`
                  : 'Resolved'}
              </p>
              <p className="mt-2 text-sm text-[#EFE6D5] whitespace-pre-wrap">
                {selectedCase.resolution_notes || 'No resolution notes recorded.'}
              </p>
            </div>
          )}

          {isCaseClosable(selectedCase) && (
            <div className="rounded-xl bg-[#021029]/70 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Decision</h3>
              {isCaseReceivable(selectedCase) ? (
                <p className="text-xs text-slate-400">
                  Accept receives this case into active handling. Close requires justification and ends counselor ownership.
                </p>
              ) : isCaseResolvable(selectedCase) ? (
                <p className="text-xs text-slate-400">
                  Mark this case resolved once the concern is addressed — resolution notes become part of the case record. Closing without resolving is an emergency exit and ends ownership.
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Closing formally archives this resolved case.
                </p>
              )}

              {!isCaseReceivable(selectedCase) && (
                <div className="flex gap-2">
                  {isCaseResolvable(selectedCase) && (
                    <button
                      type="button"
                      onClick={() => onDecisionModeChange('resolve')}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING} ${
                        decisionMode === 'resolve'
                          ? 'bg-[#6EC4A7]/15 text-[#6EC4A7] border border-[#6EC4A7]/35'
                          : 'bg-[#071A42]/70 text-slate-300 border border-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
                      }`}
                    >
                      Resolve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDecisionModeChange('close')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING} ${
                      decisionMode === 'close'
                        ? 'bg-[#E88D72]/15 text-[#F7C6B6] border border-[#E88D72]/35'
                        : 'bg-[#071A42]/70 text-slate-300 border border-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
                    }`}
                  >
                    Close
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="case-decision-note"
                  className="block text-xs font-medium text-slate-300"
                >
                  {decisionMode === 'resolve' || selectedCase.status === 'resolved'
                    ? 'Resolution notes'
                    : 'Closure / rejection note'}
                </label>
                <textarea
                  id="case-decision-note"
                  value={rejectNote}
                  onChange={(event) => onRejectNoteChange(event.target.value)}
                  rows={3}
                  placeholder={
                    decisionMode === 'resolve' || selectedCase.status === 'resolved'
                      ? 'Resolution notes (recommended): what was the outcome?'
                      : 'Required if rejecting this case'
                  }
                  className={`w-full rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-white/40 outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25 ${FOCUS_RING}`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {isCaseReceivable(selectedCase) && (
                  <button
                    type="button"
                    onClick={onAcceptCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-xl bg-[#6EC4A7]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/25 px-3.5 py-2 text-sm font-medium text-[#6EC4A7] border border-[#6EC4A7]/35 transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                  >
                    <FiCheckCircle className="h-4 w-4" aria-hidden="true" /> Accept Case
                  </button>
                )}
                {isCaseResolvable(selectedCase) && decisionMode === 'resolve' && (
                  <button
                    type="button"
                    onClick={onResolveCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-xl bg-[#6EC4A7]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/25 px-3.5 py-2 text-sm font-semibold text-[#6EC4A7] border border-[#6EC4A7]/35 transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                  >
                    <FiCheckCircle className="h-4 w-4" aria-hidden="true" /> Mark Resolved
                  </button>
                )}
                {(decisionMode === 'close' || selectedCase.status === 'resolved') && (
                  <button
                    type="button"
                    onClick={onCloseCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-xl bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/25 px-3.5 py-2 text-sm font-medium text-[#F7C6B6] border border-[#E88D72]/35 transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                  >
                    <FiXCircle className="h-4 w-4" aria-hidden="true" /> Close Case
                  </button>
                )}
              </div>
            </div>
          )}
    </AccessibleDialog>
  );
}
