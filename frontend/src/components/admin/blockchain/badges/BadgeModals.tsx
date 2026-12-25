'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Textarea } from '@/components/ui/TextArea';
import { useI18n } from '@/i18n/I18nProvider';
import type { BadgeIssuance, BadgeTemplate, ChainInfo } from '@/types/admin/badges';
import { AUTO_AWARD_ACTION_OPTIONS, formatTimestamp } from './badgeUtils';

interface MintBadgeModalProps {
  isOpen: boolean;
  template: BadgeTemplate | null;
  mintUserId: string;
  mintAmount: string;
  onUserIdChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function MintBadgeModal({
  isOpen,
  template,
  mintUserId,
  mintAmount,
  onUserIdChange,
  onAmountChange,
  onClose,
  onSubmit,
}: MintBadgeModalProps) {
  const { t } = useI18n();
  if (!isOpen || !template) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-white/10 bg-[#000c24] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-medium text-white">{t('admin.badges.mint_title', 'Mint badge')}</h3>
        <p className="mt-1 text-sm text-white/60">
          {template.name} (token {template.token_id})
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            name="user_id"
            type="number"
            label={t('admin.badges.user_id', 'User ID')}
            value={mintUserId}
            onChange={(e) => onUserIdChange(e.target.value)}
            placeholder={t('admin.badges.user_id', 'User ID')}
            aria-label={t('admin.badges.user_id', 'User ID')}
            className="w-full rounded-lg border border-white/15 bg-white/8 py-2 pl-3 pr-3 text-white"
          />
          <Input
            name="amount"
            type="number"
            label={t('admin.badges.amount', 'Amount')}
            value={mintAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            placeholder={t('admin.badges.amount', 'Amount')}
            aria-label={t('admin.badges.amount', 'Amount')}
            className="w-full rounded-lg border border-white/15 bg-white/8 py-2 pl-3 pr-3 text-white"
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('admin.badges.cancel', 'Cancel')}
          </Button>
          <Button onClick={onSubmit}>{t('admin.badges.mint', 'Mint')}</Button>
        </div>
      </div>
    </div>
  );
}

interface EditBadgeModalProps {
  isOpen: boolean;
  template: BadgeTemplate | null;
  editName: string;
  editDescription: string;
  editAutoAwardEnabled: boolean;
  editAutoAwardAction: string;
  editAutoAwardCriteria: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onAutoAwardEnabledChange: (value: boolean) => void;
  onAutoAwardActionChange: (value: string) => void;
  onAutoAwardCriteriaChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function EditBadgeModal({
  isOpen,
  template,
  editName,
  editDescription,
  editAutoAwardEnabled,
  editAutoAwardAction,
  editAutoAwardCriteria,
  onNameChange,
  onDescriptionChange,
  onAutoAwardEnabledChange,
  onAutoAwardActionChange,
  onAutoAwardCriteriaChange,
  onClose,
  onSubmit,
}: EditBadgeModalProps) {
  const { t } = useI18n();
  if (!isOpen || !template) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-white/10 bg-[#000c24] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-medium text-white">{t('admin.badges.edit_title', 'Edit badge draft')}</h3>
        <p className="mt-1 text-sm text-white/60">token {template.token_id}</p>

        <div className="mt-4 space-y-3">
          <Input
            name="edit_name"
            label={t('admin.badges.name', 'Name')}
            value={editName}
            onChange={(e) => onNameChange(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-white/8 py-2 pl-3 pr-3 text-white"
          />
          <Textarea
            value={editDescription}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder={t('admin.badges.description', 'Description (optional)')}
            aria-label={t('admin.badges.description', 'Description (optional)')}
          />
          <label className="flex items-center gap-2 text-sm text-white/80">
            <input
              type="checkbox"
              checked={editAutoAwardEnabled}
              onChange={(e) => onAutoAwardEnabledChange(e.target.checked)}
            />
            Enable auto-award
          </label>
          {editAutoAwardEnabled ? (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit_auto_award_action" className="text-xs font-medium text-white/70">
                  Auto-award action
                </label>
                <select
                  id="edit_auto_award_action"
                  value={editAutoAwardAction}
                  onChange={(e) => onAutoAwardActionChange(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-sm text-white"
                >
                  <option value="">Select action</option>
                  {AUTO_AWARD_ACTION_OPTIONS.map((action) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>
              <Textarea
                value={editAutoAwardCriteria}
                onChange={(e) => onAutoAwardCriteriaChange(e.target.value)}
                placeholder='{"min_streak": 7}'
                aria-label="Auto-award criteria JSON"
              />
            </>
          ) : null}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('admin.badges.cancel', 'Cancel')}
          </Button>
          <Button onClick={onSubmit}>{t('admin.badges.save', 'Save')}</Button>
        </div>
      </div>
    </div>
  );
}

interface IssuancesModalProps {
  isOpen: boolean;
  template: BadgeTemplate | null;
  issuances: BadgeIssuance[];
  chains: ChainInfo[];
  onClose: () => void;
}

export function IssuancesModal({
  isOpen,
  template,
  issuances,
  chains,
  onClose,
}: IssuancesModalProps) {
  const { t } = useI18n();
  if (!isOpen || !template) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-lg border border-white/10 bg-[#000c24] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-medium text-white">{t('admin.badges.issuances_title', 'Issuances')}</h3>
            <p className="mt-1 text-sm text-white/60">
              {template.name} (token {template.token_id})
            </p>
          </div>
          <Button variant="secondary" onClick={onClose}>
            {t('admin.badges.close', 'Close')}
          </Button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-white/70">
              <tr className="border-b border-white/10">
                <th className="p-2">{t('admin.badges.col.user_id', 'User')}</th>
                <th className="p-2">{t('admin.badges.col.wallet', 'Wallet')}</th>
                <th className="p-2">{t('admin.badges.col.amount', 'Amount')}</th>
                <th className="p-2">{t('admin.badges.col.chain', 'Chain')}</th>
                <th className="p-2">{t('admin.badges.col.tx', 'Tx')}</th>
                <th className="p-2">{t('admin.badges.col.status', 'Status')}</th>
                <th className="p-2">{t('admin.badges.col.time', 'Time')}</th>
              </tr>
            </thead>
            <tbody className="text-white/80">
              {issuances.length === 0 ? (
                <tr>
                  <td className="p-3" colSpan={7}>
                    {t('admin.badges.no_issuances', 'No issuances yet.')}
                  </td>
                </tr>
              ) : (
                issuances.map((i) => (
                  <tr key={i.id} className="border-b border-white/5">
                    <td className="p-2">{i.user_id}</td>
                    <td className="p-2">
                      <span className="text-xs">{i.wallet_address}</span>
                    </td>
                    <td className="p-2">{i.amount}</td>
                    <td className="p-2">
                      <span className="text-xs text-white/60">
                        {chains.find((c) => c.chain_id === i.chain_id)?.short_name ?? `#${i.chain_id}`}
                      </span>
                    </td>
                    <td className="p-2">
                      {i.tx_hash ? (
                        i.explorer_tx_url ? (
                          <a
                            className="text-xs text-sky-300 hover:underline"
                            href={i.explorer_tx_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {i.tx_hash.slice(0, 12)}...
                          </a>
                        ) : (
                          <span className="text-xs">{i.tx_hash.slice(0, 12)}...</span>
                        )
                      ) : (
                        <span className="text-xs text-white/40">-</span>
                      )}
                    </td>
                    <td className="p-2">{i.status}</td>
                    <td className="p-2">
                      <span className="text-xs">{formatTimestamp(i.created_at)}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
