'use client';

import React, { useCallback, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap, Node as FlowNode } from 'reactflow';
import 'reactflow/dist/style.css';
import './LangGraphViewer.css';

import { AdminErrorBanner } from '@/components/ui/admin/kit';
import { nodeTypes } from './viewer/AgentNode';
import { NodeDetailsPanel } from './viewer/NodeDetailsPanel';
import { agentPalette, type ApiNode } from './viewer/types';
import { useLangGraphData } from './viewer/useLangGraphData';

const LangGraphViewer = () => {
  const {
    graphState,
    isLoading,
    error,
    realTimeUpdates,
    setRealTimeUpdates,
    fetchGraphState,
    apiNodeMap,
    reactFlowNodes,
    reactFlowEdges,
    agentLegend,
  } = useLangGraphData();

  const [selectedNode, setSelectedNode] = useState<ApiNode | null>(null);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: FlowNode) => {
      const original = apiNodeMap.get(node.id) ?? null;
      setSelectedNode(original);
    },
    [apiNodeMap],
  );

  if (isLoading) {
    return (
      <div className="flex h-[420px] items-center justify-center rounded-xl border border-white/10 bg-white/5">
        <div className="animate-pulse text-sm text-white/70">Loading agent graph...</div>
      </div>
    );
  }

  if (error) {
    return <AdminErrorBanner message={error} onRetry={fetchGraphState} />;
  }

  if (!graphState) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/70">
        No LangGraph configuration available yet.
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {agentLegend.map(({ id, label }) => (
          <div key={id} className="flex items-center gap-2">
            <span className={`legend-dot agent-${id} h-3 w-3 rounded-full`} />
            <span className="text-xs font-medium uppercase tracking-wide text-white/70">{label}</span>
          </div>
        ))}
        <button
          type="button"
          onClick={fetchGraphState}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-blue-500/20 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-500/30 disabled:opacity-50"
        >
          <svg
            className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </button>
        <button
          type="button"
          onClick={() => setRealTimeUpdates(!realTimeUpdates)}
          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            realTimeUpdates
              ? 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          <div className={`h-2 w-2 rounded-full ${realTimeUpdates ? 'bg-green-400' : 'bg-gray-400'}`} />
          {realTimeUpdates ? 'Live Updates' : 'Manual Mode'}
        </button>
      </div>

      <div className="h-[700px] overflow-hidden rounded-xl border border-white/15 bg-slate-950/60">
        <ReactFlow
          nodes={reactFlowNodes}
          edges={reactFlowEdges}
          nodeTypes={nodeTypes}
          fitView
          defaultViewport={{ x: 0, y: 0, zoom: 0.75 }}
          onNodeClick={handleNodeClick}
          onPaneClick={() => setSelectedNode(null)}
          proOptions={{ hideAttribution: true }}
          fitViewOptions={{
            padding: 0.3,
            minZoom: 0.5,
            maxZoom: 1.5,
            includeHiddenNodes: false,
          }}
          minZoom={0.4}
          maxZoom={2}
          panOnDrag={true}
          zoomOnScroll={true}
          zoomOnDoubleClick={true}
          selectNodesOnDrag={false}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={true}
        >
          <Background color="rgba(255,255,255,0.05)" gap={32} size={1} />
          <MiniMap
            pannable
            zoomable
            maskColor="rgba(2,6,23,0.9)"
            nodeColor={(node) => {
              const agentId = node.data?.agentId as string;
              return agentPalette[agentId] ?? '#FFCA40';
            }}
            nodeStrokeWidth={2}
            nodeBorderRadius={8}
            className="langgraph-minimap"
          />
          <Controls />

          {selectedNode && (
            <NodeDetailsPanel selectedNode={selectedNode} onClose={() => setSelectedNode(null)} />
          )}
        </ReactFlow>
      </div>
    </div>
  );
};

export default LangGraphViewer;
