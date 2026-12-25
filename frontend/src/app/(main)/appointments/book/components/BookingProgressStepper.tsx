'use client';

import { FiCheck } from 'react-icons/fi';

const STEPS = [
  { num: 1, label: 'Select Date & Time' },
  { num: 2, label: 'Choose Provider' },
  { num: 3, label: 'Confirm' },
] as const;

export function BookingProgressStepper({ step }: { step: number }) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between max-w-md mx-auto">
        {STEPS.map((s) => (
          <div key={s.num} className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-medium ${
                step === s.num
                  ? 'bg-[#FFCA40] text-[#001D58]'
                  : step > s.num
                    ? 'bg-green-500 text-white'
                    : 'bg-white/20 text-white/60'
              }`}
            >
              {step > s.num ? <FiCheck /> : s.num}
            </div>
            <span className={`text-xs mt-2 ${step >= s.num ? 'text-white' : 'text-white/60'}`}>
              {s.label}
            </span>
          </div>
        ))}

        <div className="absolute left-0 right-0 flex justify-center">
          <div className="h-0.5 bg-white/20 w-32 sm:w-52 -z-10 mt-4">
            <div
              className={`h-full bg-[#FFCA40] ${
                step === 1 ? 'w-0' : step === 2 ? 'w-1/2' : 'w-full'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
