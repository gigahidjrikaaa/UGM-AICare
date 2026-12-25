'use client';

import { memo } from 'react';
import { FiCheckCircle, FiEdit, FiMapPin, FiUser, FiUserX, FiXCircle } from 'react-icons/fi';
import { statusColors, typeIcons } from '../utils';
import type { ActionMode, Appointment } from '../types';

interface AppointmentCardProps {
  appointment: Appointment;
  isActionLoading: boolean;
  onAction: (mode: ActionMode, appointment: Appointment) => void;
}

const AppointmentCard = memo(function AppointmentCard({
  appointment,
  isActionLoading,
  onAction,
}: AppointmentCardProps) {
  const TypeIcon = typeIcons[appointment.type];

  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="shrink-0 text-center bg-[#FFCA40]/10 rounded-xl p-4 min-w-30">
          <div className="text-2xl font-bold text-[#FFCA40]">
            {new Date(appointment.date + 'T00:00:00').getDate()}
          </div>
          <div className="text-xs text-white/70 uppercase">
            {new Date(appointment.date + 'T00:00:00').toLocaleDateString('en-US', {
              month: 'short',
            })}
          </div>
          <div className="mt-2 pt-2 border-t border-white/10">
            <div className="text-sm font-medium text-white">{appointment.time}</div>
            <div className="text-xs text-white/60">{appointment.duration_minutes}m</div>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-mono text-white/90">{appointment.appointment_id}</span>
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium border ${statusColors[appointment.status]}`}
            >
              {appointment.status.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <FiUser className="w-4 h-4 text-white/40" />
            <span className="text-sm text-white/90">
              {appointment.patient_name || appointment.patient_id_hash}
            </span>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm text-white/70">
              <TypeIcon className="w-4 h-4 text-[#FFCA40]" />
              <span>{appointment.type.replace('_', ' ')}</span>
            </div>
            {appointment.location && (
              <div className="flex items-center gap-2 text-sm text-white/70">
                <FiMapPin className="w-4 h-4 text-[#FFCA40]" />
                <span>{appointment.location}</span>
              </div>
            )}
          </div>

          {appointment.notes && (
            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-sm text-white/70">{appointment.notes}</p>
            </div>
          )}
        </div>

        <div className="shrink-0 flex flex-col gap-2">
          {appointment.status === 'scheduled' && (
            <>
              <button
                onClick={() => onAction('complete', appointment)}
                disabled={isActionLoading}
                className="px-4 py-2 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded-lg text-sm font-medium text-[#FFCA40] transition-all flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <FiCheckCircle className="w-4 h-4" />
                {isActionLoading ? 'Processing...' : 'Complete'}
              </button>
              <button
                onClick={() => onAction('reschedule', appointment)}
                disabled={isActionLoading}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-sm text-white/70 hover:text-white transition-all flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <FiEdit className="w-4 h-4" />
                Reschedule
              </button>
              <button
                onClick={() => onAction('cancel', appointment)}
                disabled={isActionLoading}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-sm text-red-300 transition-all flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <FiXCircle className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={() => onAction('no_show', appointment)}
                disabled={isActionLoading}
                className="px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 rounded-lg text-sm text-orange-300 transition-all flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <FiUserX className="w-4 h-4" />
                No-show
              </button>
            </>
          )}
          {appointment.status === 'completed' && appointment.notes && (
            <div className="px-4 py-2 bg-white/5 border border-white/20 rounded-lg text-sm text-white/70">
              <span className="text-xs text-white/50 block mb-1">Notes:</span>
              {appointment.notes}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default AppointmentCard;
