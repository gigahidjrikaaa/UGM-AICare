import type { Message as CoreMessage } from '@/types/chat';

export const STT_WEBSOCKET_URL = 'ws://localhost:8001/ws/stt';
export const TTS_WEBSOCKET_URL = 'ws://localhost:8002/ws/tts';
export const SPECTROGRAM_BAR_COUNT = 16;
export const SPECTROGRAM_FRAME_INTERVAL_MS = 50;

export type SocketStatus = 'connecting' | 'connected' | 'disconnected';

export interface UseLiveTalkProps {
  onTranscriptReceived: (transcript: string) => void;
  onPartialTranscript: (transcript: string) => void;
  messages: CoreMessage[];
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
