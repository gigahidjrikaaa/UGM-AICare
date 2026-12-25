'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { ChatWindow } from '@/components/features/chat/ChatWindow';
import { ChatInput } from '@/components/features/chat/ChatInput';
import { CrisisHelpButton } from '@/components/features/chat/CrisisHelpButton';
import { ActivityIndicator } from '@/components/features/aika/ActivityLogPanel';
import {
  RiskLevelIndicator,
  EscalationNotification,
} from '@/components/features/aika/AikaComponents';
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

const NOOP = () => {};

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
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ugm-gold/50"
                aria-pressed={showThinkingTrace}
                aria-label={showThinkingTrace ? 'Hide Aika Thinking Trace' : 'Show Aika Thinking Trace'}
                title={showThinkingTrace ? 'Hide Aika Thinking Trace' : 'Show Aika Thinking Trace'}
              >
                {showThinkingTrace ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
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
              <ChatInput
                inputValue={inputValue}
                onInputChange={onInputChange}
                onSendMessage={onSendMessage}
                onStartModule={NOOP}
                isLoading={isLoading || retryCooldownMs > 0}
                currentMode="standard"
                availableModules={[]}
                isLiveTalkActive={false}
                toggleLiveTalk={NOOP}
                interruptOnEnter={false}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
