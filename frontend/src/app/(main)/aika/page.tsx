/**
 * Aika Enhanced Chat Page
 *
 * Uses the LangGraph-orchestrated Meta-Agent backend with real-time agent
 * activity visibility, thinking traces, risk indicators, and escalations.
 */

'use client';

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useAikaChat } from '@/hooks/useAikaChat';
import { useProfilePicture } from '@/hooks/useProfilePicture';
import { InterventionPlansSidebar } from '@/components/features/chat/InterventionPlansSidebar';
import { SANCTUARY_EASING } from '@/lib/designSystem';
import { AikaLoadingState } from './components/AikaLoadingState';
import { AikaChatStage } from './components/AikaChatStage';
import { AikaSidebarPanel } from './components/AikaSidebarPanel';
import { useAikaSessionId } from './hooks/useAikaSessionId';
import {
  useAikaToolActivityLogger,
  useAikaActivityEffects,
} from './hooks/useAikaActivityEffects';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function readInitialThinkingTrace(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem('aika_show_thinking_trace') !== '0';
}

export default function AikaEnhancedPage() {
  const mounted = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  const { data: session, status } = useSession();
  const { src: profilePictureSrc } = useProfilePicture();
  const router = useRouter();
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const [isAikaPanelOpen, setIsAikaPanelOpen] = useState(false);
  const [showThinkingTrace, setShowThinkingTrace] = useState(readInitialThinkingTrace);

  const {
    activities,
    latestActivity,
    isReceiving,
    addActivity,
    handleToolActivity,
  } = useAikaToolActivityLogger();

  const { activeSessionId, pendingProactiveMessages, markProactiveRead } =
    useAikaSessionId();

  const {
    messages,
    inputValue,
    isLoading,
    retryCooldownMs,
    activeAgents,
    currentThinking,
    thinkingTrace,
    thinkingSteps,
    elapsedSeconds,
    error,
    lastMetadata,
    handleInputChange,
    handleSendMessage,
  } = useAikaChat({
    sessionId: activeSessionId,
    showAgentActivity: true,
    showRiskIndicators: true,
    onToolActivity: handleToolActivity,
    proactiveMessages: pendingProactiveMessages,
    onProactiveConsumed: (id) => void markProactiveRead(id),
  });

  useAikaActivityEffects(addActivity, {
    messages,
    isLoading,
    activeAgents,
    thinkingTrace,
    error,
    lastMetadata,
    showThinkingTrace,
  });

  useEffect(() => {
    window.localStorage.setItem('aika_show_thinking_trace', showThinkingTrace ? '1' : '0');
  }, [showThinkingTrace]);

  useEffect(() => {
    if (mounted && status === 'unauthenticated') {
      router.push('/signin');
    }
  }, [mounted, status, router]);

  const handleToggleThinkingTrace = useCallback(() => {
    setShowThinkingTrace((prev) => !prev);
  }, []);

  const handleOpenPanel = useCallback(() => setIsAikaPanelOpen(true), []);
  const handleClosePanel = useCallback(() => setIsAikaPanelOpen(false), []);

  if (!mounted || status === 'loading' || status === 'unauthenticated') {
    return <AikaLoadingState />;
  }

  return (
    <div className="fixed inset-0 top-18 md:top-20 w-full text-white flex flex-col">
      <motion.div
        layout
        transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
        className="w-full flex-1 flex overflow-hidden min-w-0"
      >
        <AikaChatStage
          messages={messages}
          chatContainerRef={chatContainerRef}
          isLoading={isLoading}
          retryCooldownMs={retryCooldownMs}
          activeAgents={activeAgents}
          isReceiving={isReceiving}
          latestActivity={latestActivity}
          showThinkingTrace={showThinkingTrace}
          onToggleThinkingTrace={handleToggleThinkingTrace}
          currentThinking={currentThinking}
          thinkingSteps={thinkingSteps}
          elapsedSeconds={elapsedSeconds}
          lastMetadata={lastMetadata}
          inputValue={inputValue}
          onInputChange={handleInputChange}
          onSendMessage={handleSendMessage}
          userDisplayName={session?.user?.name ?? session?.user?.email ?? 'You'}
          userImageUrl={profilePictureSrc}
        />

        <AikaSidebarPanel
          isOpen={isAikaPanelOpen}
          onOpen={handleOpenPanel}
          onClose={handleClosePanel}
          activities={activities}
          showThinkingTrace={showThinkingTrace}
          lastMetadata={lastMetadata ?? null}
        />
      </motion.div>

      <InterventionPlansSidebar alwaysVisible={true} />
    </div>
  );
}
