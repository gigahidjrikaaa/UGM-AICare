'use client';

import dynamic from 'next/dynamic';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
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
    <AccessibleDialog
      open={isOpen}
      onClose={onClose}
      title="Appointment Location"
      description={DEFAULT_APPOINTMENT_LOCATION.address}
      closeLabel="Close map modal"
      size="4xl"
      overlayClassName="bg-black/50"
      panelClassName="bg-[#001D58] border-white/20"
      footer={
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${DEFAULT_APPOINTMENT_LOCATION.lat},${DEFAULT_APPOINTMENT_LOCATION.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex-1 px-4 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium text-center transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
        >
          Get Directions
        </a>
      }
    >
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
    </AccessibleDialog>
  );
}
