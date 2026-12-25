'use client';

import type { AppointmentStats } from '../types';

export function AppointmentStatsBar({ stats }: { stats: AppointmentStats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <div className="text-xs uppercase tracking-wide text-white/60 mb-1">Total</div>
        <div className="text-2xl font-bold text-white">{stats.total}</div>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <div className="text-xs uppercase tracking-wide text-white/60 mb-1">Upcoming</div>
        <div className="text-2xl font-bold text-[#FFCA40]">{stats.upcoming}</div>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <div className="text-xs uppercase tracking-wide text-white/60 mb-1">Scheduled</div>
        <div className="text-2xl font-bold text-blue-300">{stats.scheduled}</div>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <div className="text-xs uppercase tracking-wide text-white/60 mb-1">Completed</div>
        <div className="text-2xl font-bold text-green-300">{stats.completed}</div>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <div className="text-xs uppercase tracking-wide text-white/60 mb-1">Cancelled</div>
        <div className="text-2xl font-bold text-red-300">{stats.cancelled}</div>
      </div>
    </div>
  );
}
