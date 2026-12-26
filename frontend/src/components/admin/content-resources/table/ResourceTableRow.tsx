'use client';

import React from 'react';
import { FiCheckCircle, FiClock, FiEdit, FiEye, FiXCircle } from 'react-icons/fi';
import DeleteResourceButton from '../DeleteResourceButton';
import { getStatusLabel, getTypeIcon, type ContentResource } from './types';

interface ResourceTableRowProps {
  resource: ContentResource;
  onView: (resource: ContentResource) => void;
  onEdit: (resource: ContentResource) => void;
  onDeleteSuccess: () => void;
}

export const ResourceTableRow = React.memo(function ResourceTableRow({
  resource,
  onView,
  onEdit,
  onDeleteSuccess,
}: ResourceTableRowProps) {
  return (
    <tr className="transition-colors hover:bg-white/5">
      <td className="px-6 py-4 text-sm">
        <div className="font-medium text-white">{resource.title}</div>
        {resource.description && (
          <div className="mt-1 max-w-xs truncate text-xs text-white/50">{resource.description}</div>
        )}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-white/70">
          {getTypeIcon(resource.type)}
          <span className="capitalize">{resource.type}</span>
        </div>
      </td>
      <td className="max-w-xs px-6 py-4 text-sm text-white/70">
        {resource.source ? (
          <span className="block truncate" title={resource.source}>
            {resource.source}
          </span>
        ) : (
          '—'
        )}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-sm text-white/70">
        {new Date(resource.created_at).toLocaleDateString()}
      </td>
      <td className="px-6 py-4 text-sm">
        {resource.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {resource.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="inline-block rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/20 px-2 py-0.5 text-xs text-[#FFCA40]"
              >
                {tag}
              </span>
            ))}
            {resource.tags.length > 2 && (
              <span className="inline-block rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/50">
                +{resource.tags.length - 2}
              </span>
            )}
          </div>
        ) : (
          <span className="text-white/40">—</span>
        )}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-sm">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            resource.embedding_status === 'succeeded'
              ? 'border border-green-500/30 bg-green-500/20 text-green-200'
              : resource.embedding_status === 'failed'
                ? 'border border-red-500/30 bg-red-500/20 text-red-200'
                : 'border border-yellow-500/30 bg-yellow-500/20 text-yellow-200'
          }`}
        >
          {resource.embedding_status === 'succeeded' && <FiCheckCircle className="h-3 w-3" />}
          {resource.embedding_status === 'failed' && <FiXCircle className="h-3 w-3" />}
          {resource.embedding_status === 'pending' && <FiClock className="h-3 w-3" />}
          {getStatusLabel(resource.embedding_status)}
        </span>
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onView(resource)}
            className="rounded-lg p-2 text-green-400 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-green-500/10 hover:text-green-300"
            title="View resource"
          >
            <FiEye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(resource)}
            className="rounded-lg p-2 text-blue-400 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-blue-500/10 hover:text-blue-300"
            title="Edit resource"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <DeleteResourceButton resourceId={resource.id} onSuccess={onDeleteSuccess} />
        </div>
      </td>
    </tr>
  );
});
