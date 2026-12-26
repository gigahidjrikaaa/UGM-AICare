'use client';

interface PatientsStatsGridProps {
  activeCount: number;
  totalPatients: number;
  totalActiveCases: number;
  totalCases: number;
  withEmailCount: number;
  withPhoneOrTelegramCount: number;
}

export default function PatientsStatsGrid({
  activeCount,
  totalPatients,
  totalActiveCases,
  totalCases,
  withEmailCount,
  withPhoneOrTelegramCount,
}: PatientsStatsGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-[#FFCA40]">{activeCount}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">Active Patients</div>
      </div>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-white">{totalPatients}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">Total Patients</div>
      </div>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-white">{totalActiveCases}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">Active Cases</div>
      </div>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-white">{totalCases}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">Total Cases</div>
      </div>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-white">{withEmailCount}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">With Email</div>
      </div>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10">
        <div className="text-2xl font-bold text-white">{withPhoneOrTelegramCount}</div>
        <div className="text-xs text-white/60 mt-1 uppercase tracking-wide">With Phone/Telegram</div>
      </div>
    </div>
  );
}
