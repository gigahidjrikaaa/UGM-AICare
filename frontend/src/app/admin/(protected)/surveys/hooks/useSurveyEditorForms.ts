'use client';

import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { surveyApi, type Survey } from '@/services/surveyApi';
import { createEmptyQuestion, type QuestionDraft } from '@/types/surveys';
import {
  cloneQuestionsForEdit,
  SURVEY_CATEGORY_DEFAULTS,
  toServiceDraft,
  type EditSurveyMeta,
  type NewSurveyState,
  type QuestionErrorMap,
} from '../types';
import {
  appendEmptyQuestionWithError,
  appendMultipleChoiceOption,
  collectRequiredTextErrors,
  removeMultipleChoiceOption,
  removeQuestionAndRemapErrors,
  validateQuestionList,
} from './surveyDraftHelpers';

const INITIAL_EDIT_META: EditSurveyMeta = {
  title: '',
  description: '',
  category: '',
  is_active: false,
};

function createInitialNewSurvey(): NewSurveyState {
  return {
    title: '',
    description: '',
    category: '',
    questions: [createEmptyQuestion()],
  };
}

interface UseSurveyEditorFormsParams {
  surveys: Survey[];
  setSurveys: React.Dispatch<React.SetStateAction<Survey[]>>;
  fetchSurveys: () => Promise<void>;
  onBeforeEditOpen: () => void;
  onAfterEditClose: () => void;
}

