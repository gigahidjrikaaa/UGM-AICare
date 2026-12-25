'use client';

import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { FiUsers } from 'react-icons/fi';
import {
  useAdminCounselors,
  useDeleteCounselor,
  useToggleCounselorAvailabilityAdmin,
} from '@/hooks/useCounselors';
import type * as api from '@/lib/appointments-api';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  AdminButton,
  AdminErrorBanner,
  EmptyState,
  PageSpinner,
} from '@/components/ui/admin/kit';
import { CounselorRow } from './CounselorRow';

interface CounselorsTableProps {
  search: string;
  page: number;
  isAvailable?: boolean;
  onPageChange: (page: number) => void;
  onEdit: (counselor: api.CounselorResponse) => void;
}

export function CounselorsTable({
  search,
  page,
  isAvailable,
  onPageChange,
  onEdit,
}: CounselorsTableProps) {
  const { data, isLoading, error, refetch } = useAdminCounselors({
    page,
    page_size: 10,
    search: search || undefined,
    is_available: isAvailable,
  });

  const toggleAvailability = useToggleCounselorAvailabilityAdmin();
  const deleteCounselor = useDeleteCounselor();
  const [deleteTarget, setDeleteTarget] = useState<api.CounselorResponse | null>(
    null,
  );

  const handleToggleAvailability = useCallback(
    (id: number, nextAvailable: boolean) => {
      toggleAvailability.mutate({ id, is_available: nextAvailable });
    },
    [toggleAvailability],
  );

  const handleRequestDelete = useCallback(
    (counselor: api.CounselorResponse) => {
      setDeleteTarget(counselor);
    },
    [],
  );

  if (isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
        <PageSpinner label="Loading counselors..." />
      </div>
    );
  }

  if (error) {
    return (
      <AdminErrorBanner
        message={`Error loading counselors: ${error.message}`}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  if (!data || !data.counselors || data.counselors.length === 0) {
    return (
      <EmptyState
        icon={<FiUsers className="w-16 h-16" />}
        title="No counselors found"
        hint="Try adjusting your search or filters"
      />
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  counselor
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Specialization
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Experience
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Fee
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Rating
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {data.counselors.map((counselor, index) => (
                <CounselorRow
                  key={counselor.id}
                  counselor={counselor}
                  index={index}
                  togglePending={toggleAvailability.isPending}
                  deletePending={deleteCounselor.isPending}
                  onToggleAvailability={handleToggleAvailability}
                  onEdit={onEdit}
                  onRequestDelete={handleRequestDelete}
                />
              ))}
            </tbody>
          </table>
        </div>

        {data.total_pages > 1 && (
          <div className="bg-white/5 px-6 py-4 flex items-center justify-between border-t border-white/10">
            <div className="text-sm text-white/70">
              Showing page {data.page} of {data.total_pages} ({data.total} total)
            </div>
            <div className="flex gap-2">
              <AdminButton
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
              >
                Previous
              </AdminButton>
              <AdminButton
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page === data.total_pages}
              >
                Next
              </AdminButton>
            </div>
          </div>
        )}
      </motion.div>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Delete Counselor Profile"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"'s counselor profile?`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) {
            deleteCounselor.mutate(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
