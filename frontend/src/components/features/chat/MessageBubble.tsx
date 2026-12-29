// src/components/features/chat/MessageBubble.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion, type Variants } from 'framer-motion';
import { Copy, Check, RotateCcw, Clock } from 'lucide-react';
import type { Message } from '@/types/chat';
import { cn } from '@/lib/utils';
import { LoadingDots } from '@/components/ui/LoadingDots';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { useLiveTalkStore } from '@/store/useLiveTalkStore';
import { AikaThinkingCompact } from './AikaThinkingIndicator';
import { MarkdownContent } from './messageBubble/MarkdownContent';
import { MessageAttachments } from './messageBubble/MessageAttachments';
import { copyMessageContent, playMessageSound } from './messageBubble/audioUtils';
import { MessageAvatar } from './messageBubble/MessageAvatar';

interface MessageBubbleProps {
  message: Message;
  isLastInGroup?: boolean;
  onCancelAppointment?: (appointmentId: number, reason: string) => Promise<void>;
  onRescheduleAppointment?: (appointmentId: number, newDateTime: string) => Promise<void>;
  onCardSelect?: (text: string) => void;
  retryText?: string | null;
  onRegenerate?: (text: string) => void;
  userDisplayName?: string;
  userImageUrl?: string | null;
}

const BUBBLE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: SANCTUARY_EASING } },
};

const SCHEDULING_KEYWORDS = [
  'schedule',
  'scheduling',
  'appointment',
  'booking',
  'counselor',
  'konseling',
];

