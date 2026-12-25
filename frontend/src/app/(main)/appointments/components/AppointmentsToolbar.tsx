'use client';

import Link from 'next/link';
import { FiMap, FiPlus, FiSearch } from 'react-icons/fi';
import { STATUS_FILTER_OPTIONS, type AppointmentsTab } from '../constants';

interface AppointmentsToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeTab: AppointmentsTab;
  onTabChange: (tab: AppointmentsTab) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onOpenMap: () => void;
}

const TABS: Array<{ id: AppointmentsTab; label: string }> = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'history', label: 'History' },
  { id: 'counselors', label: 'Counselors Directory' },
];

export function AppointmentsToolbar({
  searchQuery,
  onSearchChange,
  activeTab,
  onTabChange,
  statusFilter,
  onStatusFilterChange,
  onOpenMap,
}: AppointmentsToolbarProps) {
  return (
    <>
      <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="relative flex-1 max-w-md">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search appointments or counselors..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onOpenMap}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition"
            aria-label="View appointment location map"
          >
            <FiMap className="w-4 h-4" />
            <span className="hidden sm:inline">View Map</span>
          </button>
          <Link href="/appointments/book">
            <button
              type="button"
              className="flex items-center gap-2 px-4 py-2 bg-[#FFCA40] hover:bg-[#ffb700] text-[#001D58] rounded-lg font-medium transition"
            >
              <FiPlus className="w-4 h-4" />
              Book Appointment
            </button>
          </Link>
        </div>
      </div>

      <div className="flex gap-2 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`px-4 py-3 font-medium transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'text-[#FFCA40] border-b-2 border-[#FFCA40]'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab !== 'counselors' && (
        <div className="mb-6 flex gap-2 overflow-x-auto">
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onStatusFilterChange(opt.value)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition ${
                statusFilter === opt.value
                  ? 'bg-[#FFCA40] text-[#001D58]'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
