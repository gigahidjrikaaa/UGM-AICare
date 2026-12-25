'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useActivityLog } from '@/hooks/useActivityLog';
import type { ToolActivityLog } from '@/hooks/useAikaChat';
import type { AikaMetadata, ReasoningTrace } from '@/hooks/useAika';
import type { ActivityLog, ActivityType } from '@/types/activity';
import type { Message } from '@/types/chat';

interface RawExecutionLog {
  name?: string;
  status?: string;
  started_at?: string;
  completed_at?: string;
  duration_ms?: number | null;
  [key: string]: unknown;
}

interface UseAikaActivitySyncParams {
  messages: Message[];
  isLoading: boolean;
  activeAgents: string[];
  thinkingTrace: ReasoningTrace[];
  error: string | null;
  lastMetadata: AikaMetadata | null;
  showThinkingTrace: boolean;
}

const TOOL_ACTIVITY_TYPE_MAP: Record<string, ActivityType> = {
  tool_start: 'tool_start',
  tool_end: 'tool_end',
  tool_use: 'tool_use',
  status: 'info',
};

function inferAgentFromNode(nodeName: string): string {
  if (nodeName.includes('sta')) return 'STA';
  if (nodeName.includes('tca')) return 'TCA';
  if (nodeName.includes('cma')) return 'CMA';
  if (nodeName.includes('ia')) return 'IA';
  return 'Aika';
}

/**
 * Manages the local Aika activity log and tool-event callback so it can be
 * wired into useAikaChat without circular hook dependencies.
 */
export function useAikaToolActivityLogger() {
  const { activities, latestActivity, isReceiving, addActivity } = useActivityLog({
    enabled: true,
    maxLogs: 100,
  });

  const handleToolActivity = useCallback(
    (toolActivity: ToolActivityLog) => {
      const activityType = TOOL_ACTIVITY_TYPE_MAP[toolActivity.type] || 'info';
      let message = `Tool event: ${toolActivity.type}`;

      if (toolActivity.type === 'tool_start' && toolActivity.tools?.length) {
        message = `Starting tools: ${toolActivity.tools.join(', ')}`;
      } else if (toolActivity.type === 'tool_end' && toolActivity.tool) {
        message = `Tool completed: ${toolActivity.tool}`;
      } else if (toolActivity.type === 'tool_use' && toolActivity.tool) {
        message = `Using tool: ${toolActivity.tool}`;
      } else if (toolActivity.message) {
        message = toolActivity.message;
      }

      addActivity({
        timestamp: toolActivity.timestamp,
        activity_type: activityType,
        agent: 'Aika',
        message,
        duration_ms: null,
        details: {
          event: toolActivity.type,
          tool: toolActivity.tool,
          tools: toolActivity.tools,
        },
      });
    },
    [addActivity],
  );

  return {
    activities,
    latestActivity,
    isReceiving,
    addActivity,
    handleToolActivity,
  };
}

/**
 * Synchronizes chat messages, loading transitions, active agents,
 * reasoning traces, errors, and LangGraph metadata into the activity log.
 */
