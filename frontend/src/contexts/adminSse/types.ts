import type React from 'react';

export interface SSEEvent {
  id?: string;
  type: string;
  data: unknown;
  timestamp: string;
}

export type SSEEventHandler = (event: SSEEvent) => void;

export interface AdminSSEContextValue {
  /** Whether SSE connection is established */
  isConnected: boolean;
  /** Connection error message if any */
  error: string | null;
  /** Subscribe to SSE events */
  subscribe: (eventTypes: string[], handler: SSEEventHandler) => () => void;
  /** Manually trigger reconnection */
  reconnect: () => void;
  /** Recent events (last 20) for debugging */
  recentEvents: SSEEvent[];
}

export interface AdminSSEProviderProps {
  children: React.ReactNode;
  /** SSE endpoint URL */
  url?: string;
  /** Enable debug logging */
  debug?: boolean;
}

export class FatalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FatalError';
  }
}
