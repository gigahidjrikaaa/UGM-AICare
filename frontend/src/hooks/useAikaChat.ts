/**
 * useAikaChat Hook
 *
 * Enhanced chat hook that integrates Aika Meta-Agent orchestration
 * with the existing chat functionality.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useAika, type AikaMessage, type AikaMetadata, type ReasoningTrace } from './useAika';
import { useThinkingSteps } from '@/hooks/useThinkingSteps';
import type { Appointment, InterventionPlan, Message } from '@/types/chat';
import { mapAgentActivity, mapAppointment, mapInterventionPlan } from './aikaChat/mappers';
import { findChunkBoundary } from './aikaChat/textUtils';
import { applyCompletedAikaResponse, applyErrorAikaResponse } from './aikaChat/messageBuilders';
import { useProactiveGreeting } from './aikaChat/useProactiveGreeting';
import type { ProactiveSeedMessage, ToolActivityLog, UseAikaChatOptions } from './aikaChat/types';

export type { ToolActivityLog, ProactiveSeedMessage, UseAikaChatOptions };

const STREAM_RENDER_MIN_INTERVAL_MS = 60;

export function useAikaChat({
  sessionId,
  preferredModel,
  onToolActivity,
  proactiveMessages,
  onProactiveConsumed,
}: UseAikaChatOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeAgents, setActiveAgents] = useState<string[]>([]);
  const [currentThinking, setCurrentThinking] = useState<string | null>(null);
  const [thinkingTrace, setThinkingTrace] = useState<ReasoningTrace[]>([]);
  const [lastMetadata, setLastMetadata] = useState<AikaMetadata | null>(null);
  const [retryCooldownMs, setRetryCooldownMs] = useState(0);

  const lastConversationIdRef = useRef<string | null>(null);
  const lastStreamRenderRef = useRef(0);
  const streamFlushTimerRef = useRef<number | null>(null);
  const bubbleStartOffsetRef = useRef(0);
  const currentBubbleIdRef = useRef<string | null>(null);
  const bubbleCountRef = useRef<number>(0);
  const partialResponseBufferRef = useRef<string>('');
  const hasPartialResponseRef = useRef<boolean>(false);
  const latestInterventionPlanRef = useRef<InterventionPlan | null>(null);
  const latestAppointmentRef = useRef<Appointment | null>(null);
  const latestAgentActivityRef = useRef<Message['agentActivity'] | null>(null);

  const resetStreamState = useCallback(() => {
    if (streamFlushTimerRef.current !== null) {
      window.clearTimeout(streamFlushTimerRef.current);
      streamFlushTimerRef.current = null;
    }
    partialResponseBufferRef.current = '';
    bubbleStartOffsetRef.current = 0;
    hasPartialResponseRef.current = false;
    bubbleCountRef.current = 0;
    currentBubbleIdRef.current = null;
    latestInterventionPlanRef.current = null;
    latestAppointmentRef.current = null;
    latestAgentActivityRef.current = null;
  }, []);

  useEffect(() => {
    if (retryCooldownMs <= 0) return;
    const id = window.setTimeout(() => {
      setRetryCooldownMs((prev) => Math.max(0, prev - 1000));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [retryCooldownMs]);

  const applyPartialResponseToBubble = useCallback(() => {
    const fullBuffer = partialResponseBufferRef.current;
    const bubbleId = currentBubbleIdRef.current;
    const startOffset = bubbleStartOffsetRef.current;
    const bubbleText = fullBuffer.slice(startOffset);
    const conversationId = lastConversationIdRef.current || uuidv4();
    const splitIndex = bubbleId ? findChunkBoundary(bubbleText) : -1;

    setMessages((prev) => {
      let working = prev;

      if (splitIndex !== -1 && bubbleId) {
        const index = working.findIndex((m) => m.id === bubbleId);
        if (index !== -1) {
          const closed = [...working];
          closed[index] = {
            ...closed[index],
            content: bubbleText.slice(0, splitIndex).trimEnd(),
            isStreaming: false,
            updated_at: new Date().toISOString(),
          };
          working = closed;
        }
        bubbleStartOffsetRef.current = startOffset + splitIndex;
        currentBubbleIdRef.current = uuidv4();
      }

      const activeId = currentBubbleIdRef.current;
      const activeIndex = working.findIndex((m) => m.id === activeId);
      if (activeIndex !== -1) {
        const updated = [...working];
        updated[activeIndex] = {
          ...updated[activeIndex],
          content: fullBuffer.slice(bubbleStartOffsetRef.current),
          updated_at: new Date().toISOString(),
        };
        return updated;
      }

      const message: Message = {
        id: activeId || uuidv4(),
        role: 'assistant',
        content: fullBuffer.slice(bubbleStartOffsetRef.current),
        timestamp: new Date(),
        session_id: sessionId,
        conversation_id: conversationId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        isLoading: false,
        isStreaming: true,
      };
      return [...working, message];
    });
  }, [sessionId]);

  const {
    sendMessage: sendToAika,
    loading: aikaLoading,
    error: aikaError,
    getRiskLevelColor,
    getAgentDisplayName,
  } = useAika({
    showToasts: true,
    onAgentActivity: (agents) => {
      console.log('🤖 Aika consulted agents:', agents);
      setActiveAgents(agents);
    },
    onRiskDetected: (assessment) => {
      console.log('⚠️ Risk detected:', assessment);
    },
    onEscalation: (caseId) => {
      console.log('🚨 Case escalated:', caseId);
    },
    onToolEvent: (event) => {
      onToolActivity?.({
        id: uuidv4(),
        type: event.type,
        tool: event.tool,
        tools: event.tools,
        timestamp: event.timestamp,
      });
    },
    onStatusUpdate: (message) => {
      setCurrentThinking(message.replace(/^Thinking:\s*/i, '').replace(/^Reasoning:\s*/i, ''));
      onToolActivity?.({
        id: uuidv4(),
        type: 'status',
        message,
        timestamp: new Date().toISOString(),
      });
    },
    onReasoning: (trace) => {
      setCurrentThinking(trace.summary);
      setThinkingTrace((prev) => {
        const next = [...prev, trace];
        return next.length > 30 ? next.slice(next.length - 30) : next;
      });
    },
    onAgentActivityData: (activity) => {
      latestAgentActivityRef.current = mapAgentActivity(activity);
    },
    onInterventionPlan: (planPayload) => {
      const mapped = mapInterventionPlan(planPayload);
      if (mapped) {
        latestInterventionPlanRef.current = mapped;
      }
    },
    onAppointment: (appointmentPayload) => {
      const mapped = mapAppointment(appointmentPayload);
      if (mapped) {
        latestAppointmentRef.current = mapped;
      }
    },
    onPartialResponse: (text) => {
      setIsLoading(false);
      hasPartialResponseRef.current = true;
      partialResponseBufferRef.current = `${partialResponseBufferRef.current}${text}`;

      const conversationId = lastConversationIdRef.current || uuidv4();
      lastConversationIdRef.current = conversationId;

      if (!currentBubbleIdRef.current) {
        currentBubbleIdRef.current = uuidv4();
        bubbleCountRef.current = 1;
      }

      const now = Date.now();
      const sinceLastRender = now - lastStreamRenderRef.current;
      if (sinceLastRender < STREAM_RENDER_MIN_INTERVAL_MS) {
        if (streamFlushTimerRef.current === null) {
          streamFlushTimerRef.current = window.setTimeout(() => {
            streamFlushTimerRef.current = null;
            lastStreamRenderRef.current = Date.now();
            applyPartialResponseToBubble();
          }, STREAM_RENDER_MIN_INTERVAL_MS - sinceLastRender);
        }
        return;
      }
      lastStreamRenderRef.current = now;
      applyPartialResponseToBubble();
    },
  });

  useEffect(() => {
    return () => {
      if (streamFlushTimerRef.current !== null) {
        window.clearTimeout(streamFlushTimerRef.current);
        streamFlushTimerRef.current = null;
      }
    };
  }, []);

  useProactiveGreeting({
    sessionId,
    messagesLength: messages.length,
    proactiveMessages,
    onProactiveConsumed,
    setMessages,
    lastConversationIdRef,
  });

  const handleInputChange = useCallback((value: string) => {
    setInputValue(value);
  }, []);

  const handleSendMessage = useCallback(
    async (message?: string) => {
      const userMessageContent = (typeof message === 'string' ? message : inputValue).trim();
      if (!userMessageContent || isLoading || aikaLoading) return;

      const activeConversationId =
        messages.find((m) => m.conversation_id)?.conversation_id ||
        lastConversationIdRef.current ||
        uuidv4();
      lastConversationIdRef.current = activeConversationId;

      const newUserMessage: Message = {
        id: uuidv4(),
        role: 'user',
        content: userMessageContent,
        timestamp: new Date(),
        session_id: sessionId,
        conversation_id: activeConversationId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, newUserMessage]);
      setInputValue('');
      setIsLoading(true);
      setActiveAgents([]);
      setCurrentThinking('Aika sedang menganalisis pesanmu...');
      setThinkingTrace([]);
      resetStreamState();

      try {
        const historyForAika: AikaMessage[] = [...messages, newUserMessage]
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && !m.metadata?.isSeedGreeting)
          .slice(-10)
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
            timestamp: m.created_at,
          }));

        const aikaResponse = await sendToAika(
          userMessageContent,
          historyForAika,
          'user',
          preferredModel,
          sessionId
        );

        if (!aikaResponse) {
          throw new Error('Failed to get response from Aika');
        }

        setLastMetadata(aikaResponse.metadata);

        if (aikaResponse.isFallback && aikaResponse.metadata.retry_after_ms) {
          setRetryCooldownMs(aikaResponse.metadata.retry_after_ms);
        }

        const accumulators = {
          hasStreamedPartials: hasPartialResponseRef.current,
          streamedBubbleId: currentBubbleIdRef.current,
          streamedAccumulatedText: partialResponseBufferRef.current,
          interventionPlan: latestInterventionPlanRef.current,
          appointment: latestAppointmentRef.current,
          agentActivity: latestAgentActivityRef.current,
        };

        setMessages((prev) =>
          applyCompletedAikaResponse(prev, aikaResponse, sessionId, activeConversationId, accumulators)
        );
        resetStreamState();
      } catch (error) {
        console.error('Aika chat error:', error);
        const accumulators = {
          hasStreamedPartials: hasPartialResponseRef.current,
          streamedBubbleId: currentBubbleIdRef.current,
          streamedAccumulatedText: partialResponseBufferRef.current,
          interventionPlan: latestInterventionPlanRef.current,
          appointment: latestAppointmentRef.current,
          agentActivity: latestAgentActivityRef.current,
        };

        setMessages((prev) =>
          applyErrorAikaResponse(prev, sessionId, activeConversationId, accumulators)
        );
      } finally {
        setIsLoading(false);
        setActiveAgents([]);
        setCurrentThinking(null);
        resetStreamState();
      }
    },
    [inputValue, isLoading, aikaLoading, messages, sessionId, sendToAika, preferredModel, resetStreamState]
  );

  const clearMessages = useCallback(() => {
    resetStreamState();
    setMessages([]);
    lastConversationIdRef.current = null;
  }, [resetStreamState]);

  const isChatLoading = isLoading || aikaLoading;

  const { steps: thinkingSteps, elapsedSeconds } = useThinkingSteps({
    thinkingTrace,
    activeAgents,
    isActive: isChatLoading,
  });

  return {
    messages,
    inputValue,
    isLoading: isChatLoading,
    /** Milliseconds remaining in the post-fallback retry cooldown. 0 when no cooldown is active. */
    retryCooldownMs,
    activeAgents,
    currentThinking,
    thinkingTrace,
    thinkingSteps,
    elapsedSeconds,
    error: aikaError,
    lastMetadata,
    handleInputChange,
    handleSendMessage,
    clearMessages,
    getRiskLevelColor,
    getAgentDisplayName,
  };
}
