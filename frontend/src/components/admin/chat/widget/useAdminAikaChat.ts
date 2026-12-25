'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { decodeJwt } from 'jose';
import {
  getCookieValue,
  type ActiveAgentInfo,
  type AdminAppointmentData,
  type AdminChatMetrics,
  type AdminInterventionPlan,
  type OrchestrateChatMessage,
  type StreamEvent,
} from './types';

function readInitialUserId(): number | null {
  const token = getCookieValue('access_token');
  if (!token) return null;
  try {
    const claims = decodeJwt(token);
    if (claims.sub) {
      return Number.parseInt(claims.sub, 10);
    }
  } catch (e) {
    console.error('Failed to decode token:', e);
  }
  return null;
}

export function useAdminAikaChat() {
  const [messages, setMessages] = useState<OrchestrateChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentThinking, setCurrentThinking] = useState<string | null>(null);
  const [activeAgents, setActiveAgents] = useState<ActiveAgentInfo[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const apiBase = useMemo(() => {
    const backendHttpBase = (
      process.env.NEXT_PUBLIC_BACKEND_BASE ||
      process.env.NEXT_PUBLIC_API_URL ||
      ''
    ).replace(/\/$/, '');
    return backendHttpBase ? `${backendHttpBase}/api/v1` : '';
  }, []);

  const [userId, setUserId] = useState<number | null>(null);

  useEffect(() => {
    setUserId(readInitialUserId());
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const submitMessage = useCallback(
    async (text: string, correlationId: string) => {
      setIsLoading(true);
      setCurrentThinking('Memproses...');
      setActiveAgents([]);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const token = getCookieValue('access_token');
        const payload = {
          message: text,
          user_id: userId,
          role: 'admin',
          conversation_history: messages
            .filter((m) => !m.pending)
            .map((m) => ({ role: m.role, content: m.content })),
          session_id: `sess_${userId}_admin`,
        };

        const res = await fetch(`${apiBase}/aika`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
          signal: abortControllerRef.current.signal,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Request failed: ${res.status} ${errText}`);
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        if (!reader) {
          throw new Error('No response body');
        }

        let accumulatedData = '';
        let finalResponse = '';
        let metadata: AdminChatMetrics = {};
        const agentsInvoked: string[] = [];
        let riskLevel: string | undefined;
        let riskScore: number | undefined;
        let interventionPlan: AdminInterventionPlan | undefined;
        let appointment: AdminAppointmentData | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          accumulatedData += decoder.decode(value, { stream: true });
          const lines = accumulatedData.split('\n');
          accumulatedData = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            try {
              const event: StreamEvent = JSON.parse(line.slice(6));
              switch (event.type) {
                case 'thinking':
                  setCurrentThinking(event.message || 'Berpikir...');
                  break;
                case 'status':
                  setCurrentThinking(event.message || `Processing ${event.node}...`);
                  break;
                case 'agent':
                  if (event.agent) {
                    agentsInvoked.push(event.agent);
                    setActiveAgents((prev) => [
                      ...prev,
                      {
                        agent: event.agent!,
                        name: event.name || event.agent!,
                        description: event.description || '',
                      },
                    ]);
                  }
                  break;
                case 'intervention_plan':
                  interventionPlan = event.data as AdminInterventionPlan | undefined;
                  break;
                case 'appointment':
                  appointment = event.data as AdminAppointmentData | undefined;
                  break;
                case 'agent_activity':
                  if (event.data) {
                    riskLevel = typeof event.data.risk_level === 'string' ? event.data.risk_level : riskLevel;
                    riskScore = typeof event.data.risk_score === 'number' ? event.data.risk_score : riskScore;
                    metadata = { ...metadata, ...event.data };
                  }
                  break;
                case 'complete':
                  finalResponse = event.response || '';
                  metadata = { ...metadata, ...event.metadata };
                  break;
                case 'error':
                  throw new Error(event.message || event.error || 'Unknown streaming error');
              }
            } catch (parseError) {
              if (parseError instanceof Error && parseError.message !== 'Unexpected end of JSON input') {
                console.warn('Failed to parse SSE event:', line, parseError);
              }
            }
          }
        }

        setCurrentThinking(null);
        setActiveAgents([]);

        setMessages((prev) =>
          prev.map((m) =>
            m.correlationId === correlationId && m.role === 'assistant'
              ? {
                  ...m,
                  content: finalResponse,
                  pending: false,
                  resolvedAgent:
                    typeof metadata.response_source === 'string' ? metadata.response_source : 'aika',
                  agentsInvoked,
                  riskLevel,
                  riskScore,
                  interventionPlan,
                  appointment,
                  metrics: metadata,
                }
              : m,
          ),
        );
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return;
        }
        const msg = error instanceof Error ? error.message : 'Unknown error';
        setMessages((prev) =>
          prev.map((m) =>
            m.correlationId === correlationId && m.role === 'assistant'
              ? { ...m, content: `Error: ${msg}`, pending: false }
              : m,
          ),
        );
        setCurrentThinking(null);
        setActiveAgents([]);
      } finally {
        setIsLoading(false);
      }
    },
    [apiBase, messages, userId],
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim() || isLoading) return;
      const correlationId = `orc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setMessages((prev) => [
        ...prev,
        { id: `u-${correlationId}`, role: 'user', content: text, ts: new Date().toISOString(), correlationId },
        {
          id: `a-${correlationId}`,
          role: 'assistant',
          content: '',
          ts: new Date().toISOString(),
          correlationId,
          pending: true,
        },
      ]);
      void submitMessage(text, correlationId);
    },
    [isLoading, submitMessage],
  );

  return {
    apiBase,
    userId,
    messages,
    isLoading,
    currentThinking,
    activeAgents,
    sendMessage,
  };
}
