import type {
  Survey,
  SurveyQuestionDraft as ServiceQuestionDraft,
} from '@/services/surveyApi';
import type { QuestionDraft } from '@/types/surveys';

export interface NewSurveyState {
  title: string;
  description: string;
  category: string;
  questions: QuestionDraft[];
}

export interface EditSurveyMeta {
  title: string;
  description: string;
  category: string;
  is_active: boolean;
}

export type QuestionErrorMap = Record<number, string | undefined>;

export type SurveySortKey =
  | 'index'
  | 'title'
  | 'category'
  | 'description'
  | 'created'
  | 'updated';

export type SurveySort = {
  key: SurveySortKey;
  direction: 'asc' | 'desc';
};

export const SURVEY_CATEGORY_DEFAULTS = ['Mental Health', 'Wellness', 'Assessment'];

export const toServiceDraft = (q: QuestionDraft): ServiceQuestionDraft => {
  if (q.question_type === 'rating') {
    return {
      id: q.id,
      question_text: q.question_text,
      question_type: 'rating',
      options: { scale: { ...q.options.scale } },
    };
  }
  if (q.question_type === 'multiple-choice') {
    return {
      id: q.id,
      question_text: q.question_text,
      question_type: 'multiple-choice',
      options: [...q.options],
    };
  }
  return {
    id: q.id,
    question_text: q.question_text,
    question_type: 'text',
    options: [],
  };
};

export const formatTimestamp = (ts?: string | null): string => {
  if (!ts) return '-';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
};

export const filterSurveys = (list: Survey[], query: string): Survey[] => {
  const lowered = query.toLowerCase();
  return list.filter(
    (s) =>
      s.title.toLowerCase().includes(lowered) ||
      (s.description || '').toLowerCase().includes(lowered),
  );
};

export const sortSurveys = (list: Survey[], sort: SurveySort): Survey[] => {
  const arr = [...list];
  if (sort.key !== 'index') {
    arr.sort((a, b) => {
      let av: string | number = '';
      let bv: string | number = '';
      if (sort.key === 'title') {
        av = a.title.toLowerCase();
        bv = b.title.toLowerCase();
      } else if (sort.key === 'category') {
        av = (a.category || '').toLowerCase();
        bv = (b.category || '').toLowerCase();
      } else if (sort.key === 'description') {
        av = (a.description || '').toLowerCase();
        bv = (b.description || '').toLowerCase();
      } else if (sort.key === 'created') {
        av = new Date(a.created_at).getTime();
        bv = new Date(b.created_at).getTime();
      } else if (sort.key === 'updated') {
        av = new Date(a.updated_at).getTime();
        bv = new Date(b.updated_at).getTime();
      }
      if (av < bv) return sort.direction === 'asc' ? -1 : 1;
      if (av > bv) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }
  return arr;
};

export const validateQuestion = (q: QuestionDraft): string | undefined => {
  if (!q.question_text.trim()) return 'Question text is required';
  if (q.question_type === 'multiple-choice' && q.options.length < 2) {
    return 'At least 2 options required';
  }
  if (q.question_type === 'rating') {
    const { min, max } = q.options.scale;
    if (!(Number.isFinite(min) && Number.isFinite(max) && min < max)) {
      return 'Rating scale invalid';
    }
  }
  return undefined;
};

export const cloneQuestionsForEdit = (survey: Survey): QuestionDraft[] =>
  survey.questions.map((q) => {
    if (q.question_type === 'text') {
      return {
        id: q.id,
        question_text: q.question_text,
        question_type: 'text',
        options: [],
      };
    }
    if (q.question_type === 'multiple-choice') {
      return {
        id: q.id,
        question_text: q.question_text,
        question_type: 'multiple-choice',
        options: Array.isArray(q.options) ? [...q.options] : [],
      };
    }
    const raw = q.options as { scale?: { min?: number; max?: number } } | undefined;
    const min = raw?.scale?.min ?? 1;
    const max = raw?.scale?.max ?? 5;
    return {
      id: q.id,
      question_text: q.question_text,
      question_type: 'rating',
      options: { scale: { min, max } },
    };
  });
