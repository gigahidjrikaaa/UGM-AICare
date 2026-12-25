'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';
import { adminBadgesApi } from '@/services/adminBadgesApi';
import type { BadgeIssuance, BadgeTemplate, ChainInfo } from '@/types/admin/badges';
import { EditBadgeModal, IssuancesModal, MintBadgeModal } from './badges/BadgeModals';
import { BadgeTemplatesTable } from './badges/BadgeTemplatesTable';
import { parseAutoAwardCriteria } from './badges/badgeUtils';
import { CreateBadgeSection } from './badges/CreateBadgeSection';

export default function BadgesTab() {
  const { t } = useI18n();

  const [templates, setTemplates] = useState<BadgeTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [chains, setChains] = useState<ChainInfo[]>([]);
  const [selectedChainId, setSelectedChainId] = useState<number | undefined>(undefined);

  const [activeTemplate, setActiveTemplate] = useState<BadgeTemplate | null>(null);

  const [issuances, setIssuances] = useState<BadgeIssuance[]>([]);
  const [isIssuancesOpen, setIsIssuancesOpen] = useState(false);

  const [isMintOpen, setIsMintOpen] = useState(false);
  const [mintUserId, setMintUserId] = useState('');
  const [mintAmount, setMintAmount] = useState('1');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAutoAwardEnabled, setEditAutoAwardEnabled] = useState(false);
  const [editAutoAwardAction, setEditAutoAwardAction] = useState('');
  const [editAutoAwardCriteria, setEditAutoAwardCriteria] = useState('');

  const [newTokenId, setNewTokenId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAutoAwardEnabled, setNewAutoAwardEnabled] = useState(false);
  const [newAutoAwardAction, setNewAutoAwardAction] = useState('');
  const [newAutoAwardCriteria, setNewAutoAwardCriteria] = useState('');

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const [rows, chainList] = await Promise.all([
        adminBadgesApi.listTemplates(),
        adminBadgesApi.listChains(),
      ]);
      setTemplates(rows);
      setChains(chainList);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`${t('admin.badges.load_failed', 'Failed to load badges')}: ${msg}`);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const canCreate = useMemo(() => {
    const tokenId = Number.parseInt(newTokenId, 10);
    return Number.isFinite(tokenId) && tokenId >= 0 && newName.trim().length > 0;
  }, [newTokenId, newName]);

  const templateCounts = useMemo(() => {
    const draft = templates.filter((item) => item.status === 'DRAFT').length;
    const published = templates.filter((item) => item.status === 'PUBLISHED').length;
    return { total: templates.length, draft, published };
  }, [templates]);

  const onCreate = useCallback(async () => {
    const tokenId = Number.parseInt(newTokenId, 10);
    if (!Number.isFinite(tokenId) || tokenId < 0) {
      toast.error(t('admin.badges.invalid_token_id', 'Invalid token id'));
      return;
    }
    if (!newName.trim()) {
      toast.error(t('admin.badges.invalid_name', 'Name is required'));
      return;
    }

    const criteria = parseAutoAwardCriteria(newAutoAwardEnabled, newAutoAwardAction, newAutoAwardCriteria);
    if (!criteria.ok) {
      toast.error(criteria.error);
      return;
    }

    try {
      await adminBadgesApi.createTemplate({
        token_id: tokenId,
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        chain_id: selectedChainId,
        auto_award_enabled: newAutoAwardEnabled,
        auto_award_action: newAutoAwardEnabled ? newAutoAwardAction.trim() : undefined,
        auto_award_criteria: criteria.value,
      });
      toast.success(t('admin.badges.created', 'Badge draft created'));
      setNewTokenId('');
      setNewName('');
      setNewDescription('');
      setNewAutoAwardEnabled(false);
      setNewAutoAwardAction('');
      setNewAutoAwardCriteria('');
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`${t('admin.badges.create_failed', 'Create failed')}: ${msg}`);
    }
  }, [
    newAutoAwardAction,
    newAutoAwardCriteria,
    newAutoAwardEnabled,
    newDescription,
    newName,
    newTokenId,
    refresh,
    selectedChainId,
    t,
  ]);

  const onUpload = useCallback(
    async (template: BadgeTemplate, file: File | null) => {
      if (!file) return;
      try {
        await adminBadgesApi.uploadImage(template.id, file);
        toast.success(t('admin.badges.image_uploaded', 'Image uploaded'));
        await refresh();
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        toast.error(`${t('admin.badges.upload_failed', 'Upload failed')}: ${msg}`);
      }
    },
    [refresh, t],
  );

  const onPublish = useCallback(
    async (template: BadgeTemplate) => {
      try {
        const res = await adminBadgesApi.publish(template.id);
        const tx = res.set_token_uri_tx_hash;
        toast.success(
          tx
            ? `${t('admin.badges.published', 'Published')} (tx: ${tx.slice(0, 10)}...)`
            : t('admin.badges.published', 'Published'),
        );
        await refresh();
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        toast.error(`${t('admin.badges.publish_failed', 'Publish failed')}: ${msg}`);
      }
    },
    [refresh, t],
  );

  const openMint = useCallback((template: BadgeTemplate) => {
    setActiveTemplate(template);
    setMintUserId('');
    setMintAmount('1');
    setIsMintOpen(true);
  }, []);

  const openEdit = useCallback((template: BadgeTemplate) => {
    setActiveTemplate(template);
    setEditName(template.name);
    setEditDescription(template.description ?? '');
    setEditAutoAwardEnabled(Boolean(template.auto_award_enabled));
    setEditAutoAwardAction(template.auto_award_action ?? '');
    setEditAutoAwardCriteria(
      template.auto_award_criteria ? JSON.stringify(template.auto_award_criteria, null, 2) : '',
    );
    setIsEditOpen(true);
  }, []);

  const submitEdit = useCallback(async () => {
    if (!activeTemplate) return;
    if (!editName.trim()) {
      toast.error(t('admin.badges.invalid_name', 'Name is required'));
      return;
    }

    const criteria = parseAutoAwardCriteria(editAutoAwardEnabled, editAutoAwardAction, editAutoAwardCriteria);
    if (!criteria.ok) {
      toast.error(criteria.error);
      return;
    }

    try {
      await adminBadgesApi.updateTemplate(activeTemplate.id, {
        name: editName.trim(),
        description: editDescription.trim() ? editDescription.trim() : null,
        auto_award_enabled: editAutoAwardEnabled,
        auto_award_action: editAutoAwardEnabled ? editAutoAwardAction.trim() : null,
        auto_award_criteria: editAutoAwardEnabled ? (criteria.value ?? null) : null,
      });
      toast.success(t('admin.badges.updated', 'Badge updated'));
      setIsEditOpen(false);
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`${t('admin.badges.update_failed', 'Update failed')}: ${msg}`);
    }
  }, [
    activeTemplate,
    editAutoAwardAction,
    editAutoAwardCriteria,
    editAutoAwardEnabled,
    editDescription,
    editName,
    refresh,
    t,
  ]);

  const submitMint = useCallback(async () => {
    if (!activeTemplate) return;
    const userId = Number.parseInt(mintUserId, 10);
    const amount = Number.parseInt(mintAmount, 10);
    if (!Number.isFinite(userId) || userId <= 0) {
      toast.error(t('admin.badges.invalid_user_id', 'Invalid user id'));
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error(t('admin.badges.invalid_amount', 'Invalid amount'));
      return;
    }
    try {
      const issuance = await adminBadgesApi.mint(activeTemplate.id, { user_id: userId, amount });
      toast.success(
        issuance.tx_hash
          ? `${t('admin.badges.mint_sent', 'Mint sent')} (tx: ${issuance.tx_hash.slice(0, 10)}...)`
          : t('admin.badges.mint_sent', 'Mint sent'),
      );
      setIsMintOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`${t('admin.badges.mint_failed', 'Mint failed')}: ${msg}`);
    }
  }, [activeTemplate, mintAmount, mintUserId, t]);

  const openIssuances = useCallback(
    async (template: BadgeTemplate) => {
      setActiveTemplate(template);
      setIsIssuancesOpen(true);
      setIssuances([]);
      try {
        const res = await adminBadgesApi.listIssuances(template.id);
        setIssuances(res.issuances);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        toast.error(`${t('admin.badges.issuances_failed', 'Failed to load issuances')}: ${msg}`);
      }
    },
    [t],
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="rounded-2xl border border-white/10 bg-linear-to-r from-white/10 via-white/5 to-transparent p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">{t('admin.badges.title', 'EDU Badges')}</h2>
            <p className="mt-1 text-sm text-white/70">
              {t(
                'admin.badges.subtitle',
                'Simple flow for non-technical admins: create draft, upload image, publish on-chain metadata, then mint to students.',
              )}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-center">
              <div className="text-white/60">Total</div>
              <div className="text-lg font-semibold text-white">{templateCounts.total}</div>
            </div>
            <div className="rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-center">
              <div className="text-amber-200/80">Drafts</div>
              <div className="text-lg font-semibold text-amber-200">{templateCounts.draft}</div>
            </div>
            <div className="rounded-lg border border-emerald-300/20 bg-emerald-500/10 px-3 py-2 text-center">
              <div className="text-emerald-200/80">Published</div>
              <div className="text-lg font-semibold text-emerald-200">{templateCounts.published}</div>
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 text-xs md:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/80">
            <span className="font-semibold text-white">1.</span> Create badge draft
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/80">
            <span className="font-semibold text-white">2.</span> Upload badge image
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/80">
            <span className="font-semibold text-white">3.</span> Publish metadata on-chain
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/80">
            <span className="font-semibold text-white">4.</span> Mint badge to student
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={refresh} disabled={isLoading}>
            {isLoading ? t('admin.badges.loading', 'Loading...') : t('admin.badges.refresh', 'Refresh')}
          </Button>
        </div>
      </div>

      <CreateBadgeSection
        chains={chains}
        selectedChainId={selectedChainId}
        onChainChange={setSelectedChainId}
        newTokenId={newTokenId}
        onTokenIdChange={setNewTokenId}
        newName={newName}
        onNameChange={setNewName}
        newDescription={newDescription}
        onDescriptionChange={setNewDescription}
        newAutoAwardEnabled={newAutoAwardEnabled}
        onAutoAwardEnabledChange={setNewAutoAwardEnabled}
        newAutoAwardAction={newAutoAwardAction}
        onAutoAwardActionChange={setNewAutoAwardAction}
        newAutoAwardCriteria={newAutoAwardCriteria}
        onAutoAwardCriteriaChange={setNewAutoAwardCriteria}
        canCreate={canCreate}
        onCreate={onCreate}
      />

      <BadgeTemplatesTable
        templates={templates}
        onEdit={openEdit}
        onUpload={onUpload}
        onPublish={onPublish}
        onMint={openMint}
        onIssuances={openIssuances}
      />

      <MintBadgeModal
        isOpen={isMintOpen}
        template={activeTemplate}
        mintUserId={mintUserId}
        mintAmount={mintAmount}
        onUserIdChange={setMintUserId}
        onAmountChange={setMintAmount}
        onClose={() => setIsMintOpen(false)}
        onSubmit={submitMint}
      />

      <EditBadgeModal
        isOpen={isEditOpen}
        template={activeTemplate}
        editName={editName}
        editDescription={editDescription}
        editAutoAwardEnabled={editAutoAwardEnabled}
        editAutoAwardAction={editAutoAwardAction}
        editAutoAwardCriteria={editAutoAwardCriteria}
        onNameChange={setEditName}
        onDescriptionChange={setEditDescription}
        onAutoAwardEnabledChange={setEditAutoAwardEnabled}
        onAutoAwardActionChange={setEditAutoAwardAction}
        onAutoAwardCriteriaChange={setEditAutoAwardCriteria}
        onClose={() => setIsEditOpen(false)}
        onSubmit={submitEdit}
      />

      <IssuancesModal
        isOpen={isIssuancesOpen}
        template={activeTemplate}
        issuances={issuances}
        chains={chains}
        onClose={() => setIsIssuancesOpen(false)}
      />
    </div>
  );
}
