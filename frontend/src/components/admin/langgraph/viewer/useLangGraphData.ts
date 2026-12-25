'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Edge as FlowEdge, Node as FlowNode, Position } from 'reactflow';
import { apiCall } from '@/utils/adminApi';
import {
  agentDisplayOrder,
  agentOffset,
  columnWidth,
  rowHeight,
  type AgentNodeData,
  type ApiNode,
  type GraphState,
} from './types';

export function useLangGraphData() {
  const [graphState, setGraphState] = useState<GraphState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realTimeUpdates, setRealTimeUpdates] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchGraphState = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiCall<GraphState>('/api/v1/admin/agents-config/enhanced');
      setGraphState(data);
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Unable to load agent configuration.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGraphState();
  }, [fetchGraphState]);

  useEffect(() => {
    if (!realTimeUpdates) {
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled || wsRef.current?.readyState === WebSocket.OPEN) return;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/v1/admin/agents-config/ws`);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket connection established');
        };

        ws.onmessage = (event: MessageEvent) => {
          try {
            const message = JSON.parse(event.data);
            if (message.event && message.data) {
              console.log('Received execution update:', message.event);
              if (message.event === 'graph_structure_changed' || message.event === 'nodes_updated') {
                void fetchGraphState();
              }
            } else if (message.nodes && message.edges) {
              setGraphState(message as GraphState);
            }
          } catch (err) {
            console.error('Failed to parse WebSocket message:', err);
          }
        };

        ws.onclose = (event: CloseEvent) => {
          console.log(`WebSocket connection closed: ${event.code} - ${event.reason}`);
          if (!cancelled) {
            reconnectTimerRef.current = setTimeout(connect, 5000);
          }
        };

        ws.onerror = (err: Event) => {
          console.error('WebSocket error occurred:', err.type);
        };
      } catch (err) {
        console.error('Failed to connect WebSocket:', err);
      }
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [realTimeUpdates, fetchGraphState]);

  const apiNodeMap = useMemo(() => {
    const map = new Map<string, ApiNode>();
    graphState?.nodes.forEach((node) => map.set(node.id, node));
    return map;
  }, [graphState]);

  const agentOrder = useMemo(() => {
    if (!graphState) return agentDisplayOrder;

    const discovered = Array.from(
      new Set(graphState.nodes.map((node) => (node.data?.agentId as string) ?? 'agent')),
    );

    return [...discovered].sort((a, b) => {
      const preferredIndexA = agentDisplayOrder.indexOf(a);
      const preferredIndexB = agentDisplayOrder.indexOf(b);
      if (preferredIndexA !== -1 && preferredIndexB !== -1) {
        return preferredIndexA - preferredIndexB;
      }
      if (preferredIndexA !== -1) return -1;
      if (preferredIndexB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [graphState]);

  const sortedNodes = useMemo(() => {
    if (!graphState) return [];
    const laneIndex = (agentId: string) => {
      const idx = agentOrder.indexOf(agentId);
      return idx === -1 ? agentOrder.length : idx;
    };

    return [...graphState.nodes].sort((a, b) => {
      const agentA = (a.data?.agentId as string) ?? 'agent';
      const agentB = (b.data?.agentId as string) ?? 'agent';
      const agentDiff = laneIndex(agentA) - laneIndex(agentB);
      if (agentDiff !== 0) return agentDiff;

      const columnA = Number(a.data?.column ?? 0);
      const columnB = Number(b.data?.column ?? 0);
      if (columnA !== columnB) return columnA - columnB;

      return Number(a.data?.row ?? 0) - Number(b.data?.row ?? 0);
    });
  }, [graphState, agentOrder]);

  const reactFlowNodes: FlowNode<AgentNodeData>[] = useMemo(() => {
    if (!graphState) return [];

    const laneIndex = (agentId: string) => {
      const idx = agentOrder.indexOf(agentId);
      return idx === -1 ? agentOrder.length : idx;
    };

    const nodesByAgent = new Map<string, typeof sortedNodes>();
    sortedNodes.forEach((node) => {
      const agentId = (node.data?.agentId as string) ?? 'agent';
      if (!nodesByAgent.has(agentId)) {
        nodesByAgent.set(agentId, []);
      }
      nodesByAgent.get(agentId)!.push(node);
    });

    return sortedNodes.map((node) => {
      const agentId = (node.data?.agentId as string) ?? 'agent';
      const column = Number(node.data?.column ?? 0);
      const row = Number(node.data?.row ?? 0);

      const baseX = laneIndex(agentId) * agentOffset;
      const baseY = 100;
      const agentNodes = nodesByAgent.get(agentId) || [];
      const verticalOffset = agentNodes.indexOf(node) * 50;

      return {
        id: node.id,
        position: {
          x: baseX + column * columnWidth + (column > 0 ? 50 : 0),
          y: baseY + row * rowHeight + verticalOffset,
        },
        type: 'agent',
        data: {
          label: (node.data?.label as string) ?? node.id,
          agent: (node.data?.agent as string) ?? agentId,
          agentId,
          description: node.data?.description as string,
          executionState: node.execution_state,
        },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        style: {},
      } satisfies FlowNode<AgentNodeData>;
    });
  }, [sortedNodes, agentOrder, graphState]);

  const agentLegend = useMemo(() => {
    const seen = new Map<string, string>();
    sortedNodes.forEach((node) => {
      const agentId = (node.data?.agentId as string) ?? 'agent';
      if (!seen.has(agentId)) {
        seen.set(agentId, (node.data?.agent as string) ?? agentId);
      }
    });
    return agentOrder
      .filter((agentId) => seen.has(agentId))
      .map((agentId) => ({
        id: agentId,
        label: seen.get(agentId) ?? agentId,
      }));
  }, [sortedNodes, agentOrder]);

  const reactFlowEdges: FlowEdge[] = useMemo(() => {
    if (!graphState) return [];

    const laneIndex = (agentId: string) => {
      const idx = agentOrder.indexOf(agentId);
      return idx === -1 ? agentOrder.length : idx;
    };

    return [...graphState.edges]
      .sort((a, b) => {
        const sourceA = apiNodeMap.get(a.source);
        const sourceB = apiNodeMap.get(b.source);
        const agentA = (sourceA?.data?.agentId as string) ?? (a.data?.agentId as string) ?? 'agent';
        const agentB = (sourceB?.data?.agentId as string) ?? (b.data?.agentId as string) ?? 'agent';
        const agentDiff = laneIndex(agentA) - laneIndex(agentB);
        if (agentDiff !== 0) return agentDiff;
        return a.source.localeCompare(b.source);
      })
      .map((edge) => {
        const agentId =
          (edge.data?.agentId as string) ??
          (apiNodeMap.get(edge.source)?.data?.agentId as string) ??
          'agent';
        const isConditional = edge.edge_type === 'conditional' || edge.condition;
        const wasTriggered = edge.execution_state?.triggered;

        return {
          id: `${edge.source}->${edge.target}`,
          source: edge.source,
          target: edge.target,
          type: 'smoothstep',
          animated: wasTriggered,
          className: `lang-edge agent-${agentId} ${wasTriggered ? 'lang-edge-triggered' : isConditional ? 'lang-edge-conditional' : ''}`,
          label: (edge.data?.label as string) || (edge.condition ? `${edge.condition}` : undefined),
          labelStyle: {
            fontSize: '12px',
            color: '#cbd5e1',
            background: 'transparent',
            pointerEvents: 'auto',
          },
        } satisfies FlowEdge;
      });
  }, [graphState, apiNodeMap, agentOrder]);

  return {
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
  };
}
