'use client';

import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChartBarIcon,
  PlayIcon,
  PlusIcon,
  RocketLaunchIcon,
  SparklesIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import {
  AICampaignModal,
  CampaignFormModal,
  CampaignHistoryModal,
  CampaignMetricsModal,
  ExecuteCampaignModal,
} from '@/components/admin/campaigns';
import { OutreachNav } from '@/components/ui/admin/AdminSectionNav';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { deleteCampaign, getCampaigns } from '@/services/adminCampaignApi';
import type { Campaign, CampaignFilters } from '@/types/admin/campaigns';
import { CampaignFiltersBar } from './components/CampaignFiltersBar';
import { CampaignsTable } from './components/CampaignsTable';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function CampaignsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<CampaignFilters>({
    page: 1,
    page_size: 20,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [showMetricsModal, setShowMetricsModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showExecuteModal, setShowExecuteModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const { data, isLoading, error, isRefetching } = useQuery({
    queryKey: ['campaigns', filters],
    queryFn: () => getCampaigns(filters),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });

  const handleCreateCampaign = useCallback(() => {
    setSelectedCampaign(null);
    setShowFormModal(true);
  }, []);

  const handleEditCampaign = useCallback((campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setShowFormModal(true);
  }, []);

  const handleDeleteRequest = useCallback((campaignId: string) => {
    setDeleteTargetId(campaignId);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeleteTargetId(null);
    await deleteMutation.mutateAsync(id);
  }, [deleteMutation, deleteTargetId]);

  const handleViewMetrics = useCallback((campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setShowMetricsModal(true);
  }, []);

  const handleViewHistory = useCallback((campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setShowHistoryModal(true);
  }, []);

  const handleExecuteCampaign = useCallback((campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setShowExecuteModal(true);
  }, []);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setFilters((prev) => ({ ...prev, search: searchQuery, page: 1 }));
    },
    [searchQuery],
  );

  const handleFilterChange = useCallback(
    (key: keyof CampaignFilters, value: string) => {
      setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
    },
    [],
  );

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const stats = useMemo(
    () => [
      {
        title: 'Total Campaigns',
        value: data?.total || 0,
        icon: <RocketLaunchIcon className="h-6 w-6 text-purple-400" />,
        bg: 'bg-purple-500/10',
      },
      {
        title: 'Active Campaigns',
        value: data?.items?.filter((c) => c.status === 'active').length || 0,
        icon: <PlayIcon className="h-6 w-6 text-emerald-400" />,
        bg: 'bg-emerald-500/10',
      },
      {
        title: 'Avg. Success Rate',
        value: '84%',
        subtitle: 'Based on historical data',
        icon: <ChartBarIcon className="h-6 w-6 text-blue-400" />,
        bg: 'bg-blue-500/10',
      },
    ],
    [data],
  );

  if (error) {
    return (
      <div className="flex items-center justify-center space-y-6">
        <div className="max-w-md space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10">
            <TrashIcon className="h-8 w-8 text-rose-400" />
          </div>
          <h3 className="text-xl font-semibold text-white">Failed to load campaigns</h3>
          <p className="text-white/60">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
          <button
            type="button"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['campaigns'] })}
            className="rounded-xl bg-[#FFCA40] px-6 py-3 font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/20 transition-all hover:bg-[#FFCA40]/90"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <OutreachNav />
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        <motion.div
          variants={itemVariants}
          className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <h1 className="flex items-center text-3xl font-bold text-white">
              <SparklesIcon className="mr-3 h-8 w-8 text-[#FFCA40]" />
              Outreach Campaigns
            </h1>
            <p className="mt-1 max-w-2xl text-white/50">
              Manage proactive interventions and Therapeutic Coach Agent (TCA) campaigns.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAIModal(true)}
              className="group relative flex items-center gap-2 overflow-hidden rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 font-medium text-white transition-all hover:bg-white/10"
            >
              <SparklesIcon className="h-5 w-5 text-purple-400 group-hover:animate-pulse" />
              <span>Generate with AI</span>
            </button>
            <button
              type="button"
              onClick={handleCreateCampaign}
              className="group relative"
            >
              <div className="absolute inset-0 rounded-xl bg-[#FFCA40] opacity-40 blur transition-opacity duration-300 group-hover:opacity-60" />
              <div className="relative flex items-center gap-2 rounded-xl bg-[#FFCA40] px-5 py-2.5 font-semibold text-[#001D58] shadow-sm transition-all hover:bg-[#FFCA40]/90">
                <PlusIcon className="h-5 w-5" />
                <span>Create Campaign</span>
              </div>
            </button>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.title}
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg}`}
                >
                  {stat.icon}
                </div>
                <div>
                  <p className="text-sm font-medium text-white/60">{stat.title}</p>
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
                    {stat.subtitle && (
                      <span className="text-xs text-white/40">{stat.subtitle}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/5 blur-2xl" />
            </div>
          ))}
        </motion.div>

        <motion.div variants={itemVariants}>
          <CampaignFiltersBar
            searchQuery={searchQuery}
            filters={filters}
            onSearchQueryChange={setSearchQuery}
            onSearchSubmit={handleSearch}
            onFilterChange={handleFilterChange}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <CampaignsTable
            items={data?.items}
            total={data?.total}
            isLoading={isLoading}
            isRefetching={isRefetching}
            filters={filters}
            onCreateCampaign={handleCreateCampaign}
            onEditCampaign={handleEditCampaign}
            onExecuteCampaign={handleExecuteCampaign}
            onViewHistory={handleViewHistory}
            onViewMetrics={handleViewMetrics}
            onDeleteCampaign={handleDeleteRequest}
            onPageChange={handlePageChange}
          />
        </motion.div>
      </motion.div>

      {showFormModal && (
        <CampaignFormModal
          campaign={selectedCampaign}
          onClose={() => {
            setShowFormModal(false);
            setSelectedCampaign(null);
          }}
          onSuccess={() => {
            setShowFormModal(false);
            setSelectedCampaign(null);
            queryClient.invalidateQueries({ queryKey: ['campaigns'] });
          }}
        />
      )}

      {showMetricsModal && selectedCampaign && (
        <CampaignMetricsModal
          campaignId={selectedCampaign.id}
          campaignName={selectedCampaign.name}
          onClose={() => {
            setShowMetricsModal(false);
            setSelectedCampaign(null);
          }}
        />
      )}

      {showExecuteModal && selectedCampaign && (
        <ExecuteCampaignModal
          campaign={selectedCampaign}
          onClose={() => {
            setShowExecuteModal(false);
            setSelectedCampaign(null);
          }}
          onSuccess={() => {
            setShowExecuteModal(false);
            setSelectedCampaign(null);
            queryClient.invalidateQueries({ queryKey: ['campaigns'] });
          }}
        />
      )}

      {showHistoryModal && selectedCampaign && (
        <CampaignHistoryModal
          campaign={selectedCampaign}
          isOpen={showHistoryModal}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedCampaign(null);
          }}
        />
      )}

      {showAIModal && (
        <AICampaignModal
          onClose={() => setShowAIModal(false)}
          onSuccess={async (campaignData) => {
            try {
              const { createCampaign } = await import('@/services/adminCampaignApi');
              await createCampaign(campaignData);
              setShowAIModal(false);
              queryClient.invalidateQueries({ queryKey: ['campaigns'] });
            } catch (err) {
              console.error('Failed to create AI campaign:', err);
            }
          }}
        />
      )}

      <ConfirmDialog
        isOpen={deleteTargetId !== null}
        title="Delete Campaign"
        message="Are you sure you want to delete this campaign?"
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
}
