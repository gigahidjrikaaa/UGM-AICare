'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { FiAlertTriangle, FiCalendar } from 'react-icons/fi';
import toast from 'react-hot-toast';
import apiClient from '@/services/api';
import AppointmentActionModal from './components/AppointmentActionModal';
import AppointmentCard from './components/AppointmentCard';
import AppointmentsCalendarView from './components/AppointmentsCalendarView';
import type { ActionMode, Appointment, BackendAppointment } from './types';
import { inferType, mapStatus, toHm, toYmd } from './utils';

export default function CounselorAppointmentsPage() {
  const { t } = useI18n();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionModal, setActionModal] = useState<{
    mode: ActionMode;
    appointment: Appointment;
  } | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => toYmd(new Date()));

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get<BackendAppointment[]>('/counselor/appointments');

      const mapped: Appointment[] = (response.data || []).map((apt) => {
        const dt = new Date(apt.appointment_datetime);
        return {
          appointment_id: String(apt.id),
          patient_id_hash: `user_${apt.user_id}`,
          patient_name: apt.user?.name || undefined,
          date: toYmd(dt),
          time: toHm(dt),
          duration_minutes: apt.appointment_type?.duration_minutes ?? 60,
          type: inferType(apt.appointment_type?.name),
          status: mapStatus(apt.status),
          notes: apt.notes || undefined,
        };
      });

      setAppointments(mapped);
    } catch (err) {
      console.error('Failed to load appointments:', err);
      setError('Failed to load appointments');
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const openActionModal = useCallback((mode: ActionMode, appointment: Appointment) => {
    if (mode === 'reschedule') {
      setRescheduleDate(appointment.date);
      setRescheduleTime(appointment.time);
    }
    setActionNote(appointment.notes || '');
    setActionModal({ mode, appointment });
  }, []);

  const closeActionModal = useCallback(() => {
    setActionModal(null);
    setActionNote('');
    setRescheduleDate('');
    setRescheduleTime('');
  }, []);

  const submitActionModal = useCallback(async () => {
    if (!actionModal) return;

    const { mode, appointment } = actionModal;
    const appointmentId = appointment.appointment_id;

    if (mode === 'reschedule') {
      if (!rescheduleDate || !rescheduleTime) {
        toast.error('Please provide date and time for reschedule');
        return;
      }
      const parsed = new Date(`${rescheduleDate}T${rescheduleTime}`);
      if (Number.isNaN(parsed.getTime())) {
        toast.error('Invalid reschedule date/time');
        return;
      }
    }

    try {
      setActionLoading(appointmentId);

      if (mode === 'complete') {
        await apiClient.put(`/counselor/appointments/${appointmentId}/status`, {
          status: 'completed',
        });
        if (actionNote.trim()) {
          await apiClient.put(`/counselor/appointments/${appointmentId}`, {
            notes: actionNote.trim(),
          });
        }
        toast.success('Appointment marked as completed');
      }

      if (mode === 'no_show') {
        await apiClient.put(`/counselor/appointments/${appointmentId}/status`, {
          status: 'no_show',
        });
        toast.success('Appointment marked as no-show');
      }

      if (mode === 'reschedule') {
        const parsed = new Date(`${rescheduleDate}T${rescheduleTime}`);
        await apiClient.put(`/counselor/appointments/${appointmentId}`, {
          appointment_datetime: parsed.toISOString(),
          status: 'scheduled',
          notes: actionNote.trim() || undefined,
        });
        toast.success('Appointment rescheduled');
      }

      if (mode === 'cancel') {
        await apiClient.put(`/counselor/appointments/${appointmentId}/status`, {
          status: 'cancelled',
        });
        if (actionNote.trim()) {
          await apiClient.put(`/counselor/appointments/${appointmentId}`, {
            notes: actionNote.trim(),
          });
        }
        toast.success('Appointment cancelled');
      }

      closeActionModal();
      await loadAppointments();
    } catch (err) {
      if (mode === 'complete') {
        console.error('Failed to complete appointment:', err);
        toast.error('Failed to complete appointment');
      } else if (mode === 'reschedule') {
        console.error('Failed to reschedule appointment:', err);
        toast.error('Failed to reschedule appointment');
      } else if (mode === 'cancel') {
        console.error('Failed to cancel appointment:', err);
        toast.error('Failed to cancel appointment');
      } else if (mode === 'no_show') {
        console.error('Failed to mark no-show:', err);
        toast.error('Failed to mark appointment as no-show');
      }
    } finally {
      setActionLoading(null);
    }
  }, [actionModal, actionNote, closeActionModal, loadAppointments, rescheduleDate, rescheduleTime]);

  const filteredAppointments = useMemo(
    () => appointments.filter((apt) => filterStatus === 'all' || apt.status === filterStatus),
    [appointments, filterStatus],
  );

  const appointmentsByDate = useMemo(() => {
    const byDate = new Map<string, Appointment[]>();
    for (const apt of appointments) {
      const list = byDate.get(apt.date) ?? [];
      list.push(apt);
      byDate.set(apt.date, list);
    }
    return byDate;
  }, [appointments]);

  const todayStr = toYmd(new Date());
  const todayAppointments = useMemo(
    () => filteredAppointments.filter((apt) => apt.date === todayStr),
    [filteredAppointments, todayStr],
  );
  const upcomingAppointments = useMemo(
    () =>
      filteredAppointments.filter(
        (apt) =>
          (apt.date >= todayStr && apt.date !== todayStr) ||
          (apt.date === todayStr && apt.status === 'scheduled'),
      ),
    [filteredAppointments, todayStr],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFCA40] mb-4"></div>
          <p className="text-white/70">{t('counselor.appointments.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 max-w-md text-center">
          <FiAlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-white mb-2">{t('counselor.appointments.error_title')}</h2>
          <p className="text-white/70 text-sm mb-4">{error}</p>
          <button
            type="button"
            onClick={() => void loadAppointments()}
            className="px-4 py-2 bg-[#FFCA40] text-[#001d58] rounded-lg font-medium hover:bg-[#FFD55C] transition-colors"
          >
            {t('counselor.appointments.retry')}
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
            <FiCalendar className="w-8 h-8 text-[#FFCA40]" />
            {t('counselor.appointments.title')}
          </h1>
          <p className="text-white/60">{t('counselor.appointments.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            title={t('counselor.appointments.filter_title')}
          >
            <option value="all" className="bg-[#001d58]">{t('counselor.appointments.filter_all')}</option>
            <option value="scheduled" className="bg-[#001d58]">{t('counselor.appointments.filter_scheduled')}</option>
            <option value="completed" className="bg-[#001d58]">{t('counselor.appointments.filter_completed')}</option>
            <option value="cancelled" className="bg-[#001d58]">{t('counselor.appointments.filter_cancelled')}</option>
            <option value="no_show" className="bg-[#001d58]">{t('counselor.appointments.filter_no_show')}</option>
          </select>
          <div className="flex bg-white/10 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded text-sm transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#FFCA40] text-[#001d58] font-medium'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {t('counselor.appointments.view_list')}
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded text-sm transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-[#FFCA40] text-[#001d58] font-medium'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {t('counselor.appointments.view_calendar')}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{todayAppointments.length}</div>
          <div className="text-xs text-white/60 mt-1">Today</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{upcomingAppointments.length}</div>
          <div className="text-xs text-white/60 mt-1">Upcoming</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {appointments.filter((a) => a.status === 'completed').length}
          </div>
          <div className="text-xs text-white/60 mt-1">Completed</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {appointments.filter((a) => a.status === 'cancelled' || a.status === 'no_show').length}
          </div>
          <div className="text-xs text-white/60 mt-1">Cancelled/No-Show</div>
        </div>
      </div>

      {viewMode === 'list' && (
        <div className="space-y-4">
          {filteredAppointments.length === 0 ? (
            <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-12 text-center">
              <FiCalendar className="w-12 h-12 text-white/20 mx-auto mb-3" />
              <p className="text-white/60">{t('counselor.appointments.empty')}</p>
            </div>
          ) : (
            filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.appointment_id}
                appointment={appointment}
                isActionLoading={actionLoading === appointment.appointment_id}
                onAction={openActionModal}
              />
            ))
          )}
        </div>
      )}

      {viewMode === 'calendar' && (
        <AppointmentsCalendarView
          calendarMonth={calendarMonth}
          selectedCalendarDate={selectedCalendarDate}
          todayStr={todayStr}
          appointmentsByDate={appointmentsByDate}
          onMonthChange={setCalendarMonth}
          onSelectDate={setSelectedCalendarDate}
        />
      )}

      {actionModal && (
        <AppointmentActionModal
          mode={actionModal.mode}
          appointment={actionModal.appointment}
          rescheduleDate={rescheduleDate}
          rescheduleTime={rescheduleTime}
          actionNote={actionNote}
          isSubmitting={actionLoading === actionModal.appointment.appointment_id}
          onRescheduleDateChange={setRescheduleDate}
          onRescheduleTimeChange={setRescheduleTime}
          onActionNoteChange={setActionNote}
          onClose={closeActionModal}
          onSubmit={() => void submitActionModal()}
        />
      )}
    </div>
  );
}
