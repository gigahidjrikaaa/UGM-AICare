'use client';

import React from 'react';
import { Panel } from 'reactflow';
import type { ApiNode } from './types';

interface NodeDetailsPanelProps {
  selectedNode: ApiNode;
  onClose: () => void;
}

export const NodeDetailsPanel = React.memo(function NodeDetailsPanel({
  selectedNode,
  onClose,
}: NodeDetailsPanelProps) {
  const description = selectedNode.data?.description;

  return (
    <Panel
      position="top-right"
      className="max-h-[500px] w-80 max-w-[320px] overflow-y-auto rounded-xl border border-white/15 bg-slate-900/85 p-4 text-xs text-white/85 shadow-xl"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-white/50">
            {(selectedNode.data?.agent as string) ?? 'Agent'}
          </p>
          <h3 className="text-lg font-semibold text-white">
            {(selectedNode.data?.label as string) ?? selectedNode.id}
          </h3>
        </div>
        <button
          className="text-[11px] text-white/50 transition hover:text-white/90"
          onClick={onClose}
          type="button"
        >
          Close
        </button>
      </div>

      {description && typeof description === 'string' ? (
        <p className="mt-2 text-white/70">{description}</p>
      ) : null}

      <div className="mt-3 rounded-lg bg-white/5 p-3 text-[11px] text-white/85">
        <pre className="whitespace-pre-wrap break-words">
          {JSON.stringify(selectedNode.data, null, 2)}
        </pre>
      </div>
    </Panel>
  );
});
