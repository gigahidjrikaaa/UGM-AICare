'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { FiCalendar, FiClock, FiUser } from 'react-icons/fi';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { StatusChip } from '@/components/ui/admin/kit';
import { formatDate, formatTime, type Appointment } from '../types';

interface AppointmentCardItemProps {
  appointment: Appointment;
  onSelect: (appointment: Appointment) => void;
}

export const AppointmentCardItem = memo(function AppointmentCardItem({
  appointment,
  onSelect,
}: AppointmentCardItemProps) {
  const isPast = new Date(appointment.appointment_datetime) < new Date();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-xl p-5 hover:bg-white/10 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer group"
      onClick={() => onSelect(appointment)}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 rounded-full overflow-hidden border border-white/15 bg-white/5 shrink-0">
            <UserAvatar
              src={appointment.user.avatar_url}
              email={appointment.user.email}
              initialsClassName="text-base"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {appointment.user.email || 'Unknown'}
            </div>
            <div className="text-xs text-white/60">Patient</div>
          </div>
        </div>
        <StatusChip status={appointment.status} />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-white/80">
          <FiCalendar className="h-4 w-4 text-white/40" />
          <span>{formatDate(appointment.appointment_datetime)}</span>
          {isPast && <span className="text-xs text-red-300">(Past)</span>}
        </div>
        <div className="flex items-center gap-2 text-sm text-white/80">
          <FiClock className="h-4 w-4 text-white/40" />
          <span>{formatTime(appointment.appointment_datetime)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-white/80">
          <FiUser className="h-4 w-4 text-white/40" />
          <span className="truncate">{appointment.counselor.name}</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/10">
        <span className="text-xs text-white/60">Type: </span>
        <span className="text-xs text-[#FFCA40] font-medium">
          {appointment.appointment_type}
        </span>
      </div>

      {appointment.notes && (
        <div className="mt-3 text-xs text-white/50 line-clamp-2">
          {appointment.notes}
        </div>
      )}
    </motion.div>
  );
});
