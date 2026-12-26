'use client';

import { memo } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { FiEdit, FiStar, FiTrash2 } from 'react-icons/fi';
import type * as api from '@/lib/appointments-api';

interface CounselorRowProps {
  counselor: api.CounselorResponse;
  index: number;
  togglePending: boolean;
  deletePending: boolean;
  onToggleAvailability: (id: number, isAvailable: boolean) => void;
  onEdit: (counselor: api.CounselorResponse) => void;
  onRequestDelete: (counselor: api.CounselorResponse) => void;
}

export const CounselorRow = memo(function CounselorRow({
  counselor,
  index,
  togglePending,
  deletePending,
  onToggleAvailability,
  onEdit,
  onRequestDelete,
}: CounselorRowProps) {
  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="hover:bg-white/5 transition-colors"
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="shrink-0 h-10 w-10">
            {counselor.image_url ? (
              <Image
                width={40}
                height={40}
                unoptimized
                className="h-10 w-10 rounded-full object-cover ring-2 ring-white/10"
                src={counselor.image_url}
                alt={counselor.name}
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-linear-to-br from-blue-500 to-cyan-500 flex items-center justify-center ring-2 ring-white/10">
                <span className="text-white font-semibold">
                  {counselor.name.charAt(0)}
                </span>
              </div>
            )}
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-white">{counselor.name}</div>
            <div className="text-sm text-white/50">{counselor.user?.email}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white/80">
          {counselor.specialization || '-'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white/80">
          {counselor.years_of_experience
            ? `${counselor.years_of_experience} years`
            : '-'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white/80">
          {counselor.consultation_fee
            ? `Rp ${counselor.consultation_fee.toLocaleString()}`
            : '-'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <FiStar className="w-4 h-4 text-yellow-400 mr-1 fill-current" />
          <span className="text-sm text-white/80">
            {counselor.rating.toFixed(1)} ({counselor.total_reviews})
          </span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <button
          type="button"
          onClick={() =>
            onToggleAvailability(counselor.id, !counselor.is_available)
          }
          disabled={togglePending}
          className={`px-3 py-1.5 inline-flex text-xs font-semibold rounded-lg transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            counselor.is_available
              ? 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30'
              : 'bg-slate-500/10 text-white/50 border border-slate-500/20 hover:bg-gray-500/30'
          }`}
        >
          {counselor.is_available ? 'Available' : 'Unavailable'}
        </button>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onEdit(counselor)}
            className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            title="Edit"
          >
            <FiEdit className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(counselor)}
            disabled={deletePending}
            className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
            title="Delete"
          >
            <FiTrash2 className="w-5 h-5" />
          </button>
        </div>
      </td>
    </motion.tr>
  );
});
