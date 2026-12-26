'use client';

import { FiCheck } from 'react-icons/fi';

const STEPS = [
  { num: 1, label: 'Select Date & Time' },
  { num: 2, label: 'Choose Provider' },
  { num: 3, label: 'Confirm' },
] as const;

export function BookingProgressStepper({ step }: { step: number }) {
  const progressWidth = step <= 1 ? '0%' : step === 2 ? '50%' : '100%';

  return (
    <nav aria-label="Booking progress" className="mb-8">
      <div className="relative mx-auto max-w-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[16.666%] right-[16.666%] top-4 h-0.5 -translate-y-1/2 bg-white/20"
        >
          <div
            className="h-full bg-[#FFCA40] transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            style={{ width: progressWidth }}
          />
        </div>

        <ol className="relative z-10 grid grid-cols-3">
          {STEPS.map((s) => (
            <li
              key={s.num}
              aria-current={step === s.num ? 'step' : undefined}
              className="flex flex-col items-center text-center"
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full font-medium transition-[background-color,color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                  step === s.num
                    ? 'bg-[#FFCA40] text-[#001D58]'
                    : step > s.num
                      ? 'bg-emerald-500 text-white'
                      : 'border border-white/25 bg-[#0a2a66] text-white/70'
                }`}
              >
                {step > s.num ? <FiCheck aria-hidden="true" /> : s.num}
              </div>
              <span
                className={`mt-2 px-1 text-xs ${
                  step >= s.num ? 'text-white' : 'text-white/60'
                }`}
              >
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
