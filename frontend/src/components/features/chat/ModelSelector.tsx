// src/components/features/chat/ModelSelector.tsx
import React, { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { cn } from '@/lib/utils';

interface ModelOption {
  value: string;
  label: string;
}

interface ModelSelectorProps {
  model: string;
  setModel: (model: string) => void;
  options: ModelOption[];
  className?: string;
}

const DROPDOWN_VARIANTS: Variants = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.18, ease: SANCTUARY_EASING },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.98,
    transition: { duration: 0.15, ease: SANCTUARY_EASING },
  },
};

export default function ModelSelector({
  model,
  setModel,
  options,
  className,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((opt) => opt.value === model);

  const handleSelect = (value: string) => {
    setModel(value);
    setIsOpen(false);
  };

  return (
    <div className={cn('relative inline-block w-full text-left sm:w-auto', className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={cn(
          'flex min-h-11 w-full items-center justify-between rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2 text-sm font-medium text-[#F8FAFC] sm:w-56 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25',
          SANCTUARY_MOTION.control,
          SANCTUARY_MOTION.press,
          FOCUS_RING,
        )}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : 'Select Model'}
        </span>
        <ChevronDown
          className={cn(
            'ml-2 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
            isOpen && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="listbox"
            variants={DROPDOWN_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute right-0 z-20 mt-2 w-full origin-top-right overflow-hidden rounded-xl border border-white/10 bg-[#04112E] shadow-[0_20px_48px_-16px_rgba(0,0,0,0.8)] sm:w-56"
          >
            <ul className="py-1">
              {options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={model === option.value}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      'flex min-h-10 w-full items-center justify-between px-3.5 py-2 text-left text-sm text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
                      SANCTUARY_MOTION.control,
                      FOCUS_RING,
                    )}
                  >
                    <span>{option.label}</span>
                    {model === option.value && (
                      <Check className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
