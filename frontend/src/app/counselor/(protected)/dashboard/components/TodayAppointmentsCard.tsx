'use client';

import { memo } from 'react';
import Link from 'next/link';
import { FiCalendar, FiCheckCircle, FiClock } from 'react-icons/fi';
import type { TodayAppointment } from '../types';

const APPOINTMENT_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
});

const formatAppointmentTime = (dateTimeIso: string) => {
  const date = new Date(dateTimeIso);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return APPOINTMENT_TIME_FORMATTER.format(date);
};

const AppointmentRow = memo(function AppointmentRow({
  appointment,
}: {
  appointment: TodayAppointment;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <p className="font-medium text-white">
              {appointment.user.name || appointment.user.email || 'Patient'}
            </p>
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                appointment.status === 'scheduled'
                  ? 'border border-blue-500/30 bg-blue-500/15 text-blue-300'
                  : 'border border-white/15 bg-white/10 text-white/60'
              }`}
            >
              {appointment.status}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-white/60">
            <span className="inline-flex items-center gap-1">
              <FiClock className="h-3 w-3" />
              {formatAppointmentTime(appointment.appointment_datetime)}
            </span>
            <span>{appointment.duration_minutes} min</span>
          </div>
          {appointment.notes ? (
            <p className="mt-2 text-sm text-white/50">{appointment.notes}</p>
          ) : null}
        </div>

        <Link
          href="/counselor/appointments"
          className="rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/15 px-3 py-1.5 text-sm font-medium text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/25"
        >
          View
        </Link>
      </div>
    </div>
  );
});

interface TodayAppointmentsCardProps {
  dashboardDateLabel: string;
  isLoading: boolean;
  appointments: TodayAppointment[];
}

export default function TodayAppointmentsCard({
  dashboardDateLabel,
  isLoading,
  appointments,
}: TodayAppointmentsCardProps) {
  const hasAppointments = appointments.length > 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Today&apos;s Appointments</h2>
          <p className="mt-1 text-sm text-white/55">{dashboardDateLabel}</p>
        </div>
        <FiCalendar className="h-6 w-6 text-[#FFCA40]" />
      </div>

      {isLoading && !hasAppointments ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          <div className="h-24 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          <div className="h-24 animate-pulse rounded-xl border border-white/10 bg-white/5" />
        </div>
      ) : !hasAppointments ? (
        <div className="rounded-xl border border-white/10 bg-white/5 py-12 text-center">
          <FiCheckCircle className="mx-auto mb-3 h-12 w-12 text-white/30" />
          <p className="text-white/65">No appointments scheduled for today</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appointment) => (
            <AppointmentRow key={appointment.id} appointment={appointment} />
          ))}
        </div>
      )}
    </div>
  );
}