export function useSurveyEditorForms({
  surveys,
  setSurveys,
  fetchSurveys,
  onBeforeEditOpen,
  onAfterEditClose,
}: UseSurveyEditorFormsParams) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);

  const [newSurvey, setNewSurvey] = useState<NewSurveyState>(createInitialNewSurvey);
  const [optionInputs, setOptionInputs] = useState<string[]>(['']);
  const [createErrors, setCreateErrors] = useState<QuestionErrorMap>({});

  const [editMeta, setEditMeta] = useState<EditSurveyMeta>(INITIAL_EDIT_META);
  const [editQuestions, setEditQuestions] = useState<QuestionDraft[]>([]);
  const [editOptionInputs, setEditOptionInputs] = useState<string[]>([]);
  const [editErrors, setEditErrors] = useState<QuestionErrorMap>({});

  const surveyCategoryOptions = useMemo(() => {
    const categorySet = new Set(SURVEY_CATEGORY_DEFAULTS);
    surveys.forEach((survey) => {
      const value = (survey.category || '').trim();
      if (value) categorySet.add(value);
    });
    if (newSurvey.category.trim()) categorySet.add(newSurvey.category.trim());
    if (editMeta.category.trim()) categorySet.add(editMeta.category.trim());
    return Array.from(categorySet).sort((left, right) => left.localeCompare(right));
  }, [surveys, newSurvey.category, editMeta.category]);

  const handleEditModalOpen = useCallback(
    (survey: Survey) => {
      onBeforeEditOpen();
      setSelectedSurvey(survey);
      setIsEditModalOpen(true);
      setEditMeta({
        title: survey.title,
        description: survey.description || '',
        category: survey.category || '',
        is_active: survey.is_active,
      });
      const cloned = cloneQuestionsForEdit(survey);
      setEditQuestions(cloned);
      setEditOptionInputs(new Array(cloned.length).fill(''));
    },
    [onBeforeEditOpen],
  );

  const handleEditModalClose = useCallback(() => {
    setSelectedSurvey(null);
    setIsEditModalOpen(false);
    setEditMeta(INITIAL_EDIT_META);
    onAfterEditClose();
  }, [onAfterEditClose]);

  const handleNewSurveyChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      setNewSurvey((prev) => ({ ...prev, [name]: value }));
    },
    [],
  );

  const handleNewSurveyQuestionsChange = useCallback((updated: QuestionDraft[]) => {
    setNewSurvey((prev) => ({ ...prev, questions: updated }));
    setCreateErrors(collectRequiredTextErrors(updated));
  }, []);

  const handleAddQuestion = useCallback(() => {
    setNewSurvey((prev) => ({
      ...prev,
      questions: appendEmptyQuestionWithError(prev.questions, setCreateErrors),
    }));
    setOptionInputs((prev) => [...prev, '']);
  }, []);

  const handleRemoveQuestion = useCallback((index: number) => {
    setNewSurvey((prev) => ({
      ...prev,
      questions: removeQuestionAndRemapErrors(prev.questions, index, setCreateErrors),
    }));
    setOptionInputs((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleAddOption = useCallback(
    (index: number) => {
      const value = (optionInputs[index] || '').trim();
      if (!value) return;
      setNewSurvey((prev) => ({
        ...prev,
        questions: appendMultipleChoiceOption(prev.questions, index, value),
      }));
      setOptionInputs((prev) => prev.map((v, i) => (i === index ? '' : v)));
    },
    [optionInputs],
  );

  const handleRemoveOption = useCallback((qIdx: number, optValue: string) => {
    setNewSurvey((prev) => ({
      ...prev,
      questions: removeMultipleChoiceOption(prev.questions, qIdx, optValue),
    }));
  }, []);

  const handleCreateSurvey = useCallback(async () => {
    const errors = validateQuestionList(newSurvey.questions);
    setCreateErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      toast.error('Fix validation errors');
      return;
    }
    const tempId = Math.random();
    const optimistic: Survey = {
      id: tempId,
      title: newSurvey.title,
      description: newSurvey.description,
      category: newSurvey.category,
      is_active: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      questions: [],
    };
    setSurveys((prev) => [optimistic, ...prev]);
    try {
      const created = await surveyApi.create({
        title: newSurvey.title,
        description: newSurvey.description,
        questions: newSurvey.questions.map(toServiceDraft),
      });
      setSurveys((prev) => prev.map((s) => (s.id === tempId ? created : s)));
      toast.success('Survey created');
      setIsCreateModalOpen(false);
      setNewSurvey(createInitialNewSurvey());
      setOptionInputs(['']);
      setCreateErrors({});
    } catch (error) {
      setSurveys((prev) => prev.filter((s) => s.id !== tempId));
      console.error('Error creating survey:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create survey');
    }
  }, [newSurvey, setSurveys]);

  const handleUpdateSurvey = useCallback(async () => {
    if (!selectedSurvey) return;
    const errors = validateQuestionList(editQuestions);
    setEditErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      toast.error('Fix validation errors');
      return;
    }
    const original = selectedSurvey;
    setSurveys((prev) =>
      prev.map((s) =>
        s.id === original.id
          ? {
              ...s,
              title: editMeta.title,
              description: editMeta.description,
              is_active: editMeta.is_active,
              updated_at: new Date().toISOString(),
            }
          : s,
      ),
    );
    try {
      await surveyApi.updateMeta(original.id, {
        title: editMeta.title,
        description: editMeta.description,
        is_active: editMeta.is_active,
      });
      await surveyApi.bulkUpsertQuestions(original.id, editQuestions.map(toServiceDraft));
      toast.success('Survey updated');
      handleEditModalClose();
      setEditErrors({});
    } catch (error) {
      console.error('Error updating survey:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update survey');
      void fetchSurveys();
    }
  }, [editMeta, editQuestions, fetchSurveys, handleEditModalClose, selectedSurvey, setSurveys]);

  const handleEditMetaChange = useCallback((patch: Partial<EditSurveyMeta>) => {
    setEditMeta((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleEditQuestionsChange = useCallback((updated: QuestionDraft[]) => {
    setEditQuestions(updated);
    setEditErrors(collectRequiredTextErrors(updated));
  }, []);

  const handleEditAddQuestion = useCallback(() => {
    setEditQuestions((prev) => appendEmptyQuestionWithError(prev, setEditErrors));
    setEditOptionInputs((prev) => [...prev, '']);
  }, []);

  const handleEditRemoveQuestion = useCallback((index: number) => {
    setEditQuestions((prev) => removeQuestionAndRemapErrors(prev, index, setEditErrors));
    setEditOptionInputs((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleEditAddOption = useCallback(
    (index: number) => {
      const value = (editOptionInputs[index] || '').trim();
      if (!value) return;
      setEditQuestions((prev) => appendMultipleChoiceOption(prev, index, value));
      setEditOptionInputs((prev) => prev.map((v, i) => (i === index ? '' : v)));
    },
    [editOptionInputs],
  );

  const handleEditRemoveOption = useCallback((qIdx: number, optValue: string) => {
    setEditQuestions((prev) => removeMultipleChoiceOption(prev, qIdx, optValue));
  }, []);

  return {
    surveyCategoryOptions,
    isCreateModalOpen,
    setIsCreateModalOpen,
    newSurvey,
    optionInputs,
    setOptionInputs,
    createErrors,
    isEditModalOpen,
    selectedSurvey,
    editMeta,
    editQuestions,
    editOptionInputs,
    setEditOptionInputs,
    editErrors,
    handleEditModalOpen,
    handleEditModalClose,
    handleNewSurveyChange,
    handleNewSurveyQuestionsChange,
    handleAddQuestion,
    handleRemoveQuestion,
    handleAddOption,
    handleRemoveOption,
    handleCreateSurvey,
    handleEditMetaChange,
    handleEditQuestionsChange,
    handleEditAddQuestion,
    handleEditRemoveQuestion,
    handleEditAddOption,
    handleEditRemoveOption,
    handleUpdateSurvey,
  };
}
