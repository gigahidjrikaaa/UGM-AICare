'use client';

import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import type { Appointment } from '@/lib/appointments-api';

interface AppointmentNotesModalProps {
  isOpen: boolean;
  appointment: Appointment | null;
  notes: string;
  onChangeNotes: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function AppointmentNotesModal({
  isOpen,
  appointment,
  notes,
  onChangeNotes,
  onClose,
  onSave,
}: AppointmentNotesModalProps) {
  return (
    <AccessibleDialog
      open={Boolean(isOpen && appointment)}
      onClose={onClose}
      title="Pre-Appointment Notes"
      description={
        appointment
          ? `Share information that ${appointment.counselor.name} should know before your session`
          : undefined
      }
      closeLabel="Close notes modal"
      size="2xl"
      overlayClassName="bg-black/50"
      panelClassName="bg-[#001D58] border-white/20 max-h-[80vh]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={`px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className={`px-6 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            Save Notes
          </button>
        </>
      }
    >
      <div>
        <label htmlFor="pre-notes" className="block text-white font-medium mb-2">
          Your Notes
        </label>
        <textarea
          id="pre-notes"
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="Share any concerns, symptoms, or topics you'd like to discuss..."
          className="w-full bg-white/5 border border-white/20 rounded-lg p-3 text-white placeholder-gray-400 min-h-[200px] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]"
        />
      </div>
    </AccessibleDialog>
  );
}
