import React from 'react';
import { FiFile, FiFileText, FiGlobe } from 'react-icons/fi';

export interface ContentResource {
  id: number;
  title: string;
  type: string;
  source: string | null;
  description?: string | null;
  created_at: string;
  updated_at: string;
  content: string;
  tags: string[];
  metadata: Record<string, unknown>;
  mime_type?: string | null;
  embedding_status: string;
  embedding_last_processed_at?: string | null;
  chunk_count: number;
  storage_backend: string;
  object_storage_key?: string | null;
  object_storage_bucket?: string | null;
}

export interface ContentResourceResponse {
  items: ContentResource[];
  total_count: number;
}

export interface ResourceStats {
  totalResources: number;
  byType: { text: number; url: number; pdf: number };
  byStatus: { succeeded: number; pending: number; failed: number };
}

export function getTypeIcon(type: string): React.ReactNode {
  switch (type) {
    case 'text':
      return <FiFileText className="h-4 w-4" />;
    case 'url':
      return <FiGlobe className="h-4 w-4" />;
    case 'pdf':
      return <FiFile className="h-4 w-4" />;
    default:
      return <FiFileText className="h-4 w-4" />;
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'succeeded':
      return 'Ready';
    case 'failed':
      return 'Failed';
    case 'pending':
      return 'Processing';
    default:
      return status;
  }
}
