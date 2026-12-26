'use client';

import React from 'react';
import type { NodeProps } from 'reactflow';
import type { AgentNodeData } from './types';

export const AgentNode = React.memo(function AgentNode({ data }: NodeProps<AgentNodeData>) {
  const executionState = data.executionState;
  const isRunning = executionState?.status === 'running';
  const hasFailed = executionState?.status === 'failed';
  const isCompleted = executionState?.status === 'completed';

  const nodeClasses = `
    relative rounded-2xl border-2 transition-[color,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
    ${isRunning ? 'border-orange-400 bg-orange-50/10 shadow-orange-400/20' :
      hasFailed ? 'border-red-400 bg-red-50/10 shadow-red-400/20' :
      isCompleted ? 'border-green-400 bg-green-50/10 shadow-green-400/20' :
      'border-white/30 bg-slate-900/90'} 
    shadow-xl backdrop-blur-md hover:shadow-2xl hover:scale-105
    px-5 py-4 text-left min-w-[240px] max-w-[280px]
  `.trim().replace(/\s+/g, ' ');

  return (
    <div className={nodeClasses}>
      <div className="absolute right-3 top-3 flex h-3 w-3 items-center justify-center rounded-full">
        {isRunning && <div className="h-full w-full animate-pulse rounded-full bg-orange-400" />}
        {hasFailed && <div className="h-full w-full rounded-full bg-red-400" />}
        {isCompleted && <div className="h-full w-full rounded-full bg-green-400" />}
      </div>

      <div
        className={`agent-badge agent-${data.agentId} mb-2 inline-block rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-widest`}
      >
        {data.agent}
      </div>

      <h3 className="mb-1 text-base font-bold leading-tight text-white">{data.label}</h3>

      {data.description && (
        <p className="line-clamp-3 text-xs leading-relaxed text-white/70">{data.description}</p>
      )}

      {executionState && (
        <div className="mt-3 border-t border-white/10 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/50">
              {executionState.execution_time_ms
                ? `${executionState.execution_time_ms}ms`
                : executionState.status}
            </span>
            {executionState.error_message && (
              <span
                className="max-w-[100px] truncate text-[10px] text-red-400"
                title={executionState.error_message}
              >
                Error
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export const nodeTypes = { agent: AgentNode };
