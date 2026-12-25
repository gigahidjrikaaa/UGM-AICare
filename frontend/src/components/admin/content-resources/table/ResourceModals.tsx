'use client';

import React from 'react';
import { FiExternalLink, FiX } from 'react-icons/fi';
import { Button } from '@/components/ui/Button';
import ContentResourceForm from '../ContentResourceForm';
import type { ContentResource } from './types';

interface ResourceFormModalProps {
  isOpen: boolean;
  selectedResource: ContentResource | undefined;
  onClose: () => void;
  onSuccess: () => void;
}

export function ResourceFormModal({
  isOpen,
  selectedResource,
  onClose,
  onSuccess,
}: ResourceFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-white/20 bg-slate-900/95 shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/20 px-6 py-4">
          <h3 className="text-lg font-semibold text-white">
            {selectedResource ? 'Edit Resource' : 'Add New Resource'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
            title="Close"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <ContentResourceForm resource={selectedResource} onSuccess={onSuccess} />
        </div>
      </div>
    </div>
  );
}

interface ViewResourceModalProps {
  resource: ContentResource | null;
  onClose: () => void;
}

export function ViewResourceModal({ resource, onClose }: ViewResourceModalProps) {
  if (!resource) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm sm:p-8"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-white/20 bg-slate-900/90 shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-white/20 px-6 py-4">
          <h3 className="text-lg font-medium text-white">{resource.title}</h3>
          {resource.description && <p className="mt-1 text-sm text-white/70">{resource.description}</p>}
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-white/70">
            <span className="rounded-full bg-white/10 px-3 py-1 uppercase tracking-wide">
              {resource.type}
            </span>
            {(resource.tags || []).map((tag) => (
              <span key={tag} className="rounded-full bg-white/10 px-3 py-1">
                {tag}
              </span>
            ))}
            <span className="rounded-full bg-white/10 px-3 py-1">
              Embedding: {resource.embedding_status}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1">Chunks: {resource.chunk_count}</span>
            <span className="rounded-full bg-white/10 px-3 py-1">
              Storage: {resource.storage_backend}
            </span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {resource.type === 'pdf' && resource.object_storage_key ? (
            <iframe
              title={resource.title}
              src={`/api/v1/admin/content-resources/${resource.id}/file`}
              className="min-h-[520px] w-full rounded-xl border border-white/20 bg-black/10"
            />
          ) : resource.type === 'url' ? (
            <div className="space-y-4">
              {resource.source && (
                <a
                  href={resource.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-[#FFCA40] hover:text-[#ffd86b]"
                >
                  <FiExternalLink className="mr-2" />
                  {resource.source}
                </a>
              )}
              <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-black/20 p-4 text-white/85">
                {resource.content || 'No extracted content available yet.'}
              </div>
            </div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-black/20 p-4 text-white/85">
              {resource.content}
            </div>
          )}
        </div>
        <div className="space-y-1 px-6 pb-6 text-xs text-white/70">
          <div>Created: {new Date(resource.created_at).toLocaleString()}</div>
          <div>Updated: {new Date(resource.updated_at).toLocaleString()}</div>
          {resource.embedding_last_processed_at && (
            <div>Embedded: {new Date(resource.embedding_last_processed_at).toLocaleString()}</div>
          )}
          {resource.metadata && Object.keys(resource.metadata).length > 0 && (
            <div className="mt-3">
              <h4 className="mb-2 font-medium text-white/85">Metadata</h4>
              <pre className="whitespace-pre-wrap break-words rounded-lg bg-black/20 p-3 text-[11px]">
                {JSON.stringify(resource.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>
        <div className="border-t border-white/20 bg-black/20 px-6 py-3 text-right">
          <Button onClick={onClose} className="bg-white/20 text-white hover:bg-white/30">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
