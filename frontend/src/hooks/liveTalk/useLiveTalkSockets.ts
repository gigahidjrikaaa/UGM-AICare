import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STT_WEBSOCKET_URL,
  TTS_WEBSOCKET_URL,
  type SocketStatus,
} from './constants';

interface UseLiveTalkSocketsParams {
  isLiveTalkActive: boolean;
  onPartialTranscript: (transcript: string) => void;
  onTranscriptReceived: (transcript: string) => void;
  setLiveTranscript: (text: string) => void;
  upsertPartialTranscript: (text: string) => void;
  finalizeTranscript: (text: string) => void;
}

export function useLiveTalkSockets({
  isLiveTalkActive,
  onPartialTranscript,
  onTranscriptReceived,
  setLiveTranscript,
  upsertPartialTranscript,
  finalizeTranscript,
}: UseLiveTalkSocketsParams) {
  const sttSocketRef = useRef<WebSocket | null>(null);
  const ttsSocketRef = useRef<WebSocket | null>(null);
  const sttReconnectTimerRef = useRef<number | null>(null);
  const ttsReconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef<{ stt: number; tts: number }>({ stt: 0, tts: 0 });

  const [sttSocketStatus, setSttSocketStatus] = useState<SocketStatus>('disconnected');
  const [ttsSocketStatus, setTtsSocketStatus] = useState<SocketStatus>('disconnected');

  const resetReconnectState = useCallback(() => {
    if (sttReconnectTimerRef.current !== null) {
      window.clearTimeout(sttReconnectTimerRef.current);
      sttReconnectTimerRef.current = null;
    }
    if (ttsReconnectTimerRef.current !== null) {
      window.clearTimeout(ttsReconnectTimerRef.current);
      ttsReconnectTimerRef.current = null;
    }
    reconnectAttemptsRef.current = { stt: 0, tts: 0 };
  }, []);

  useEffect(() => {
    if (!isLiveTalkActive) {
      resetReconnectState();

      if (sttSocketRef.current) {
        sttSocketRef.current.close();
        sttSocketRef.current = null;
      }

      if (ttsSocketRef.current) {
        ttsSocketRef.current.close();
        ttsSocketRef.current = null;
      }

      setSttSocketStatus('disconnected');
      setTtsSocketStatus('disconnected');
      return;
    }

    let cancelled = false;

    function scheduleReconnect(type: 'stt' | 'tts') {
      if (cancelled || !isLiveTalkActive) return;

      const attempt = reconnectAttemptsRef.current[type] + 1;
      reconnectAttemptsRef.current[type] = attempt;
      const delay = Math.min(500 * 2 ** (attempt - 1), 8000);

      const timer = window.setTimeout(() => {
        if (cancelled || !isLiveTalkActive) return;
        if (type === 'stt') {
          connectStt();
        } else {
          connectTts();
        }
      }, delay);

      if (type === 'stt') {
        if (sttReconnectTimerRef.current !== null) {
          window.clearTimeout(sttReconnectTimerRef.current);
        }
        sttReconnectTimerRef.current = timer;
      } else {
        if (ttsReconnectTimerRef.current !== null) {
          window.clearTimeout(ttsReconnectTimerRef.current);
        }
        ttsReconnectTimerRef.current = timer;
      }
    }

    function handleSttMessage(raw: unknown) {
      if (typeof raw !== 'string') return;
      let handled = false;

      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.partial === 'string') {
            const partial = parsed.partial.trim();
            if (partial.length) {
              setLiveTranscript(partial);
              upsertPartialTranscript(partial);
              onPartialTranscript(partial);
              handled = true;
            } else {
              upsertPartialTranscript('');
              setLiveTranscript('');
            }
          }

          if (typeof parsed.final === 'string') {
            const finalText = parsed.final.trim();
            if (finalText.length) {
              finalizeTranscript(finalText);
              upsertPartialTranscript('');
              setLiveTranscript('');
              onPartialTranscript(finalText);
              onTranscriptReceived(finalText);
              handled = true;
            }
          }
        }
      } catch (error) {
        console.warn('Unable to parse STT payload:', error);
      }

      if (!handled) {
        const transcript = raw.trim();
        if (transcript) {
          setLiveTranscript(transcript);
          upsertPartialTranscript(transcript);
          onPartialTranscript(transcript);
          finalizeTranscript(transcript);
          upsertPartialTranscript('');
          setLiveTranscript('');
          onTranscriptReceived(transcript);
        } else {
          upsertPartialTranscript('');
          setLiveTranscript('');
        }
      }
    }

    function connectStt() {
      if (cancelled || !isLiveTalkActive) return;

      if (
        sttSocketRef.current &&
        (sttSocketRef.current.readyState === WebSocket.OPEN ||
          sttSocketRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      setSttSocketStatus('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(STT_WEBSOCKET_URL);
      } catch (error) {
        console.error('Failed to open STT socket:', error);
        setSttSocketStatus('disconnected');
        scheduleReconnect('stt');
        return;
      }

      sttSocketRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setSttSocketStatus('connected');
        reconnectAttemptsRef.current.stt = 0;
        if (sttReconnectTimerRef.current !== null) {
          window.clearTimeout(sttReconnectTimerRef.current);
          sttReconnectTimerRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        if (!cancelled) {
          handleSttMessage(event.data);
        }
      };

      ws.onerror = (event) => {
        console.error('STT socket error', event);
        try {
          ws.close();
        } catch (error) {
          console.warn('Error closing STT socket after error', error);
        }
      };

      ws.onclose = () => {
        setSttSocketStatus('disconnected');
        if (sttSocketRef.current === ws) {
          sttSocketRef.current = null;
        }
        if (!cancelled && isLiveTalkActive) {
          scheduleReconnect('stt');
        }
      };
    }

    function connectTts() {
      if (cancelled || !isLiveTalkActive) return;

      if (
        ttsSocketRef.current &&
        (ttsSocketRef.current.readyState === WebSocket.OPEN ||
          ttsSocketRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      setTtsSocketStatus('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(TTS_WEBSOCKET_URL);
      } catch (error) {
        console.error('Failed to open TTS socket:', error);
        setTtsSocketStatus('disconnected');
        scheduleReconnect('tts');
        return;
      }

      ttsSocketRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setTtsSocketStatus('connected');
        reconnectAttemptsRef.current.tts = 0;
        if (ttsReconnectTimerRef.current !== null) {
          window.clearTimeout(ttsReconnectTimerRef.current);
          ttsReconnectTimerRef.current = null;
        }
      };

      ws.onmessage = () => {
        // Audio streaming will be handled when backend support is ready.
      };

      ws.onerror = (event) => {
        console.error('TTS socket error', event);
        try {
          ws.close();
        } catch (error) {
          console.warn('Error closing TTS socket after error', error);
        }
      };

      ws.onclose = () => {
        setTtsSocketStatus('disconnected');
        if (ttsSocketRef.current === ws) {
          ttsSocketRef.current = null;
        }
        if (!cancelled && isLiveTalkActive) {
          scheduleReconnect('tts');
        }
      };
    }

    connectStt();
    connectTts();

    return () => {
      cancelled = true;
      resetReconnectState();

      if (sttSocketRef.current) {
        try {
          sttSocketRef.current.close();
        } catch (error) {
          console.warn('Error closing STT socket during cleanup', error);
        }
        sttSocketRef.current = null;
      }

      if (ttsSocketRef.current) {
        try {
          ttsSocketRef.current.close();
        } catch (error) {
          console.warn('Error closing TTS socket during cleanup', error);
        }
        ttsSocketRef.current = null;
      }

      setSttSocketStatus('disconnected');
      setTtsSocketStatus('disconnected');
    };
  }, [
    finalizeTranscript,
    isLiveTalkActive,
    onPartialTranscript,
    onTranscriptReceived,
    resetReconnectState,
    setLiveTranscript,
    upsertPartialTranscript,
  ]);

  return {
    sttSocketRef,
    ttsSocketRef,
    sttSocketStatus,
    ttsSocketStatus,
    resetReconnectState,
  };
}
