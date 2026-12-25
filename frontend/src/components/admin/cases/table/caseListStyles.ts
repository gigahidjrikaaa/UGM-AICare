import type { CaseSeverity, CaseStatus, SLAStatus } from '@/types/admin/cases';

export function getSeverityClass(severity: CaseSeverity): string {
  const baseClasses = 'px-3 py-1 text-xs font-semibold rounded-full backdrop-blur-sm border';
  switch (severity) {
    case 'critical':
      return `${baseClasses} bg-red-500/10 text-red-400 border-red-500/20`;
    case 'high':
      return `${baseClasses} bg-orange-500/10 text-orange-400 border-orange-500/20`;
    case 'med':
      return `${baseClasses} bg-amber-500/10 text-amber-400 border-amber-500/20`;
    case 'low':
      return `${baseClasses} bg-blue-500/10 text-blue-400 border-blue-500/20`;
    default:
      return `${baseClasses} bg-white/10 text-white/60 border-white/20`;
  }
}

export function getStatusClass(status: CaseStatus): string {
  const baseClasses = 'px-3 py-1 text-xs font-semibold rounded-full backdrop-blur-sm border';
  switch (status) {
    case 'new':
      return `${baseClasses} bg-blue-500/10 text-blue-400 border-blue-500/20`;
    case 'in_progress':
      return `${baseClasses} bg-amber-500/10 text-amber-400 border-amber-500/20`;
    case 'waiting':
      return `${baseClasses} bg-amber-500/10 text-amber-400 border-amber-500/20`;
    case 'resolved':
      return `${baseClasses} bg-emerald-500/10 text-emerald-400 border-emerald-500/20`;
    case 'closed':
      return `${baseClasses} bg-slate-500/10 text-slate-400 border-slate-500/20`;
    default:
      return `${baseClasses} bg-white/10 text-white/60 border-white/20`;
  }
}

export function getSlaColorClass(slaStatus: SLAStatus): string {
  switch (slaStatus) {
    case 'breached':
      return 'bg-red-500 shadow-red-500/50';
    case 'critical':
      return 'bg-red-400 animate-pulse shadow-red-400/50';
    case 'warning':
      return 'bg-yellow-400 shadow-yellow-400/50';
    case 'safe':
    default:
      return 'bg-green-400 shadow-green-400/50';
  }
}

export function getSlaTooltip(slaStatus: SLAStatus, minutesUntil: number | null): string {
  if (slaStatus === 'breached') return 'SLA breached!';
  if (minutesUntil !== null) return `${minutesUntil} min until breach`;
  return 'No SLA set';
}
