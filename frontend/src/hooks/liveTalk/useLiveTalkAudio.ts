import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import { MicVAD } from '@ricky0123/vad-web';
import {
  SPECTROGRAM_BAR_COUNT,
  SPECTROGRAM_FRAME_INTERVAL_MS,
  clamp01,
} from './constants';
import { float32ToInt16Buffer } from './browserSpeech';

interface UseLiveTalkAudioParams {
  isLiveTalkActive: boolean;
  selectedMicrophone: string | null;
  sttSocketRef: MutableRefObject<WebSocket | null>;
  resetReconnectState: () => void;
  setUserSpeaking: (speaking: boolean) => void;
  setSpectrogramData: (bars: number[]) => void;
  setLiveTranscript: (text: string) => void;
  resetTranscripts: () => void;
}

export function useLiveTalkAudio({
  isLiveTalkActive,
  selectedMicrophone,
  sttSocketRef,
  resetReconnectState,
  setUserSpeaking,
  setSpectrogramData,
  setLiveTranscript,
  resetTranscripts,
}: UseLiveTalkAudioParams) {
  const micVadRef = useRef<MicVAD | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const rafRef = useRef<number | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const cleanupAudioPipeline = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch (error) {
        console.warn('Error disconnecting audio source node', error);
      }
      sourceNodeRef.current = null;
    }

    analyserRef.current = null;
    dataArrayRef.current = null;

    if (micVadRef.current) {
      const vad = micVadRef.current;
      micVadRef.current = null;
      void vad.destroy().catch((error) => {
        console.warn('Error shutting down VAD', error);
      });
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close();
    }
    audioContextRef.current = null;

    resetReconnectState();
    setUserSpeaking(false);
    setSpectrogramData(Array(SPECTROGRAM_BAR_COUNT).fill(0));
    setLiveTranscript('');
    resetTranscripts();
  }, [
    resetReconnectState,
    resetTranscripts,
    setLiveTranscript,
    setSpectrogramData,
    setUserSpeaking,
  ]);

  useEffect(() => {
    if (!isLiveTalkActive) {
      cleanupAudioPipeline();
      return;
    }

    let cancelled = false;

    const initialiseAudioPipeline = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: selectedMicrophone ? { exact: selectedMicrophone } : undefined,
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        mediaStreamRef.current = stream;

        const audioContext = new AudioContext();
        audioContextRef.current = audioContext;
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }

        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.85;
        analyserRef.current = analyser;

        const sourceNode = audioContext.createMediaStreamSource(stream);
        sourceNodeRef.current = sourceNode;
        sourceNode.connect(analyser);

        const dataArray: Uint8Array<ArrayBuffer> = new Uint8Array(analyser.frequencyBinCount);
        dataArrayRef.current = dataArray;

        let lastFrameTimestamp = 0;
        const renderSpectrogram = (timestamp: number) => {
          if (!analyserRef.current || !dataArrayRef.current) {
            rafRef.current = requestAnimationFrame(renderSpectrogram);
            return;
          }

          if (timestamp - lastFrameTimestamp >= SPECTROGRAM_FRAME_INTERVAL_MS) {
            analyserRef.current.getByteFrequencyData(dataArrayRef.current);
            const sliceSize = Math.max(
              1,
              Math.floor(dataArrayRef.current.length / SPECTROGRAM_BAR_COUNT)
            );
            const bars: number[] = [];
            for (let i = 0; i < SPECTROGRAM_BAR_COUNT; i += 1) {
              const sliceStart = i * sliceSize;
              let sum = 0;
              let count = 0;
              for (
                let j = 0;
                j < sliceSize && sliceStart + j < dataArrayRef.current.length;
                j += 1
              ) {
                sum += dataArrayRef.current[sliceStart + j];
                count += 1;
              }
              const average = count > 0 ? sum / count : 0;
              bars.push(clamp01(average / 255));
            }
            setSpectrogramData(bars);
            lastFrameTimestamp = timestamp;
          }

          rafRef.current = requestAnimationFrame(renderSpectrogram);
        };

        rafRef.current = requestAnimationFrame(renderSpectrogram);

        const vad = await MicVAD.new({
          getStream: async () => stream,
          onSpeechStart: () => setUserSpeaking(true),
          onVADMisfire: () => setUserSpeaking(false),
          onSpeechEnd: (audio) => {
            resetReconnectState();
            setUserSpeaking(false);
            if (
              sttSocketRef.current &&
              sttSocketRef.current.readyState === WebSocket.OPEN &&
              audio.length > 0
            ) {
              try {
                sttSocketRef.current.send(float32ToInt16Buffer(audio));
              } catch (error) {
                console.error('Error sending audio frame to STT socket', error);
              }
            }
          },
        });

        if (cancelled) {
          void vad.destroy().catch((error) => {
            console.warn('Error shutting down VAD', error);
          });
          return;
        }

        micVadRef.current = vad;
      } catch (error) {
        console.error('Error setting up Live Talk audio pipeline:', error);
        cleanupAudioPipeline();
      }
    };

    initialiseAudioPipeline();

    return () => {
      cancelled = true;
      cleanupAudioPipeline();
    };
  }, [
    cleanupAudioPipeline,
    isLiveTalkActive,
    resetReconnectState,
    selectedMicrophone,
    setSpectrogramData,
    setUserSpeaking,
    sttSocketRef,
  ]);
}
