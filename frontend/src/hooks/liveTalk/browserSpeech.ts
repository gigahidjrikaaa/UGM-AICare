export type BrowserSpeechRecognitionAlternative = {
  transcript: string;
  confidence: number;
};

export type BrowserSpeechRecognitionResult = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
};

export type BrowserSpeechRecognitionEvent = {
  resultIndex: number;
  results: {
    readonly length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
};

export type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onaudiostart?: (() => void) | null;
  onaudioend?: (() => void) | null;
  onresult?: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onstart?: (() => void) | null;
  onend?: (() => void) | null;
  onerror?: ((event: unknown) => void) | null;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type ExtendedWindow = Window &
  typeof globalThis & {
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };

export function getBrowserSpeechRecognition(): BrowserSpeechRecognition | null {
  const speechWindow = window as ExtendedWindow;
  const SpeechRecognition =
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;
    return recognition;
  }
  return null;
}

export function browserTextToSpeech(
  text: string,
  selectedVoiceURI: string | null,
  onStart: () => void,
  onEnd: () => void,
  onError: (e: unknown) => void
): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'id-ID';

  if (selectedVoiceURI) {
    const voices = window.speechSynthesis.getVoices();
    const selectedVoice = voices.find((voice) => voice.voiceURI === selectedVoiceURI);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
  }

  utterance.onstart = onStart;
  utterance.onend = onEnd;
  utterance.onerror = onError;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function float32ToInt16Buffer(audio: Float32Array): ArrayBuffer {
  const pcm = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, audio[i]));
    pcm[i] = sample < 0 ? Math.round(sample * 0x8000) : Math.round(sample * 0x7fff);
  }
  return pcm.buffer;
}
