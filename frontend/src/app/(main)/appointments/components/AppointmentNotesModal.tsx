'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { FiXCircle } from 'react-icons/fi';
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
    <AnimatePresence>
      {isOpen && appointment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-[#001D58] rounded-xl border border-white/20 p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Pre-Appointment Notes</h2>
                <p className="text-sm text-gray-300">
                  Share information that {appointment.counselor.name} should know before your session
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-white"
                aria-label="Close notes modal"
              >
                <FiXCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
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

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSave}
                className="px-6 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium transition"
              >
                Save Notes
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
