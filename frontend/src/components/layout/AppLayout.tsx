// frontend/src/components/layout/AppLayout.tsx
"use client";

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import Header from '@/components/ui/Header';
import AppSidebar from '@/components/ui/AppSidebar';
import FooterWrapper from '@/components/ui/FooterWrapper';
import AmbientParticleLayer from '@/components/ui/AmbientParticleLayer';
import FeedbackForm from '@/components/features/feedback/FeedBackForm';
import { cn } from '@/lib/utils';
import NoSsr from '@/components/layout/NoSsr';
import { useIsGrammarlyActive } from '@/hooks/useIsGrammarlyActive';
import { getOnboardingStatus } from '@/services/onboardingApi';

// Roles that see the student onboarding/consent wizard (staff never do).
const ONBOARDING_ELIGIBLE_ROLES = new Set(['user', 'guest', 'peer_supporter']);

interface AppLayoutProps {
  children: React.ReactNode;
}

// Simple Loading Component (optional, adjust styling as needed)
const AppLoadingIndicator = () => (
    <div className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
            <div className="h-12 w-12 rounded-full bg-white/20 mb-4"></div>
            <div className="h-4 w-40 bg-white/20 rounded mb-2"></div>
            <div className="h-3 w-24 bg-white/10 rounded"></div>
            <p className="text-white/50 text-sm mt-2">Loading...</p>
        </div>
    </div>
);

export default function AppLayout({ children }: AppLayoutProps) {
  const { status, data: session } = useSession();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isFeedbackOpen, setFeedbackOpen] = useState(false);
  const isGrammarlyActive = useIsGrammarlyActive();
  const router = useRouter();
  const pathname = usePathname();

  // One-time onboarding gate: every student page renders inside this layout,
  // so this is the single choke point that can send an un-onboarded user to
  // the consent wizard regardless of entry path (password, Google SSO, deep
  // link). Checked once per tab; server guard in proxy.ts requires auth.
  useEffect(() => {
    if (status !== 'authenticated') return;
    const role = session?.user?.role as string | undefined;
    if (!role || !ONBOARDING_ELIGIBLE_ROLES.has(role)) return;
    if (pathname.startsWith('/onboarding')) return;
    try {
      if (sessionStorage.getItem('onboarding-checked') === '1') return;
      sessionStorage.setItem('onboarding-checked', '1');
    } catch {
      // storage unavailable — still run the check
    }
    getOnboardingStatus()
      .then((s) => {
        if (s.needs_onboarding) router.replace('/onboarding');
      })
      .catch(() => {
        // fail open: never lock users out over a status check
      });
  }, [status, session, pathname, router]);

  const toggleSidebar = () => {
    setSidebarOpen(!isSidebarOpen);
  };

  const isPublicLanding = pathname === '/';

  if ((status === 'loading' && !isPublicLanding) || isGrammarlyActive) {
    return <AppLoadingIndicator />;
  }

  return (
    <div className="relative flex h-screen overflow-hidden bg-linear-to-br from-[#001d58] via-[#0a2a6e] to-[#173a7a]">
      <AmbientParticleLayer />

      {/* Render Sidebar only if authenticated */}
      {status === 'authenticated' && (
        <NoSsr>
          <AppSidebar 
            isOpen={isSidebarOpen} 
            onClose={() => setSidebarOpen(false)}
            onOpenFeedback={() => setFeedbackOpen(true)}
          />
        </NoSsr>
      )}

      {/* Main content area wrapper */}
      <div
        className={cn(
            "flex-1 flex flex-col overflow-hidden transition-[filter] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] relative z-10",
            isSidebarOpen ? "blur-sm pointer-events-none" : ""
        )}
        >
        {/* Header */}
        <NoSsr>
          <Header onToggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
        </NoSsr>

        {/* Content area */}
        <main id="app-scroll-container" className="grow relative overflow-auto">
            <div className="min-h-screen">
              {children}
            </div>
            
            {/* Footer - Smart wrapper handles which footer (or none) to show */}
            <NoSsr>
              <FooterWrapper />
            </NoSsr>
        </main>
      </div>

      {/* Feedback Form Modal - Render only if authenticated */}
      {status === 'authenticated' && (
        <NoSsr>
          <AnimatePresence>
            {isFeedbackOpen && (
              <motion.div
                className="fixed bottom-5 right-5 z-50"
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
              >
                <FeedbackForm
                  onClose={() => setFeedbackOpen(false)}
                  onSubmitSuccess={() => {
                    toast.success("Thank you for your feedback!");
                    setFeedbackOpen(false);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </NoSsr>
      )}
    </div>
  );
}
