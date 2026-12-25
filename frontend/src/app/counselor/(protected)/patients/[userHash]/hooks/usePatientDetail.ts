'use client';

import { useEffect, useMemo, useState } from 'react';
import apiClient from '@/services/api';
import type { TrajectoryData } from '@/services/trajectoryApi';
import type {
  Appointment,
  AppointmentStatus,
  AppointmentType,
  AsyncCollectionState,
  BackendAppointment,
  CaseItem,
  CaseNote,
  PatientIdentityScope,
  PatientProfile,
  TreatmentPlan,
} from '../types';

function buildPatientProfile(patientHash: string, patientCases: CaseItem[]): PatientProfile {
  if (patientCases.length === 0) {
    return {
      user_hash: patientHash,
      status: 'inactive',
      highest_severity: 'low',
      total_cases: 0,
      active_cases: 0,
      first_seen: null,
    };
  }

  const sorted = [...patientCases].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
  const latest = [...patientCases].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  )[0];

  const activeCases = patientCases.filter((c) =>
    ['new', 'in_progress', 'waiting'].includes(c.status),
  );
  const closedCases = patientCases.filter((c) => ['closed', 'resolved'].includes(c.status));

  let status: PatientProfile['status'] = 'active';
  if (activeCases.length === 0 && closedCases.length > 0) status = 'discharged';
  else if (activeCases.length === 0) status = 'inactive';

  const severityRank: Record<string, number> = { critical: 4, high: 3, med: 2, low: 1 };
  const relevantCases = activeCases.length > 0 ? activeCases : patientCases;
  const highestSev = relevantCases.reduce(
    (max, c) => ((severityRank[c.severity] || 0) > (severityRank[max] || 0) ? c.severity : max),
    'low',
  );

  return {
    user_hash: patientHash,
    user_email: latest.user_email,
    user_phone: latest.user_phone,
    telegram_username: latest.telegram_username,
    status,
    highest_severity: highestSev,
    total_cases: patientCases.length,
    active_cases: activeCases.length,
    first_seen: sorted[0].created_at,
  };
}

function mapAppointments(
  allApts: BackendAppointment[],
  trustedEmailSet: Set<string>,
): Appointment[] {
  const patientApts = allApts.filter((appointment) => {
    const appointmentEmail = appointment.user?.email?.trim().toLowerCase();
    return Boolean(appointmentEmail) && trustedEmailSet.has(appointmentEmail as string);
  });

  return patientApts.map((apt) => {
    const dt = new Date(apt.appointment_datetime);
    const typeStr = (apt.appointment_type?.name || '').toLowerCase();
    let type: AppointmentType = 'in_person';
    if (typeStr.includes('video') || typeStr.includes('online')) type = 'video_call';
    else if (typeStr.includes('phone') || typeStr.includes('call')) type = 'phone_call';

    let status: AppointmentStatus = 'scheduled';
    if (['scheduled', 'completed', 'cancelled', 'no_show'].includes(apt.status)) {
      status = apt.status as AppointmentStatus;
    }

    return {
      appointment_id: String(apt.id),
      date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      time: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
      duration_minutes: apt.appointment_type?.duration_minutes ?? 60,
      type,
      status,
      notes: apt.notes || undefined,
    };
  });
}

