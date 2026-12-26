'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiCheck } from 'react-icons/fi';
import { FOCUS_RING } from '@/components/ui/a11y';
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
  const router = useRouter();

  const handleBookAnother = () => {
    onBookAnother();
    router.replace('/appointments/book');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] p-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
        className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8 max-w-lg w-full text-center"
      >
        <div className="bg-emerald-500/20 rounded-full p-4 w-20 h-20 mx-auto mb-6 flex items-center justify-center">
          <FiCheck className="text-emerald-400 text-4xl" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-4">Appointment Scheduled!</h1>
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
          <Link
            href="/aika"
            className={`inline-flex items-center justify-center rounded-lg bg-[#FFCA40] px-6 py-3 font-medium text-[#001D58] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#ffd45c] ${FOCUS_RING}`}
          >
            Talk to Aika
          </Link>
          <button
            type="button"
            onClick={handleBookAnother}
            className={`inline-flex items-center justify-center rounded-lg bg-white/20 px-6 py-3 font-medium text-white transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/30 ${FOCUS_RING}`}
          >
            Book Another Appointment
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-6">
          You will receive a confirmation email shortly. Please arrive 15 minutes early.
        </p>
      </motion.div>
    </div>
  );
}
