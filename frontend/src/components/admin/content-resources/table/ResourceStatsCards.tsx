'use client';

import React from 'react';
import { FiCheckCircle, FiClock, FiFileText, FiXCircle } from 'react-icons/fi';
import type { ResourceStats } from './types';

interface ResourceStatsCardsProps {
  stats: ResourceStats;
}

export const ResourceStatsCards = React.memo(function ResourceStatsCards({
  stats,
}: ResourceStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-[#FFCA40]/30 bg-linear-to-br from-[#FFCA40]/20 to-[#FFD700]/10 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-white/60">Total Resources</p>
            <p className="mt-1 text-3xl font-bold text-white">{stats.totalResources}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFCA40]/20">
            <FiFileText className="h-6 w-6 text-[#FFCA40]" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-green-500/30 bg-linear-to-br from-green-500/20 to-green-600/10 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-white/60">AI Ready</p>
            <p className="mt-1 text-3xl font-bold text-white">{stats.byStatus.succeeded}</p>
            <p className="mt-1 text-xs text-green-200">Available for AI</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20">
            <FiCheckCircle className="h-6 w-6 text-green-400" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-yellow-500/30 bg-linear-to-br from-yellow-500/20 to-yellow-600/10 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-white/60">Processing</p>
            <p className="mt-1 text-3xl font-bold text-white">{stats.byStatus.pending}</p>
            <p className="mt-1 text-xs text-yellow-200">Being embedded</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-500/20">
            <FiClock className="h-6 w-6 text-yellow-400" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-red-500/30 bg-linear-to-br from-red-500/20 to-red-600/10 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-white/60">Failed</p>
            <p className="mt-1 text-3xl font-bold text-white">{stats.byStatus.failed}</p>
            <p className="mt-1 text-xs text-red-200">Need attention</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20">
            <FiXCircle className="h-6 w-6 text-red-400" />
          </div>
        </div>
      </div>
    </div>
  );
});
