import type { User } from '@/types/admin/users';

export const ITEMS_PER_PAGE = 20;

export type UserSortBy =
  | 'id'
  | 'last_activity_date'
  | 'current_streak'
  | 'sentiment_score';

export type UserSortOrder = 'asc' | 'desc';

export type UserRowAction =
  | ''
  | 'toggle-status'
  | 'make-admin'
  | 'make-counselor'
  | 'make-peer-supporter'
  | 'make-user'
  | 'reset-password'
  | 'delete-permanent';

export interface UserConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'info';
  onConfirm: () => Promise<void>;
}

export function formatUserDate(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getSentimentColor(score: number): string {
  if (score >= 0.7) return 'text-green-400 bg-green-500/10 border-green-500/20';
  if (score >= 0.3) return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
  if (score > -0.3) return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
  if (score > -0.7) return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
  return 'text-red-400 bg-red-500/10 border-red-500/20';
}

export function formatWhatsAppLink(
  phone: string | undefined | null,
  name: string,
): string {
  if (!phone) return '#';
  const cleanPhone = phone.replace(/\D/g, '');
  const finalPhone = cleanPhone.startsWith('08')
    ? `62${cleanPhone.substring(1)}`
    : cleanPhone;
  const message = encodeURIComponent(
    `Hello ${name || ''}, this is the Admin from UGM-AICare.`,
  );
  return `https://wa.me/${finalPhone}?text=${message}`;
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function exportUsersCsv(users: User[]): void {
  const csvContent = [
    ['ID', 'Name', 'Email', 'Role', 'Status', 'Joined', 'Last Active', 'Streak', 'Sentiment'],
    ...users.map((u) => [
      u.id,
      u.name || '',
      u.email || '',
      u.role || '',
      u.is_active ? 'Active' : 'Inactive',
      u.created_at || '',
      u.last_activity_date || '',
      u.current_streak,
      u.sentiment_score,
    ]),
  ]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
