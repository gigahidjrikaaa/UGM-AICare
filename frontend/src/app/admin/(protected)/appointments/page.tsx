'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { AnimatePresence } from 'framer-motion';
import { FiAlertCircle, FiDownload, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { apiCall } from '@/utils/adminApi';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  PageSpinner,
} from '@/components/ui/admin/kit';
import type { Appointment, QuickFilter, ViewMode } from './types';
import { AppointmentStatsBar } from './components/AppointmentStatsBar';
import { AppointmentFiltersBar } from './components/AppointmentFiltersBar';
import { AppointmentCardItem } from './components/AppointmentCardItem';
import { AppointmentTable } from './components/AppointmentTable';
import { AppointmentDetailModal } from './components/AppointmentDetailModal';

export default function AppointmentManagementPage() {
  const { t } = useI18n();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiCall<Appointment[]>('/api/v1/admin/appointments');
      setAppointments(data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to load appointments',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const filteredAppointments = useMemo(() => {
    let list = [...appointments];
    const q = searchTerm.trim().toLowerCase();

    if (q) {
      list = list.filter(
        (a) =>
          (a.user.email || '').toLowerCase().includes(q) ||
          (a.counselor.name || '').toLowerCase().includes(q) ||
          (a.appointment_type || '').toLowerCase().includes(q) ||
          (a.notes || '').toLowerCase().includes(q),
      );
    }
    if (statusFilter) list = list.filter((a) => a.status === statusFilter);
    if (typeFilter) list = list.filter((a) => a.appointment_type === typeFilter);
    if (dateFrom) {
      const from = new Date(dateFrom);
      list = list.filter((a) => new Date(a.appointment_datetime) >= from);
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter((a) => new Date(a.appointment_datetime) <= to);
    }

    const now = new Date();
    if (quickFilter === 'today') {
      list = list.filter(
        (a) => new Date(a.appointment_datetime).toDateString() === now.toDateString(),
      );
    } else if (quickFilter === 'upcoming') {
      list = list.filter((a) => new Date(a.appointment_datetime) >= now);
    } else if (quickFilter === 'past') {
      list = list.filter((a) => new Date(a.appointment_datetime) < now);
    }

    list.sort(
      (a, b) => +new Date(b.appointment_datetime) - +new Date(a.appointment_datetime),
    );
    return list;
  }, [
    appointments,
    searchTerm,
    statusFilter,
    typeFilter,
    dateFrom,
    dateTo,
    quickFilter,
  ]);

  const appointmentTypes = useMemo(() => {
    const types = new Set(appointments.map((a) => a.appointment_type));
    return Array.from(types);
  }, [appointments]);

  const stats = useMemo(() => {
    const now = new Date();
    return {
      total: appointments.length,
      scheduled: appointments.filter((a) => a.status === 'scheduled').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
      upcoming: appointments.filter(
        (a) => new Date(a.appointment_datetime) >= now && a.status === 'scheduled',
      ).length,
    };
  }, [appointments]);

  const updateStatus = useCallback(
    async (id: number, status: string) => {
      try {
        await apiCall(`/api/v1/admin/appointments/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status }),
        });
        toast.success('Status updated successfully');
        void fetchAppointments();
        setSelectedAppt((prev) => (prev?.id === id ? { ...prev, status } : prev));
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to update status';
        toast.error(message);
      }
    },
    [fetchAppointments],
  );

  const confirmDeleteAppointment = useCallback(async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    try {
      await apiCall(`/api/v1/admin/appointments/${id}`, { method: 'DELETE' });
      toast.success('Appointment deleted');
      void fetchAppointments();
      setSelectedAppt((prev) => (prev?.id === id ? null : prev));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete appointment';
      toast.error(message);
    }
  }, [deleteTarget, fetchAppointments]);

  const exportCSV = useCallback(() => {
    const header = [
      'ID',
      'Patient Email',
      'Counselor',
      'Type',
      'Date & Time',
      'Status',
      'Notes',
      'Created At',
    ];
    const lines = filteredAppointments.map((a) =>
      [
        a.id,
        a.user.email || 'N/A',
        a.counselor.name,
        a.appointment_type,
        new Date(a.appointment_datetime).toLocaleString(),
        a.status,
        (a.notes || '').replace(/\n/g, ' '),
        new Date(a.created_at).toLocaleString(),
      ].join(','),
    );
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `appointments_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('CSV exported successfully');
  }, [filteredAppointments]);

  const clearFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('');
    setTypeFilter('');
    setDateFrom('');
    setDateTo('');
    setQuickFilter('all');
  }, []);

  const hasActiveFilter = Boolean(
    searchTerm ||
      statusFilter ||
      typeFilter ||
      dateFrom ||
      dateTo ||
      quickFilter !== 'all',
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.appointments.title')}
        subtitle={t('admin.appointments.subtitle')}
        actions={
          <>
            <AdminButton
              size="sm"
              onClick={exportCSV}
              disabled={filteredAppointments.length === 0}
            >
              <FiDownload className="h-4 w-4" />
              {t('admin.appointments.export_csv')}
            </AdminButton>
            <AdminButton
              variant="primary"
              size="sm"
              onClick={() => void fetchAppointments()}
            >
              <FiRefreshCw className="h-4 w-4" />
              {t('admin.appointments.refresh')}
            </AdminButton>
          </>
        }
      />

      <AppointmentStatsBar stats={stats} />

      <AppointmentFiltersBar
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        dateFrom={dateFrom}
        dateTo={dateTo}
        quickFilter={quickFilter}
        appointmentTypes={appointmentTypes}
        filteredCount={filteredAppointments.length}
        totalCount={appointments.length}
        onSearchTermChange={setSearchTerm}
        onStatusFilterChange={setStatusFilter}
        onTypeFilterChange={setTypeFilter}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
        onQuickFilterChange={setQuickFilter}
        onClearFilters={clearFilters}
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'cards'
                ? 'bg-white/10 text-white border border-white/20'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t('admin.appointments.view_cards')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'list'
                ? 'bg-white/10 text-white border border-white/20'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t('admin.appointments.view_list')}
          </button>
        </div>
      </div>

      {loading ? (
        <PageSpinner label={t('admin.appointments.loading')} />
      ) : filteredAppointments.length === 0 ? (
        <EmptyState
          icon={<FiAlertCircle className="h-12 w-12" />}
          title={t('admin.appointments.empty_title')}
          hint={
            hasActiveFilter
              ? 'Try adjusting your filters to see more results.'
              : 'No appointments have been scheduled yet.'
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAppointments.map((appointment) => (
            <AppointmentCardItem
              key={appointment.id}
              appointment={appointment}
              onSelect={setSelectedAppt}
            />
          ))}
        </div>
      ) : (
        <AppointmentTable
          appointments={filteredAppointments}
          onSelect={setSelectedAppt}
          onUpdateStatus={updateStatus}
          onRequestDelete={setDeleteTarget}
        />
      )}

      <AnimatePresence>
        {selectedAppt && (
          <AppointmentDetailModal
            appointment={selectedAppt}
            onClose={() => setSelectedAppt(null)}
            onUpdateStatus={updateStatus}
            onRequestDelete={setDeleteTarget}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title={t('admin.appointments.delete_title')}
        message={
          deleteTarget
            ? `Delete appointment #${deleteTarget.id} for ${deleteTarget.user.email || 'this patient'}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={confirmDeleteAppointment}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
