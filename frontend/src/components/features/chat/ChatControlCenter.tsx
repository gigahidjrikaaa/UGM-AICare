'use client';

import { useState } from 'react';
import { FiMic, FiRefreshCcw, FiVolume2 } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { SanctuaryButton } from '@/components/ui/SanctuaryPrimitives';
import {
  FOCUS_RING,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';
import { useLiveTalkStore } from '@/store/useLiveTalkStore';
import DeviceSelector from './DeviceSelector';

interface ChatControlCenterProps {
  isOpen: boolean;
  onClose: () => void;
  model?: string;
  setModel?: (model: string) => void;
  modelOptions?: Array<{ value: string; label: string }>;
  interruptOnEnter: boolean;
  onToggleInterrupt: (value: boolean) => void;
}

export function ChatControlCenter({
  isOpen,
  onClose,
  model,
  setModel,
  modelOptions,
  interruptOnEnter,
  onToggleInterrupt,
}: ChatControlCenterProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const {
    messageSoundsEnabled,
    setMessageSoundsEnabled,
    ttsEnabled,
    setTtsEnabled,
  } = useLiveTalkStore();

  const handleTestSpeaker = async () => {
    if (isTesting) return;
    setIsTesting(true);

    try {
      toast.loading('Memutar nada uji...', { id: 'speaker-test' });
      const audioCtx = new AudioContext();
      const oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
      oscillator.connect(gain).connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 1);

      await new Promise((resolve) => setTimeout(resolve, 1200));
      await audioCtx.close();

      toast.success('Speaker berfungsi dengan baik.', { id: 'speaker-test' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal memutar suara. Periksa perangkat output.', {
        id: 'speaker-test',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestMicrophone = async () => {
    if (isRecording || isPlayingBack) return;

    try {
      setIsRecording(true);
      toast.loading('Merekam suara... (3 detik)', { id: 'mic-test' });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        setIsRecording(false);
        setIsPlayingBack(true);
        toast.loading('Memutar kembali rekaman...', { id: 'mic-test' });

        const audio = new Audio(audioUrl);

        audio.onended = () => {
          setIsPlayingBack(false);
          URL.revokeObjectURL(audioUrl);
          toast.success('Mikrofon berfungsi dengan baik.', { id: 'mic-test' });
        };

        audio.onerror = () => {
          setIsPlayingBack(false);
          URL.revokeObjectURL(audioUrl);
          toast.error('Gagal memutar rekaman.', { id: 'mic-test' });
        };

        await audio.play();
      };

      mediaRecorder.start();

      setTimeout(() => {
        mediaRecorder.stop();
        stream.getTracks().forEach((track) => track.stop());
      }, 3000);
    } catch (error) {
      console.error(error);
      setIsRecording(false);
      setIsPlayingBack(false);
      toast.error('Tidak dapat mengakses mikrofon. Pastikan izin sudah diberikan.', {
        id: 'mic-test',
      });
    }
  };

  return (
    <AccessibleDialog
      open={isOpen}
      onClose={onClose}
      size="4xl"
      zIndexClassName="z-95"
      title="Pusat Kontrol Aika"
      description="Sesuaikan pengaturan AI, chat, dan audio."
      closeLabel="Tutup pusat kontrol"
      panelClassName="border-white/10 bg-[#04112E]"
      footer={
        <SanctuaryButton onClick={onClose} className="w-full sm:w-auto">
          Selesai
        </SanctuaryButton>
      }
    >
      <div className="space-y-5">
        {modelOptions?.length ? (
          <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-5">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Model AI</h3>
              <p className="mt-1 text-xs text-slate-400">
                Pilih model untuk mengubah gaya dan kemampuan percakapan.
              </p>
            </div>
            <select
              id="control-center-model"
              value={model}
              onChange={(event) => setModel?.(event.target.value)}
              aria-label="Pilih model AI"
              className={SANCTUARY_SURFACES.input}
            >
              {modelOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  className="bg-[#04112E] text-[#F8FAFC]"
                >
                  {option.label}
                </option>
              ))}
            </select>
          </section>
        ) : null}

        <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Preferensi Chat</h3>
            <p className="mt-1 text-xs text-slate-400">
              Atur cara interaksi saat Aika sedang merespons.
            </p>
          </div>
          <label
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#04112E]/90 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
          >
            <input
              type="checkbox"
              className={`mt-1 h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
              checked={interruptOnEnter}
              onChange={(event) => onToggleInterrupt(event.target.checked)}
            />
            <span className="flex-1">
              <span className="block text-sm font-medium text-[#F8FAFC]">
                Interupsi dengan Enter
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                Tekan Enter saat streaming untuk menghentikan respons dan mengirim pesan baru.
              </span>
            </span>
          </label>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Pengaturan Audio</h3>
            <p className="mt-1 text-xs text-slate-400">
              Kelola suara notifikasi dan balasan.
            </p>
          </div>
          <div className="space-y-3">
            <label
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#04112E]/90 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
            >
              <input
                type="checkbox"
                className={`h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
                checked={messageSoundsEnabled}
                onChange={(event) => setMessageSoundsEnabled(event.target.checked)}
              />
              <FiVolume2 className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
              <span className="flex-1">
                <span className="block text-sm font-medium text-[#F8FAFC]">
                  Suara pesan
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  Bunyi notifikasi saat pesan baru masuk.
                </span>
              </span>
            </label>

            <label
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#04112E]/90 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
            >
              <input
                type="checkbox"
                className={`h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
                checked={ttsEnabled}
                onChange={(event) => setTtsEnabled(event.target.checked)}
              />
              <FiMic className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
              <span className="flex-1">
                <span className="block text-sm font-medium text-[#F8FAFC]">
                  Balasan suara (TTS)
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  Dengarkan balasan Aika secara langsung.
                </span>
              </span>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Tes Perangkat Audio
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Uji mikrofon dan speaker secara terpisah.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#04112E]/90 p-4">
              <div className="mb-2 flex items-center gap-2">
                <FiMic className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-[#F8FAFC]">Tes Mikrofon</h4>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-slate-400">
                Merekam suara selama 3 detik dan memutar kembali.
              </p>
              <SanctuaryButton
                variant="secondary"
                size="sm"
                onClick={handleTestMicrophone}
                disabled={isRecording || isPlayingBack}
                className="w-full"
              >
                {isRecording ? (
                  <>
                    <span
                      className="h-2 w-2 rounded-full bg-[#E88D72]"
                      aria-hidden="true"
                    />
                    Merekam...
                  </>
                ) : isPlayingBack ? (
                  <>
                    <FiVolume2 className="h-4 w-4" aria-hidden="true" />
                    Memutar...
                  </>
                ) : (
                  <>
                    <FiRefreshCcw className="h-4 w-4" aria-hidden="true" />
                    Mulai Tes
                  </>
                )}
              </SanctuaryButton>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#04112E]/90 p-4">
              <div className="mb-2 flex items-center gap-2">
                <FiVolume2 className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-[#F8FAFC]">Tes Speaker</h4>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-slate-400">
                Memutar nada uji untuk memeriksa output audio.
              </p>
              <SanctuaryButton
                variant="secondary"
                size="sm"
                onClick={handleTestSpeaker}
                disabled={isTesting}
                className="w-full"
              >
                {isTesting ? (
                  <>
                    <span
                      className="h-2 w-2 rounded-full bg-[#6EC4A7]"
                      aria-hidden="true"
                    />
                    Memutar...
                  </>
                ) : (
                  <>
                    <FiRefreshCcw className="h-4 w-4" aria-hidden="true" />
                    Mulai Tes
                  </>
                )}
              </SanctuaryButton>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Pemilihan Perangkat
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Pilih perangkat input dan output untuk Live Talk.
            </p>
          </div>
          <DeviceSelector />
        </section>
      </div>
    </AccessibleDialog>
  );
}
