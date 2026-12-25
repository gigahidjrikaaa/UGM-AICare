'use client';

import { useEffect, useState } from 'react';
import { useProactiveMessages } from '@/contexts/ProactiveMessagesContext';

const SESSION_STORAGE_KEY = 'aika-session-id';

function readOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  let id = '';
  try {
    id = window.localStorage.getItem(SESSION_STORAGE_KEY) || '';
  } catch {
    id = '';
  }
  if (!id) {
    id = `aika-session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, id);
    } catch {
      // private mode: fall back to per-mount session
    }
  }
  return id;
}

/**
 * Maintains session continuity across reloads and adopts proactive
 * (Aika-initiated) follow-up thread IDs without overwriting localStorage.
 */
export function useAikaSessionId() {
  const [storedSessionId] = useState<string>(readOrCreateSessionId);
  const { messages: pendingProactiveMessages, markRead: markProactiveRead } =
    useProactiveMessages();

  const [adoptedSessionId, setAdoptedSessionId] = useState<string | null>(
    () => pendingProactiveMessages[0]?.session_id ?? null,
  );

  useEffect(() => {
    const incomingSessionId = pendingProactiveMessages[0]?.session_id;
    if (incomingSessionId) {
      setAdoptedSessionId((prev) =>
        prev === incomingSessionId ? prev : incomingSessionId,
      );
    }
  }, [pendingProactiveMessages]);

  const activeSessionId = adoptedSessionId ?? storedSessionId;

  return {
    activeSessionId,
    pendingProactiveMessages,
    markProactiveRead,
  };
}
