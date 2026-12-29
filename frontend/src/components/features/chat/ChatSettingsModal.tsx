'use client';

import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { SanctuaryButton } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface ChatSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  interruptOnEnter: boolean;
  onToggleInterrupt: (value: boolean) => void;
}

const ChatSettingsModal = ({
  isOpen,
  onClose,
  interruptOnEnter,
  onToggleInterrupt,
}: ChatSettingsModalProps) => {
  return (
    <AccessibleDialog
      open={isOpen}
      onClose={onClose}
      size="md"
      zIndexClassName="z-90"
      title="Pengaturan Chat"
      description="Atur preferensi interaksi selama Aika merespons."
      closeLabel="Tutup"
      panelClassName="border-white/10 bg-[#04112E]"
      footer={
        <SanctuaryButton size="sm" onClick={onClose}>
          Selesai
        </SanctuaryButton>
      }
    >
      <label
        className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#021029]/75 p-4 text-sm text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35 ${SANCTUARY_MOTION.surface}`}
      >
        <input
          type="checkbox"
          className={`mt-0.5 h-4 w-4 shrink-0 accent-[#FFCA40] ${FOCUS_RING}`}
          checked={interruptOnEnter}
          onChange={(event) => onToggleInterrupt(event.target.checked)}
        />
        <span>
          <span className="font-medium text-[#F8FAFC]">
            Enter untuk membatalkan saat streaming
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-400">
            Saat aktif, menekan Enter ketika Aika masih merespons akan menghentikan respons dan langsung mengirim pesan baru.
          </span>
        </span>
      </label>
    </AccessibleDialog>
  );
};

export default ChatSettingsModal;
