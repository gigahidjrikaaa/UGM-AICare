'use client';

import { memo } from 'react';
import { FiCalendar, FiX } from 'react-icons/fi';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { AdminSelect, AdminSelectOption } from '@/components/ui/admin/kit';
import { formatDate, formatTime, type Appointment } from '../types';

interface AppointmentTableRowProps {
  appointment: Appointment;
  onSelect: (appointment: Appointment) => void;
  onUpdateStatus: (id: number, status: string) => void;
  onRequestDelete: (appointment: Appointment) => void;
}

const AppointmentTableRow = memo(function AppointmentTableRow({
  appointment,
  onSelect,
  onUpdateStatus,
  onRequestDelete,
}: AppointmentTableRowProps) {
  return (
    <tr className="hover:bg-white/5 transition-colors">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 rounded-full overflow-hidden border border-white/15 bg-white/5">
            <UserAvatar
              src={appointment.user.avatar_url}
              email={appointment.user.email}
              initialsClassName="text-sm"
            />
          </div>
          <div>
            <div className="text-sm font-medium text-white">
              {appointment.user.email || 'Unknown'}
            </div>
            <div className="text-xs text-white/60">User #{appointment.user.id}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white">{appointment.counselor.name}</div>
        <div className="text-xs text-white/60">
          {appointment.counselor.specialization || 'General practice'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white">
          {formatDate(appointment.appointment_datetime)}
        </div>
        <div className="text-xs text-white/60">
          {formatTime(appointment.appointment_datetime)}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className="text-sm text-white/80">{appointment.appointment_type}</span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <AdminSelect
          value={appointment.status}
          onChange={(e) => onUpdateStatus(appointment.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Update status for appointment ${appointment.id}`}
          className="w-auto px-3 py-1.5"
        >
          <AdminSelectOption value="scheduled">Scheduled</AdminSelectOption>
          <AdminSelectOption value="completed">Completed</AdminSelectOption>
          <AdminSelectOption value="cancelled">Cancelled</AdminSelectOption>
        </AdminSelect>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(appointment);
            }}
            className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title="View details"
          >
            <FiCalendar className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRequestDelete(appointment);
            }}
            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
            title="Delete"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
});

interface AppointmentTableProps {
  appointments: Appointment[];
  onSelect: (appointment: Appointment) => void;
  onUpdateStatus: (id: number, status: string) => void;
  onRequestDelete: (appointment: Appointment) => void;
}

export function AppointmentTable({
  appointments,
  onSelect,
  onUpdateStatus,
  onRequestDelete,
}: AppointmentTableProps) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/10">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Patient
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Counselor
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Date &amp; Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-white/60 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {appointments.map((appointment) => (
              <AppointmentTableRow
                key={appointment.id}
                appointment={appointment}
                onSelect={onSelect}
                onUpdateStatus={onUpdateStatus}
                onRequestDelete={onRequestDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
