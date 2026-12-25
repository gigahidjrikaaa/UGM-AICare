'use client';

import React from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import {
  OPERATOR_LABELS,
  TRIGGER_TYPE_LABELS,
  type CampaignTrigger,
  type ConditionOperator,
  type TriggerType,
} from '@/types/admin/campaigns';

export type CampaignTriggerDraft = Omit<CampaignTrigger, 'id' | 'campaign_id' | 'created_at'>;

interface TriggerItemCardProps {
  index: number;
  trigger: CampaignTriggerDraft;
  onRemove: (index: number) => void;
  onUpdate: (
    index: number,
    field: keyof CampaignTriggerDraft,
    value: unknown,
  ) => void;
}

const TriggerItemCard = React.memo(function TriggerItemCard({
  index,
  trigger,
  onRemove,
  onUpdate,
}: TriggerItemCardProps) {
  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-start justify-between">
        <label className="block text-sm font-medium text-white/80">Trigger #{index + 1}</label>
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="rounded-lg p-1 text-red-400 transition-colors hover:bg-red-500/20"
          aria-label={`Remove trigger ${index + 1}`}
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>

      <div>
        <label
          htmlFor={`trigger-type-${index}`}
          className="mb-1 block text-xs font-medium text-white/60"
        >
          Trigger Type
        </label>
        <select
          id={`trigger-type-${index}`}
          value={trigger.trigger_type}
          onChange={(e) => onUpdate(index, 'trigger_type', e.target.value as TriggerType)}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
        >
          {Object.entries(TRIGGER_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(trigger.trigger_type === 'sentiment_threshold' ||
          trigger.trigger_type === 'risk_score') && (
          <>
            <div>
              <label
                htmlFor={`operator-${index}`}
                className="mb-1 block text-xs font-medium text-white/60"
              >
                Operator
              </label>
              <select
                id={`operator-${index}`}
                value={trigger.conditions.operator || 'less_than'}
                onChange={(e) =>
                  onUpdate(index, 'conditions', {
                    ...trigger.conditions,
                    operator: e.target.value as ConditionOperator,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              >
                {Object.entries(OPERATOR_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`value-${index}`}
                className="mb-1 block text-xs font-medium text-white/60"
              >
                Value
              </label>
              <input
                id={`value-${index}`}
                type="number"
                value={trigger.conditions.value || 0}
                onChange={(e) =>
                  onUpdate(index, 'conditions', {
                    ...trigger.conditions,
                    value: Number.parseFloat(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              />
            </div>
          </>
        )}

        {trigger.trigger_type === 'case_count' && (
          <>
            <div>
              <label
                htmlFor={`operator-${index}`}
                className="mb-1 block text-xs font-medium text-white/60"
              >
                Operator
              </label>
              <select
                id={`operator-${index}`}
                value={trigger.conditions.operator || 'greater_than'}
                onChange={(e) =>
                  onUpdate(index, 'conditions', {
                    ...trigger.conditions,
                    operator: e.target.value as ConditionOperator,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              >
                {Object.entries(OPERATOR_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`case-count-${index}`}
                className="mb-1 block text-xs font-medium text-white/60"
              >
                Case Count
              </label>
              <input
                id={`case-count-${index}`}
                type="number"
                value={trigger.conditions.value || 1}
                onChange={(e) =>
                  onUpdate(index, 'conditions', {
                    ...trigger.conditions,
                    value: Number.parseInt(e.target.value, 10),
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor={`time-period-${index}`}
                className="mb-1 block text-xs font-medium text-white/60"
              >
                Time Period (days)
              </label>
              <input
                id={`time-period-${index}`}
                type="number"
                value={trigger.conditions.time_period_days || 30}
                onChange={(e) =>
                  onUpdate(index, 'conditions', {
                    ...trigger.conditions,
                    time_period_days: Number.parseInt(e.target.value, 10),
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
              />
            </div>
          </>
        )}

        {trigger.trigger_type === 'inactivity' && (
          <div className="col-span-2">
            <label
              htmlFor={`days-inactive-${index}`}
              className="mb-1 block text-xs font-medium text-white/60"
            >
              Days Inactive
            </label>
            <input
              id={`days-inactive-${index}`}
              type="number"
              value={trigger.conditions.days_inactive || 7}
              onChange={(e) =>
                onUpdate(index, 'conditions', {
                  ...trigger.conditions,
                  days_inactive: Number.parseInt(e.target.value, 10),
                })
              }
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
            />
          </div>
        )}
      </div>
    </div>
  );
});

interface TriggerRulesSectionProps {
  triggers: CampaignTriggerDraft[];
  onAddTrigger: () => void;
  onRemoveTrigger: (index: number) => void;
  onUpdateTrigger: (
    index: number,
    field: keyof CampaignTriggerDraft,
    value: unknown,
  ) => void;
}

export function TriggerRulesSection({
  triggers,
  onAddTrigger,
  onRemoveTrigger,
  onUpdateTrigger,
}: TriggerRulesSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Trigger Rules (Optional)</h3>
        <button
          type="button"
          onClick={onAddTrigger}
          className="flex items-center gap-1 rounded-lg bg-[#FFCA40]/20 px-3 py-1 text-sm text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/30"
        >
          <PlusIcon className="h-4 w-4" />
          Add Trigger
        </button>
      </div>

      {triggers.length === 0 && (
        <p className="text-sm text-white/40">
          No triggers defined. Campaign will be executed manually or on schedule.
        </p>
      )}

      {triggers.map((trigger, index) => (
        <TriggerItemCard
          key={index}
          index={index}
          trigger={trigger}
          onRemove={onRemoveTrigger}
          onUpdate={onUpdateTrigger}
        />
      ))}
    </div>
  );
}
