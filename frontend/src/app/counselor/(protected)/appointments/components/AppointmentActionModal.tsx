'use client';

import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import type { ActionMode, Appointment } from '../types';

interface AppointmentActionModalProps {
  open?: boolean;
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

const MODE_TITLES: Record<ActionMode, string> = {
  complete: 'Complete Appointment',
  reschedule: 'Reschedule Appointment',
  cancel: 'Cancel Appointment',
  no_show: 'Mark as No-Show',
};

const SUBMIT_LABELS: Record<ActionMode, string> = {
  complete: 'Confirm Complete',
  reschedule: 'Confirm Reschedule',
  no_show: 'Confirm No-Show',
  cancel: 'Confirm Cancel',
};

export default function AppointmentActionModal({
  open = true,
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
    <AccessibleDialog
      open={open}
      onClose={onClose}
      title={MODE_TITLES[mode]}
      description={`Appointment #${appointment.appointment_id}`}
      closeLabel="Close action dialog"
      size="lg"
      panelClassName="bg-[#001A4D] border-white/15"
      bodyClassName="space-y-4 p-5"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 border border-white/20 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            Back
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 ${FOCUS_RING} ${
              mode === 'cancel'
                ? 'bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200'
                : 'bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 text-[#FFCA40]'
            }`}
          >
            {isSubmitting ? 'Processing...' : SUBMIT_LABELS[mode]}
          </button>
        </>
      }
    >
      <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-white/75">
        <div>Patient: {appointment.patient_name || appointment.patient_id_hash}</div>
        <div className="mt-1 text-white/60">
          Current schedule: {appointment.date} at {appointment.time}
        </div>
      </div>

      {mode === 'reschedule' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 text-sm text-white/80">
            <label htmlFor="appointment-reschedule-date">New Date</label>
            <input
              id="appointment-reschedule-date"
              type="date"
              value={rescheduleDate}
              onChange={(e) => onRescheduleDateChange(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            />
          </div>
          <div className="flex flex-col gap-1 text-sm text-white/80">
            <label htmlFor="appointment-reschedule-time">New Time</label>
            <input
              id="appointment-reschedule-time"
              type="time"
              value={rescheduleTime}
              onChange={(e) => onRescheduleTimeChange(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            />
          </div>
        </div>
      )}

      {(mode === 'complete' || mode === 'reschedule') && (
        <div className="flex flex-col gap-1 text-sm text-white/80">
          <label htmlFor="appointment-action-note">Session Note (optional)</label>
          <textarea
            id="appointment-action-note"
            value={actionNote}
            onChange={(e) => onActionNoteChange(e.target.value)}
            rows={3}
            className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder:text-white/50 focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            placeholder="Add a short note for the appointment record"
          />
        </div>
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
    </AccessibleDialog>
  );
}
