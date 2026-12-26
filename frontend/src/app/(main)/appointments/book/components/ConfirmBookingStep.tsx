'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiCalendar, FiClock, FiInfo, FiMapPin, FiUser } from 'react-icons/fi';
import type { AppointmentType, Counselor } from '@/lib/appointments-api';
import { SEJIWA, UGM_CRISIS_CENTER } from '@/lib/crisisContacts';
import type { TimeSlotOption } from '../constants';

interface ConfirmBookingStepProps {
  selectedDate: string | null;
  selectedTime: TimeSlotOption | null;
  selectedCounselor: Counselor | null;
  selectedType: AppointmentType | null;
  notes: string;
  onChangeNotes: (value: string) => void;
  loading: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

export function ConfirmBookingStep({
  selectedDate,
  selectedTime,
  selectedCounselor,
  selectedType,
  notes,
  onChangeNotes,
  loading,
  onBack,
  onSubmit,
}: ConfirmBookingStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <h2 className="text-xl font-bold text-white mb-6">Confirm Your Appointment</h2>

      <div className="bg-white/5 border border-white/10 rounded-lg p-6 mb-6">
        <h3 className="font-medium text-white mb-4">Appointment Details</h3>

        <div className="space-y-4">
          <div className="flex">
            <FiCalendar className="text-[#FFCA40] mr-3 mt-1 flex-shrink-0" />
            <div>
              <p className="text-white">
                {selectedDate && format(new Date(selectedDate), 'EEEE, d MMMM yyyy', { locale: id })}
              </p>
              <p className="text-sm text-gray-300">{selectedTime?.time} WIB</p>
            </div>
          </div>

          <div className="flex">
            <FiUser className="text-[#FFCA40] mr-3 mt-1 flex-shrink-0" />
            <div>
              <p className="text-white">{selectedCounselor?.name}</p>
              <p className="text-sm text-gray-300">{selectedCounselor?.specialization}</p>
            </div>
          </div>

          <div className="flex">
            <FiClock className="text-[#FFCA40] mr-3 mt-1 flex-shrink-0" />
            <div>
              <p className="text-white">{selectedType?.name}</p>
              <p className="text-sm text-gray-300">{selectedType?.duration_minutes} minutes</p>
            </div>
          </div>

          <div className="flex">
            <FiMapPin className="text-[#FFCA40] mr-3 mt-1 flex-shrink-0" />
            <div>
              <p className="text-white">Gadjah Mada Medical Center</p>
              <p className="text-sm text-gray-300">Psychology Department, 2nd Floor</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <label htmlFor="notes" className="block text-white font-medium mb-2">
          Additional Notes
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="Share any information that might be helpful for your provider"
          className="w-full bg-white/5 border border-white/20 rounded-lg p-3 text-white placeholder-gray-400"
          rows={4}
        />
      </div>

      <div className="bg-[#173a7a]/50 border border-white/10 rounded-lg p-4 mb-8">
        <div className="flex">
          <FiInfo className="text-[#FFCA40] mr-3 mt-1 flex-shrink-0" />
          <div>
            <h4 className="text-white font-medium">Important Information</h4>
            <ul className="list-disc list-inside text-sm text-gray-300 space-y-1 mt-2">
              <li>Please arrive 15 minutes before your scheduled time</li>
              <li>Bring your UGM student/staff ID card</li>
              <li>Cancellation requires 24-hour notice</li>
              <li>
                For emergencies, contact {UGM_CRISIS_CENTER.title} at{' '}
                <a href={UGM_CRISIS_CENTER.telHref} className="text-[#FFCA40] hover:underline">
                  {UGM_CRISIS_CENTER.displayPhone}
                </a>{' '}
                or SEJIWA{' '}
                <a
                  href={SEJIWA.telHref}
                  aria-label={`${SEJIWA.displayPhone} (${SEJIWA.extensionHintEn})`}
                  className="text-[#FFCA40] hover:underline"
                >
                  {SEJIWA.displayPhone}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex justify-between mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={loading}
          className={`px-6 py-2 bg-[#FFCA40] text-[#001D58] rounded-lg flex items-center ${
            loading ? 'opacity-70' : 'hover:bg-[#ffb700]'
          }`}
        >
          {loading && (
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4 text-[#001D58]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          )}
          {loading ? 'Processing...' : 'Confirm Appointment'}
        </button>
      </div>
    </motion.div>
  );
}
