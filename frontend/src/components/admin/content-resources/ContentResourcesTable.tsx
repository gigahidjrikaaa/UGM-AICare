'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FiChevronDown, FiChevronUp, FiFilter, FiPlus, FiSearch } from 'react-icons/fi';
import { Button } from '@/components/ui/Button';
import ErrorMessage from '@/components/ui/ErrorMessage';
import GlobalSkeleton from '@/components/ui/GlobalSkeleton';
import { apiCall } from '@/utils/adminApi';
import { ResourceFormModal, ViewResourceModal } from './table/ResourceModals';
import { ResourceStatsCards } from './table/ResourceStatsCards';
import { ResourceTableRow } from './table/ResourceTableRow';
import type { ContentResource, ContentResourceResponse, ResourceStats } from './table/types';

const RESOURCE_TYPES = ['text', 'url', 'pdf'] as const;

const ContentResourcesTable = () => {
  const [resources, setResources] = useState<ContentResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ContentResource | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewingResource, setViewingResource] = useState<ContentResource | null>(null);
  const [stats, setStats] = useState<ResourceStats>({
    totalResources: 0,
    byType: { text: 0, url: 0, pdf: 0 },
    byStatus: { succeeded: 0, pending: 0, failed: 0 },
  });

  const calculateStats = useCallback((allResources: ContentResource[], totalCount?: number) => {
    const newStats: ResourceStats = {
      totalResources: totalCount ?? allResources.length,
      byType: { text: 0, url: 0, pdf: 0 },
      byStatus: { succeeded: 0, pending: 0, failed: 0 },
    };

    allResources.forEach((resource) => {
      if (resource.type === 'text') newStats.byType.text++;
      else if (resource.type === 'url') newStats.byType.url++;
      else if (resource.type === 'pdf') newStats.byType.pdf++;

      if (resource.embedding_status === 'succeeded') newStats.byStatus.succeeded++;
      else if (resource.embedding_status === 'failed') newStats.byStatus.failed++;
      else newStats.byStatus.pending++;
    });

    setStats(newStats);
  }, []);

  const fetchResources = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: searchTerm,
        type: selectedType,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      const data = await apiCall<ContentResourceResponse>(
        `/api/v1/admin/content-resources?${params.toString()}`,
      );
      const processedResources = data.items.map((item) => ({
        ...item,
        tags: item.tags ?? [],
        metadata: item.metadata ?? {},
      }));
      setResources(processedResources);
      setTotalPages(Math.ceil(data.total_count / 10));

      const statsParams = new URLSearchParams({ limit: '100', page: '1' });
      const statsData = await apiCall<ContentResourceResponse>(
        `/api/v1/admin/content-resources?${statsParams.toString()}`,
      );
      calculateStats(statsData.items, data.total_count);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load content resources');
    } finally {
      setIsLoading(false);
    }
  }, [page, searchTerm, selectedType, sortBy, sortOrder, calculateStats]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      void fetchResources();
    }, 500);
    return () => clearTimeout(debounceTimer);
  }, [fetchResources]);

  const handleSort = useCallback(
    (column: string) => {
      if (sortBy === column) {
        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortBy(column);
        setSortOrder('asc');
      }
    },
    [sortBy],
  );

  const handleFormSuccess = useCallback(() => {
    setIsFormVisible(false);
    setSelectedResource(undefined);
    void fetchResources();
  }, [fetchResources]);

  const handleAddNew = useCallback(() => {
    setSelectedResource(undefined);
    setIsFormVisible(true);
  }, []);

  const handleEdit = useCallback((resource: ContentResource) => {
    setSelectedResource(resource);
    setIsFormVisible(true);
  }, []);

  if (isLoading) {
    return <GlobalSkeleton />;
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  return (
    <div className="space-y-6">
      <ResourceStatsCards stats={stats} />

      <div className="overflow-hidden rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <input
                type="text"
                placeholder="Search resources..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search resources"
                className="rounded-lg border border-white/20 bg-white/10 py-2 pl-10 pr-4 text-white placeholder-gray-400 transition-colors focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]"
              />
            </div>
            <div className="relative">
              <FiFilter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                title="Filter by type"
                aria-label="Filter by type"
                className="rounded-lg border border-white/20 bg-white/10 py-2 pl-10 pr-4 text-white transition-colors focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]"
              >
                <option value="">All Types</option>
                {RESOURCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            onClick={handleAddNew}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFCA40] px-5 py-2.5 text-sm font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/20 transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFCA40]/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiPlus className="mr-2" />
            Add Resource
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/20">
            <thead className="bg-white/5">
              <tr>
                <th
                  className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70"
                  onClick={() => handleSort('title')}
                >
                  Title{' '}
                  {sortBy === 'title' &&
                    (sortOrder === 'asc' ? <FiChevronUp className="inline" /> : <FiChevronDown className="inline" />)}
                </th>
                <th
                  className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70"
                  onClick={() => handleSort('type')}
                >
                  Type{' '}
                  {sortBy === 'type' &&
                    (sortOrder === 'asc' ? <FiChevronUp className="inline" /> : <FiChevronDown className="inline" />)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                  Source
                </th>
                <th
                  className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70"
                  onClick={() => handleSort('created_at')}
                >
                  Created At{' '}
                  {sortBy === 'created_at' &&
                    (sortOrder === 'asc' ? <FiChevronUp className="inline" /> : <FiChevronDown className="inline" />)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                  Tags
                </th>
                <th
                  className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70"
                  onClick={() => handleSort('embedding_status')}
                >
                  Embedding{' '}
                  {sortBy === 'embedding_status' &&
                    (sortOrder === 'asc' ? <FiChevronUp className="inline" /> : <FiChevronDown className="inline" />)}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-white/70">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/20 bg-transparent">
              {resources.map((resource) => (
                <ResourceTableRow
                  key={resource.id}
                  resource={resource}
                  onView={setViewingResource}
                  onEdit={handleEdit}
                  onDeleteSuccess={fetchResources}
                />
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-white/20 bg-white/5 px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              Previous
            </Button>
            <Button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="ml-2"
            >
              Next
            </Button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-white/70">
                Page {page} of {totalPages}
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <Button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="relative inline-flex items-center rounded-l-md border border-white/20 bg-white/10 px-2 py-2 text-sm font-medium text-white/70 hover:bg-white/20"
                >
                  Previous
                </Button>
                <Button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="relative inline-flex items-center rounded-r-md border border-white/20 bg-white/10 px-2 py-2 text-sm font-medium text-white/70 hover:bg-white/20"
                >
                  Next
                </Button>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <ResourceFormModal
        isOpen={isFormVisible}
        selectedResource={selectedResource}
        onClose={() => setIsFormVisible(false)}
        onSuccess={handleFormSuccess}
      />

      <ViewResourceModal resource={viewingResource} onClose={() => setViewingResource(null)} />
    </div>
  );
};

export default ContentResourcesTable;
