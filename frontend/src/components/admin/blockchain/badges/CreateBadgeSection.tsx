'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Textarea } from '@/components/ui/TextArea';
import { useI18n } from '@/i18n/I18nProvider';
import type { ChainInfo } from '@/types/admin/badges';
import { AUTO_AWARD_ACTION_OPTIONS } from './badgeUtils';

interface CreateBadgeSectionProps {
  chains: ChainInfo[];
  selectedChainId: number | undefined;
  onChainChange: (chainId: number | undefined) => void;
  newTokenId: string;
  onTokenIdChange: (value: string) => void;
  newName: string;
  onNameChange: (value: string) => void;
  newDescription: string;
  onDescriptionChange: (value: string) => void;
  newAutoAwardEnabled: boolean;
  onAutoAwardEnabledChange: (value: boolean) => void;
  newAutoAwardAction: string;
  onAutoAwardActionChange: (value: string) => void;
  newAutoAwardCriteria: string;
  onAutoAwardCriteriaChange: (value: string) => void;
  canCreate: boolean;
  onCreate: () => void;
}

export function CreateBadgeSection({
  chains,
  selectedChainId,
  onChainChange,
  newTokenId,
  onTokenIdChange,
  newName,
  onNameChange,
  newDescription,
  onDescriptionChange,
  newAutoAwardEnabled,
  onAutoAwardEnabledChange,
  newAutoAwardAction,
  onAutoAwardActionChange,
  newAutoAwardCriteria,
  onAutoAwardCriteriaChange,
  canCreate,
  onCreate,
}: CreateBadgeSectionProps) {
  const { t } = useI18n();

  return (
    <section className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center gap-2">
        <h3 className="text-lg font-medium text-white">{t('admin.badges.create_title', 'Add New Badge')}</h3>
        <span className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-white/70">Step 1</span>
      </div>
      <p className="mt-1 text-sm text-white/60">
        Fill the basics below, then create the draft. Upload and publish actions are available in the template list.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Input
          name="token_id"
          type="number"
          label={t('admin.badges.token_id', 'Token ID')}
          value={newTokenId}
          onChange={(e) => onTokenIdChange(e.target.value)}
          placeholder={t('admin.badges.token_id', 'Token ID')}
          aria-label={t('admin.badges.token_id', 'Token ID')}
          className="w-full rounded-lg border border-white/15 bg-white/8 py-2 pl-3 pr-3 text-white"
        />
        <Input
          name="name"
          label={t('admin.badges.name', 'Badge Name')}
          value={newName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={t('admin.badges.name', 'Badge Name')}
          aria-label={t('admin.badges.name', 'Badge Name')}
          className="w-full rounded-lg border border-white/15 bg-white/8 py-2 pl-3 pr-3 text-white"
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="chain_select" className="text-xs font-medium text-white/70">
            {t('admin.badges.chain', 'Target Chain')}
          </label>
          <select
            id="chain_select"
            value={selectedChainId ?? ''}
            onChange={(e) => onChainChange(e.target.value ? Number(e.target.value) : undefined)}
            className="w-full rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-sm text-white"
            aria-label={t('admin.badges.chain', 'Target Chain')}
          >
            <option value="">{t('admin.badges.default_chain', 'Default (EDU Chain)')}</option>
            {chains.map((c) => (
              <option key={c.chain_id} value={c.chain_id} disabled={!c.is_ready}>
                {c.name} {c.is_testnet ? '(testnet)' : ''} {!c.is_ready ? '- not configured' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-white/70">
          Only chains marked as configured are selectable. If a chain is disabled, complete RPC and contract setup first.
        </div>
      </div>

      <div className="mt-3">
        <Textarea
          value={newDescription}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder={t('admin.badges.description', 'Description (optional)')}
          aria-label={t('admin.badges.description', 'Description (optional)')}
        />
      </div>

      <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3">
        <label className="flex items-center gap-2 text-sm text-white/80">
          <input
            type="checkbox"
            checked={newAutoAwardEnabled}
            onChange={(e) => onAutoAwardEnabledChange(e.target.checked)}
          />
          Enable auto-award (optional)
        </label>
        {newAutoAwardEnabled ? (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="auto_award_action" className="text-xs font-medium text-white/70">
                Auto-award action
              </label>
              <select
                id="auto_award_action"
                value={newAutoAwardAction}
                onChange={(e) => onAutoAwardActionChange(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-sm text-white"
                aria-label="Auto-award action"
              >
                <option value="">Select trigger event</option>
                {AUTO_AWARD_ACTION_OPTIONS.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>
            <Textarea
              value={newAutoAwardCriteria}
              onChange={(e) => onAutoAwardCriteriaChange(e.target.value)}
              placeholder='{"min_journal_count": 5}'
              aria-label="Auto-award criteria JSON"
            />
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex justify-end">
        <Button onClick={onCreate} disabled={!canCreate} className="min-w-42">
          {t('admin.badges.create', 'Create Draft')}
        </Button>
      </div>
    </section>
  );
}
