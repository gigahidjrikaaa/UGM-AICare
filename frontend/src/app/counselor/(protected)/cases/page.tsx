'use client';

import { useCallback } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { FiAlertTriangle, FiCheckCircle, FiRefreshCw } from 'react-icons/fi';
import CaseDetailModal from './components/CaseDetailModal';
import CaseRow from './components/CaseRow';
import CasesFiltersHeader from './components/CasesFiltersHeader';
import { useCounselorCases } from './hooks/useCounselorCases';
import type { Case } from './types';

export default function CounselorCasesPage() {
  const { t } = useI18n();
  const {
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
  } = useCounselorCases();

  const handleAcceptFromList = useCallback(
    (caseItem: Case) => {
      void updateCaseStatus(caseItem, 'in_progress', 'Accepted from case list');
    },
    [updateCaseStatus],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFCA40] mb-4"></div>
          <p className="text-white/70">{t('counselor.cases.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-red-400 mb-4">
            <FiAlertTriangle className="w-12 h-12 mx-auto" />
          </div>
          <p className="text-red-300 font-semibold mb-2">{t('counselor.cases.error_title')}</p>
          <p className="text-red-300/70 text-sm mb-4">{error}</p>
          <button
            onClick={() => void loadCases()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-sm text-red-300 transition-colors flex items-center gap-2 mx-auto"
          >
            <FiRefreshCw className="w-4 h-4" />
            {t('counselor.cases.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CasesFiltersHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterSeverity={filterSeverity}
        onSeverityChange={setFilterSeverity}
        filterStatus={filterStatus}
        onStatusChange={setFilterStatus}
        onRefresh={() => void loadCases()}
        contextSource={contextSource}
        highlightCaseId={highlightCaseId}
        onClearContext={clearContext}
        queueCounts={queueCounts}
      />

      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Case ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Severity
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Summary
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  SLA Breach
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Last Updated
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <FiCheckCircle className="w-12 h-12 text-white/20 mx-auto mb-3" />
                    <p className="text-white/60">{t('counselor.cases.empty_title')}</p>
                    <p className="text-white/40 text-sm mt-1">
                      {searchQuery || filterStatus !== 'all' || filterSeverity !== 'all'
                        ? t('counselor.cases.empty_filtered')
                        : t('counselor.cases.empty_default')}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCases.map((caseItem) => {
                  const isHighlighted = highlightCaseId === caseItem.id;
                  return (
                    <CaseRow
                      key={caseItem.id}
                      caseItem={caseItem}
                      isHighlighted={isHighlighted}
                      highlightedRowRef={isHighlighted ? highlightedRowRef : undefined}
                      isActing={actingCaseId === caseItem.id}
                      onAccept={handleAcceptFromList}
                      onOpenDetails={(id) => void openCaseDetails(id)}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCase && (
        <CaseDetailModal
          selectedCase={selectedCase}
          assessments={assessmentsByCaseId[selectedCase.id]}
          isLoadingAssessments={loadingAssessments === selectedCase.id}
          latestAttestation={latestAttestationByCaseId[selectedCase.id]}
          isLoadingLatestAttestation={loadingLatestAttestation === selectedCase.id}
          lastAttestationMessage={lastAttestationMessage}
          actingCaseId={actingCaseId}
          rejectNote={rejectNote}
          onRejectNoteChange={setRejectNote}
          decisionMode={decisionMode}
          onDecisionModeChange={setDecisionMode}
          onClose={closeCaseDetails}
          onAcceptCase={() => void onAcceptCase()}
          onResolveCase={() => void onResolveCase()}
          onCloseCase={() => void onCloseCase()}
        />
      )}
    </div>
  );
}
