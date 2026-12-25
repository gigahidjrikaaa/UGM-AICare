'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { getIpfsUrl } from '@/lib/badgeConstants';
import type { BadgeTemplate } from '@/types/admin/badges';
import { formatTimestamp, statusClass } from './badgeUtils';

interface BadgeTemplateRowProps {
  template: BadgeTemplate;
  onEdit: (template: BadgeTemplate) => void;
  onUpload: (template: BadgeTemplate, file: File | null) => void;
  onPublish: (template: BadgeTemplate) => void;
  onMint: (template: BadgeTemplate) => void;
  onIssuances: (template: BadgeTemplate) => void;
}

const BadgeTemplateRow = React.memo(function BadgeTemplateRow({
  template: tpl,
  onEdit,
  onUpload,
  onPublish,
  onMint,
  onIssuances,
}: BadgeTemplateRowProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrl = tpl.image_uri ? getIpfsUrl(tpl.image_uri) : null;

  return (
    <tr className="border-b border-white/5">
      <td className="p-3">{tpl.token_id}</td>
      <td className="p-3">
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-white/80">
          {tpl.chain_short_name ?? `#${tpl.chain_id}`}
        </span>
      </td>
      <td className="p-3">
        <div className="font-medium text-white">{tpl.name}</div>
        {tpl.description ? (
          <div className="line-clamp-2 text-xs text-white/60">{tpl.description}</div>
        ) : null}
      </td>
      <td className="p-3">
        <div className={`inline-flex rounded-md border px-2 py-1 text-xs ${statusClass(tpl.status)}`}>
          {tpl.status}
        </div>
        {tpl.published_at ? (
          <div className="text-[11px] text-white/50">{formatTimestamp(tpl.published_at)}</div>
        ) : null}
      </td>
      <td className="p-3">
        {imageUrl ? (
          <div className="relative h-12 w-12 overflow-hidden rounded-md border border-white/10">
            <Image src={imageUrl} alt={tpl.name} fill sizes="48px" className="object-cover" />
          </div>
        ) : (
          <span className="text-xs text-white/40">-</span>
        )}
      </td>
      <td className="p-3">
        {tpl.metadata_uri ? (
          <a
            className="text-xs text-sky-300 hover:underline"
            href={getIpfsUrl(tpl.metadata_uri)}
            target="_blank"
            rel="noreferrer"
          >
            {t('admin.badges.view', 'View')}
          </a>
        ) : (
          <span className="text-xs text-white/40">-</span>
        )}
      </td>
      <td className="p-3">
        <div className="flex flex-wrap gap-2">
          {tpl.status === 'DRAFT' ? (
            <>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={(e) => onUpload(tpl, e.target.files?.[0] ?? null)}
              />
              <Button variant="secondary" onClick={() => onEdit(tpl)}>
                1) {t('admin.badges.edit', 'Edit')}
              </Button>
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                2) {t('admin.badges.upload', 'Upload Image')}
              </Button>
              <Button onClick={() => onPublish(tpl)} disabled={!tpl.image_uri}>
                3) {t('admin.badges.publish', 'Publish')}
              </Button>
            </>
          ) : null}

          {tpl.status === 'PUBLISHED' ? (
            <>
              <Button onClick={() => onMint(tpl)}>4) {t('admin.badges.mint', 'Mint')}</Button>
              <Button variant="secondary" onClick={() => onIssuances(tpl)}>
                {t('admin.badges.issuances', 'Issuances')}
              </Button>
            </>
          ) : null}
        </div>
      </td>
    </tr>
  );
});

interface BadgeTemplatesTableProps {
  templates: BadgeTemplate[];
  onEdit: (template: BadgeTemplate) => void;
  onUpload: (template: BadgeTemplate, file: File | null) => void;
  onPublish: (template: BadgeTemplate) => void;
  onMint: (template: BadgeTemplate) => void;
  onIssuances: (template: BadgeTemplate) => void;
}

export function BadgeTemplatesTable({
  templates,
  onEdit,
  onUpload,
  onPublish,
  onMint,
  onIssuances,
}: BadgeTemplatesTableProps) {
  const { t } = useI18n();

  return (
    <section className="rounded-lg border border-white/10 bg-white/5">
      <div className="border-b border-white/10 p-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-medium text-white">{t('admin.badges.list_title', 'Badge Templates')}</h3>
          <span className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-white/70">
            Steps 2-4
          </span>
        </div>
        <p className="mt-1 text-sm text-white/60">
          For each draft: upload image, publish metadata, then mint badge.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-white/70">
            <tr className="border-b border-white/10">
              <th className="p-3">{t('admin.badges.col.token_id', 'Token')}</th>
              <th className="p-3">{t('admin.badges.col.chain', 'Chain')}</th>
              <th className="p-3">{t('admin.badges.col.name', 'Name')}</th>
              <th className="p-3">{t('admin.badges.col.status', 'Status')}</th>
              <th className="p-3">{t('admin.badges.col.image', 'Image')}</th>
              <th className="p-3">{t('admin.badges.col.metadata', 'Metadata')}</th>
              <th className="p-3">{t('admin.badges.col.actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="text-white/80">
            {templates.length === 0 ? (
              <tr>
                <td className="p-4" colSpan={7}>
                  {t('admin.badges.empty', 'No badge templates yet.')}
                </td>
              </tr>
            ) : (
              templates.map((tpl) => (
                <BadgeTemplateRow
                  key={tpl.id}
                  template={tpl}
                  onEdit={onEdit}
                  onUpload={onUpload}
                  onPublish={onPublish}
                  onMint={onMint}
                  onIssuances={onIssuances}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
