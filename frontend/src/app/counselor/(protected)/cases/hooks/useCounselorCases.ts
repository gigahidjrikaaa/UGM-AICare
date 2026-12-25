'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import apiClient from '@/services/api';
import {
  isCaseReceivable,
  resolveDefaultStatusFilter,
  SEVERITY_PRIORITY,
  STATUS_PRIORITY,
  VALID_SEVERITY_FILTERS,
  VALID_STATUS_FILTERS,
} from '../constants';
import type {
  Case,
  CaseAssessmentsResponse,
  CaseLatestAttestationResponse,
  CaseQueueCounts,
  CaseStatusUpdateResponse,
} from '../types';

export function useCounselorCases() {
  const searchParams = useSearchParams();
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null);

  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('in_progress');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightCaseId, setHighlightCaseId] = useState<string | null>(null);
  const [contextSource, setContextSource] = useState<string | null>(null);
  const [assessmentsByCaseId, setAssessmentsByCaseId] = useState<
    Record<string, CaseAssessmentsResponse | null>
  >({});
  const [loadingAssessments, setLoadingAssessments] = useState<string | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [actingCaseId, setActingCaseId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [decisionMode, setDecisionMode] = useState<'resolve' | 'close'>('resolve');
  const [lastAttestationMessage, setLastAttestationMessage] = useState<string | null>(null);
  const [latestAttestationByCaseId, setLatestAttestationByCaseId] = useState<
    Record<string, CaseLatestAttestationResponse | null>
  >({});
  const [loadingLatestAttestation, setLoadingLatestAttestation] = useState<string | null>(null);

  const loadCases = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get<{ cases: Case[] }>('/counselor/cases');
      setCases(response.data.cases || []);
    } catch (err) {
      console.error('Failed to load cases:', err);
      setError('Failed to load cases. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  useEffect(() => {
    const statusParam = searchParams.get('status');
    const severityParam = searchParams.get('severity');
    const searchParam = searchParams.get('search');
    const highlightParam = searchParams.get('highlight');
    const sourceParam = searchParams.get('source');
    const fallbackStatus = resolveDefaultStatusFilter(sourceParam, searchParam, highlightParam);

    setFilterStatus(statusParam && VALID_STATUS_FILTERS.has(statusParam) ? statusParam : fallbackStatus);
    setFilterSeverity(
      severityParam && VALID_SEVERITY_FILTERS.has(severityParam) ? severityParam : 'all',
    );
    setSearchQuery(searchParam ?? '');
    setHighlightCaseId(highlightParam);
    setContextSource(sourceParam);
  }, [searchParams]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const sortedCases = useMemo(
    () =>
      [...cases].sort((left, right) => {
        const statusGap = STATUS_PRIORITY[left.status] - STATUS_PRIORITY[right.status];
        if (statusGap !== 0) return statusGap;

        const severityGap = SEVERITY_PRIORITY[left.severity] - SEVERITY_PRIORITY[right.severity];
        if (severityGap !== 0) return severityGap;

        return new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime();
      }),
    [cases],
  );

  const filteredCases = useMemo(
    () =>
      sortedCases.filter((c) => {
        const statusMatch = filterStatus === 'all' || c.status === filterStatus;
        const severityMatch = filterSeverity === 'all' || c.severity === filterSeverity;
        const searchableText = [
          c.id,
          c.user_hash,
          c.session_id,
          c.summary_redacted,
          c.user_email,
          c.user_phone,
          c.telegram_username,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        const searchMatch =
          normalizedSearchQuery.length === 0 || searchableText.includes(normalizedSearchQuery);

        return statusMatch && severityMatch && searchMatch;
      }),
    [filterSeverity, filterStatus, normalizedSearchQuery, sortedCases],
  );

  const queueCounts: CaseQueueCounts = useMemo(
    () => ({
      intake: cases.filter((caseItem) => caseItem.status === 'new').length,
      active: cases.filter((caseItem) => caseItem.status === 'in_progress').length,
      waiting: cases.filter((caseItem) => caseItem.status === 'waiting').length,
      resolved: cases.filter((caseItem) => caseItem.status === 'resolved').length,
      closed: cases.filter((caseItem) => caseItem.status === 'closed').length,
      highRiskActive: cases.filter(
        (caseItem) =>
          ['new', 'in_progress', 'waiting'].includes(caseItem.status) &&
          ['critical', 'high'].includes(caseItem.severity),
      ).length,
    }),
    [cases],
  );

  const highlightedCaseVisible = useMemo(
    () => !!highlightCaseId && filteredCases.some((caseItem) => caseItem.id === highlightCaseId),
    [filteredCases, highlightCaseId],
  );

  useEffect(() => {
    if (!highlightedCaseVisible || loading) return;
    const timer = window.setTimeout(() => {
      highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [highlightedCaseVisible, loading]);

  const selectedCase = useMemo(
    () => (selectedCaseId ? cases.find((caseItem) => caseItem.id === selectedCaseId) ?? null : null),
    [cases, selectedCaseId],
  );

  const openCaseDetails = useCallback(
    async (caseId: string) => {
      setSelectedCaseId(caseId);
      setRejectNote('');
      setDecisionMode('resolve');
      setLastAttestationMessage(null);
      if (assessmentsByCaseId[caseId] !== undefined) return;

      setLoadingAssessments(caseId);
      try {
        const response = await apiClient.get<CaseAssessmentsResponse>(
          `/counselor/cases/${caseId}/assessments`,
        );
        setAssessmentsByCaseId((prev) => ({ ...prev, [caseId]: response.data }));
      } catch (err) {
        console.error('Failed to load case assessments:', err);
        setAssessmentsByCaseId((prev) => ({ ...prev, [caseId]: null }));
      } finally {
        setLoadingAssessments(null);
      }
    },
    [assessmentsByCaseId],
  );

  const loadLatestAttestation = useCallback(async (caseId: string) => {
    setLoadingLatestAttestation(caseId);
    try {
      const response = await apiClient.get<CaseLatestAttestationResponse>(
        `/counselor/cases/${caseId}/latest-attestation`,
      );
      setLatestAttestationByCaseId((prev) => ({ ...prev, [caseId]: response.data }));
    } catch (latestError) {
      console.error('Failed to load latest attestation:', latestError);
      setLatestAttestationByCaseId((prev) => ({ ...prev, [caseId]: null }));
    } finally {
      setLoadingLatestAttestation(null);
    }
  }, []);

  useEffect(() => {
    if (!selectedCaseId) return;
    if (latestAttestationByCaseId[selectedCaseId] !== undefined) return;
    void loadLatestAttestation(selectedCaseId);
  }, [latestAttestationByCaseId, loadLatestAttestation, selectedCaseId]);

  const closeCaseDetails = useCallback(() => {
    setSelectedCaseId(null);
    setRejectNote('');
    setDecisionMode('resolve');
    setLastAttestationMessage(null);
  }, []);

  const updateCaseStatus = useCallback(
    async (
      caseItem: Case,
      status: 'in_progress' | 'resolved' | 'closed',
      note?: string,
      resolutionNotes?: string,
    ) => {
      try {
        setActingCaseId(caseItem.id);
        const response = await apiClient.put<CaseStatusUpdateResponse>(
          `/counselor/cases/${caseItem.id}/status`,
          {
            status,
            note,
            ...(status === 'resolved' && resolutionNotes
              ? { resolution_notes: resolutionNotes }
              : {}),
          },
        );

        setCases((prev) =>
          prev.map((existing) =>
            existing.id === caseItem.id
              ? {
                  ...existing,
                  status: response.data.status as Case['status'],
                  updated_at: new Date().toISOString(),
                  ...(status === 'resolved'
                    ? {
                        resolved_at: new Date().toISOString(),
                        resolution_notes: resolutionNotes ?? existing.resolution_notes,
                      }
                    : {}),
                }
              : existing,
          ),
        );

        await loadCases();
        toast.success(response.data.message || 'Case updated');

        if (response.data.case_attestation) {
          const info = response.data.case_attestation;
          setLastAttestationMessage(
            `Case attestation queued (${info.severity}): decision=${info.decision}, action #${info.autopilot_action_id}`,
          );
          await loadLatestAttestation(caseItem.id);
        }
      } catch (updateError) {
        console.error('Failed to update case status:', updateError);
        toast.error('Failed to update case status');
      } finally {
        setActingCaseId(null);
      }
    },
    [loadCases, loadLatestAttestation],
  );

  const onAcceptCase = useCallback(async () => {
    if (!selectedCase) return;
    await updateCaseStatus(selectedCase, 'in_progress', 'Accepted by counselor');
  }, [selectedCase, updateCaseStatus]);

  const onResolveCase = useCallback(async () => {
    if (!selectedCase) return;
    await updateCaseStatus(selectedCase, 'resolved', undefined, rejectNote.trim() || undefined);
  }, [rejectNote, selectedCase, updateCaseStatus]);

  const onCloseCase = useCallback(async () => {
    if (!selectedCase) return;
    const note = rejectNote.trim();
    if (!note && isCaseReceivable(selectedCase)) {
      toast.error('Closing a case requires justification');
      return;
    }
    await updateCaseStatus(selectedCase, 'closed', note || undefined);
  }, [rejectNote, selectedCase, updateCaseStatus]);

  const clearContext = useCallback(() => {
    setSearchQuery('');
    setHighlightCaseId(null);
    setContextSource(null);
    setFilterStatus('in_progress');
    setFilterSeverity('all');
  }, []);

  return {
    loading,
    error,
    filteredCases,
    queueCounts,
    searchQuery,
    setSearchQuery,
    filterSeverity,
    setFilterSeverity,
    filterStatus,
    setFilterStatus,
    highlightCaseId,
    highlightedRowRef,
    contextSource,
    clearContext,
    loadCases,
    selectedCase,
    openCaseDetails,
    closeCaseDetails,
    actingCaseId,
    updateCaseStatus,
    assessmentsByCaseId,
    loadingAssessments,
    latestAttestationByCaseId,
    loadingLatestAttestation,
    lastAttestationMessage,
    rejectNote,
    setRejectNote,
    decisionMode,
    setDecisionMode,
    onAcceptCase,
    onResolveCase,
    onCloseCase,
  };
}