export const MessageBubble = React.memo(function MessageBubble({
  message,
  isLastInGroup = true,
  onCancelAppointment,
  onRescheduleAppointment,
  onCardSelect,
  retryText,
  onRegenerate,
  userDisplayName,
  userImageUrl,
}: MessageBubbleProps) {
  const messageSoundsEnabled = useLiveTalkStore((state) => state.messageSoundsEnabled);
  const hasPlayedRef = useRef(false);
  const [copied, setCopied] = useState(false);
  const [userAvatarFailed, setUserAvatarFailed] = useState(false);
  const [widgetAppointment, setWidgetAppointment] = useState<Message['appointment'] | null>(null);

  useEffect(() => {
    if (
      !message.isLoading &&
      messageSoundsEnabled &&
      !hasPlayedRef.current &&
      !message.isContinuation
    ) {
      hasPlayedRef.current = true;
      playMessageSound(message.role);
    }
  }, [message.isLoading, message.role, messageSoundsEnabled, message.isContinuation]);

  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const isError = message.isError;
  const isContinuation = message.isContinuation;

  const [countdownSecs, setCountdownSecs] = useState(
    message.retryAfterMs ? Math.ceil(message.retryAfterMs / 1000) : 0,
  );
  useEffect(() => {
    if (countdownSecs <= 0) return;
    const timer = window.setTimeout(() => setCountdownSecs((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdownSecs]);

  const canShowActions = !isUser && !isSystem && !message.isLoading && !message.isStreaming;
  const canRegenerate = Boolean(
    retryText && onRegenerate && (!isError || message.retryAfterMs !== undefined),
  );

  const handleCopy = useCallback(async () => {
    const ok = await copyMessageContent(message.content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    }
  }, [message.content]);

  const handleUserAvatarError = useCallback(() => {
    setUserAvatarFailed(true);
  }, []);

  const toolCalls = useMemo(() => {
    if (!isUser && message.metadata?.tool_calls && Array.isArray(message.metadata.tool_calls)) {
      return message.metadata.tool_calls;
    }
    return [];
  }, [isUser, message.metadata?.tool_calls]);

  const shouldShowSchedulingWidget = useMemo(() => {
    if (isUser || message.isLoading || message.appointment || widgetAppointment) {
      return false;
    }

    const intent = message.aikaMetadata?.intent?.toLowerCase() || '';
    const actions = message.aikaMetadata?.actions_taken || [];
    const intentTriggered = SCHEDULING_KEYWORDS.some((keyword) => intent.includes(keyword));
    const actionTriggered = actions.some((action) => {
      const normalized = action.toLowerCase();
      return SCHEDULING_KEYWORDS.some((keyword) => normalized.includes(keyword));
    });

    return intentTriggered || actionTriggered;
  }, [isUser, message.isLoading, message.appointment, message.aikaMetadata, widgetAppointment]);

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
        className="my-3 px-4 text-center text-xs italic text-slate-400"
      >
        {message.content}
      </motion.div>
    );
  }

  const senderName = isUser ? userDisplayName?.trim() || 'Kamu' : 'Aika';
  const normalizedUserImageUrl =
    typeof userImageUrl === 'string' &&
    userImageUrl.trim() &&
    userImageUrl !== 'null' &&
    userImageUrl !== 'undefined'
      ? userImageUrl.trim()
      : null;

  const displayContent = message.isStreaming ? `${message.content} ▍` : message.content;

  return (
    <motion.div
      className={cn(
        'flex items-start gap-2.5',
        isContinuation ? 'my-0.5' : 'my-2',
        isUser ? 'justify-end' : 'justify-start',
      )}
      variants={BUBBLE_VARIANTS}
      initial="hidden"
      animate="visible"
    >
      {!isUser &&
        (isContinuation ? (
          <div className="h-8 w-8 shrink-0" />
        ) : (
          <MessageAvatar
            isUser={false}
            senderName={senderName}
            normalizedUserImageUrl={normalizedUserImageUrl}
            userAvatarFailed={userAvatarFailed}
            onUserAvatarError={handleUserAvatarError}
          />
        ))}
      <div
        className={cn(
          'group flex max-w-[85%] flex-col sm:max-w-[78%] md:max-w-xl',
          isUser ? 'items-end' : 'items-start',
        )}
      >
        {!isContinuation && (
          <div
            className={cn(
              'mb-1 flex items-center gap-1.5 text-[11px] font-medium leading-none text-slate-400',
              isUser ? 'mr-1 text-right' : 'ml-1 text-left',
            )}
          >
            {!isUser && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#6EC4A7]"
                aria-hidden="true"
              />
            )}
            <span>{senderName}</span>
          </div>
        )}

        <div
          className={cn(
            'relative rounded-2xl border px-4 py-3 text-sm leading-relaxed',
            isUser
              ? 'rounded-br-md border-white/12 bg-[#071A42] text-[#F8FAFC]'
              : isError && message.fallbackType === 'rate_limit'
                ? 'rounded-bl-md border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]'
                : isError
                  ? 'rounded-bl-md border-[#E88D72]/35 bg-[#E88D72]/13 text-[#F7C6B6]'
                  : 'rounded-bl-md border-white/10 bg-[#04112E]/95 text-[#EFE6D5]',
            !isUser && isContinuation && 'rounded-tl-lg rounded-bl-md',
            message.isLoading && 'w-44 bg-[#04112E]/95 p-0',
          )}
        >
          {message.isLoading && !message.isStreaming ? (
            <div className="flex flex-col gap-2">
              {message.toolIndicator ? (
                <AikaThinkingCompact message={message.toolIndicator} />
              ) : (
                <div className="flex h-full items-center justify-start px-3.5 py-2.5 text-[#6EC4A7]">
                  <LoadingDots
                    text="Aika sedang mengetik..."
                    dotClassName="bg-[#6EC4A7]"
                    textClassName="text-xs font-medium text-[#EFE6D5]"
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'max-w-[65ch] text-sm leading-relaxed',
                  isUser
                    ? 'text-[#F8FAFC]'
                    : isError && message.fallbackType === 'rate_limit'
                      ? 'text-[#FFCA40]'
                      : isError
                        ? 'text-[#F7C6B6]'
                        : 'text-[#EFE6D5]',
                )}
              >
                <MarkdownContent content={displayContent} />
              </div>
              {isError && countdownSecs > 0 && (
                <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#FFCA40]">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Coba lagi dalam {countdownSecs} detik...
                </p>
              )}
            </>
          )}
        </div>

        <MessageAttachments
          message={message}
          isUser={isUser}
          toolCalls={toolCalls}
          widgetAppointment={widgetAppointment}
          shouldShowSchedulingWidget={shouldShowSchedulingWidget}
          onCardSelect={onCardSelect}
          onCancelAppointment={onCancelAppointment}
          onRescheduleAppointment={onRescheduleAppointment}
          onScheduledAppointment={setWidgetAppointment}
        />

        {!message.isLoading && isLastInGroup && (
          <div
            className={cn(
              'mt-1.5 flex items-center gap-2 font-mono text-[10px] tabular-nums text-slate-400',
              isUser ? 'mr-1 justify-end' : 'ml-1 justify-start',
            )}
          >
            <span>{format(message.timestamp, 'HH:mm', { locale: id })}</span>

            {canShowActions && (
              <div className="flex items-center gap-1 opacity-100 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={handleCopy}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#021029]/90 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
                    SANCTUARY_MOTION.control,
                    SANCTUARY_MOTION.press,
                    FOCUS_RING,
                  )}
                  aria-label="Salin pesan"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#6EC4A7]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (retryText && onRegenerate) onRegenerate(retryText);
                  }}
                  disabled={!canRegenerate}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#021029]/90 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
                    SANCTUARY_MOTION.control,
                    SANCTUARY_MOTION.press,
                    FOCUS_RING,
                    !canRegenerate && 'cursor-not-allowed opacity-40',
                  )}
                  aria-label="Ulangi jawaban"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {isUser &&
        (isContinuation ? (
          <div className="h-8 w-8 shrink-0" />
        ) : (
          <MessageAvatar
            isUser={true}
            senderName={senderName}
            normalizedUserImageUrl={normalizedUserImageUrl}
            userAvatarFailed={userAvatarFailed}
            onUserAvatarError={handleUserAvatarError}
          />
        ))}
    </motion.div>
  );
});
