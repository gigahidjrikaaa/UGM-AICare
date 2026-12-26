'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useRouter } from 'next/navigation';
import { FiAlertTriangle, FiRefreshCw, FiSearch, FiUser } from 'react-icons/fi';
import toast from 'react-hot-toast';
import apiClient from '@/services/api';
import PatientRow from './components/PatientRow';
import PatientsStatsGrid from './components/PatientsStatsGrid';
import type { CaseItem, Patient } from './types';
import { derivePatients } from './utils';

export default function CounselorPatientsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const loadPatients = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get('/counselor/cases');
      const cases: CaseItem[] = response.data?.cases ?? response.data ?? [];
      setPatients(derivePatients(cases));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load patients';
      console.error('Failed to load patients:', err);
      setError(message);
      toast.error('Failed to load patient data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const filteredPatients = useMemo(
    () =>
      patients.filter((patient) => {
        const statusMatch = filterStatus === 'all' || patient.status === filterStatus;
        const q = searchQuery.toLowerCase();
        const searchMatch =
          searchQuery === '' ||
          patient.user_hash.toLowerCase().includes(q) ||
          patient.user_email?.toLowerCase().includes(q) ||
          patient.telegram_username?.toLowerCase().includes(q);
        return statusMatch && searchMatch;
      }),
    [filterStatus, patients, searchQuery],
  );

  const stats = useMemo(
    () => ({
      activeCount: patients.filter((p) => p.status === 'active').length,
      totalActiveCases: patients.reduce((sum, p) => sum + p.active_cases, 0),
      totalCases: patients.reduce((sum, p) => sum + p.total_cases, 0),
      withEmailCount: patients.filter((p) => !!p.user_email).length,
      withPhoneOrTelegramCount: patients.filter(
        (p) => !!p.user_phone || !!p.telegram_username,
      ).length,
    }),
    [patients],
  );

  const handleOpenCases = useCallback(
    (userHash: string) => {
      const params = new URLSearchParams({
        search: userHash,
        status: 'all',
        source: 'patients',
      });
      router.push(`/counselor/cases?${params.toString()}`);
    },
    [router],
  );

  const handleViewPatient = useCallback(
    (userHash: string) => {
      router.push(`/counselor/patients/${encodeURIComponent(userHash)}`);
    },
    [router],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFCA40] mb-4"></div>
          <p className="text-white/70">{t('counselor.patients.loading')}</p>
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
          <p className="text-red-300 font-semibold mb-2">{t('counselor.patients.error_title')}</p>
          <p className="text-red-300/70 text-sm mb-4">{error}</p>
          <button
            onClick={() => void loadPatients()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-sm text-red-300 transition-colors"
          >
            {t('counselor.patients.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <FiUser className="w-8 h-8 text-[#FFCA40]" />
            {t('counselor.patients.title')}
          </h1>
          <p className="text-white/60">
            {t('counselor.patients.subtitle').replace('{count}', String(patients.length))}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => void loadPatients()}
            className="p-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white/70 hover:text-white transition-colors shadow-sm"
            title={t('counselor.patients.refresh')}
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
            <input
              type="text"
              placeholder={t('counselor.patients.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white placeholder-white/40 focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40] outline-none transition-colors w-full md:w-64"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40] outline-none transition-colors"
            title={t('counselor.patients.filter_title')}
          >
            <option value="all" className="bg-[#001d58]">{t('counselor.patients.filter_all')}</option>
            <option value="active" className="bg-[#001d58]">{t('counselor.patients.filter_active')}</option>
            <option value="inactive" className="bg-[#001d58]">{t('counselor.patients.filter_inactive')}</option>
            <option value="discharged" className="bg-[#001d58]">{t('counselor.patients.filter_discharged')}</option>
          </select>
        </div>
      </div>

      <PatientsStatsGrid
        activeCount={stats.activeCount}
        totalPatients={patients.length}
        totalActiveCases={stats.totalActiveCases}
        totalCases={stats.totalCases}
        withEmailCount={stats.withEmailCount}
        withPhoneOrTelegramCount={stats.withPhoneOrTelegramCount}
      />

      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/20">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Cases
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Severity
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Contact Channels
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Last Activity
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <FiUser className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60 text-lg">
                      {patients.length === 0
                        ? 'No patients yet. Patients appear when cases are assigned to you.'
                        : 'No patients match your search criteria'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPatients.map((patient) => (
                  <PatientRow
                    key={patient.user_hash}
                    patient={patient}
                    onOpenCases={handleOpenCases}
                    onViewPatient={handleViewPatient}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
