'use client';

import { memo } from 'react';
import type { Survey } from '@/services/surveyApi';
import SurveyRowActions from '@/components/surveys/SurveyRowActions';
import { formatTimestamp, type SurveySort, type SurveySortKey } from '../types';

interface SurveyTableRowProps {
  survey: Survey;
  rowNumber: number;
  isExpanded: boolean;
  onCycleIndex: () => void;
  onToggleExpanded: (id: number) => void;
  onToggleActive: (survey: Survey) => void;
  onEdit: (survey: Survey) => void;
  onViewResponses: (surveyId: number) => void;
  onRequestDelete: (survey: Survey) => void;
}

const SurveyTableRow = memo(function SurveyTableRow({
  survey,
  rowNumber,
  isExpanded,
  onCycleIndex,
  onToggleExpanded,
  onToggleActive,
  onEdit,
  onViewResponses,
  onRequestDelete,
}: SurveyTableRowProps) {
  const long = (survey.description || '').length > 240;
  const displayDesc =
    long && !isExpanded
      ? `${(survey.description || '').slice(0, 240)}…`
      : survey.description || '';

  return (
    <tr className="align-top hover:bg-white/5 transition-colors relative">
      <td className="px-3 lg:px-4 py-4 text-[11px] text-white/50 font-mono">
        <button
          type="button"
          onClick={onCycleIndex}
          className="focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/60 rounded px-1 -mx-1"
          aria-label={`Row number ${rowNumber}`}
        >
          {rowNumber}
        </button>
      </td>
      <td className="px-3 lg:px-4 py-4 text-sm font-medium text-white">
        <div className="pr-2 break-words leading-snug">{survey.title}</div>
      </td>
      <td className="px-3 lg:px-4 py-4 text-sm text-white/70">
        <div className="pr-2 break-words leading-snug">
          {survey.category ? (
            <span className="inline-flex items-center px-2 py-1 text-xs rounded-md bg-blue-500/20 text-blue-200 border border-blue-500/30">
              {survey.category}
            </span>
          ) : (
            <span className="italic text-white/40 text-xs">No category</span>
          )}
        </div>
      </td>
      <td className="px-3 lg:px-4 py-4 text-sm text-white/70">
        <div className="prose prose-invert max-w-none whitespace-pre-wrap break-words leading-snug text-[13px]">
          {displayDesc || <span className="italic text-white/40">No description</span>}
        </div>
        {long && (
          <button
            type="button"
            onClick={() => onToggleExpanded(survey.id)}
            className="mt-1 text-[11px] text-[#FFCA40] hover:underline focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/60 rounded px-1"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse full description' : 'Expand full description'}
          >
            {isExpanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </td>
      <td className="px-3 lg:px-4 py-4 text-xs text-white/50 whitespace-nowrap align-top">
        {formatTimestamp(survey.created_at as unknown as string)}
      </td>
      <td className="px-3 lg:px-4 py-4 text-xs text-white/50 whitespace-nowrap align-top">
        {formatTimestamp(survey.updated_at as unknown as string)}
      </td>
      <td className="px-3 lg:px-4 py-4 text-right text-sm font-medium">
        <div className="flex items-start justify-end gap-2">
          <div className="mr-1">
            <button
              type="button"
              onClick={() => onToggleActive(survey)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-[#FFCA40]/60 focus:ring-offset-[#1c1f26] ${
                survey.is_active
                  ? 'bg-green-700/25 border-green-500/50 text-green-200 hover:bg-green-700/35'
                  : 'bg-gray-700/25 border-gray-500/50 text-white/70 hover:bg-gray-700/35'
              }`}
              data-state={survey.is_active ? 'on' : 'off'}
              aria-label={survey.is_active ? 'Set survey inactive' : 'Set survey active'}
            >
              {survey.is_active ? 'Active' : 'Inactive'}
            </button>
          </div>
          <div className="w-px h-8 bg-white/10" aria-hidden="true" />
          <SurveyRowActions
            isActive={survey.is_active}
            onToggleActive={() => onToggleActive(survey)}
            onEdit={() => onEdit(survey)}
            onViewResponses={() => onViewResponses(survey.id)}
            onOpenFullEditor={() => window.location.assign(`/admin/surveys/${survey.id}/edit`)}
            onAnalytics={() => window.location.assign(`/admin/surveys/${survey.id}/analytics`)}
            onDelete={() => onRequestDelete(survey)}
            hideToggle
          />
        </div>
      </td>
    </tr>
  );
});

interface SurveyTableProps {
  surveys: Survey[];
  startIndex: number;
  sort: SurveySort;
  expanded: Set<number>;
  onCycleSort: (key: SurveySortKey) => void;
  onToggleExpanded: (id: number) => void;
  onToggleActive: (survey: Survey) => void;
  onEdit: (survey: Survey) => void;
  onViewResponses: (surveyId: number) => void;
  onRequestDelete: (survey: Survey) => void;
}

export function SurveyTable({
  surveys,
  startIndex,
  sort,
  expanded,
  onCycleSort,
  onToggleExpanded,
  onToggleActive,
  onEdit,
  onViewResponses,
  onRequestDelete,
}: SurveyTableProps) {
  return (
    <div className="hidden md:block overflow-x-auto max-h-[60vh] bg-white/5 rounded-lg border border-white/10">
      <table className="min-w-full divide-y divide-white/20 table-fixed">
        <thead className="bg-white/10 sticky top-0 z-20 backdrop-blur-md border-b border-white/20">
          <tr>
            <th className="px-3 lg:px-4 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider w-[4%]">
              <button
                type="button"
                onClick={() => onCycleSort('index')}
                className="flex items-center gap-1 group focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/60 rounded px-1 -mx-1"
              >
                #
                {sort.key !== 'index' && (
                  <span className="text-[9px] text-white/50 group-hover:text-white/70">×</span>
                )}
              </button>
            </th>
            {(
              [
                ['title', 'Title', 'w-[20%]'],
                ['category', 'Category', 'w-[15%]'],
                ['description', 'Description', ''],
                ['created', 'Created', 'w-[13%]'],
                ['updated', 'Updated', 'w-[13%]'],
              ] as const
            ).map(([key, label, widthClass]) => (
              <th
                key={key}
                className={`px-3 lg:px-4 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider ${widthClass}`}
              >
                <button
                  type="button"
                  onClick={() => onCycleSort(key)}
                  className="flex items-center gap-1 group focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/60 rounded px-1 -mx-1"
                >
                  {label}
                  {sort.key === key && (
                    <span className="text-[9px] text-white/50 group-hover:text-white/70">
                      {sort.direction === 'asc' ? '▲' : '▼'}
                    </span>
                  )}
                </button>
              </th>
            ))}
            <th className="px-3 lg:px-4 py-3 text-right text-xs font-medium text-white/70 uppercase tracking-wider w-[17%]">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white/[0.02] divide-y divide-white/10 relative z-0">
          {surveys.length === 0 && (
            <tr>
              <td colSpan={7} className="px-6 py-10 text-center text-sm text-white/50">
                No surveys found. Adjust your search or create a new survey.
              </td>
            </tr>
          )}
          {surveys.map((survey, idx) => (
            <SurveyTableRow
              key={survey.id}
              survey={survey}
              rowNumber={startIndex + 1 + idx}
              isExpanded={expanded.has(survey.id)}
              onCycleIndex={() => onCycleSort('index')}
              onToggleExpanded={onToggleExpanded}
              onToggleActive={onToggleActive}
              onEdit={onEdit}
              onViewResponses={onViewResponses}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
