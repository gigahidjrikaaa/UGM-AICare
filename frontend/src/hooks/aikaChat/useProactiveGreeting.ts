import { useCallback, useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { fetchWelcomeGreeting } from '@/services/proactiveApi';
import type { Message } from '@/types/chat';
import type { ProactiveSeedMessage } from './types';

const DEFAULT_GREETING =
  'Halo! Aku Aika, asisten AI untuk kesehatan mentalmu. Bagaimana kabarmu hari ini? 💙';

interface UseProactiveGreetingParams {
  sessionId: string;
  messagesLength: number;
  proactiveMessages?: ProactiveSeedMessage[];
  onProactiveConsumed?: (messageId: string) => void;
  setMessages: Dispatch<SetStateAction<Message[]>>;
  lastConversationIdRef: MutableRefObject<string | null>;
}

export function useProactiveGreeting({
  sessionId,
  messagesLength,
  proactiveMessages,
  onProactiveConsumed,
  setMessages,
  lastConversationIdRef,
}: UseProactiveGreetingParams) {
  const consumedProactiveIdsRef = useRef<Set<string>>(new Set());

  const buildProactiveBubble = useCallback(
    (pm: ProactiveSeedMessage): Message => {
      const conversationId = uuidv4();
      lastConversationIdRef.current = conversationId;
      return {
        id: pm.id,
        role: 'assistant',
        content: pm.content,
        timestamp: new Date(pm.created_at || Date.now()),
        session_id: pm.session_id || sessionId,
        conversation_id: conversationId,
        created_at: pm.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        metadata: { isProactive: true },
      };
    },
    [lastConversationIdRef, sessionId]
  );

  useEffect(() => {
    if (messagesLength !== 0) return;

    const greetingId = uuidv4();
    const conversationId = uuidv4();
    lastConversationIdRef.current = conversationId;

    const proactiveBubbles = (proactiveMessages || [])
      .filter((pm) => !consumedProactiveIdsRef.current.has(pm.id))
      .map(buildProactiveBubble);
    (proactiveMessages || []).forEach((pm) => consumedProactiveIdsRef.current.add(pm.id));

    setMessages([
      ...proactiveBubbles,
      {
        id: greetingId,
        role: 'assistant',
        content: DEFAULT_GREETING,
        timestamp: new Date(),
        session_id: sessionId,
        conversation_id: conversationId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        metadata: { isSeedGreeting: true },
      },
    ]);

    if (proactiveBubbles.length > 0) {
      (proactiveMessages || []).forEach((pm) => onProactiveConsumed?.(pm.id));
      return;
    }

    let cancelled = false;
    const swapDeadlineMs = 2000;
    (async () => {
      const timeout = new Promise<null>((resolve) =>
        window.setTimeout(() => resolve(null), swapDeadlineMs)
      );
      const greeting = await Promise.race([
        fetchWelcomeGreeting().catch(() => null),
        timeout,
      ]);
      if (cancelled || !greeting?.text) return;
      setMessages((prev) => {
        if (prev.length !== 1) return prev;
        const [seed] = prev;
        if (!seed.metadata?.isSeedGreeting) return prev;
        return [
          {
            ...seed,
            content: greeting.text,
            updated_at: new Date().toISOString(),
          },
        ];
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [
    sessionId,
    messagesLength,
    proactiveMessages,
    buildProactiveBubble,
    onProactiveConsumed,
    setMessages,
    lastConversationIdRef,
  ]);

  useEffect(() => {
    if (messagesLength === 0 || !proactiveMessages?.length) return;
    const unseen = proactiveMessages.filter((pm) => !consumedProactiveIdsRef.current.has(pm.id));
    if (unseen.length === 0) return;

    unseen.forEach((pm) => consumedProactiveIdsRef.current.add(pm.id));
    const bubbles = unseen.map(buildProactiveBubble);
    setMessages((prev) => {
      const greetingIndex = prev.findIndex((m) => m.metadata?.isSeedGreeting);
      if (greetingIndex === -1) return [...prev, ...bubbles];
      const next = [...prev];
      next.splice(greetingIndex, 0, ...bubbles);
      return next;
    });
    unseen.forEach((pm) => onProactiveConsumed?.(pm.id));
  }, [proactiveMessages, messagesLength, buildProactiveBubble, onProactiveConsumed, setMessages]);
}
