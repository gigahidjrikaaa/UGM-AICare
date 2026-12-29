'use client';

import { useState } from 'react';
import { FiVolume2, FiMic, FiRefreshCcw, FiSettings } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { SanctuaryButton } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { useLiveTalkStore } from '@/store/useLiveTalkStore';
import DeviceSelector from './DeviceSelector';
import { EnvCheckModal, type EnvData } from './EnvCheckModal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal = ({ isOpen, onClose }: SettingsModalProps) => {
  const [showEnvModal, setShowEnvModal] = useState(false);
  const [envPassword, setEnvPassword] = useState('');
  const [envData, setEnvData] = useState<EnvData | null>(null);
  const [loadingEnv, setLoadingEnv] = useState(false);
  const { data: session } = useSession();

  const {
    messageSoundsEnabled,
    setMessageSoundsEnabled,
    ttsEnabled,
    setTtsEnabled,
  } = useLiveTalkStore();

  const testMicrophone = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch (error) {
      console.error(error);
      toast.error('Tidak dapat mengakses mikrofon. Pastikan izin sudah diberikan.');
      return false;
    }
  };

  const testSpeaker = async (): Promise<boolean> => {
    try {
      const audioCtx = new AudioContext();
      const oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
      oscillator.connect(gain).connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.8);
      window.setTimeout(() => {
        void audioCtx.close();
      }, 1000);
      return true;
    } catch (error) {
      console.error(error);
      toast.error('Tidak dapat memutar suara uji. Periksa perangkat output.');
      return false;
    }
  };

  const handleTestDevices = async () => {
    const micReady = await testMicrophone();
    if (!micReady) return;
    const speakerReady = await testSpeaker();
    if (!speakerReady) return;
    toast.success('Perangkat input dan output siap digunakan.');
  };

  const handleEnvPasswordSubmit = async () => {
    if (envPassword !== '1234') {
      toast.error('Password salah.');
      return;
    }

    setLoadingEnv(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_BASE}/api/v1/system/env-check`,
        {
          headers: {
            Authorization: `Bearer ${session?.accessToken}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error('Failed to fetch environment data');
      }

      const data = (await response.json()) as EnvData;
      setEnvData(data);
      toast.success('Data environment berhasil dimuat.');
    } catch (error) {
      console.error('Error fetching env data:', error);
      toast.error('Gagal memuat data environment.');
    } finally {
      setLoadingEnv(false);
    }
  };

  const handleCloseEnv = () => {
    setShowEnvModal(false);
    setEnvPassword('');
    setEnvData(null);
  };

  return (
    <>
      <AccessibleDialog
        open={isOpen}
        onClose={onClose}
        size="4xl"
        zIndexClassName="z-95"
        title="Pengaturan Audio"
        description="Kelola preferensi suara, tes perangkat, dan pilih input/output yang digunakan."
        closeLabel="Tutup pengaturan"
        panelClassName="border-white/10 bg-[#04112E]"
      >
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#021029]/75 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
              >
                <input
                  type="checkbox"
                  className={`mt-1 h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
                  checked={messageSoundsEnabled}
                  onChange={(event) => setMessageSoundsEnabled(event.target.checked)}
                />
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                    <FiVolume2 className="text-[#FFCA40]" aria-hidden="true" />
                    Suara pesan
                  </span>
                  <span className="text-xs leading-relaxed text-slate-400">
                    Bunyi lembut saat pesan baru muncul di percakapan.
                  </span>
                </span>
              </label>

              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#021029]/75 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
              >
                <input
                  type="checkbox"
                  className={`mt-1 h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
                  checked={ttsEnabled}
                  onChange={(event) => setTtsEnabled(event.target.checked)}
                />
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                    <FiMic className="text-[#FFCA40]" aria-hidden="true" />
                    Balasan suara (TTS)
                  </span>
                  <span className="text-xs leading-relaxed text-slate-400">
                    Putar suara saat Aika membalas percakapan.
                  </span>
                </span>
              </label>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    Tes perangkat audio
                  </p>
                  <p className="text-xs text-slate-400">
                    Jalankan uji cepat untuk memastikan mikrofon dan speaker aktif.
                  </p>
                </div>
                <SanctuaryButton
                  variant="secondary"
                  size="sm"
                  onClick={handleTestDevices}
                  className="w-full sm:w-auto"
                >
                  <FiRefreshCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Uji Input & Output</span>
                </SanctuaryButton>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    Check Environment
                  </p>
                  <p className="text-xs text-slate-400">
                    Lihat system prompt dan log (membutuhkan password).
                  </p>
                </div>
                <SanctuaryButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowEnvModal(true)}
                  className="w-full sm:w-auto"
                >
                  <FiSettings className="h-4 w-4" aria-hidden="true" />
                  <span>Check Env</span>
                </SanctuaryButton>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
            <div className="mb-4">
              <p className="text-sm font-semibold text-[#F8FAFC]">
                Pemilihan perangkat
              </p>
              <p className="text-xs text-slate-400">
                Atur input/output dan suara untuk Live Talk.
              </p>
            </div>
            <DeviceSelector />
          </div>
        </div>
      </AccessibleDialog>

      <EnvCheckModal
        open={showEnvModal}
        envPassword={envPassword}
        envData={envData}
        loadingEnv={loadingEnv}
        onPasswordChange={setEnvPassword}
        onSubmit={handleEnvPasswordSubmit}
        onClose={handleCloseEnv}
      />
    </>
  );
};

export default SettingsModal;
