'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, SendHorizonal, ShieldCheck, Wind, BookOpen, Moon } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ChatWindow } from '@/components/features/chat/ChatWindow';
import { CrisisHelpButton } from '@/components/features/chat/CrisisHelpButton';
import { ActivityIndicator } from '@/components/features/aika/ActivityLogPanel';
import {
  RiskLevelIndicator,
  EscalationNotification,
} from '@/components/features/aika/AikaComponents';
import { SanctuaryBadge } from '@/components/ui/SanctuaryPrimitives';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { useI18n } from '@/i18n/I18nProvider';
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
  const { t } = useI18n();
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
      <div className="flex items-end gap-2 sm:gap-3 rounded-2xl border border-white/12 bg-[#071A42]/95 px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-within:border-[#FFCA40] focus-within:ring-2 focus-within:ring-[#FFCA40]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25">
        <div
          className="flex flex-1 items-center"
          onClick={() => textareaRef.current?.focus()}
        >
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isBusy
                ? t('aika.composer.placeholder_busy')
                : t('aika.composer.placeholder')
            }
            aria-label={t('aika.composer.aria')}
            rows={1}
            className="w-full resize-none border-0 bg-transparent px-1 py-2 text-sm sm:text-[15px] leading-relaxed text-[#EFE6D5] placeholder:text-slate-400 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
            style={{
              minHeight: '36px',
              maxHeight: '120px',
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={isBusy || !inputValue.trim()}
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFCA40] text-[#000B1F] shadow-[0_8px_20px_-10px_rgba(255,202,64,0.5)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] disabled:cursor-not-allowed disabled:opacity-40',
            SANCTUARY_MOTION.control,
            SANCTUARY_MOTION.press,
            FOCUS_RING,
          )}
          aria-label={t('aika.composer.send_aria')}
        >
          <SendHorizonal className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Main Aika chat column: presence header, agent activity status, thinking trace toggle,
 * risk/escalation banners, message window, starter prompts, crisis help button, and composer.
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
  const { t } = useI18n();
  const isBusy = isLoading || retryCooldownMs > 0;
  const hasUserMessage = messages.some((m) => m.role === 'user');

  const starterPrompts = [
    {
      key: 'thesis',
      icon: BookOpen,
      label: t('aika.starter.thesis.label'),
      prompt: t('aika.starter.thesis.prompt'),
      accentClass: 'text-[#8BB8E8]',
    },
    {
      key: 'sleep',
      icon: Moon,
      label: t('aika.starter.sleep.label'),
      prompt: t('aika.starter.sleep.prompt'),
      accentClass: 'text-[#FFCA40]',
    },
    {
      key: 'breathing',
      icon: Wind,
      label: t('aika.starter.breathing.label'),
      prompt: t('aika.starter.breathing.prompt'),
      accentClass: 'text-[#6EC4A7]',
    },
  ];

  return (
    <motion.div
      layout
      transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-transparent p-2 md:p-4 lg:p-5"
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="px-2 pt-2 sm:px-4">
            <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[#6EC4A7] shadow-[0_0_0_4px_rgba(110,196,167,0.16)]"
                    aria-hidden="true"
                  />
                  {t('aika.presence.label')}
                </span>
                <SanctuaryBadge tone="sage">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('aika.presence.encrypted')}
                </SanctuaryBadge>
              </div>

              <button
                type="button"
                onClick={onToggleThinkingTrace}
                className={cn(
                  'inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#04112E]/90 px-3 py-1.5 text-xs font-medium text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
                  SANCTUARY_MOTION.control,
                  SANCTUARY_MOTION.press,
                  FOCUS_RING,
                )}
                aria-pressed={showThinkingTrace}
                aria-label={
                  showThinkingTrace
                    ? t('aika.trace.hide_aria')
                    : t('aika.trace.show_aria')
                }
                title={
                  showThinkingTrace
                    ? t('aika.trace.hide_aria')
                    : t('aika.trace.show_aria')
                }
              >
                {showThinkingTrace ? (
                  <Eye className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                )}
                <span>
                  {showThinkingTrace ? t('aika.trace.on') : t('aika.trace.off')}
                </span>
              </button>
            </div>
          </div>

          {isReceiving && activeAgents.length > 0 && (
            <div className="px-2 pt-3 sm:px-4">
              <div className="mx-auto w-full max-w-3xl">
                <ActivityIndicator
                  activeAgents={activeAgents}
                  latestActivity={latestActivity || undefined}
                />
              </div>
            </div>
          )}

          {lastMetadata && (
            <div className="space-y-2 px-2 pt-3 sm:px-4">
              <div className="mx-auto w-full max-w-3xl space-y-2">
                {lastMetadata.risk_assessment &&
                  lastMetadata.risk_assessment.risk_level !== 'low' && (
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

          <div className="px-2 pb-3 pt-2 sm:px-4">
            <div className="mx-auto w-full max-w-3xl">
              {!hasUserMessage && !isBusy && (
                <div className="mb-3">
                  <p className="mb-2 text-xs font-medium text-slate-400">
                    {t('aika.starter.heading')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {starterPrompts.map(({ key, icon: Icon, label, prompt, accentClass }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSendMessage(prompt)}
                        className={cn(
                          'inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#04112E]/90 px-3.5 py-2 text-xs font-medium text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
                          SANCTUARY_MOTION.control,
                          SANCTUARY_MOTION.press,
                          FOCUS_RING,
                        )}
                      >
                        <Icon className={cn('h-3.5 w-3.5 shrink-0', accentClass)} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
