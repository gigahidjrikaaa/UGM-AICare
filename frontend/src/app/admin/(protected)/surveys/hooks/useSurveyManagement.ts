'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { surveyApi, type Survey, type SurveyResponse } from '@/services/surveyApi';
import {
  filterSurveys,
  sortSurveys,
  type SurveySort,
  type SurveySortKey,
} from '../types';
import { useSurveyEditorForms } from './useSurveyEditorForms';

const ITEMS_PER_PAGE = 10;
const VALID_SORT_KEYS: SurveySortKey[] = [
  'index',
  'title',
  'category',
  'description',
  'created',
  'updated',
];

export function useSurveyManagement() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [frozenSorted, setFrozenSorted] = useState<Survey[] | null>(null);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [surveyResults, setSurveyResults] = useState<SurveyResponse[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Survey | null>(null);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [sort, setSort] = useState<SurveySort>(() => {
    const keyParam = searchParams.get('sortKey');
    const dirParam = searchParams.get('sortDir');
    if (keyParam && VALID_SORT_KEYS.includes(keyParam as SurveySortKey)) {
      return {
        key: keyParam as SurveySortKey,
        direction: dirParam === 'desc' ? 'desc' : 'asc',
      };
    }
    return { key: 'index', direction: 'asc' };
  });

  const [expanded, setExpanded] = useState<Set<number>>(() => {
    const exp = searchParams.get('exp');
    if (!exp) return new Set();
    const ids = exp
      .split(',')
      .map((v) => parseInt(v, 10))
      .filter((n) => !Number.isNaN(n));
    return new Set(ids);
  });

  const fetchSurveys = useCallback(async () => {
    try {
      const data = await surveyApi.list();
      setSurveys(data);
    } catch (error) {
      const err = surveyApi.normalizeError(error, 'Failed to load surveys');
      console.error('Error fetching surveys:', error);
      toast.error(`Load failed: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    void fetchSurveys();
  }, [fetchSurveys]);

  const onBeforeEditOpen = useCallback(() => {
    setFrozenSorted(sortSurveys(filterSurveys(surveys, search), sort));
  }, [search, sort, surveys]);

  const onAfterEditClose = useCallback(() => {
    setFrozenSorted(null);
  }, []);

  const editorForms = useSurveyEditorForms({
    surveys,
    setSurveys,
    fetchSurveys,
    onBeforeEditOpen,
    onAfterEditClose,
  });

  const handleResultsModalOpen = useCallback(async (surveyId: number) => {
    try {
      const data = await surveyApi.responses(surveyId);
      setSurveyResults(data);
      setIsResultsModalOpen(true);
    } catch (error) {
      const err = surveyApi.normalizeError(error, 'Failed to load survey results');
      console.error('Error fetching survey results:', error);
      toast.error(`Results failed: ${err.message}`);
    }
  }, []);

  const sorted = useMemo(() => {
    if (editorForms.isEditModalOpen && frozenSorted) return frozenSorted;
    return sortSurveys(filterSurveys(surveys, search), sort);
  }, [editorForms.isEditModalOpen, frozenSorted, search, sort, surveys]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / ITEMS_PER_PAGE));
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginated = useMemo(
    () => sorted.slice(start, start + ITEMS_PER_PAGE),
    [sorted, start],
  );

  const pendingSortRef = useRef(sort);
  const pendingExpandedRef = useRef(expanded);
  useEffect(() => {
    pendingSortRef.current = sort;
  }, [sort]);
  useEffect(() => {
    pendingExpandedRef.current = expanded;
  }, [expanded]);

  useEffect(() => {
    if (typeof window === 'undefined' || editorForms.isEditModalOpen) return;
    const handle = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      params.set('sortKey', pendingSortRef.current.key);
      params.set('sortDir', pendingSortRef.current.direction);
      if (pendingExpandedRef.current.size) {
        params.set('exp', [...pendingExpandedRef.current].join(','));
      } else {
        params.delete('exp');
      }
      const target = `?${params.toString()}`;
      if (window.location.search !== target) {
        router.replace(target);
      }
    }, 50);
    return () => window.clearTimeout(handle);
  }, [sort, expanded, editorForms.isEditModalOpen, router]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setCurrentPage(1);
  }, []);

  const cycleSort = useCallback((key: SurveySortKey) => {
    setCurrentPage(1);
    setSort((prev) => {
      if (prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key: 'index', direction: 'asc' };
    });
  }, []);

  const toggleExpanded = useCallback((id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const confirmDeleteSurvey = useCallback(async () => {
    if (!deleteTarget) return;
    const surveyId = deleteTarget.id;
    const previous = surveys;
    setSurveys((s) => s.filter((sv) => sv.id !== surveyId));
    try {
      await surveyApi.remove(surveyId);
      toast.success('Survey deleted');
    } catch (error) {
      setSurveys(previous);
      const err = surveyApi.normalizeError(error, 'Failed to delete survey');
      console.error('Error deleting survey:', error);
      toast.error(`Delete failed: ${err.message}`);
    }
  }, [deleteTarget, surveys]);

  const handleToggleSurveyActive = useCallback(
    async (survey: Survey) => {
      const previous = surveys;
      const next = !survey.is_active;
      setSurveys((s) =>
        s.map((sv) => (sv.id === survey.id ? { ...sv, is_active: next } : sv)),
      );
      try {
        await surveyApi.toggleActive(survey.id, next);
        toast.success(`Survey ${next ? 'activated' : 'deactivated'}`);
      } catch (error) {
        setSurveys(previous);
        const err = surveyApi.normalizeError(error, 'Failed to update status');
        console.error('Error toggling survey status:', error);
        toast.error(`Status update failed: ${err.message}`);
      }
    },
    [surveys],
  );

  return {
    paginated,
    start,
    sort,
    expanded,
    search,
    currentPage,
    totalPages,
    isResultsModalOpen,
    setIsResultsModalOpen,
    surveyResults,
    deleteTarget,
    setDeleteTarget,
    setCurrentPage,
    handleSearchChange,
    cycleSort,
    toggleExpanded,
    handleToggleSurveyActive,
    handleResultsModalOpen,
    confirmDeleteSurvey,
    ...editorForms,
  };
}