export function useAikaActivityEffects(
  addActivity: (activity: ActivityLog) => void,
  {
    messages,
    isLoading,
    activeAgents,
    thinkingTrace,
    error,
    lastMetadata,
    showThinkingTrace,
  }: UseAikaActivitySyncParams,
) {
  const processedMetadataRef = useRef<string | null>(null);
  const lastMessageCountRef = useRef<number>(0);
  const hasLoggedGreetingRef = useRef<boolean>(false);
  const processedReasoningCountRef = useRef<number>(0);
  const prevLoadingRef = useRef<boolean>(false);
  const prevActiveAgentsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!hasLoggedGreetingRef.current && messages.length > 0) {
      const firstMessage = messages[0];
      if (firstMessage.role === 'assistant') {
        addActivity({
          timestamp: new Date().toISOString(),
          activity_type: 'agent_complete',
          agent: 'Aika',
          message: 'Aika initialized and ready',
          duration_ms: null,
          details: { event: 'greeting', content_preview: `${firstMessage.content.substring(0, 50)}...` },
        });
        hasLoggedGreetingRef.current = true;
      }
    }
  }, [messages, addActivity]);

  useEffect(() => {
    if (messages.length > lastMessageCountRef.current) {
      const newMessages = messages.slice(lastMessageCountRef.current);
      newMessages.forEach((msg) => {
        if (msg.role === 'user') {
          addActivity({
            timestamp: msg.created_at || new Date().toISOString(),
            activity_type: 'info',
            agent: 'Aika',
            message: `User message received: "${msg.content.substring(0, 40)}${msg.content.length > 40 ? '...' : ''}"`,
            duration_ms: null,
            details: { event: 'user_message', message_id: msg.id },
          });
        }
        if (msg.role === 'assistant' && !msg.isError && hasLoggedGreetingRef.current) {
          addActivity({
            timestamp: msg.created_at || new Date().toISOString(),
            activity_type: 'agent_complete',
            agent: 'Aika',
            message: `Aika responded: "${msg.content.substring(0, 60)}${msg.content.length > 60 ? '...' : ''}"`,
            duration_ms: null,
            details: {
              event: 'aika_response',
              message_id: msg.id,
              content_length: msg.content.length,
              content_preview: msg.content.substring(0, 150) + (msg.content.length > 150 ? '...' : ''),
            },
          });
        }
        if (msg.role === 'assistant' && msg.isError) {
          addActivity({
            timestamp: msg.created_at || new Date().toISOString(),
            activity_type: 'agent_error',
            agent: 'Aika',
            message: `Error occurred: ${msg.content}`,
            duration_ms: null,
            details: { event: 'error_response', message_id: msg.id, error_content: msg.content },
          });
        }
      });
    }
    lastMessageCountRef.current = messages.length;
  }, [messages, addActivity]);

  useEffect(() => {
    if (isLoading && !prevLoadingRef.current) {
      addActivity({
        timestamp: new Date().toISOString(),
        activity_type: 'agent_start',
        agent: 'Aika',
        message: 'Processing request...',
        duration_ms: null,
        details: { event: 'processing_start' },
      });
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, addActivity]);

  useEffect(() => {
    if (activeAgents.length > 0) {
      const newAgents = activeAgents.filter((a) => !prevActiveAgentsRef.current.includes(a));
      newAgents.forEach((agent) => {
        addActivity({
          timestamp: new Date().toISOString(),
          activity_type: 'agent_start',
          agent,
          message: `${agent} agent activated`,
          duration_ms: null,
          details: { event: 'agent_activated' },
        });
      });
    }
    prevActiveAgentsRef.current = activeAgents;
  }, [activeAgents, addActivity]);

  useEffect(() => {
    if (thinkingTrace.length === 0) {
      processedReasoningCountRef.current = 0;
      return;
    }
    if (!showThinkingTrace || thinkingTrace.length <= processedReasoningCountRef.current) {
      return;
    }
    const pending = thinkingTrace.slice(processedReasoningCountRef.current);
    pending.forEach((trace) => {
      addActivity({
        timestamp: trace.timestamp,
        activity_type: 'reasoning_trace',
        agent: 'Aika',
        message: trace.summary,
        duration_ms: null,
        details: {
          stage: trace.stage,
          source_node: trace.sourceNode,
          intent: trace.intent,
          confidence: trace.confidence,
          needs_agents: trace.needsAgents,
          risk_level: trace.riskLevel,
        },
      });
    });
    processedReasoningCountRef.current = thinkingTrace.length;
  }, [thinkingTrace, addActivity, showThinkingTrace]);

  useEffect(() => {
    if (error) {
      addActivity({
        timestamp: new Date().toISOString(),
        activity_type: 'agent_error',
        agent: 'Aika',
        message: `Error: ${error}`,
        duration_ms: null,
        details: { event: 'error', error },
      });
    }
  }, [error, addActivity]);

  useEffect(() => {
    if (!lastMetadata?.activity_logs || !Array.isArray(lastMetadata.activity_logs)) {
      return;
    }
    const metadataId = JSON.stringify({
      agents: lastMetadata.agents_invoked,
      time: lastMetadata.processing_time_ms,
      logsCount: lastMetadata.activity_logs.length,
    });
    if (processedMetadataRef.current === metadataId) return;
    processedMetadataRef.current = metadataId;

    addActivity({
      timestamp: new Date().toISOString(),
      activity_type: 'agent_complete',
      agent: 'Aika',
      message: `Response generated in ${lastMetadata.processing_time_ms}ms`,
      duration_ms: lastMetadata.processing_time_ms,
      details: {
        event: 'response_complete',
        agents_invoked: lastMetadata.agents_invoked,
        risk_level: lastMetadata.risk_assessment?.risk_level,
      },
    });

    const sortedLogs = [...(lastMetadata.activity_logs as RawExecutionLog[])].sort(
      (a, b) =>
        new Date(a.started_at ?? 0).getTime() - new Date(b.started_at ?? 0).getTime(),
    );

    sortedLogs.forEach((log) => {
      const nodeName = log.name ?? 'node';
      const type: ActivityType = log.status === 'failed' ? 'agent_error' : 'node_complete';
      addActivity({
        timestamp: log.completed_at || log.started_at || new Date().toISOString(),
        activity_type: type,
        agent: inferAgentFromNode(nodeName),
        message: `Executed node: ${nodeName}`,
        duration_ms: log.duration_ms ?? null,
        details: log,
      });
    });

    if (lastMetadata.risk_assessment && lastMetadata.risk_assessment.risk_level !== 'low') {
      addActivity({
        timestamp: new Date().toISOString(),
        activity_type: 'risk_assessment',
        agent: 'Aika',
        message: `Risk level detected: ${lastMetadata.risk_assessment.risk_level.toUpperCase()}`,
        duration_ms: null,
        details: lastMetadata.risk_assessment as unknown as Record<string, unknown>,
      });
    }

    if (lastMetadata.escalation_triggered && lastMetadata.case_id) {
      addActivity({
        timestamp: new Date().toISOString(),
        activity_type: 'case_created',
        agent: 'CMA',
        message: `Case escalated: ${lastMetadata.case_id}`,
        duration_ms: null,
        details: { case_id: lastMetadata.case_id, escalation_triggered: true },
      });
    }

    const interventionActions = lastMetadata.actions_taken?.filter(
      (action) => action.includes('intervention') || action.includes('plan'),
    );
    if (interventionActions && interventionActions.length > 0) {
      addActivity({
        timestamp: new Date().toISOString(),
        activity_type: 'intervention_created',
        agent: 'IA',
        message: `Intervention actions: ${interventionActions.join(', ')}`,
        duration_ms: null,
        details: { actions: interventionActions },
      });
    }
  }, [lastMetadata, addActivity]);
}
