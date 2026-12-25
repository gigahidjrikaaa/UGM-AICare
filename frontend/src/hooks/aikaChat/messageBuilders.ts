import { v4 as uuidv4 } from 'uuid';
import type { AikaResponse } from '../useAika';
import type { Message } from '@/types/chat';
import type { StreamAccumulators } from './types';
import { sanitizeAssistantResponse, splitContentIntoSections } from './textUtils';

function findTargetBubbleIndex(
  prev: Message[],
  streamedBubbleId: string | null,
  conversationId: string
): number {
  if (streamedBubbleId) {
    const idx = prev.findIndex((m) => m.id === streamedBubbleId);
    if (idx !== -1) return idx;
  }

  for (let index = prev.length - 1; index >= 0; index -= 1) {
    const item = prev[index];
    if (
      item.role === 'assistant' &&
      item.conversation_id === conversationId &&
      (item.isLoading || item.isStreaming)
    ) {
      return index;
    }
  }

  return -1;
}

export function applyCompletedAikaResponse(
  prev: Message[],
  aikaResponse: AikaResponse,
  sessionId: string,
  conversationId: string,
  acc: StreamAccumulators
): Message[] {
  const fallbackProps: Partial<Message> = aikaResponse.isFallback
    ? {
        isError: true,
        retryAfterMs: aikaResponse.metadata.retry_after_ms ?? 0,
        fallbackType: aikaResponse.metadata.fallback_type,
      }
    : {};

  if (acc.hasStreamedPartials) {
    const sanitizedContent = sanitizeAssistantResponse(
      acc.streamedAccumulatedText,
      Boolean(acc.interventionPlan),
      Boolean(acc.appointment)
    );
    const bubbleIndex = findTargetBubbleIndex(prev, acc.streamedBubbleId, conversationId);

    if (bubbleIndex !== -1) {
      const next = [...prev];
      next[bubbleIndex] = {
        ...next[bubbleIndex],
        content: sanitizedContent || 'Aku sudah menyiapkan detail dukungan untukmu.',
        isLoading: false,
        isStreaming: false,
        updated_at: new Date().toISOString(),
        aikaMetadata: aikaResponse.metadata,
        interventionPlan: acc.interventionPlan || undefined,
        appointment: acc.appointment || undefined,
        agentActivity: acc.agentActivity || undefined,
        ...fallbackProps,
      };
      return next;
    }

    if (!sanitizedContent && !acc.interventionPlan && !acc.appointment && !acc.agentActivity) {
      return prev;
    }

    const finalMessage: Message = {
      id: uuidv4(),
      role: 'assistant',
      content: sanitizedContent || 'Aku sudah menyiapkan detail dukungan untukmu.',
      timestamp: new Date(),
      session_id: sessionId,
      conversation_id: conversationId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      aikaMetadata: aikaResponse.metadata,
      interventionPlan: acc.interventionPlan || undefined,
      appointment: acc.appointment || undefined,
      agentActivity: acc.agentActivity || undefined,
      ...fallbackProps,
    };
    return [...prev, finalMessage];
  }

  const cleanedResponse = sanitizeAssistantResponse(
    aikaResponse.response,
    Boolean(acc.interventionPlan),
    Boolean(acc.appointment)
  );
  const sections = splitContentIntoSections(cleanedResponse).filter(
    (value) => value.trim().length > 0
  );

  if (sections.length === 0 && (acc.interventionPlan || acc.appointment || acc.agentActivity)) {
    sections.push('Aku sudah menyiapkan detail dukungan untukmu.');
  }

  const newMessages: Message[] = sections.map((section, idx) => ({
    id: uuidv4(),
    role: 'assistant' as const,
    content: section,
    timestamp: new Date(),
    session_id: sessionId,
    conversation_id: conversationId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    isContinuation: idx > 0,
    aikaMetadata: idx === sections.length - 1 ? aikaResponse.metadata : undefined,
    interventionPlan: idx === sections.length - 1 ? acc.interventionPlan || undefined : undefined,
    appointment: idx === sections.length - 1 ? acc.appointment || undefined : undefined,
    agentActivity: idx === sections.length - 1 ? acc.agentActivity || undefined : undefined,
    ...fallbackProps,
  }));

  return [...prev, ...newMessages];
}

export function applyErrorAikaResponse(
  prev: Message[],
  sessionId: string,
  conversationId: string,
  acc: StreamAccumulators
): Message[] {
  const bubbleIndex = findTargetBubbleIndex(prev, acc.streamedBubbleId, conversationId);

  if (bubbleIndex !== -1) {
    const sanitizedContent = sanitizeAssistantResponse(
      acc.streamedAccumulatedText,
      Boolean(acc.interventionPlan),
      Boolean(acc.appointment)
    );
    const next = [...prev];
    next[bubbleIndex] = {
      ...next[bubbleIndex],
      content: sanitizedContent || 'Maaf, terjadi kesalahan. Silakan coba lagi.',
      isLoading: false,
      isStreaming: false,
      isError: true,
      updated_at: new Date().toISOString(),
      interventionPlan: acc.interventionPlan || next[bubbleIndex].interventionPlan,
      appointment: acc.appointment || next[bubbleIndex].appointment,
      agentActivity: acc.agentActivity || next[bubbleIndex].agentActivity,
    };
    return next;
  }

  const errorMessage: Message = {
    id: uuidv4(),
    role: 'assistant',
    content: 'Maaf, terjadi kesalahan. Silakan coba lagi.',
    timestamp: new Date(),
    session_id: sessionId,
    conversation_id: conversationId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    isError: true,
  };

  return [...prev, errorMessage];
}
