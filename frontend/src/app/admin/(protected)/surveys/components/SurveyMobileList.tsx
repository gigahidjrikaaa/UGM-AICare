'use client';

import { memo } from 'react';
import type { Survey } from '@/services/surveyApi';
import SurveyRowActions from '@/components/surveys/SurveyRowActions';

interface SurveyMobileCardProps {
  survey: Survey;
  rowNumber: number;
  onToggleActive: (survey: Survey) => void;
  onEdit: (survey: Survey) => void;
  onViewResponses: (surveyId: number) => void;
  onRequestDelete: (survey: Survey) => void;
}

const SurveyMobileCard = memo(function SurveyMobileCard({
  survey,
  rowNumber,
  onToggleActive,
  onEdit,
  onViewResponses,
  onRequestDelete,
}: SurveyMobileCardProps) {
  return (
    <div className="bg-white/5 border border-white/15 rounded-lg p-4 shadow-sm hover:shadow transition-shadow focus-within:ring-2 focus-within:ring-[#FFCA40]/40">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono text-white/40 bg-white/10 px-1.5 py-0.5 rounded">
              {rowNumber}
            </span>
            <h3 className="text-sm font-semibold text-white break-words" title={survey.title}>
              {survey.title}
            </h3>
          </div>
          {survey.description && (
            <p
              className="text-xs text-white/50 mt-1 break-words whitespace-pre-wrap"
              title={survey.description}
            >
              {survey.description}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-wide text-white/50">
            <span>{survey.questions.length} q</span>
            <span className="w-1 h-1 rounded-full bg-gray-500" />
            <span>{survey.is_active ? 'Active' : 'Inactive'}</span>
          </div>
        </div>
        <div className="shrink-0 mt-0.5">
          <button
            type="button"
            onClick={() => onToggleActive(survey)}
            className={`inline-flex items-center px-2 py-1 text-[10px] rounded-md border transition-colors ${
              survey.is_active
                ? 'bg-green-700/25 border-green-500/50 text-green-200'
                : 'bg-gray-700/25 border-gray-500/50 text-white/70'
            }`}
            aria-label={survey.is_active ? 'Set survey inactive' : 'Set survey active'}
          >
            {survey.is_active ? 'Active' : 'Inactive'}
          </button>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <div className="scale-90 origin-top-right">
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
      </div>
    </div>
  );
});

interface SurveyMobileListProps {
  surveys: Survey[];
  startIndex: number;
  onToggleActive: (survey: Survey) => void;
  onEdit: (survey: Survey) => void;
  onViewResponses: (surveyId: number) => void;
  onRequestDelete: (survey: Survey) => void;
}

export function SurveyMobileList({
  surveys,
  startIndex,
  onToggleActive,
  onEdit,
  onViewResponses,
  onRequestDelete,
}: SurveyMobileListProps) {
  return (
    <div className="md:hidden px-4 pb-4 space-y-3">
      {surveys.length === 0 && (
        <div className="text-center text-sm text-white/50 py-6">No surveys found.</div>
      )}
      {surveys.map((survey, idx) => (
        <SurveyMobileCard
          key={survey.id}
          survey={survey}
          rowNumber={startIndex + idx + 1}
          onToggleActive={onToggleActive}
          onEdit={onEdit}
          onViewResponses={onViewResponses}
          onRequestDelete={onRequestDelete}
        />
      ))}
    </div>
  );
}
