'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FiUser } from 'react-icons/fi';
import type { AppointmentType, Counselor } from '@/lib/appointments-api';

interface ProviderTypeStepProps {
  counselors: Counselor[];
  isLoadingCounselors: boolean;
  selectedCounselor: Counselor | null;
  onSelectCounselor: (counselor: Counselor) => void;
  appointmentTypes: AppointmentType[];
  isLoadingTypes: boolean;
  selectedType: AppointmentType | null;
  onSelectType: (type: AppointmentType) => void;
  lockedForReschedule?: boolean;
  onBack: () => void;
  onContinue: () => void;
}

const CounselorOptionButton = React.memo(function CounselorOptionButton({
  counselor,
  selected,
  disabled,
  onSelect,
}: {
  counselor: Counselor;
  selected: boolean;
  disabled?: boolean;
  onSelect: (c: Counselor) => void;
}) {
  const isDisabled = disabled || !counselor.is_available;
  return (
    <button
      type="button"
      onClick={() => !isDisabled && onSelect(counselor)}
      disabled={isDisabled}
      className={`p-4 rounded-lg flex items-center transition ${
        selected
          ? 'bg-[#FFCA40]/20 border-2 border-[#FFCA40]'
          : !isDisabled
            ? 'bg-white/5 border border-white/10 hover:bg-white/10'
            : 'bg-white/5 border border-white/10 opacity-50 cursor-not-allowed'
      }`}
    >
      <div className="w-16 h-16 rounded-full overflow-hidden bg-white/20 flex-shrink-0 mr-4">
        <div className="w-full h-full bg-gradient-to-br from-[#173a7a] to-[#0a2a6e] flex items-center justify-center">
          <FiUser className="text-2xl text-white/70" />
        </div>
      </div>
      <div className="text-left">
        <h4 className="font-medium text-white">{counselor.name}</h4>
        <p className="text-sm text-gray-300">{counselor.specialization || 'Counselor'}</p>
        {!counselor.is_available && (
          <span className="text-xs text-red-300 mt-1 block">Currently unavailable</span>
        )}
      </div>
    </button>
  );
});

const AppointmentTypeButton = React.memo(function AppointmentTypeButton({
  type,
  selected,
  disabled,
  onSelect,
}: {
  type: AppointmentType;
  selected: boolean;
  disabled?: boolean;
  onSelect: (t: AppointmentType) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onSelect(type)}
      disabled={disabled}
      className={`p-4 rounded-lg text-left transition ${
        selected
          ? 'bg-[#FFCA40]/20 border-2 border-[#FFCA40]'
          : disabled
            ? 'bg-white/5 border border-white/10 opacity-50 cursor-not-allowed'
            : 'bg-white/5 border border-white/10 hover:bg-white/10'
      }`}
    >
      <div className="flex justify-between">
        <h4 className="font-medium text-white">{type.name}</h4>
        <span className="text-sm text-gray-300">{type.duration_minutes} min</span>
      </div>
      <p className="text-xs text-gray-400 mt-1">
        {type.description || 'Standard consultation session'}
      </p>
    </button>
  );
});

export function ProviderTypeStep({
  counselors,
  isLoadingCounselors,
  selectedCounselor,
  onSelectCounselor,
  appointmentTypes,
  isLoadingTypes,
  selectedType,
  onSelectType,
  lockedForReschedule = false,
  onBack,
  onContinue,
}: ProviderTypeStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <h2 className="text-xl font-bold text-white mb-6">
        {lockedForReschedule ? 'Confirm Provider & Session Type' : 'Choose Provider & Session Type'}
      </h2>

      {lockedForReschedule && (
        <div
          role="note"
          className="mb-6 rounded-xl border border-[#75BFFF]/30 bg-[#75BFFF]/10 px-4 py-3 text-sm text-white/85"
        >
          Rescheduling updates your date, time, and notes while keeping your current counselor and session type. To change provider or session type, cancel and create a new booking.
        </div>
      )}

      <div className="mb-8">
        <h3 className="text-white font-medium mb-3">Select a Mental Health Professional</h3>
        {isLoadingCounselors ? (
          <div className="text-center py-8 text-gray-300">Loading counselors...</div>
        ) : counselors.length === 0 ? (
          <div className="text-center py-8 text-gray-300">
            No counselors available at the moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {counselors.map((counselor) => (
              <CounselorOptionButton
                key={counselor.id}
                counselor={counselor}
                selected={selectedCounselor?.id === counselor.id}
                disabled={lockedForReschedule}
                onSelect={onSelectCounselor}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mb-8">
        <h3 className="text-white font-medium mb-3">Select Appointment Type</h3>
        {isLoadingTypes ? (
          <div className="text-center py-8 text-gray-300">Loading appointment types...</div>
        ) : appointmentTypes.length === 0 ? (
          <div className="text-center py-8 text-gray-300">No appointment types available.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {appointmentTypes.map((type) => (
              <AppointmentTypeButton
                key={type.id}
                type={type}
                selected={selectedType?.id === type.id}
                disabled={lockedForReschedule}
                onSelect={onSelectType}
              />
            ))}
          </div>
        )}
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
          onClick={onContinue}
          disabled={!selectedCounselor || !selectedType}
          className={`px-6 py-2 rounded-lg ${
            selectedCounselor && selectedType
              ? 'bg-[#FFCA40] text-[#001D58] hover:bg-[#ffb700]'
              : 'bg-white/10 text-white/50 cursor-not-allowed'
          }`}
        >
          Continue
        </button>
      </div>
    </motion.div>
  );
}
