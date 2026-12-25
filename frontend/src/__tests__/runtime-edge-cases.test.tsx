import React, { useState } from 'react';
import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockUseSession = vi.fn();
const mockFetchWelcomeGreeting = vi.fn();
const mockSendToAika = vi.fn();
const mockFetchEventSource = vi.fn();
const mockProactiveContext = vi.fn();

let capturedOnPartialResponse: ((text: string) => void) | undefined;

vi.mock('next-auth/react', () => ({
  useSession: () => mockUseSession(),
  getSession: vi.fn(async () => ({ accessToken: 'test-token' })),
}));
vi.mock('@/services/proactiveApi', () => ({
  fetchWelcomeGreeting: () => mockFetchWelcomeGreeting(),
}));
vi.mock('@/contexts/ProactiveMessagesContext', () => ({
  useProactiveMessages: () => mockProactiveContext(),
}));
vi.mock('@/hooks/useAika', () => ({
  useAika: (options: { onPartialResponse?: (text: string) => void } = {}) => {
    capturedOnPartialResponse = options.onPartialResponse;
    return {
      sendMessage: (...args: unknown[]) => mockSendToAika(...args),
      loading: false,
      error: null,
      getRiskLevelColor: () => 'text-green-500',
      getAgentDisplayName: (code: string) => code,
    };
  },
}));
vi.mock('@microsoft/fetch-event-source', () => ({
  EventStreamContentType: 'text/event-stream',
  fetchEventSource: (...args: unknown[]) => mockFetchEventSource(...args),
}));

import { useAikaChat } from '@/hooks/useAikaChat';
import { useAikaSessionId } from '@/app/(main)/aika/hooks/useAikaSessionId';
import { AdminSSEProvider, useAdminSSE, useSSESubscription } from '@/contexts/AdminSSEContext';
import { handleResponse } from '@/lib/appointments/client';
import { getCounselorOptions } from '@/lib/appointments-api';
import { consumeAikaStream } from '@/hooks/aika/sseStream';

describe('useAikaChat runtime edge cases', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    capturedOnPartialResponse = undefined;
    mockUseSession.mockReturnValue({
      data: { user: { id: '1', role: 'user' }, accessToken: 'tok' },
      status: 'authenticated',
    });
    mockFetchWelcomeGreeting.mockResolvedValue(null);
    mockSendToAika.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tracks and decrements retryCooldownMs after fallback rate-limit response', async () => {
    mockSendToAika.mockResolvedValue({
      success: true,
      isFallback: true,
      response: 'Rate limited',
      metadata: {
        session_id: 's1',
        user_role: 'user',
        intent: 'chat',
        agents_invoked: [],
        actions_taken: [],
        processing_time_ms: 10,
        is_fallback: true,
        fallback_type: 'rate_limit',
        retry_after_ms: 3000,
      },
    });

    const { result } = renderHook(() => useAikaChat({ sessionId: 's1' }));
    await act(async () => {
      await result.current.handleSendMessage('Halo');
    });
    expect(result.current.retryCooldownMs).toBe(3000);

    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(result.current.retryCooldownMs).toBe(2000);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(result.current.retryCooldownMs).toBe(1000);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(result.current.retryCooldownMs).toBe(0);
  });

  it('cancels pending throttled stream flush timer on stream completion so no ghost empty streaming bubble is appended', async () => {
    let resolveSend!: (value: unknown) => void;
    mockSendToAika.mockImplementation(() => new Promise((resolve) => { resolveSend = resolve; }));

    const { result } = renderHook(() => useAikaChat({ sessionId: 's-stream' }));
    let sendPromise!: Promise<void>;
    await act(async () => {
      sendPromise = result.current.handleSendMessage('Halo Aika');
    });
    await act(async () => {
      capturedOnPartialResponse?.('Halo ');
    });
    await act(async () => {
      vi.advanceTimersByTime(10);
      capturedOnPartialResponse?.('teman!');
    });
    await act(async () => {
      resolveSend({
        success: true,
        isFallback: false,
        response: 'Halo teman!',
        metadata: {
          session_id: 's-stream',
          user_role: 'user',
          intent: 'chat',
          agents_invoked: [],
          actions_taken: [],
          processing_time_ms: 25,
        },
      });
      await sendPromise;
    });

    const beforeTimer = result.current.messages.filter(
      (m) => m.role === 'assistant' && !m.metadata?.isSeedGreeting
    );
    expect(beforeTimer).toHaveLength(1);
    expect(beforeTimer[0].content).toBe('Halo teman!');
    expect(beforeTimer[0].isStreaming).toBe(false);

    await act(async () => { vi.advanceTimersByTime(100); });
    const afterTimer = result.current.messages.filter(
      (m) => m.role === 'assistant' && !m.metadata?.isSeedGreeting
    );
    expect(afterTimer).toHaveLength(1);
    expect(afterTimer.some((m) => m.isStreaming)).toBe(false);
  });

  it('parses chunked SSE frames and tolerates malformed JSON frames in consumeAikaStream', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"type":"text_chunk","text":"Hi "}\n\n'));
        controller.enqueue(encoder.encode('data: {bad json}\n\n'));
        controller.enqueue(
          encoder.encode(
            'data: {"type":"complete","response":"Hi there","metadata":{"session_id":"s1","user_role":"user","intent":"chat","agents_invoked":["STA"],"actions_taken":[],"processing_time_ms":5}}\n\n'
          )
        );
        controller.close();
      },
    });
    const onPartialResponse = vi.fn();
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const result = await consumeAikaStream(stream, { onPartialResponse });
      expect(onPartialResponse).toHaveBeenCalledWith('Hi ');
      expect(result.finalResponse).toBe('Hi there');
      expect(result.finalMetadata.agents_invoked).toEqual(['STA']);
    } finally {
      consoleErrSpy.mockRestore();
    }
  });
});

