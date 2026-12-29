'use client';

import { SANCTUARY_SURFACES } from '@/lib/designSystem';
import { useLiveTalkStore } from '@/store/useLiveTalkStore';

const DeviceSelector = () => {
  const {
    microphones,
    speakers,
    voices,
    selectedMicrophone,
    selectedSpeaker,
    selectedVoice,
    setSelectedMicrophone,
    setSelectedSpeaker,
    setSelectedVoice,
  } = useLiveTalkStore();

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="microphone-select"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          Microphone
        </label>
        <select
          id="microphone-select"
          value={selectedMicrophone || ''}
          onChange={(e) => setSelectedMicrophone(e.target.value)}
          className={SANCTUARY_SURFACES.input}
          disabled={microphones.length === 0}
        >
          {microphones.length > 0 ? (
            microphones.map((mic) => (
              <option key={mic.deviceId} value={mic.deviceId} className="bg-[#04112E]">
                {mic.label || `Microphone ${mic.deviceId}`}
              </option>
            ))
          ) : (
            <option value="" disabled className="bg-[#04112E]">
              No microphones found
            </option>
          )}
        </select>
      </div>

      <div>
        <label
          htmlFor="speaker-select"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          Speaker
        </label>
        <select
          id="speaker-select"
          value={selectedSpeaker || ''}
          onChange={(e) => setSelectedSpeaker(e.target.value)}
          className={SANCTUARY_SURFACES.input}
          disabled={speakers.length === 0}
        >
          {speakers.length > 0 ? (
            speakers.map((speaker) => (
              <option
                key={speaker.deviceId}
                value={speaker.deviceId}
                className="bg-[#04112E]"
              >
                {speaker.label || `Speaker ${speaker.deviceId}`}
              </option>
            ))
          ) : (
            <option value="" disabled className="bg-[#04112E]">
              No speakers found
            </option>
          )}
        </select>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          Pemilihan speaker mungkin tidak didukung di semua browser (mis. Firefox, Safari).
        </p>
      </div>

      <div>
        <label
          htmlFor="voice-select"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          AI Voice
        </label>
        <select
          id="voice-select"
          value={selectedVoice || ''}
          onChange={(e) => setSelectedVoice(e.target.value)}
          className={SANCTUARY_SURFACES.input}
          disabled={voices.length === 0}
        >
          {voices.length > 0 ? (
            voices.map((voice) => (
              <option
                key={`${voice.voiceURI}-${voice.name}`}
                value={voice.voiceURI}
                className="bg-[#04112E]"
              >
                {voice.name} ({voice.lang})
              </option>
            ))
          ) : (
            <option value="" disabled className="bg-[#04112E]">
              No voices found
            </option>
          )}
        </select>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          Suara AI menggunakan fitur bawaan browser (TTS).
        </p>
      </div>
    </div>
  );
};

export default DeviceSelector;
