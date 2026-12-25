import { RISK_CONFIG, type RiskLevel } from '@/types/admin/screening';

export function getTrendLabel(trajectory: string) {
  if (trajectory === 'improving') {
    return { label: 'Improving', icon: '↗', color: 'text-emerald-400' };
  }
  if (trajectory === 'declining') {
    return { label: 'Worsening', icon: '↘', color: 'text-rose-400' };
  }
  return { label: 'Stable', icon: '→', color: 'text-slate-400' };
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const config = RISK_CONFIG[level];
  return (
    <span
      className={`px-2.5 py-1 rounded-lg text-xs font-semibold tracking-wide border shadow-sm ${config.color} ${config.bgColor.replace('/10', '/20')} ${config.borderColor}`}
    >
      {config.label}
    </span>
  );
}