describe('AdminSSEContext reconnect and listener cleanup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockFetchEventSource.mockReset();
    mockUseSession.mockReturnValue({
      data: { accessToken: 'admin-token', user: { accessToken: 'admin-token' } },
      status: 'authenticated',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects, dispatches subscribed events, supports manual reconnect, and aborts on unmount', async () => {
    const signals: AbortSignal[] = [];
    let capturedOnMessage: ((ev: { id: string; event: string; data: string }) => void) | undefined;
    let capturedOnOpen: ((res: Response) => Promise<void>) | undefined;

    mockFetchEventSource.mockImplementation(async (_url: string, opts: {
      signal: AbortSignal;
      onopen: (res: Response) => Promise<void>;
      onmessage: (ev: { id: string; event: string; data: string }) => void;
    }) => {
      signals.push(opts.signal);
      capturedOnOpen = opts.onopen;
      capturedOnMessage = opts.onmessage;
    });

    const received: unknown[] = [];
    let triggerReconnect: (() => void) | undefined;

    function Subscriber() {
      const { reconnect, isConnected } = useAdminSSE();
      triggerReconnect = reconnect;
      useSSESubscription(['case_created'], (ev) => { received.push(ev.data); });
      return <span data-testid="status">{isConnected ? 'connected' : 'disconnected'}</span>;
    }

    const { unmount } = render(
      <AdminSSEProvider url="/api/v1/admin/sse/events" debug={false}>
        <Subscriber />
      </AdminSSEProvider>
    );

    await act(async () => { vi.advanceTimersByTime(200); });
    expect(mockFetchEventSource).toHaveBeenCalledTimes(1);
    expect(signals[0].aborted).toBe(false);

    await act(async () => {
      await capturedOnOpen?.({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/event-stream' }),
      } as unknown as Response);
    });
    await act(async () => {
      capturedOnMessage?.({ id: '1', event: 'case_created', data: JSON.stringify({ id: 42 }) });
      capturedOnMessage?.({ id: '2', event: 'other_event', data: JSON.stringify({ id: 99 }) });
    });
    expect(received).toEqual([{ id: 42 }]);

    await act(async () => {
      triggerReconnect?.();
      vi.advanceTimersByTime(150);
    });
    expect(signals[0].aborted).toBe(true);
    expect(mockFetchEventSource).toHaveBeenCalledTimes(2);
    expect(signals[1].aborted).toBe(false);

    unmount();
    expect(signals[1].aborted).toBe(true);
  });
});

