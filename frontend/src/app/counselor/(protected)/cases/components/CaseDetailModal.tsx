'use client';

import { FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import {
  formatCaseDate,
  isCaseClosable,
  isCaseReceivable,
  isCaseResolvable,
  severityColors,
} from '../constants';
import type {
  Case,
  CaseAssessmentsResponse,
  CaseLatestAttestationResponse,
} from '../types';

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
      panelClassName="bg-[#001A4D] border-white/15"
      bodyClassName="space-y-4 p-5"
    >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="text-xs text-white/50">Severity</div>
              <div className="mt-1">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium border ${severityColors[selectedCase.severity]}`}
                >
                  {selectedCase.severity}
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="text-xs text-white/50">Patient Hash</div>
              <div className="mt-1 text-xs font-mono text-white/80">{selectedCase.user_hash}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="text-xs text-white/50">Updated</div>
              <div className="mt-1 text-sm text-white/80">
                {formatCaseDate(selectedCase.updated_at)}
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="text-xs text-white/60 mb-2">Case summary (redacted)</div>
            <div className="text-sm text-white/80 whitespace-pre-wrap">
              {selectedCase.summary_redacted || 'No summary available.'}
            </div>
          </div>

          {isLoadingAssessments ? (
            <div className="text-sm text-white/60 flex items-center gap-2">
              <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-[#FFCA40]"></div>
              Loading risk assessment…
            </div>
          ) : assessments ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="text-xs text-white/60 mb-2">Screening profile (aggregated)</div>
                {assessments.screening_profile ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-white/70">Overall risk</span>
                      <span className="text-sm font-semibold text-white">
                        {assessments.screening_profile.overall_risk}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-white/70">Requires attention</span>
                      <span className="text-sm text-white">
                        {assessments.screening_profile.requires_attention ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="text-sm text-white/70">
                      <div className="text-xs text-white/50">Primary concerns</div>
                      <div className="text-white/80">
                        {(assessments.screening_profile.primary_concerns || [])
                          .slice(0, 6)
                          .join(', ') || '—'}
                      </div>
                    </div>
                    <div className="text-sm text-white/70">
                      <div className="text-xs text-white/50">Protective factors</div>
                      <div className="text-white/80">
                        {(assessments.screening_profile.protective_factors || [])
                          .slice(0, 6)
                          .join(', ') || '—'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-white/60">No screening profile found.</div>
                )}
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="text-xs text-white/60 mb-2">Recent triage assessments (STA)</div>
                {(assessments.triage_assessments || []).length === 0 ? (
                  <div className="text-sm text-white/60">No triage assessments available.</div>
                ) : (
                  <div className="space-y-3">
                    {assessments.triage_assessments.slice(0, 3).map((triage) => (
                      <div
                        key={triage.id}
                        className="bg-black/20 border border-white/10 rounded-lg p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm text-white font-semibold">
                            {triage.severity_level} (score {triage.risk_score.toFixed(2)})
                          </div>
                          <div className="text-xs text-white/50">
                            {triage.created_at ? formatCaseDate(triage.created_at) : ''}
                          </div>
                        </div>
                        <div className="text-xs text-white/60 mt-1">
                          intent: {triage.intent || '—'} | next: {triage.next_step || '—'} | action:{' '}
                          {triage.recommended_action || '—'}
                        </div>
                        <div className="text-xs text-white/60 mt-2">
                          factors: {(triage.risk_factors || []).slice(0, 4).join(' | ') || '—'}
                        </div>
                        {triage.diagnostic_notes_redacted && (
                          <div className="text-xs text-white/60 mt-2">
                            notes:{' '}
                            <span className="text-white/80">{triage.diagnostic_notes_redacted}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-sm text-red-300">Failed to load risk assessment details.</div>
          )}

          {lastAttestationMessage && (
            <div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              {lastAttestationMessage}
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-sm font-semibold text-white">Latest Linked Attestation</h3>
            {isLoadingLatestAttestation ? (
              <p className="mt-2 text-xs text-white/60">Loading attestation details...</p>
            ) : !latestAttestation?.found ? (
              <p className="mt-2 text-xs text-white/60">No linked attestation yet for this case.</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-white/80">
                <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                  <p>
                    Record ID: <span className="text-white">{latestAttestation.record_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Status: <span className="text-white">{latestAttestation.status ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Schema: <span className="text-white">{latestAttestation.schema ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Type:{' '}
                    <span className="text-white">{latestAttestation.attestation_type ?? '-'}</span>
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                  <p>
                    Decision: <span className="text-white">{latestAttestation.decision ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Autopilot Action:{' '}
                    <span className="text-white">{latestAttestation.autopilot_action_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Chain ID: <span className="text-white">{latestAttestation.chain_id ?? '-'}</span>
                  </p>
                  <p className="mt-1">
                    Tx Hash:{' '}
                    <span className="text-white break-all">{latestAttestation.tx_hash ?? '-'}</span>
                  </p>
                </div>
                {latestAttestation.feedback_redacted && (
                  <div className="md:col-span-2 rounded-lg border border-white/10 bg-black/20 p-3">
                    <p className="text-white/60">Feedback (redacted)</p>
                    <p className="mt-1 text-white/80 whitespace-pre-wrap">
                      {latestAttestation.feedback_redacted}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedCase.status === 'resolved' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <h3 className="text-sm font-semibold text-emerald-200">Resolution</h3>
              <p className="mt-1 text-xs text-emerald-100/70">
                {selectedCase.resolved_at
                  ? `Resolved ${formatCaseDate(selectedCase.resolved_at)}`
                  : 'Resolved'}
              </p>
              <p className="mt-2 text-sm text-emerald-50/90 whitespace-pre-wrap">
                {selectedCase.resolution_notes || 'No resolution notes recorded.'}
              </p>
            </div>
          )}

          {isCaseClosable(selectedCase) && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white">Decision</h3>
              {isCaseReceivable(selectedCase) ? (
                <p className="text-xs text-white/60">
                  Accept receives this case into active handling. Close requires justification and ends counselor ownership.
                </p>
              ) : isCaseResolvable(selectedCase) ? (
                <p className="text-xs text-white/60">
                  Mark this case resolved once the concern is addressed — resolution notes become part of the case record. Closing without resolving is an emergency exit and ends ownership.
                </p>
              ) : (
                <p className="text-xs text-white/60">
                  Closing formally archives this resolved case.
                </p>
              )}

              {!isCaseReceivable(selectedCase) && (
                <div className="flex gap-2">
                  {isCaseResolvable(selectedCase) && (
                    <button
                      type="button"
                      onClick={() => onDecisionModeChange('resolve')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        decisionMode === 'resolve'
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                          : 'bg-white/5 text-white/60 border border-white/10 hover:text-white'
                      }`}
                    >
                      Resolve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDecisionModeChange('close')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      decisionMode === 'close'
                        ? 'bg-red-500/25 text-red-200 border border-red-400/40'
                        : 'bg-white/5 text-white/60 border border-white/10 hover:text-white'
                    }`}
                  >
                    Close
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="case-decision-note"
                  className="block text-xs font-medium text-white/75"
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
                  className={`w-full rounded-lg border border-white/20 bg-[#001D58] px-3 py-2 text-sm text-white ${FOCUS_RING}`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {isCaseReceivable(selectedCase) && (
                  <button
                    type="button"
                    onClick={onAcceptCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-lg bg-emerald-500/20 px-3 py-2 text-sm text-emerald-300 border border-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                  >
                    <FiCheckCircle className="h-4 w-4" aria-hidden="true" /> Accept Case
                  </button>
                )}
                {isCaseResolvable(selectedCase) && decisionMode === 'resolve' && (
                  <button
                    type="button"
                    onClick={onResolveCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-lg bg-emerald-500/25 px-3 py-2 text-sm font-semibold text-emerald-200 border border-emerald-400/40 disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                  >
                    <FiCheckCircle className="h-4 w-4" aria-hidden="true" /> Mark Resolved
                  </button>
                )}
                {(decisionMode === 'close' || selectedCase.status === 'resolved') && (
                  <button
                    type="button"
                    onClick={onCloseCase}
                    disabled={actingCaseId === selectedCase.id}
                    className={`inline-flex items-center gap-2 rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-300 border border-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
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
