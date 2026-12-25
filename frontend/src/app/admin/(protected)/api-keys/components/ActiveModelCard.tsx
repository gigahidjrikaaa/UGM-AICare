'use client';

import { FiCheck, FiRefreshCw, FiZap } from 'react-icons/fi';
import {
  AdminButton,
  AdminSelect,
  AdminSelectOption,
} from '@/components/ui/admin/kit';
import type { ApiKeyStatusResponse } from '@/types/admin/apiKeys';
import { formatChatModelLabel } from '../utils';

interface ActiveModelCardProps {
  data: ApiKeyStatusResponse;
  activeModelDraft: string;
  updatingActiveModel: boolean;
  onDraftChange: (value: string) => void;
  onApply: () => void;
}

export function ActiveModelCard({
  data,
  activeModelDraft,
  updatingActiveModel,
  onDraftChange,
  onApply,
}: ActiveModelCardProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/80">
        <FiZap size={16} className="text-[#FFCA40]" /> Active AI Routing
      </div>
      <p className="mb-4 text-xs text-white/50">
        Sets the default AI used by chat when a request does not provide a preferred model.
        This is runtime-only and resets after backend restart.
      </p>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <AdminSelect
          value={activeModelDraft}
          onChange={(event) => onDraftChange(event.target.value)}
          className="md:max-w-md"
        >
          {data.supported_chat_models.map((modelOption) => (
            <AdminSelectOption key={modelOption} value={modelOption}>
              {formatChatModelLabel(modelOption)}
            </AdminSelectOption>
          ))}
        </AdminSelect>

        <AdminButton
          variant="primary"
          onClick={onApply}
          disabled={
            updatingActiveModel ||
            !activeModelDraft ||
            activeModelDraft === data.active_chat_model
          }
        >
          {updatingActiveModel ? (
            <FiRefreshCw size={14} className="animate-spin" />
          ) : (
            <FiCheck size={14} />
          )}
          Apply
        </AdminButton>
      </div>

      <p className="mt-3 text-xs text-white/50">
        Active provider:{' '}
        <span className="font-medium text-white/80">{data.active_chat_provider}</span>
        {' · '}
        Active model:{' '}
        <span className="font-medium text-white/80">
          {formatChatModelLabel(data.active_chat_model)}
        </span>
      </p>
    </div>
  );
}
