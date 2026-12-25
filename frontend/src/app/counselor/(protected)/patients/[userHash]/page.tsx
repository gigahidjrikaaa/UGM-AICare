'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FiArrowLeft } from 'react-icons/fi';
import { CounselorEmailComposeModal } from '@/components/counselor/CounselorEmailCompose';
import PatientTrajectoryCard from '@/components/counselor/PatientTrajectoryCard';
import PatientHeaderCard from './components/PatientHeaderCard';
import PatientTabsContent from './components/PatientTabsContent';
import { usePatientDetail } from './hooks/usePatientDetail';
import type { TabId } from './types';

export default function PatientDetailPage() {
  const router = useRouter();
  const params = useParams();
  const rawHash = Array.isArray(params.userHash) ? params.userHash[0] : params.userHash;
  const patientHash = rawHash ? decodeURIComponent(rawHash) : '';

  const [activeTab, setActiveTab] = useState<TabId>('cases');
  const [emailModalOpen, setEmailModalOpen] = useState(false);

  const {
    casesState,
    notesState,
    plansState,
    aptsState,
    hasTrustedEmailIdentity,
    trajectoryState,
    patientProfile,
    studentUserId,
  } = usePatientDetail(patientHash);

  return (
    <div className="space-y-6 pb-12">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm font-medium"
      >
        <FiArrowLeft className="w-4 h-4" /> Back to Patients
      </button>

      <PatientHeaderCard
        patientHash={patientHash}
        patientProfile={patientProfile}
        casesLoading={casesState.loading}
        studentUserId={studentUserId}
        onOpenEmailModal={() => setEmailModalOpen(true)}
      />

      <PatientTrajectoryCard
        loading={trajectoryState.loading}
        denied={trajectoryState.denied}
        data={trajectoryState.data}
      />

      <PatientTabsContent
        activeTab={activeTab}
        onTabChange={setActiveTab}
        casesState={casesState}
        notesState={notesState}
        plansState={plansState}
        aptsState={aptsState}
        hasTrustedEmailIdentity={hasTrustedEmailIdentity}
      />

      {emailModalOpen && studentUserId != null && (
        <CounselorEmailComposeModal
          studentUserId={studentUserId}
          studentName={patientProfile?.user_email ?? 'Student'}
          onClose={() => setEmailModalOpen(false)}
          onSent={() => setEmailModalOpen(false)}
        />
      )}
    </div>
  );
}
