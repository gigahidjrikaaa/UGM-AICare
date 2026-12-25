import { toast } from 'react-hot-toast';
import type { QuestTemplate, QuestTemplateCreateRequest } from '@/types/admin/quests';

export const QUEST_CATEGORIES = [
  'wellness',
  'reflection',
  'social',
  'support',
  'learning',
] as const;

export const QUEST_DIFFICULTIES = ['easy', 'standard', 'challenge'] as const;

export type QuestFormState = QuestTemplateCreateRequest & { extra_data_text: string };

export const DEFAULT_QUEST_FORM: QuestFormState = {
  code: '',
  name: '',
  short_description: '',
  long_description: '',
  category: 'wellness',
  difficulty: 'standard',
  recommended_duration_minutes: 10,
  base_xp: 25,
  base_joy: 5,
  base_harmony: 5,
  extra_data: {},
  extra_data_text: '{\n  "action_type": "journal"\n}',
};

export function templateToFormState(template: QuestTemplate): QuestFormState {
  return {
    code: template.code,
    name: template.name,
    short_description: template.short_description,
    long_description: template.long_description ?? '',
    category: template.category,
    difficulty: template.difficulty,
    recommended_duration_minutes: template.recommended_duration_minutes,
    base_xp: template.base_xp,
    base_joy: template.base_joy,
    base_harmony: template.base_harmony,
    extra_data: template.extra_data,
    extra_data_text: JSON.stringify(template.extra_data ?? {}, null, 2),
  };
}

export function parseQuestExtraData(value: string): Record<string, unknown> | null {
  if (!value.trim()) {
    return {};
  }
  try {
    const parsed = JSON.parse(value);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      toast.error('Extra metadata must be a JSON object');
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch (error: unknown) {
    console.error(error);
    toast.error('Invalid JSON in extra metadata');
    return null;
  }
}

export function extractQuestApiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
    if (detail) return detail;
  }
  return fallback;
}
