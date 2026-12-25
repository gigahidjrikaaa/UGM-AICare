import { useEffect, useRef } from 'react';
import { useLiveTalkStore } from '../store/useLiveTalkStore';
import {
  browserTextToSpeech,
  getBrowserSpeechRecognition,
  type BrowserSpeechRecognition,
} from './liveTalk/browserSpeech';
import type { UseLiveTalkProps } from './liveTalk/constants';
import { useLiveTalkSockets } from './liveTalk/useLiveTalkSockets';
import { useLiveTalkAudio } from './liveTalk/useLiveTalkAudio';

export const useLiveTalk = ({
  onTranscriptReceived,
  onPartialTranscript,
  messages,
}: UseLiveTalkProps) => {
  const {
    isLiveTalkActive,
    selectedMicrophone,
    setUserSpeaking,
    setAikaSpeaking,
    setMicrophones,
    setSpeakers,
    setVoices,
    selectedVoice,
    setSpectrogramData,
    setLiveTranscript,
    ttsEnabled,
    upsertPartialTranscript,
    finalizeTranscript,
    resetTranscripts,
  } = useLiveTalkStore();

  const browserRecognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const lastSpokenMessageIdRef = useRef<string | null>(null);

  const {
    sttSocketRef,
    ttsSocketRef,
    sttSocketStatus,
    ttsSocketStatus,
    resetReconnectState,
  } = useLiveTalkSockets({
    isLiveTalkActive,
    onPartialTranscript,
    onTranscriptReceived,
    setLiveTranscript,
    upsertPartialTranscript,
    finalizeTranscript,
  });

  useLiveTalkAudio({
    isLiveTalkActive,
    selectedMicrophone,
    sttSocketRef,
    resetReconnectState,
    setUserSpeaking,
    setSpectrogramData,
    setLiveTranscript,
    resetTranscripts,
  });

  useEffect(() => {
    const getDevicesAndVoices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setMicrophones(devices.filter((device) => device.kind === 'audioinput'));
        setSpeakers(devices.filter((device) => device.kind === 'audiooutput'));

        const updateVoices = () => {
          setVoices(window.speechSynthesis.getVoices());
        };
        updateVoices();
        window.speechSynthesis.onvoiceschanged = updateVoices;
      } catch (error) {
        console.error('Error enumerating media devices or voices:', error);
      }
    };

    getDevicesAndVoices();
  }, [setMicrophones, setSpeakers, setVoices]);

  useEffect(() => {
    if (!isLiveTalkActive && browserRecognitionRef.current) {
      try {
        browserRecognitionRef.current.stop();
      } catch (error) {
        console.warn('Error stopping speech recognition fallback', error);
      }
      browserRecognitionRef.current = null;
      return;
    }

    if (isLiveTalkActive && sttSocketStatus === 'disconnected') {
      const recognition = getBrowserSpeechRecognition();
      if (recognition) {
        browserRecognitionRef.current = recognition;
        recognition.onresult = (event) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            if (result.isFinal) {
              finalTranscript += result[0].transcript;
            } else {
              interimTranscript += result[0].transcript;
            }
          }

          const combined = (finalTranscript + interimTranscript).trim();
          if (combined) {
            setLiveTranscript(combined);
            upsertPartialTranscript(combined);
            onPartialTranscript(combined);
          } else {
            setLiveTranscript('');
            upsertPartialTranscript('');
          }
          if (finalTranscript) {
            finalizeTranscript(finalTranscript);
            upsertPartialTranscript('');
            setLiveTranscript('');
            onPartialTranscript(finalTranscript);
            onTranscriptReceived(finalTranscript);
          }
        };
        recognition.onstart = () => setUserSpeaking(true);
        recognition.onend = () => setUserSpeaking(false);
        recognition.start();

        return () => {
          try {
            recognition.stop();
          } catch (error) {
            console.warn('Error stopping speech recognition fallback', error);
          }
          if (browserRecognitionRef.current === recognition) {
            browserRecognitionRef.current = null;
          }
        };
      }

      console.error('Browser Speech Recognition is not supported.');
    }
  }, [
    finalizeTranscript,
    isLiveTalkActive,
    onPartialTranscript,
    onTranscriptReceived,
    setLiveTranscript,
    setUserSpeaking,
    sttSocketStatus,
    upsertPartialTranscript,
  ]);

  useEffect(() => {
    if (!isLiveTalkActive || messages.length === 0) {
      return;
    }

    if (!ttsEnabled) {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setAikaSpeaking(false);
      return;
    }

    const lastMessage = messages[messages.length - 1];

    if (
      lastMessage.role === 'assistant' &&
      lastMessage.id !== lastSpokenMessageIdRef.current &&
      lastMessage.content
    ) {
      const text = lastMessage.content;

      const onStart = () => setAikaSpeaking(true);
      const onEnd = () => {
        setAikaSpeaking(false);
        lastSpokenMessageIdRef.current = lastMessage.id;
      };
      const onError = (error: unknown) => {
        console.error('TTS error:', error);
        setAikaSpeaking(false);
      };

      if (ttsSocketStatus === 'connected' && ttsSocketRef.current && ttsEnabled) {
        try {
          ttsSocketRef.current.send(text);
          onStart();
          window.setTimeout(onEnd, 3000);
        } catch (error) {
          console.error('Error sending text to TTS socket:', error);
          browserTextToSpeech(text, selectedVoice, onStart, onEnd, onError);
        }
      } else {
        browserTextToSpeech(text, selectedVoice, onStart, onEnd, onError);
      }
    }
  }, [
    messages,
    isLiveTalkActive,
    setAikaSpeaking,
    ttsSocketStatus,
    selectedVoice,
    ttsEnabled,
    ttsSocketRef,
  ]);
};
