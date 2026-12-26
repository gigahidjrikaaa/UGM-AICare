// src/components/features/chat/MessageBubble.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion, type Variants } from 'framer-motion';
import { Copy, Check, RotateCcw, Clock } from 'lucide-react';
import type { Message } from '@/types/chat';
import { cn } from '@/lib/utils';
import { LoadingDots } from '@/components/ui/LoadingDots';
import { FOCUS_RING } from '@/components/ui/a11y';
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
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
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
    message.retryAfterMs ? Math.ceil(message.retryAfterMs / 1000) : 0
  );
  useEffect(() => {
    if (countdownSecs <= 0) return;
    const timer = window.setTimeout(() => setCountdownSecs((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdownSecs]);

  const canShowActions = !isUser && !isSystem && !message.isLoading && !message.isStreaming;
  const canRegenerate = Boolean(
    retryText && onRegenerate && (!isError || message.retryAfterMs !== undefined)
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
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="my-3 text-center text-xs text-gray-300/80 italic px-4"
      >
        {message.content}
      </motion.div>
    );
  }

  const senderName = isUser ? userDisplayName?.trim() || 'You' : 'Aika';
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
        'flex items-start gap-2',
        isContinuation ? 'my-0.5' : 'my-1.5',
        isUser ? 'justify-end' : 'justify-start'
      )}
      variants={BUBBLE_VARIANTS}
      initial="hidden"
      animate="visible"
    >
      {!isUser &&
        (isContinuation ? (
          <div className="shrink-0 w-8 h-8" />
        ) : (
          <MessageAvatar
            isUser={false}
            senderName={senderName}
            normalizedUserImageUrl={normalizedUserImageUrl}
            userAvatarFailed={userAvatarFailed}
            onUserAvatarError={handleUserAvatarError}
          />
        ))}
      <div className={cn('group flex flex-col', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'mb-1 text-[11px] leading-none text-white/60',
            isUser ? 'mr-1 text-right' : 'ml-1 text-left'
          )}
        >
          {senderName}
        </div>
        <div
          className={cn(
            'px-3 py-2 rounded-2xl max-w-xs md:max-w-md lg:max-w-lg text-sm relative',
            isUser
              ? 'bg-ugm-blue text-white rounded-br-sm'
              : isError && message.fallbackType === 'rate_limit'
                ? 'bg-amber-500/15 backdrop-blur-sm text-amber-200 rounded-bl-sm border border-amber-500/30'
                : isError
                  ? 'bg-red-500/20 backdrop-blur-sm text-red-200 rounded-bl-sm border border-red-500/30'
                  : 'bg-white/10 backdrop-blur-sm text-white/90 border border-white/10',
            !isUser && isContinuation ? 'rounded-tl-lg rounded-bl-sm' : !isUser && 'rounded-bl-sm',
            message.isLoading && 'p-0 bg-white/10 backdrop-blur-sm w-35'
          )}
        >
          {message.isLoading && !message.isStreaming ? (
            <div className="flex flex-col gap-2">
              {message.toolIndicator ? (
                <AikaThinkingCompact message={message.toolIndicator} />
              ) : (
                <div className="flex items-center justify-start h-full px-3 py-2 text-[#FFCA40]">
                  <LoadingDots
                    text="Aika sedang mengetik..."
                    dotClassName="bg-[#FFCA40]"
                    textClassName="text-xs font-medium text-[#FFCA40]/90"
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'max-w-none text-sm',
                  isUser ? 'text-white' : isError ? 'text-red-200' : 'text-white/90'
                )}
              >
                <MarkdownContent content={displayContent} />
              </div>
              {isError && countdownSecs > 0 && (
                <p className="mt-1 flex items-center gap-1 text-xs text-amber-300/80">
                  <Clock className="h-3 w-3 shrink-0" />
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
              'mt-1 flex items-center gap-2 text-[10px] text-white/40',
              isUser ? 'mr-1 justify-end' : 'ml-1 justify-start'
            )}
          >
            <span>{format(message.timestamp, 'HH:mm', { locale: id })}</span>

            {canShowActions && (
              <div className="flex items-center gap-1.5 opacity-100 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={handleCopy}
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white/75 backdrop-blur transition-[background-color,color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/30 hover:bg-black/40 hover:text-white',
                    FOCUS_RING
                  )}
                  aria-label="Salin pesan"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-ugm-gold" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (retryText && onRegenerate) onRegenerate(retryText);
                  }}
                  disabled={!canRegenerate}
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white/75 backdrop-blur transition-[background-color,color,border-color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/30 hover:bg-black/40 hover:text-white',
                    FOCUS_RING,
                    !canRegenerate && 'cursor-not-allowed opacity-40'
                  )}
                  aria-label="Ulangi jawaban"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {isUser &&
        (isContinuation ? (
          <div className="shrink-0 w-8 h-8" />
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
