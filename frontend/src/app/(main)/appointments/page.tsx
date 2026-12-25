"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCalendar } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import {
  useMyAppointments,
  useCounselorOptions,
  useUpdateAppointmentNotes,
} from '@/hooks/useAppointments';
import type { Appointment, Counselor } from '@/lib/appointments-api';
import { buildGoogleCalendarUrl, type AppointmentsTab } from './constants';
import { AppointmentsToolbar } from './components/AppointmentsToolbar';
import { AppointmentCardItem } from './components/AppointmentCardItem';
import { CounselorDirectoryCard } from './components/CounselorDirectoryCard';
import { AppointmentNotesModal } from './components/AppointmentNotesModal';
import { AppointmentMapModal } from './components/AppointmentMapModal';

export default function AppointmentsPage() {
  const { status } = useSession();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AppointmentsTab>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [preAppointmentNotes, setPreAppointmentNotes] = useState('');

  const {
    data: appointments = [],
    isLoading: loading,
    error: appointmentsError,
  } = useMyAppointments({
    upcoming_only: activeTab === 'upcoming' ? true : undefined,
    past_only: activeTab === 'history' ? true : undefined,
    status_filter: statusFilter === 'all' ? undefined : statusFilter,
  });

  const { data: counselors = [] } = useCounselorOptions(true);
  const updateNotesMutation = useUpdateAppointmentNotes();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/signin?callbackUrl=/appointments');
    }
  }, [status, router]);

  useEffect(() => {
    if (appointmentsError) {
      toast.error(appointmentsError.message || 'Failed to load appointments');
    }
  }, [appointmentsError]);

  const filteredAppointments = useMemo(() => {
    let filtered = appointments;
    const now = new Date();
    if (activeTab === 'upcoming') {
      filtered = filtered.filter(
        (apt: Appointment) => new Date(apt.appointment_datetime) >= now && apt.status === 'scheduled',
      );
    } else if (activeTab === 'history') {
      filtered = filtered.filter(
        (apt: Appointment) =>
          new Date(apt.appointment_datetime) < now ||
          ['completed', 'cancelled', 'moved'].includes(apt.status),
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((apt: Appointment) => apt.status === statusFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (apt: Appointment) =>
          apt.counselor.name.toLowerCase().includes(q) ||
          apt.appointment_type.name.toLowerCase().includes(q),
      );
    }

    return filtered;
  }, [appointments, activeTab, statusFilter, searchQuery]);

  const filteredCounselors = useMemo(() => {
    if (!searchQuery) return counselors;
    const q = searchQuery.toLowerCase();
    return counselors.filter(
      (psy: Counselor) =>
        psy.name.toLowerCase().includes(q) || psy.specialization?.toLowerCase().includes(q),
    );
  }, [counselors, searchQuery]);

  const handleAddNotes = useCallback((appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setPreAppointmentNotes(appointment.notes || '');
    setShowNotesModal(true);
  }, []);

  const savePreAppointmentNotes = useCallback(async () => {
    if (!selectedAppointment) return;
    try {
      await updateNotesMutation.mutateAsync({
        id: selectedAppointment.id,
        notes: preAppointmentNotes,
      });
      setShowNotesModal(false);
      setSelectedAppointment(null);
      toast.success('Pre-appointment notes saved successfully!');
    } catch (error) {
      console.error('Error saving notes:', error);
      toast.error('Failed to save notes. Please try again.');
    }
  }, [selectedAppointment, preAppointmentNotes, updateNotesMutation]);

  const exportToGoogleCalendar = useCallback((appointment: Appointment) => {
    window.open(buildGoogleCalendarUrl(appointment), '_blank');
  }, []);

  const handleOpenMap = useCallback(() => setShowMapModal(true), []);
  const handleCloseMap = useCallback(() => setShowMapModal(false), []);
  const handleCloseNotes = useCallback(() => setShowNotesModal(false), []);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] p-6 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-white/20 mb-4" />
          <div className="h-4 w-48 bg-white/20 rounded mb-2" />
          <div className="h-3 w-32 bg-white/10 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] pt-24 pb-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">My Appointments</h1>
        </div>

        <AppointmentsToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onOpenMap={handleOpenMap}
        />

        <AnimatePresence mode="wait">
          {activeTab !== 'counselors' ? (
            <motion.div
              key="appointments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid gap-4"
            >
              {filteredAppointments.length === 0 ? (
                <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-12 text-center">
                  <FiCalendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-medium text-white mb-2">No appointments found</h3>
                  <p className="text-gray-300 mb-6">
                    {activeTab === 'upcoming'
                      ? "You don't have any upcoming appointments."
                      : 'No appointment history available.'}
                  </p>
                  <Link href="/appointments/book">
                    <button
                      type="button"
                      className="px-6 py-3 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium transition"
                    >
                      Book Your First Appointment
                    </button>
                  </Link>
                </div>
              ) : (
                filteredAppointments.map((appointment: Appointment) => (
                  <AppointmentCardItem
                    key={appointment.id}
                    appointment={appointment}
                    onEditNotes={handleAddNotes}
                    onExportCalendar={exportToGoogleCalendar}
                  />
                ))
              )}
            </motion.div>
          ) : (
            <motion.div
              key="counselors"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
            >
              {filteredCounselors.map((counselor: Counselor) => (
                <CounselorDirectoryCard key={counselor.id} counselor={counselor} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <AppointmentNotesModal
          isOpen={showNotesModal}
          appointment={selectedAppointment}
          notes={preAppointmentNotes}
          onChangeNotes={setPreAppointmentNotes}
          onClose={handleCloseNotes}
          onSave={savePreAppointmentNotes}
        />

        <AppointmentMapModal isOpen={showMapModal} onClose={handleCloseMap} />
      </div>
    </div>
  );
}
