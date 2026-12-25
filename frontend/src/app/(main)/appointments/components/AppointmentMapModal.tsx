'use client';

import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { FiXCircle } from 'react-icons/fi';
import { DEFAULT_APPOINTMENT_LOCATION } from '../constants';

const AppointmentMap = dynamic(() => import('@/components/appointments/AppointmentMap'), {
  ssr: false,
  loading: () => <div className="h-[400px] bg-white/5 animate-pulse rounded-lg" />,
});

interface AppointmentMapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AppointmentMapModal({ isOpen, onClose }: AppointmentMapModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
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
            className="bg-[#001D58] rounded-xl border border-white/20 p-6 max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Appointment Location</h2>
                <p className="text-sm text-gray-300">{DEFAULT_APPOINTMENT_LOCATION.address}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-white"
                aria-label="Close map modal"
              >
                <FiXCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="rounded-lg overflow-hidden">
              <AppointmentMap
                center={[DEFAULT_APPOINTMENT_LOCATION.lat, DEFAULT_APPOINTMENT_LOCATION.lng]}
                markers={[
                  {
                    position: [DEFAULT_APPOINTMENT_LOCATION.lat, DEFAULT_APPOINTMENT_LOCATION.lng],
                    title: DEFAULT_APPOINTMENT_LOCATION.name,
                    description: DEFAULT_APPOINTMENT_LOCATION.address,
                  },
                ]}
              />
            </div>

            <div className="mt-4 flex gap-3">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${DEFAULT_APPOINTMENT_LOCATION.lat},${DEFAULT_APPOINTMENT_LOCATION.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-4 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium text-center transition"
              >
                Get Directions
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
