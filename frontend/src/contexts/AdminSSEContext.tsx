/**
 * AdminSSEContext - Centralized SSE connection management for admin dashboard
 *
 * This context provides a single SSE connection shared across all admin pages,
 * preventing multiple connections and simplifying event handling.
 */

'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { runAdminSSEConnection } from './adminSse/connection';
import type {
  AdminSSEContextValue,
  AdminSSEProviderProps,
  SSEEvent,
  SSEEventHandler,
} from './adminSse/types';

export type { SSEEvent, SSEEventHandler };

const AdminSSEContext = createContext<AdminSSEContextValue | null>(null);

export function AdminSSEProvider({
  children,
  url = '/api/v1/admin/sse/events',
  debug = process.env.NODE_ENV === 'development',
}: AdminSSEProviderProps) {
  const { data: session, status: sessionStatus } = useSession();

  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentEvents, setRecentEvents] = useState<SSEEvent[]>([]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const isMountedRef = useRef(true);
  const connectionIdRef = useRef(0);
  const connectRef = useRef<(accessToken: string) => Promise<void>>(undefined);

  const subscribersRef = useRef<Map<number, { eventTypes: string[]; handler: SSEEventHandler }>>(
    new Map()
  );
  const nextSubscriberIdRef = useRef(0);

  const log = useCallback(
    (message: string, ...args: unknown[]) => {
      if (debug) {
        console.log(`[AdminSSE] ${message}`, ...args);
      }
    },
    [debug]
  );

  const dispatchEvent = useCallback((event: SSEEvent) => {
    subscribersRef.current.forEach(({ eventTypes, handler }) => {
      if (eventTypes.length === 0 || eventTypes.includes(event.type)) {
        try {
          handler(event);
        } catch (err) {
          console.error('[AdminSSE] Handler error:', err);
        }
      }
    });
  }, []);

  const subscribe = useCallback(
    (eventTypes: string[], handler: SSEEventHandler): (() => void) => {
      const id = nextSubscriberIdRef.current++;
      subscribersRef.current.set(id, { eventTypes, handler });
      log(`Subscriber ${id} registered for: ${eventTypes.join(', ') || 'all events'}`);

      return () => {
        subscribersRef.current.delete(id);
        log(`Subscriber ${id} unregistered`);
      };
    },
    [log]
  );

  const calculateReconnectDelay = useCallback(() => {
    const baseDelay = 1000;
    const maxDelay = 30000;
    return Math.min(baseDelay * Math.pow(2, reconnectAttemptsRef.current), maxDelay);
  }, []);

  const connect = useCallback(
    async (accessToken: string) => {
      if (!isMountedRef.current) return;

      const currentConnectionId = ++connectionIdRef.current;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      log(`Connecting (attempt #${currentConnectionId})...`);
      const controller = new AbortController();
      abortControllerRef.current = controller;

      await runAdminSSEConnection({
        url,
        accessToken,
        connectionId: currentConnectionId,
        signal: controller.signal,
        isCurrentConnection: () => currentConnectionId === connectionIdRef.current,
        isMounted: () => isMountedRef.current,
        calculateReconnectDelay,
        incrementReconnectAttempt: () => {
          reconnectAttemptsRef.current++;
        },
        resetReconnectAttempt: () => {
          reconnectAttemptsRef.current = 0;
        },
        onConnected: () => setIsConnected(true),
        onDisconnected: () => setIsConnected(false),
        onError: (msg) => setError(msg),
        onEvent: (sseEvent) => {
          if (sseEvent.type !== 'ping') {
            setRecentEvents((prev) => [sseEvent, ...prev].slice(0, 20));
          }
          dispatchEvent(sseEvent);
        },
        scheduleReconnect: (delay) => {
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMountedRef.current && currentConnectionId === connectionIdRef.current) {
              void connectRef.current?.(accessToken);
            }
          }, delay);
        },
        abortController: () => controller.abort(),
        log,
      });
    },
    [url, log, dispatchEvent, calculateReconnectDelay]
  );

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  const disconnect = useCallback(() => {
    log('Disconnecting...');

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsConnected(false);
  }, [log]);

  const reconnect = useCallback(() => {
    log('Manual reconnect triggered');
    reconnectAttemptsRef.current = 0;
    disconnect();

    const accessToken = session?.accessToken || session?.user?.accessToken;
    if (accessToken) {
      setTimeout(() => {
        if (isMountedRef.current) {
          connect(accessToken);
        }
      }, 100);
    }
  }, [connect, disconnect, log, session?.accessToken, session?.user?.accessToken]);

  useEffect(() => {
    isMountedRef.current = true;

    if (sessionStatus !== 'authenticated') {
      return;
    }

    const accessToken = session?.accessToken || session?.user?.accessToken;
    if (!accessToken) {
      return;
    }

    const connectTimeout = setTimeout(() => {
      if (isMountedRef.current) {
        connect(accessToken);
      }
    }, 150);

    return () => {
      isMountedRef.current = false;
      clearTimeout(connectTimeout);
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus]);

  const contextValue = useMemo<AdminSSEContextValue>(
    () => ({
      isConnected,
      error,
      subscribe,
      reconnect,
      recentEvents,
    }),
    [isConnected, error, subscribe, reconnect, recentEvents]
  );

  return <AdminSSEContext.Provider value={contextValue}>{children}</AdminSSEContext.Provider>;
}

/** Hook to access the admin SSE context */
export function useAdminSSE(): AdminSSEContextValue {
  const context = useContext(AdminSSEContext);
  if (!context) {
    throw new Error('useAdminSSE must be used within an AdminSSEProvider');
  }
  return context;
}

/** Hook to subscribe to specific SSE events */
export function useSSESubscription(
  eventTypes: string[],
  handler: SSEEventHandler,
  deps: React.DependencyList = []
) {
  const { subscribe } = useAdminSSE();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const unsubscribe = subscribe(eventTypes, (event) => {
      handlerRef.current(event);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribe, ...deps]);
}

/** Hook to subscribe to a single SSE event type with a handler */
export function useSSEEventHandler<T = unknown>(
  eventType: string,
  handler: (data: T) => void
) {
  useSSESubscription(
    [eventType],
    (event) => {
      handler(event.data as T);
    },
    [eventType]
  );
}
