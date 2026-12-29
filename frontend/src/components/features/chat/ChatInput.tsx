// src/components/features/chat/ChatInput.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SendHorizonal, BrainCircuit, Plus, X as XIcon, Mic } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Textarea } from '@/components/ui/TextArea';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { ChatMode, AvailableModule as ChatModule } from '@/types/chat';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  inputValue: string;
  onInputChange: (value: string) => void;
  onSendMessage: () => void;
  onStartModule: (moduleId: string) => void;
  isLoading: boolean;
  currentMode: ChatMode;
  availableModules: ChatModule[];
  isLiveTalkActive: boolean;
  toggleLiveTalk: () => void;
  onCancel?: () => void;
  interruptOnEnter: boolean;
}

export function ChatInput({
  inputValue,
  onInputChange,
  onSendMessage,
  onStartModule,
  isLoading,
  currentMode,
  availableModules,
  isLiveTalkActive,
  toggleLiveTalk,
  onCancel,
  interruptOnEnter,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showModules, setShowModules] = useState(false);

  const isStandardMode = currentMode === 'standard';
  const actionIsCancel = isLoading && Boolean(onCancel);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const maxHeight = 120;
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, maxHeight)}px`;
    }
  }, [inputValue]);

  useEffect(() => {
    if (!isLoading && textareaRef.current) {
      textareaRef.current.focus({ preventScroll: true });
    }
  }, [isLoading]);

  const handleModuleClick = (moduleId: string) => {
    if (isLoading) {
      toast.error('Tunggu sampai Aika selesai merespons sebelum memulai modul baru.');
      return;
    }
    onStartModule(moduleId);
    setShowModules(false);
  };

  const handleSend = useCallback(() => {
    if (!inputValue.trim()) return;
    if (isLoading) {
      toast.error('Tunggu hingga Aika selesai merespons sebelum mengirim pesan baru.');
      return;
    }
    onSendMessage();
  }, [inputValue, isLoading, onSendMessage]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (isLoading) {
        if (interruptOnEnter && onCancel) {
          onCancel();
        } else {
          toast.error(
            'Aika masih merespons. Batalkan atau tunggu sebentar sebelum mengirim pesan baru.',
          );
        }
        return;
      }
      handleSend();
    }
  };

  const handleActionClick = () => {
    if (actionIsCancel) {
      onCancel?.();
      return;
    }
    handleSend();
  };

  const ActionIcon = actionIsCancel ? XIcon : SendHorizonal;
  const actionDisabled = actionIsCancel ? false : !inputValue.trim();

  return (
    <div className="w-full shrink-0">
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-2 sm:gap-3 rounded-2xl border border-white/12 bg-[#071A42]/95 px-3 py-2 sm:px-4 sm:py-2.5 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-within:border-[#FFCA40] focus-within:ring-2 focus-within:ring-[#FFCA40]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25">
          <button
            type="button"
            onClick={() => setShowModules((prev) => !prev)}
            disabled={isLoading || !isStandardMode}
            className={cn(
              'flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40',
              SANCTUARY_MOTION.control,
              SANCTUARY_MOTION.press,
              FOCUS_RING,
              showModules
                ? 'bg-[#FFCA40]/15 text-[#FFCA40]'
                : 'bg-transparent text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
            )}
            aria-label="Buka latihan terpandu"
          >
            {showModules ? (
              <BrainCircuit className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            )}
          </button>

          <div
            className="flex-1"
            onClick={() => textareaRef.current?.focus()}
          >
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isLoading
                  ? 'Aika sedang mengetik...'
                  : isStandardMode
                    ? 'Ketik pesan...'
                    : 'Ketik jawabanmu...'
              }
              rows={1}
              className="w-full resize-none border-0 bg-transparent px-1 py-2 text-sm sm:text-[15px] leading-relaxed text-[#EFE6D5] placeholder:text-slate-400 focus:outline-none focus:ring-0 focus:border-0 focus-visible:outline-none focus-visible:ring-0 focus-visible:border-0"
              style={{
                minHeight: '36px',
                maxHeight: '120px',
              }}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLiveTalk}
              className={cn(
                'flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl',
                SANCTUARY_MOTION.control,
                SANCTUARY_MOTION.press,
                FOCUS_RING,
                isLiveTalkActive
                  ? 'border border-[#E88D72]/40 bg-[#E88D72]/15 text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/25'
                  : 'bg-transparent text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
              )}
              aria-label={isLiveTalkActive ? 'Stop Live Talk' : 'Start Live Talk'}
            >
              <Mic className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleActionClick}
              disabled={actionDisabled}
              className={cn(
                'flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40',
                SANCTUARY_MOTION.control,
                SANCTUARY_MOTION.press,
                FOCUS_RING,
                actionIsCancel
                  ? 'border border-[#E88D72]/45 bg-[#E88D72]/20 text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/30'
                  : 'bg-[#FFCA40] text-[#000B1F] shadow-[0_8px_20px_-10px_rgba(255,202,64,0.5)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770]',
              )}
              aria-label={actionIsCancel ? 'Batalkan respons' : 'Kirim pesan'}
            >
              <ActionIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <AccessibleDialog
          open={showModules}
          onClose={() => setShowModules(false)}
          size="2xl"
          title="Latihan Terpandu CBT"
          description="Pilih latihan yang sesuai dengan kebutuhanmu saat ini. Setiap latihan dirancang untuk membantumu mengelola pikiran dan emosi dengan lebih tenang."
          icon={<BrainCircuit className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />}
          closeLabel="Tutup"
          panelClassName="border-white/10 bg-[#04112E]"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {availableModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleModuleClick(mod.id)}
                disabled={isLoading}
                className={cn(
                  'group flex min-h-11 w-full flex-col rounded-xl border border-white/10 bg-[#021029]/75 px-4 py-3.5 text-left disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42]',
                  SANCTUARY_MOTION.surface,
                  SANCTUARY_MOTION.press,
                  FOCUS_RING,
                )}
              >
                <span className="text-sm font-semibold text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40]">
                  {mod.name}
                </span>
                <span className="mt-1 text-xs leading-relaxed text-slate-300">
                  {mod.description}
                </span>
              </button>
            ))}
          </div>
        </AccessibleDialog>
      </div>
    </div>
  );
}
