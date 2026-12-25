import type { IconType } from 'react-icons';
import { FiAlertCircle, FiCheckCircle, FiEye } from 'react-icons/fi';

export const FLAG_CATEGORIES = [
  { value: 'risk_indicator', label: 'Risk Indicator', color: 'red' },
  { value: 'behavioral_pattern', label: 'Behavioral Pattern', color: 'orange' },
  { value: 'treatment_progress', label: 'Treatment Progress', color: 'blue' },
  { value: 'support_need', label: 'Support Need', color: 'purple' },
  { value: 'safety_concern', label: 'Safety Concern', color: 'red' },
  { value: 'positive_milestone', label: 'Positive Milestone', color: 'green' },
] as const;

export type CategoryValue = (typeof FLAG_CATEGORIES)[number]['value'];

export const CATEGORY_COLORS: Record<string, string> = {
  red: 'bg-red-500/20 border-red-500/30 text-red-300',
  orange: 'bg-orange-500/20 border-orange-500/30 text-orange-300',
  blue: 'bg-blue-500/20 border-blue-500/30 text-blue-300',
  purple: 'bg-purple-500/20 border-purple-500/30 text-purple-300',
  green: 'bg-green-500/20 border-green-500/30 text-green-300',
};

export const STATUS_CONFIG: Record<
  string,
  { Icon: IconType; color: string; bg: string }
> = {
  open: {
    Icon: FiAlertCircle,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20',
  },
  reviewing: {
    Icon: FiEye,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/20',
  },
  resolved: {
    Icon: FiCheckCircle,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/20',
  },
};

export interface FlagItem {
  id: number;
  session_id: string;
  user_id?: number | null;
  reason?: string | null;
  status: string;
  flagged_by_admin_id?: number | null;
  created_at: string;
  updated_at: string;
  tags?: string[] | null;
  notes?: string | null;
}

export interface FlagSummary {
  open_count: number;
  recent: FlagItem[];
}
