'use client';

import { FiX } from 'react-icons/fi';
import type { ActionMode, Appointment } from '../types';

interface AppointmentActionModalProps {
  mode: ActionMode;
  appointment: Appointment;
  rescheduleDate: string;
  rescheduleTime: string;
  actionNote: string;
  isSubmitting: boolean;
  onRescheduleDateChange: (value: string) => void;
  onRescheduleTimeChange: (value: string) => void;
  onActionNoteChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export default function AppointmentActionModal({
  mode,
  appointment,
  rescheduleDate,
  rescheduleTime,
  actionNote,
  isSubmitting,
  onRescheduleDateChange,
  onRescheduleTimeChange,
  onActionNoteChange,
  onClose,
  onSubmit,
}: AppointmentActionModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#001A4D] shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {mode === 'complete' && 'Complete Appointment'}
              {mode === 'reschedule' && 'Reschedule Appointment'}
              {mode === 'cancel' && 'Cancel Appointment'}
              {mode === 'no_show' && 'Mark as No-Show'}
            </h2>
            <p className="mt-1 text-sm text-white/60">
              Appointment #{appointment.appointment_id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/20 p-2 text-white/70 hover:text-white"
            aria-label="Close action dialog"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-white/75">
            <div>Patient: {appointment.patient_name || appointment.patient_id_hash}</div>
            <div className="mt-1 text-white/60">
              Current schedule: {appointment.date} at {appointment.time}
            </div>
          </div>

          {mode === 'reschedule' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm text-white/80">
                New Date
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => onRescheduleDateChange(e.target.value)}
                  className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm text-white/80">
                New Time
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => onRescheduleTimeChange(e.target.value)}
                  className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
                />
              </label>
            </div>
          )}

          {(mode === 'complete' || mode === 'reschedule') && (
            <label className="flex flex-col gap-1 text-sm text-white/80">
              Session Note (optional)
              <textarea
                value={actionNote}
                onChange={(e) => onActionNoteChange(e.target.value)}
                rows={3}
                className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder:text-white/50 focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
                placeholder="Add a short note for the appointment record"
              />
            </label>
          )}

          {mode === 'cancel' && (
            <p className="text-sm text-red-200/90 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              This action will remove the appointment from the schedule.
            </p>
          )}

          {mode === 'no_show' && (
            <p className="text-sm text-orange-200/90 bg-orange-500/10 border border-orange-500/30 rounded-lg p-3">
              Records that the patient did not attend. The slot counts as missed — consider reaching out before rescheduling.
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 p-5">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-white/20 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10"
          >
            Back
          </button>
          <button
            onClick={onSubmit}
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-50 ${
              mode === 'cancel'
                ? 'bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200'
                : 'bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 text-[#FFCA40]'
            }`}
          >
            {isSubmitting
              ? 'Processing...'
              : mode === 'complete'
                ? 'Confirm Complete'
                : mode === 'reschedule'
                  ? 'Confirm Reschedule'
                  : mode === 'no_show'
                    ? 'Confirm No-Show'
                    : 'Confirm Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}