describe('appointments-api error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps 401, 404, 409, 422, non-JSON 500, and 204 responses accurately', async () => {
    await expect(handleResponse(new Response(null, { status: 401 }))).rejects.toThrow(
      'Unauthorized. Please log in again.'
    );
    await expect(handleResponse(new Response(null, { status: 404 }))).rejects.toThrow(
      'Resource not found.'
    );
    await expect(
      handleResponse(new Response(JSON.stringify({ detail: 'Slot already booked' }), { status: 409 }))
    ).rejects.toThrow('Slot already booked');
    await expect(
      handleResponse(
        new Response(
          JSON.stringify({ detail: [{ msg: 'invalid date' }, { msg: 'missing counselor' }] }),
          { status: 422 }
        )
      )
    ).rejects.toThrow('invalid date, missing counselor');
    await expect(handleResponse(new Response('<html>502</html>', { status: 502 }))).rejects.toThrow(
      'An error occurred'
    );
    await expect(handleResponse(new Response(null, { status: 204 }))).resolves.toBeNull();
  });

  it('propagates API errors from exported appointments-api methods', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 404 }));
    await expect(getCounselorOptions(true)).rejects.toThrow('Resource not found.');
  });
});

describe('useAikaSessionId proactive session latching', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockProactiveContext.mockReset();
  });

  it('keeps activeSessionId latched to proactive session_id after markProactiveRead removes it from pendingProactiveMessages', async () => {
    window.localStorage.setItem('aika-session-id', 'stored-session-001');
    let pending = [{
      id: 'proactive-1',
      source: 'plan_followup',
      source_entity_id: 7,
      session_id: 'proactive-session-999',
      content: 'Apa kabar setelah rencana kemarin?',
      status: 'pending',
      created_at: '2026-12-25T10:00:00Z',
      delivered_at: '2026-12-25T10:00:01Z',
    }];
    let triggerRerender: (() => void) | undefined;

    function TestHarness() {
      const [, setTick] = useState(0);
      triggerRerender = () => setTick((t) => t + 1);
      mockProactiveContext.mockImplementation(() => ({
        messages: pending,
        markRead: async (messageId: string) => {
          pending = pending.filter((m) => m.id !== messageId);
          setTick((t) => t + 1);
        },
      }));
      const { activeSessionId, pendingProactiveMessages, markProactiveRead } = useAikaSessionId();
      return (
        <div>
          <span data-testid="active-session">{activeSessionId}</span>
          <span data-testid="pending-count">{pendingProactiveMessages.length}</span>
          <button type="button" onClick={() => { void markProactiveRead('proactive-1'); }}>
            Mark Read
          </button>
        </div>
      );
    }

    const { getByTestId, getByRole } = render(<TestHarness />);
    expect(getByTestId('active-session')).toHaveTextContent('proactive-session-999');
    expect(getByTestId('pending-count')).toHaveTextContent('1');

    await act(async () => { getByRole('button', { name: 'Mark Read' }).click(); });
    expect(getByTestId('pending-count')).toHaveTextContent('0');
    expect(getByTestId('active-session')).toHaveTextContent('proactive-session-999');
    expect(window.localStorage.getItem('aika-session-id')).toBe('stored-session-001');

    await act(async () => { triggerRerender?.(); });
    expect(getByTestId('active-session')).toHaveTextContent('proactive-session-999');
  });

  it('adopts late-arriving proactive session_id and stays latched after markProactiveRead empties the queue', async () => {
    window.localStorage.setItem('aika-session-id', 'stored-session-002');
    let pending: Array<{
      id: string; source: string; source_entity_id: number | null; session_id: string;
      content: string; status: string; created_at: string | null; delivered_at: string | null;
    }> = [];
    mockProactiveContext.mockImplementation(() => ({
      messages: pending,
      markRead: async (messageId: string) => {
        pending = pending.filter((m) => m.id !== messageId);
      },
    }));

    const { result, rerender } = renderHook(() => useAikaSessionId());
    expect(result.current.activeSessionId).toBe('stored-session-002');

    pending = [{
      id: 'proactive-late',
      source: 'plan_followup',
      source_entity_id: 12,
      session_id: 'proactive-session-late',
      content: 'Follow up!',
      status: 'pending',
      created_at: '2026-12-25T11:00:00Z',
      delivered_at: '2026-12-25T11:00:01Z',
    }];
    rerender();
    expect(result.current.activeSessionId).toBe('proactive-session-late');

    await act(async () => { await result.current.markProactiveRead('proactive-late'); });
    rerender();
    expect(result.current.pendingProactiveMessages).toHaveLength(0);
    expect(result.current.activeSessionId).toBe('proactive-session-late');
    expect(window.localStorage.getItem('aika-session-id')).toBe('stored-session-002');
  });
});