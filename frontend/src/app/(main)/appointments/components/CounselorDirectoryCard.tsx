'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import type { Counselor } from '@/lib/appointments-api';

export const CounselorDirectoryCard = React.memo(function CounselorDirectoryCard({
  counselor,
}: {
  counselor: Counselor;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6 hover:bg-white/15 transition"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative h-24 w-24 rounded-full overflow-hidden border border-white/20 bg-white/10 mb-4">
          <UserAvatar
            src={counselor.image_url}
            name={counselor.name}
            initialsClassName="text-2xl"
          />
        </div>
        <Link
          href={`/counselors/${counselor.id}`}
          className="text-lg font-semibold text-white mb-1 hover:text-[#FFCA40] transition-colors"
        >
          {counselor.name}
        </Link>
        <p className="text-sm text-gray-300 mb-4">{counselor.specialization}</p>
        <div className="mb-4">
          {counselor.is_available ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Available
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-500/20 text-gray-400">
              Currently Unavailable
            </span>
          )}
        </div>
        <Link
          href={`/counselors/${counselor.id}`}
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50 transition hover:text-[#FFCA40]"
        >
          View profile →
        </Link>
        <Link href={`/appointments/book?counselor=${counselor.id}`} className="w-full">
          <button
            type="button"
            disabled={!counselor.is_available}
            className={`w-full px-4 py-2 rounded-lg font-medium transition ${
              counselor.is_available
                ? 'bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58]'
                : 'bg-white/10 text-gray-400 cursor-not-allowed'
            }`}
          >
            {counselor.is_available ? 'Book Appointment' : 'Unavailable'}
          </button>
        </Link>
      </div>
    </motion.div>
  );
});
