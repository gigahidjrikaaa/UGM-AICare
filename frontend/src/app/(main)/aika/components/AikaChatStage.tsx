'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, SendHorizonal } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ChatWindow } from '@/components/features/chat/ChatWindow';
import { CrisisHelpButton } from '@/components/features/chat/CrisisHelpButton';
import { ActivityIndicator } from '@/components/features/aika/ActivityLogPanel';
import {
  RiskLevelIndicator,
  EscalationNotification,
} from '@/components/features/aika/AikaComponents';
import { Textarea } from '@/components/ui/TextArea';
import { FOCUS_RING } from '@/components/ui/a11y';
import { cn } from '@/lib/utils';
import type { ActivityLog } from '@/types/activity';
import type { AikaMetadata } from '@/hooks/useAika';
import type { ThinkingStep } from '@/types/thinking';
import type { Message } from '@/types/chat';

interface AikaChatStageProps {
  messages: Message[];
  chatContainerRef: React.RefObject<HTMLDivElement | null>;
  isLoading: boolean;
  retryCooldownMs: number;
  activeAgents: string[];
  isReceiving: boolean;
  latestActivity: ActivityLog | null;
  showThinkingTrace: boolean;
  onToggleThinkingTrace: () => void;
  currentThinking: string | null;
  thinkingSteps: ThinkingStep[];
  elapsedSeconds: number;
  lastMetadata: AikaMetadata | null;
  inputValue: string;
  onInputChange: (value: string) => void;
  onSendMessage: (messageText?: string) => void;
  userDisplayName: string;
  userImageUrl?: string | null;
}

interface AikaComposerProps {
  inputValue: string;
  onInputChange: (value: string) => void;
  onSendMessage: () => void;
  isBusy: boolean;
}

function AikaComposer({
  inputValue,
  onInputChange,
  onSendMessage,
  isBusy,
}: AikaComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    const maxHeight = 120;
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, maxHeight)}px`;
  }, [inputValue]);

  useEffect(() => {
    if (!isBusy && textareaRef.current) {
      textareaRef.current.focus({ preventScroll: true });
    }
  }, [isBusy]);

  const handleSend = useCallback(() => {
    if (!inputValue.trim()) return;
    if (isBusy) {
      toast.error('Tunggu hingga Aika selesai merespons sebelum mengirim pesan baru.');
      return;
    }
    onSendMessage();
  }, [inputValue, isBusy, onSendMessage]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (isBusy) {
        toast.error('Aika masih merespons. Tunggu sebentar sebelum mengirim pesan baru.');
        return;
      }
      handleSend();
    }
  };

  return (
    <div className="w-full shrink-0">
      <div className="flex items-end gap-2 sm:gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 sm:py-2.5 shadow-lg backdrop-blur-xl transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus-within:border-[#FFCA40]/50">
        <div
          className="flex-1"
          onClick={() => textareaRef.current?.focus()}
        >
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isBusy ? 'Aika sedang mengetik...' : 'Ketik pesan...'}
            aria-label="Tulis pesan untuk Aika"
            rows={1}
            className="w-full resize-none border-0 bg-transparent px-0 text-sm sm:text-[15px] text-white placeholder:text-white/40 focus:border-0 focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none focus-visible:ring-0"
            style={{
              minHeight: '32px',
              maxHeight: '120px',
              lineHeight: '1.5',
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={isBusy || !inputValue.trim()}
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ugm-gold text-ugm-blue transition-[background-color,opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-ugm-gold/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40',
            FOCUS_RING,
          )}
          aria-label="Kirim pesan"
        >
          <SendHorizonal className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Main Aika chat column: agent activity status, thinking trace toggle,
 * risk/escalation banners, message window, crisis help button, and composer.
 */
export function AikaChatStage({
  messages,
  chatContainerRef,
  isLoading,
  retryCooldownMs,
  activeAgents,
  isReceiving,
  latestActivity,
  showThinkingTrace,
  onToggleThinkingTrace,
  currentThinking,
  thinkingSteps,
  elapsedSeconds,
  lastMetadata,
  inputValue,
  onInputChange,
  onSendMessage,
  userDisplayName,
  userImageUrl,
}: AikaChatStageProps) {
  const isBusy = isLoading || retryCooldownMs > 0;

  return (
    <motion.div
      layout
      transition={{ type: 'spring', damping: 28, stiffness: 220, mass: 0.9 }}
      className="flex-1 min-w-0 flex flex-col bg-transparent overflow-hidden min-h-0 p-2 md:p-4 lg:p-6"
    >
      <div className="flex-1 overflow-hidden flex min-h-0">
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
          {isReceiving && activeAgents.length > 0 && (
            <div className="px-4 pt-3">
              <ActivityIndicator
                activeAgents={activeAgents}
                latestActivity={latestActivity || undefined}
              />
            </div>
          )}

          <div className="px-4 pt-3">
            <div className="mx-auto w-full max-w-3xl flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onToggleThinkingTrace}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10',
                  FOCUS_RING,
                )}
                aria-pressed={showThinkingTrace}
                aria-label={showThinkingTrace ? 'Hide Aika Thinking Trace' : 'Show Aika Thinking Trace'}
                title={showThinkingTrace ? 'Hide Aika Thinking Trace' : 'Show Aika Thinking Trace'}
              >
                {showThinkingTrace ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{showThinkingTrace ? 'Thinking Trace: On' : 'Thinking Trace: Off'}</span>
              </button>
            </div>
          </div>

          {lastMetadata && (
            <div className="px-4 pt-3 space-y-2">
              {lastMetadata.risk_assessment && lastMetadata.risk_assessment.risk_level !== 'low' && (
                <RiskLevelIndicator
                  assessment={lastMetadata.risk_assessment}
                  showFactors={
                    lastMetadata.risk_assessment.risk_level === 'high' ||
                    lastMetadata.risk_assessment.risk_level === 'critical'
                  }
                />
              )}
              {lastMetadata.escalation_triggered && lastMetadata.case_id && (
                <EscalationNotification caseId={lastMetadata.case_id} />
              )}
            </div>
          )}

          <ChatWindow
            messages={messages}
            chatContainerRef={chatContainerRef}
            isLoading={isLoading}
            activeAgents={activeAgents}
            currentThinking={showThinkingTrace ? currentThinking : null}
            thinkingSteps={thinkingSteps}
            elapsedSeconds={elapsedSeconds}
            onCardSelect={onSendMessage}
            onRegenerate={onSendMessage}
            userDisplayName={userDisplayName}
            userImageUrl={userImageUrl ?? undefined}
          />

          <div className="px-4 pb-3 pt-2">
            <div className="mx-auto w-full max-w-3xl">
              <div className="mb-2 flex items-center">
                <CrisisHelpButton />
              </div>
              <AikaComposer
                inputValue={inputValue}
                onInputChange={onInputChange}
                onSendMessage={onSendMessage}
                isBusy={isBusy}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
