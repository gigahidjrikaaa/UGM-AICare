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
    <div className="rounded-xl bg-[#021029]/70 p-4 border border-white/[0.06] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 motion-reduce:transition-none">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <p className="font-medium text-[#F8FAFC]">
              {appointment.user.name || appointment.user.email || 'Patient'}
            </p>
            <span
              className={`rounded-lg px-2 py-0.5 text-[11px] font-medium border ${
                appointment.status === 'scheduled'
                  ? 'border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]'
                  : 'border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              {appointment.status}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <FiClock className="h-3 w-3" />
              {formatAppointmentTime(appointment.appointment_datetime)}
            </span>
            <span>{appointment.duration_minutes} min</span>
          </div>
          {appointment.notes ? (
            <p className="mt-2 text-sm text-slate-300">{appointment.notes}</p>
          ) : null}
        </div>

        <Link
          href="/counselor/appointments"
          className="rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-3 py-1.5 text-xs font-semibold text-[#FFCA40] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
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
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#F8FAFC]">Today&apos;s Appointments</h2>
          <p className="mt-0.5 text-xs text-slate-400">{dashboardDateLabel}</p>
        </div>
        <FiCalendar className="h-5 w-5 text-[#FFCA40]" />
      </div>

      {isLoading && !hasAppointments ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/70" />
          <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/70" />
          <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/70" />
        </div>
      ) : !hasAppointments ? (
        <div className="rounded-xl bg-[#021029]/70 py-12 text-center">
          <FiCheckCircle className="mx-auto mb-3 h-10 w-10 text-[#6EC4A7]/50" />
          <p className="text-sm text-slate-300">No appointments scheduled for today</p>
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
