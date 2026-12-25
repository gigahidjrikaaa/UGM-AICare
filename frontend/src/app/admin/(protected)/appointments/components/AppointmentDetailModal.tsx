'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { FiCalendar, FiCheck, FiClock, FiX } from 'react-icons/fi';
import {
  AdminButton,
  AdminSelect,
  AdminSelectOption,
  StatusChip,
} from '@/components/ui/admin/kit';
import { formatDate, formatTime, type Appointment } from '../types';

interface AppointmentDetailModalProps {
  appointment: Appointment;
  onClose: () => void;
  onUpdateStatus: (id: number, status: string) => void;
  onRequestDelete: (appointment: Appointment) => void;
}

export function AppointmentDetailModal({
  appointment,
  onClose,
  onUpdateStatus,
  onRequestDelete,
}: AppointmentDetailModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="bg-[#0b193d] backdrop-blur-md rounded-xl border border-white/20 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/20 flex items-center justify-between sticky top-0 bg-[#0b193d]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <FiCalendar className="h-5 w-5 text-[#FFCA40]" />
            <h3 className="text-lg font-semibold text-white">Appointment Details</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
            aria-label="Close modal"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wide text-white/60 mb-3">
              Patient Information
            </div>
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 rounded-full overflow-hidden border border-white/15 bg-white/5 shrink-0">
                {appointment.user.avatar_url ? (
                  <Image
                    src={appointment.user.avatar_url}
                    alt={`Avatar for ${appointment.user.email || 'user'}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#FFCA40]/10 text-xl font-semibold text-[#FFCA40]">
                    {(appointment.user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <div className="text-base font-semibold text-white">
                  {appointment.user.email || 'Unknown'}
                </div>
                <div className="text-sm text-white/60">
                  User ID: {appointment.user.id}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wide text-white/60 mb-3">
              Counselor
            </div>
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 rounded-full overflow-hidden border border-white/15 bg-white/5 shrink-0">
                {appointment.counselor.image_url ? (
                  <Image
                    src={appointment.counselor.image_url}
                    alt={`Avatar for ${appointment.counselor.name}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-white/10 text-xl font-semibold text-white/70">
                    {(appointment.counselor.name || 'P').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <div className="text-base font-semibold text-white">
                  {appointment.counselor.name}
                </div>
                <div className="text-sm text-white/60">
                  {appointment.counselor.specialization || 'General practice'}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
                Date
              </div>
              <div className="flex items-center gap-2 text-white">
                <FiCalendar className="h-4 w-4 text-white/60" />
                <span className="font-medium">
                  {formatDate(appointment.appointment_datetime)}
                </span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
                Time
              </div>
              <div className="flex items-center gap-2 text-white">
                <FiClock className="h-4 w-4 text-white/60" />
                <span className="font-medium">
                  {formatTime(appointment.appointment_datetime)}
                </span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
                Type
              </div>
              <div className="text-[#FFCA40] font-medium">
                {appointment.appointment_type}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
                Status
              </div>
              <StatusChip status={appointment.status} />
            </div>
          </div>

          {appointment.notes && (
            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
                Notes
              </div>
              <p className="text-white/80 whitespace-pre-wrap">
                {appointment.notes}
              </p>
            </div>
          )}

          <div className="bg-white/5 border border-white/10 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wide text-white/60 mb-2">
              Metadata
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-white/60">Appointment ID</span>
                <span className="text-white font-mono">#{appointment.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Created At</span>
                <span className="text-white">
                  {new Date(appointment.created_at).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wide text-white/60 mb-3">
              Update Status
            </div>
            <AdminSelect
              value={appointment.status}
              onChange={(e) => onUpdateStatus(appointment.id, e.target.value)}
              aria-label="Update appointment status"
            >
              <AdminSelectOption value="scheduled">Scheduled</AdminSelectOption>
              <AdminSelectOption value="completed">Completed</AdminSelectOption>
              <AdminSelectOption value="cancelled">Cancelled</AdminSelectOption>
            </AdminSelect>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/20 flex items-center justify-between bg-white/5">
          <AdminButton
            variant="danger"
            onClick={() => onRequestDelete(appointment)}
          >
            Delete Appointment
          </AdminButton>
          <div className="flex items-center gap-3">
            <AdminButton onClick={onClose}>Close</AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => {
                const status =
                  appointment.status === 'completed' ? 'scheduled' : 'completed';
                onUpdateStatus(appointment.id, status);
              }}
            >
              {appointment.status === 'completed' ? (
                <>
                  <FiX className="h-4 w-4" />
                  Mark Incomplete
                </>
              ) : (
                <>
                  <FiCheck className="h-4 w-4" />
                  Mark Complete
                </>
              )}
            </AdminButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
