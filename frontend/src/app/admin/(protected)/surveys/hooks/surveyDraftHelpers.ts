import {
  createEmptyQuestion,
  type MultipleChoiceQuestionDraft,
  type QuestionDraft,
} from '@/types/surveys';
import { validateQuestion, type QuestionErrorMap } from '../types';

export function validateQuestionList(questions: QuestionDraft[]): QuestionErrorMap {
  const errors: QuestionErrorMap = {};
  questions.forEach((question, index) => {
    const err = validateQuestion(question);
    if (err) errors[index] = err;
  });
  return errors;
}

export function collectRequiredTextErrors(questions: QuestionDraft[]): QuestionErrorMap {
  const errors: QuestionErrorMap = {};
  questions.forEach((question, index) => {
    if (!question.question_text.trim()) {
      errors[index] = 'Question text is required';
    }
  });
  return errors;
}

export function appendEmptyQuestionWithError(
  questions: QuestionDraft[],
  setErrors: React.Dispatch<React.SetStateAction<QuestionErrorMap>>,
): QuestionDraft[] {
  const nextIndex = questions.length;
  setErrors((prev) => ({ ...prev, [nextIndex]: 'Question text is required' }));
  return [...questions, createEmptyQuestion()];
}

export function removeQuestionAndRemapErrors(
  questions: QuestionDraft[],
  index: number,
  setErrors: React.Dispatch<React.SetStateAction<QuestionErrorMap>>,
): QuestionDraft[] {
  const remaining = questions.filter((_, i) => i !== index);
  setErrors((prev) => {
    const next: QuestionErrorMap = {};
    remaining.forEach((_, newIndex) => {
      const oldIndex = newIndex >= index ? newIndex + 1 : newIndex;
      if (prev[oldIndex]) next[newIndex] = prev[oldIndex];
    });
    return next;
  });
  return remaining;
}

export function appendMultipleChoiceOption(
  questions: QuestionDraft[],
  questionIndex: number,
  rawOption: string,
): QuestionDraft[] {
  const value = rawOption.trim();
  if (!value) return questions;

  return questions.map((question, idx) => {
    if (idx !== questionIndex || question.question_type !== 'multiple-choice') {
      return question;
    }
    if (question.options.includes(value)) return question;
    return {
      ...question,
      options: [...question.options, value],
    } as MultipleChoiceQuestionDraft;
  });
}

export function removeMultipleChoiceOption(
  questions: QuestionDraft[],
  questionIndex: number,
  optionValue: string,
): QuestionDraft[] {
  return questions.map((question, idx) => {
    if (idx !== questionIndex || question.question_type !== 'multiple-choice') {
      return question;
    }
    return {
      ...question,
      options: question.options.filter((opt) => opt !== optionValue),
    } as MultipleChoiceQuestionDraft;
  });
}
