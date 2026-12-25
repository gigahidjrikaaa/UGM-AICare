import type { Case } from './types';

export const severityColors: Record<Case['severity'], string> = {
  low: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  med: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  critical: 'bg-red-500/20 text-red-300 border-red-500/30',
};

export const statusColors: Record<Case['status'], string> = {
  new: 'bg-purple-500/20 text-purple-300',
  in_progress: 'bg-blue-500/20 text-blue-300',
  waiting: 'bg-yellow-500/20 text-yellow-300',
  resolved: 'bg-emerald-500/20 text-emerald-300',
  closed: 'bg-gray-500/20 text-gray-300',
};

export const STATUS_PRIORITY: Record<Case['status'], number> = {
  in_progress: 0,
  waiting: 1,
  new: 2,
  resolved: 3,
  closed: 4,
};

export const SEVERITY_PRIORITY: Record<Case['severity'], number> = {
  critical: 0,
  high: 1,
  med: 2,
  low: 3,
};

export const SOURCE_LABELS: Record<string, string> = {
  header: 'Quick search',
  patients: 'Patients & Contacts',
  'patient-detail': 'Patient Detail',
  escalations: 'Escalations Queue',
  dashboard: 'Dashboard quick action',
  conversations: 'Conversation Review',
  progress: 'Progress Tracking',
};

export const VALID_STATUS_FILTERS = new Set(['all', 'new', 'in_progress', 'waiting', 'closed', 'resolved']);
export const VALID_SEVERITY_FILTERS = new Set(['all', 'low', 'med', 'high', 'critical']);

export const resolveDefaultStatusFilter = (
  sourceParam: string | null,
  searchParam: string | null,
  highlightParam: string | null,
): string => {
  if (searchParam || highlightParam) {
    return 'all';
  }

  if (sourceParam === 'patients' || sourceParam === 'patient-detail' || sourceParam === 'header') {
    return 'all';
  }

  return 'in_progress';
};

export const formatCaseDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const isCaseReceivable = (caseItem: Case): boolean =>
  ['new', 'waiting'].includes(caseItem.status);

export const isCaseResolvable = (caseItem: Case): boolean =>
  caseItem.status === 'in_progress';

export const isCaseClosable = (caseItem: Case): boolean =>
  ['new', 'waiting', 'in_progress', 'resolved'].includes(caseItem.status);

export const openCaseWhatsApp = (caseItem: Case): void => {
  const phone = caseItem.user_phone;
  if (!phone) return;
  const waPhone = phone.replace(/\D/g, '');
  if (!waPhone) return;
  window.open(`https://wa.me/${encodeURIComponent(waPhone)}`, '_blank', 'noopener,noreferrer');
};

export const openCaseEmail = (caseItem: Case): void => {
  const email = caseItem.user_email;
  if (!email) return;
  window.location.href = `mailto:${encodeURIComponent(email)}`;
};

export const openCaseTelegram = (caseItem: Case): void => {
  const username = caseItem.telegram_username;
  if (!username) return;
  const trimmed = username.trim();
  const normalized = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  if (!normalized) return;
  window.open(`https://t.me/${encodeURIComponent(normalized)}`, '_blank', 'noopener,noreferrer');
};
