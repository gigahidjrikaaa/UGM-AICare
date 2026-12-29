'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { useEffect } from 'react';
import { FOCUS_RING, SANCTUARY_EASING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
}

export function Toast({ message, type = 'info', isVisible, onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  const config = {
    success: {
      icon: CheckCircleIcon,
      chip: 'border-[#6EC4A7]/35 bg-[#6EC4A7]/12 text-[#6EC4A7]',
      bar: 'bg-[#6EC4A7]',
    },
    error: {
      icon: XCircleIcon,
      chip: 'border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]',
      bar: 'bg-[#E88D72]',
    },
    info: {
      icon: InformationCircleIcon,
      chip: 'border-[#8BB8E8]/30 bg-[#8BB8E8]/12 text-[#8BB8E8]',
      bar: 'bg-[#8BB8E8]',
    },
  };

  const { icon: Icon, chip, bar } = config[type];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          role={type === 'error' ? 'alert' : 'status'}
          aria-live={type === 'error' ? 'assertive' : 'polite'}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
          className="fixed right-4 top-4 z-[100] max-w-md"
        >
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)]">
            <div className="flex items-start gap-3 p-4">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${chip}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="flex-1 text-sm leading-snug text-[#F8FAFC]">{message}</p>
              <button
                type="button"
                onClick={onClose}
                className={`rounded-lg p-1 text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
                aria-label="Close notification"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="h-0.5 w-full overflow-hidden bg-white/10">
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                style={{ transformOrigin: 'left' }}
                transition={{ duration: duration / 1000, ease: 'linear' }}
                className={`h-full ${bar}`}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
