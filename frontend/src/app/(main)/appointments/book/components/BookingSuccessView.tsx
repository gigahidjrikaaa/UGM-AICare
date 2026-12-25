'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiCheck } from 'react-icons/fi';
import type { AppointmentType, Counselor } from '@/lib/appointments-api';
import type { TimeSlotOption } from '../constants';

interface BookingSuccessViewProps {
  selectedCounselor: Counselor | null;
  selectedDate: string | null;
  selectedTime: TimeSlotOption | null;
  selectedType: AppointmentType | null;
  onBookAnother: () => void;
}

export function BookingSuccessView({
  selectedCounselor,
  selectedDate,
  selectedTime,
  selectedType,
  onBookAnother,
}: BookingSuccessViewProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] p-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8 max-w-lg w-full text-center"
      >
        <div className="bg-green-500/20 rounded-full p-4 w-20 h-20 mx-auto mb-6 flex items-center justify-center">
          <FiCheck className="text-green-400 text-4xl" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Appointment Scheduled!</h2>
        <p className="text-gray-200 mb-6">
          Your appointment has been successfully booked with {selectedCounselor?.name} on{' '}
          {selectedDate && format(new Date(selectedDate), 'EEEE, d MMMM yyyy', { locale: id })} at{' '}
          {selectedTime?.time}.
        </p>
        <div className="bg-white/5 border border-white/10 rounded-lg p-4 mb-6 text-left">
          <p className="text-sm text-gray-300 mb-1">
            <strong>Appointment Type:</strong> {selectedType?.name}
          </p>
          <p className="text-sm text-gray-300 mb-1">
            <strong>Duration:</strong> {selectedType?.duration_minutes} minutes
          </p>
          <p className="text-sm text-gray-300">
            <strong>Location:</strong> Gadjah Mada Medical Center, Psychology Dept., 2nd Floor
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/aika">
            <button
              type="button"
              className="px-6 py-3 bg-[#FFCA40] text-[#001D58] rounded-lg font-medium"
            >
              Talk to Aika
            </button>
          </Link>
          <Link href="/appointments">
            <button
              type="button"
              className="px-6 py-3 bg-white/20 text-white rounded-lg font-medium"
              onClick={onBookAnother}
            >
              Book Another Appointment
            </button>
          </Link>
        </div>
        <p className="text-xs text-gray-400 mt-6">
          You will receive a confirmation email shortly. Please arrive 15 minutes early.
        </p>
      </motion.div>
    </div>
  );
}
