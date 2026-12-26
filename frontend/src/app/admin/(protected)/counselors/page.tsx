'use client';

import { useCallback, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { FiFilter, FiPlus, FiRefreshCw, FiSearch } from 'react-icons/fi';
import type * as api from '@/lib/appointments-api';
import {
  AdminButton,
  AdminInput,
  AdminPageHeader,
  AdminSelect,
  AdminSelectOption,
} from '@/components/ui/admin/kit';
import { CounselorStatsCards } from './components/CounselorStatsCards';
import { CounselorsTable } from './components/CounselorsTable';
import { CreateCounselorModal } from './components/CreateCounselorModal';
import { EditCounselorModal } from './components/EditCounselorModal';

export default function AdminCounselorsPage() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isAvailableFilter, setIsAvailableFilter] = useState<boolean | undefined>(
    undefined,
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCounselor, setSelectedCounselor] =
    useState<api.CounselorResponse | null>(null);
  const queryClient = useQueryClient();

  const handleEdit = useCallback((counselor: api.CounselorResponse) => {
    setSelectedCounselor(counselor);
    setShowEditModal(true);
  }, []);

  const handleCloseEdit = useCallback(() => {
    setShowEditModal(false);
    setSelectedCounselor(null);
  }, []);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.counselors.title')}
        subtitle={t('admin.counselors.subtitle')}
        actions={
          <AdminButton
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ['admin-counselors'] })
            }
            title={t('admin.counselors.refresh')}
          >
            <FiRefreshCw className="w-4 h-4" />
            {t('admin.counselors.refresh')}
          </AdminButton>
        }
      />

      <CounselorStatsCards />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4"
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
            <AdminInput
              type="text"
              placeholder={t('admin.counselors.search_placeholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <FiFilter className="w-5 h-5 text-white/60" />
            <label htmlFor="availability-filter" className="sr-only">
              {t('admin.counselors.filter_label')}
            </label>
            <AdminSelect
              id="availability-filter"
              value={
                isAvailableFilter === undefined ? '' : isAvailableFilter.toString()
              }
              onChange={(e) =>
                setIsAvailableFilter(
                  e.target.value === '' ? undefined : e.target.value === 'true',
                )
              }
              className="w-auto"
            >
              <AdminSelectOption value="">{t('admin.counselors.status_all')}</AdminSelectOption>
              <AdminSelectOption value="true">{t('admin.counselors.status_available')}</AdminSelectOption>
              <AdminSelectOption value="false">{t('admin.counselors.status_unavailable')}</AdminSelectOption>
            </AdminSelect>
          </div>

          <AdminButton variant="primary" onClick={() => setShowCreateModal(true)}>
            <FiPlus className="w-5 h-5" />
            {t('admin.counselors.add')}
          </AdminButton>
        </div>
      </motion.div>

      <CounselorsTable
        search={search}
        page={page}
        isAvailable={isAvailableFilter}
        onPageChange={setPage}
        onEdit={handleEdit}
      />

      <AnimatePresence>
        {showCreateModal && (
          <CreateCounselorModal onClose={() => setShowCreateModal(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditModal && selectedCounselor && (
          <EditCounselorModal
            key={selectedCounselor.id}
            counselor={selectedCounselor}
            onClose={handleCloseEdit}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