export function usePatientDetail(patientHash: string) {
  const [casesState, setCasesState] = useState<AsyncCollectionState<CaseItem>>({
    loading: true,
    error: null,
    data: [],
  });
  const [notesState, setNotesState] = useState<AsyncCollectionState<CaseNote>>({
    loading: true,
    error: null,
    data: [],
  });
  const [plansState, setPlansState] = useState<AsyncCollectionState<TreatmentPlan>>({
    loading: true,
    error: null,
    data: [],
  });
  const [aptsState, setAptsState] = useState<AsyncCollectionState<Appointment>>({
    loading: true,
    error: null,
    data: [],
  });
  const [identityScope, setIdentityScope] = useState<PatientIdentityScope>({ trustedEmails: [] });
  const [trajectoryState, setTrajectoryState] = useState<{
    loading: boolean;
    denied: boolean;
    data: TrajectoryData | null;
  }>({ loading: true, denied: false, data: null });
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);

  const studentUserId = useMemo<number | null>(() => {
    for (const c of casesState.data) {
      if (c.user_id != null) return c.user_id;
    }
    return null;
  }, [casesState.data]);

  useEffect(() => {
    if (!patientHash) return;
    let mounted = true;

    async function loadAllData() {
      const [casesRes, notesRes, plansRes, aptsRes, trajectoryRes] = await Promise.allSettled([
        apiClient.get('/counselor/cases'),
        apiClient.get('/counselor/notes'),
        apiClient.get('/counselor/treatment-plans'),
        apiClient.get('/counselor/appointments'),
        apiClient.get(`/counselor/patients/${encodeURIComponent(patientHash)}/trajectory`, {
          params: { days: 90 },
        }),
      ]);

      if (!mounted) return;

      let patientCases: CaseItem[] = [];
      let trustedEmailSet = new Set<string>();

      if (casesRes.status === 'fulfilled') {
        const allCases: CaseItem[] = casesRes.value.data?.cases ?? casesRes.value.data ?? [];
        patientCases = allCases.filter((c) => c.user_hash === patientHash);
        trustedEmailSet = new Set(
          patientCases
            .map((caseItem) => caseItem.user_email?.trim().toLowerCase())
            .filter((email): email is string => Boolean(email)),
        );
        setIdentityScope({ trustedEmails: Array.from(trustedEmailSet) });
        setPatientProfile(buildPatientProfile(patientHash, patientCases));
        setCasesState({ loading: false, error: null, data: patientCases });
      } else {
        setIdentityScope({ trustedEmails: [] });
        setCasesState({ loading: false, error: 'Failed to load cases', data: [] });
      }

      if (notesRes.status === 'fulfilled') {
        const allNotes: CaseNote[] = notesRes.value.data?.items ?? [];
        const caseIds = new Set(patientCases.map((c) => c.id));
        setNotesState({
          loading: false,
          error: null,
          data: allNotes.filter((n) => caseIds.has(n.case_id)),
        });
      } else {
        setNotesState({ loading: false, error: 'Failed to load notes', data: [] });
      }

      if (plansRes.status === 'fulfilled') {
        const allPlans: TreatmentPlan[] = plansRes.value.data?.items ?? [];
        setPlansState({
          loading: false,
          error: null,
          data: allPlans.filter((plan) => {
            const planEmail = plan.user_email?.trim().toLowerCase();
            return Boolean(planEmail) && trustedEmailSet.has(planEmail as string);
          }),
        });
      } else {
        setPlansState({ loading: false, error: 'Failed to load treatment plans', data: [] });
      }

      if (aptsRes.status === 'fulfilled') {
        const allApts: BackendAppointment[] = aptsRes.value.data ?? [];
        setAptsState({
          loading: false,
          error: null,
          data: mapAppointments(allApts, trustedEmailSet),
        });
      } else {
        setAptsState({ loading: false, error: 'Failed to load appointments', data: [] });
      }

      if (trajectoryRes.status === 'fulfilled') {
        setTrajectoryState({
          loading: false,
          denied: false,
          data: trajectoryRes.value.data ?? null,
        });
      } else {
        const status = (trajectoryRes.reason as { response?: { status?: number } })?.response
          ?.status;
        setTrajectoryState({ loading: false, denied: true, data: null });
        if (status !== 403 && status !== 404) {
          console.error('Failed to load patient trajectory', trajectoryRes.reason);
        }
      }
    }

    void loadAllData();

    return () => {
      mounted = false;
    };
  }, [patientHash]);

  return {
    casesState,
    notesState,
    plansState,
    aptsState,
    hasTrustedEmailIdentity: identityScope.trustedEmails.length > 0,
    trajectoryState,
    patientProfile,
    studentUserId,
  };
}
