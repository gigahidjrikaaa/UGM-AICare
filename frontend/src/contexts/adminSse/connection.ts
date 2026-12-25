import { fetchEventSource, EventStreamContentType } from '@microsoft/fetch-event-source';
import { FatalError, type SSEEvent } from './types';

export interface StartSSEConnectionOptions {
  url: string;
  accessToken: string;
  connectionId: number;
  signal: AbortSignal;
  isCurrentConnection: () => boolean;
  isMounted: () => boolean;
  calculateReconnectDelay: () => number;
  incrementReconnectAttempt: () => void;
  resetReconnectAttempt: () => void;
  onConnected: () => void;
  onDisconnected: () => void;
  onError: (msg: string | null) => void;
  onEvent: (event: SSEEvent) => void;
  scheduleReconnect: (delayMs: number) => void;
  abortController: () => void;
  log: (message: string, ...args: unknown[]) => void;
}

export async function runAdminSSEConnection(opts: StartSSEConnectionOptions): Promise<void> {
  const {
    url,
    accessToken,
    connectionId,
    signal,
    isCurrentConnection,
    isMounted,
    calculateReconnectDelay,
    incrementReconnectAttempt,
    resetReconnectAttempt,
    onConnected,
    onDisconnected,
    onError,
    onEvent,
    scheduleReconnect,
    abortController,
    log,
  } = opts;

  try {
    await fetchEventSource(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
      signal,
      openWhenHidden: true,

      async onopen(response) {
        if (!isCurrentConnection()) {
          log(`Connection #${connectionId} superseded`);
          abortController();
          return;
        }
        if (!isMounted()) return;

        if (
          response.ok &&
          response.headers.get('content-type')?.includes(EventStreamContentType)
        ) {
          log(`Connected (#${connectionId})`);
          onConnected();
          onError(null);
          resetReconnectAttempt();
        } else if (response.status === 401 || response.status === 403) {
          throw new FatalError(`Authentication failed: ${response.status}`);
        } else if (response.status >= 400 && response.status < 500) {
          throw new FatalError(`Client error: ${response.status}`);
        } else {
          throw new Error(`Server error: ${response.status}`);
        }
      },

      onmessage(ev) {
        if (!isCurrentConnection() || !isMounted()) return;

        try {
          const eventType = ev.event || 'message';
          const data = ev.data ? JSON.parse(ev.data) : {};

          onEvent({
            id: ev.id,
            type: eventType,
            data,
            timestamp: new Date().toISOString(),
          });
        } catch (err) {
          log('Failed to parse event:', err);
        }
      },

      onclose() {
        if (!isCurrentConnection() || !isMounted()) return;

        log('Connection closed by server');
        onDisconnected();

        const delay = calculateReconnectDelay();
        incrementReconnectAttempt();
        log(`Reconnecting in ${delay}ms...`);
        scheduleReconnect(delay);
      },

      onerror(err) {
        if (!isCurrentConnection() || !isMounted()) return;

        log('Connection error:', err);
        onDisconnected();

        if (err instanceof FatalError) {
          onError(err.message);
          throw err;
        }

        onError('Connection error');
        incrementReconnectAttempt();
        return calculateReconnectDelay();
      },
    });
  } catch (err) {
    if (err instanceof FatalError) {
      log('Fatal error:', err.message);
      onError(err.message);
    } else if (err instanceof Error && err.name === 'AbortError') {
      log('Connection aborted');
    } else {
      log('Connection failed:', err);
      onError(err instanceof Error ? err.message : 'Connection failed');
    }
    onDisconnected();
  }
}
