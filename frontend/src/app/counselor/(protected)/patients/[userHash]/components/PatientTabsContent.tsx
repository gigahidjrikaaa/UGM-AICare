'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiAlertTriangle, FiCalendar, FiFileText, FiTarget } from 'react-icons/fi';
import {
  PatientAppointmentRow,
  PatientCaseRow,
  PatientNoteCard,
  PatientPlanCard,
} from './PatientTabCards';
import { ErrorState, LoadingState, ScopeNotice } from './PatientTabPrimitives';
import { FOCUS_RING } from '@/components/ui/a11y';
import type {
  Appointment,
  AsyncCollectionState,
  CaseItem,
  CaseNote,
  TabId,
  TreatmentPlan,
} from '../types';

interface PatientTabsContentProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  casesState: AsyncCollectionState<CaseItem>;
  notesState: AsyncCollectionState<CaseNote>;
  plansState: AsyncCollectionState<TreatmentPlan>;
  aptsState: AsyncCollectionState<Appointment>;
  hasTrustedEmailIdentity: boolean;
}

export default function PatientTabsContent({
  activeTab,
  onTabChange,
  casesState,
  notesState,
  plansState,
  aptsState,
  hasTrustedEmailIdentity,
}: PatientTabsContentProps) {
  const router = useRouter();

  const tabs = [
    { id: 'cases', label: 'Cases', count: casesState.data.length },
    { id: 'notes', label: 'Notes', count: notesState.data.length },
    { id: 'plans', label: 'Treatment Plans', count: plansState.data.length },
    { id: 'appointments', label: 'Appointments', count: aptsState.data.length },
  ];

  const handleViewInCases = useCallback(
    (caseItem: CaseItem) => {
      const search = new URLSearchParams({
        search: caseItem.id,
        highlight: caseItem.id,
        status: caseItem.status,
        source: 'patient-detail',
      });
      router.push(`/counselor/cases?${search.toString()}`);
    },
    [router],
  );

  return (
    <>
      <div
        role="tablist"
        aria-label="Patient details sections"
        className="flex space-x-1 border-b border-white/10 overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`patient-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`patient-panel-${tab.id}`}
              onClick={() => onTabChange(tab.id as TabId)}
              className={`min-h-11 flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap ${FOCUS_RING} ${
                isActive
                  ? 'border-[#FFCA40] text-[#FFCA40]'
                  : 'border-transparent text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
              <span
                className={`px-2 py-0.5 rounded-full text-xs ${
                  isActive ? 'bg-[#FFCA40]/20 text-[#FFCA40]' : 'bg-white/10 text-white/60'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`patient-panel-${activeTab}`}
        aria-labelledby={`patient-tab-${activeTab}`}
        className="min-h-100"
      >
        {activeTab === 'cases' && (
          <div className="animate-in fade-in duration-300">
            <ScopeNotice message="Source: counselor-assigned cases where user_hash matches the selected patient." />
            {casesState.loading ? (
              <LoadingState />
            ) : casesState.error ? (
              <ErrorState message={casesState.error} />
            ) : casesState.data.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
                <FiAlertTriangle className="w-10 h-10 text-white/20 mx-auto mb-3" />
                <p className="text-white/60">No cases found for this patient.</p>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Case ID</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase">Severity</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Summary</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Created</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-white/70 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {casesState.data.map((caseItem) => (
                        <PatientCaseRow
                          key={caseItem.id}
                          caseItem={caseItem}
                          onViewInCases={handleViewInCases}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="animate-in fade-in duration-300">
            <ScopeNotice message="Source: notes linked to this patient’s case IDs only." />
            {notesState.loading ? (
              <LoadingState />
            ) : notesState.error ? (
              <ErrorState message={notesState.error} />
            ) : notesState.data.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
                <FiFileText className="w-10 h-10 text-white/20 mx-auto mb-3" />
                <p className="text-white/60 mb-2">No notes for this patient yet.</p>
                <button
                  onClick={() => router.push('/counselor/notes')}
                  className="text-sm text-[#FFCA40] hover:underline"
                >
                  Add notes from the Notes page
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {notesState.data.map((note) => (
                  <PatientNoteCard key={note.id} note={note} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'plans' && (
          <div className="animate-in fade-in duration-300">
            <ScopeNotice
              tone={hasTrustedEmailIdentity ? 'neutral' : 'warning'}
              message={
                hasTrustedEmailIdentity
                  ? 'Source: treatment plans matched by verified patient email derived from assigned cases.'
                  : 'Unavailable: no verified patient email from assigned cases, so treatment plans are intentionally hidden to prevent cross-patient leakage.'
              }
            />
            {plansState.loading ? (
              <LoadingState />
            ) : plansState.error ? (
              <ErrorState message={plansState.error} />
            ) : plansState.data.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
                <FiTarget className="w-10 h-10 text-white/20 mx-auto mb-3" />
                <p className="text-white/60">
                  {hasTrustedEmailIdentity
                    ? 'No treatment plans found for this patient.'
                    : 'Treatment plans are unavailable until this patient has a verified email in an assigned case record.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {plansState.data.map((plan) => (
                  <PatientPlanCard key={plan.id} plan={plan} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="animate-in fade-in duration-300">
            <ScopeNotice
              tone={hasTrustedEmailIdentity ? 'neutral' : 'warning'}
              message={
                hasTrustedEmailIdentity
                  ? 'Source: appointments matched by verified patient email from counselor-owned records.'
                  : 'Unavailable: no verified patient email from assigned cases, so appointments are intentionally hidden to avoid wrong-patient display.'
              }
            />
            {aptsState.loading ? (
              <LoadingState />
            ) : aptsState.error ? (
              <ErrorState message={aptsState.error} />
            ) : aptsState.data.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
                <FiCalendar className="w-10 h-10 text-white/20 mx-auto mb-3" />
                <p className="text-white/60">
                  {hasTrustedEmailIdentity
                    ? 'No appointments scheduled.'
                    : 'Appointments are unavailable until this patient has a verified email in an assigned case record.'}
                </p>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Date / Time</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Type</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase">Status</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-white/70 uppercase">Duration</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white/70 uppercase">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {aptsState.data.map((apt) => (
                        <PatientAppointmentRow key={apt.appointment_id} apt={apt} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
