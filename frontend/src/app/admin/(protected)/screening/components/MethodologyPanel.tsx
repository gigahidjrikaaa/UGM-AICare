'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { InformationCircleIcon } from '@heroicons/react/24/outline';
import { INSTRUMENT_CONFIG } from '@/types/admin/screening';

export function MethodologyPanel({ visible }: { visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, height: 0, y: -10 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{
            opacity: 0,
            height: 0,
            y: -10,
            transition: { duration: 0.2 },
          }}
          className="overflow-hidden"
        >
          <div className="rounded-2xl border border-white/10 bg-[#001D58]/40 p-6 md:p-8 backdrop-blur-xl shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
                <InformationCircleIcon className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  Validated Psychological Instruments
                </h2>
                <p className="text-xs text-white/60">
                  STA strictly maps conversation dimensions to parameters from established clinical tools.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(INSTRUMENT_CONFIG).map(([dim, info]) => (
                <div
                  key={dim}
                  className="p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 hover:border-white/10 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${info.color} bg-white/5 border border-white/5`}
                    >
                      {info.code}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white/90 mb-1">
                    {info.name}
                  </h3>
                  <p className="text-xs text-white/50 mb-3 leading-relaxed hidden sm:block">
                    {info.description}
                  </p>
                  <div className="mt-auto pt-3 border-t border-white/5">
                    <p className="text-[10px] text-white/40 font-mono">
                      Ref: {info.reference}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
