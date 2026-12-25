'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiCalendar, FiClock, FiDownload, FiFileText, FiMapPin, FiUser } from 'react-icons/fi';
import type { Appointment } from '@/lib/appointments-api';
import { DEFAULT_APPOINTMENT_LOCATION } from '../constants';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';

interface AppointmentCardItemProps {
  appointment: Appointment;
  onEditNotes: (appointment: Appointment) => void;
  onExportCalendar: (appointment: Appointment) => void;
}

export const AppointmentCardItem = React.memo(function AppointmentCardItem({
  appointment,
  onEditNotes,
  onExportCalendar,
}: AppointmentCardItemProps) {
  const appointmentDate = new Date(appointment.appointment_datetime);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6 hover:bg-white/15 transition"
    >
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex items-start gap-4 flex-1">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-white/20 flex-shrink-0">
            <div className="w-full h-full bg-gradient-to-br from-[#173a7a] to-[#0a2a6e] flex items-center justify-center">
              <FiUser className="text-2xl text-white/70" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-1">{appointment.counselor.name}</h3>
            <p className="text-sm text-gray-300 mb-2">{appointment.counselor.specialization}</p>
            <div className="flex flex-wrap gap-2 mb-3">
              <AppointmentStatusBadge status={appointment.status} />
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-400">
                {appointment.appointment_type.name}
              </span>
            </div>
            <div className="flex flex-col gap-2 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <FiCalendar className="w-4 h-4 text-[#FFCA40]" />
                {format(appointmentDate, 'EEEE, d MMMM yyyy', { locale: id })}
              </div>
              <div className="flex items-center gap-2">
                <FiClock className="w-4 h-4 text-[#FFCA40]" />
                {format(appointmentDate, 'HH:mm')} WIB
              </div>
              <div className="flex items-center gap-2">
                <FiMapPin className="w-4 h-4 text-[#FFCA40]" />
                {DEFAULT_APPOINTMENT_LOCATION.name}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 min-w-[180px]">
          <button
            type="button"
            onClick={() => onEditNotes(appointment)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition text-sm"
          >
            <FiFileText className="w-4 h-4" />
            {appointment.notes ? 'Edit Notes' : 'Add Notes'}
          </button>
          <button
            type="button"
            onClick={() => onExportCalendar(appointment)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition text-sm"
          >
            <FiDownload className="w-4 h-4" />
            Add to Calendar
          </button>
          {appointment.status === 'scheduled' && (
            <Link href={`/appointments/book?reschedule=${appointment.id}`}>
              <button
                type="button"
                className="w-full px-4 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium transition text-sm"
              >
                Reschedule
              </button>
            </Link>
          )}
        </div>
      </div>

      {appointment.notes && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-xs text-gray-400 mb-1">Pre-appointment notes:</p>
          <p className="text-sm text-gray-200">{appointment.notes}</p>
        </div>
      )}
    </motion.div>
  );
});
