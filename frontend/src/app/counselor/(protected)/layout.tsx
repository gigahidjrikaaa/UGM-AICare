"use client";

import { ReactNode, useEffect, useState } from 'react';
import CounselorHeader from '@/components/ui/counselor/CounselorHeader';
import CounselorSidebar from '@/components/ui/counselor/CounselorSidebar';
import CounselorFooter from '@/components/ui/counselor/CounselorFooter';
import { useCounselorSessionGuard } from '@/hooks/useCounselorSessionGuard';
import { useSessionExpiry } from '@/hooks/useSessionExpiry';
import { CounselorAlertsProvider } from '@/contexts/CounselorAlertsContext';
import { useI18n } from '@/i18n/I18nProvider';
import { useRouter } from 'next/navigation';

export default function CounselorLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  // Monitor for backend token expiry
  useSessionExpiry();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const { isValid, isLoading } = useCounselorSessionGuard({
    redirectPath: '/counselor',
    checkInterval: 60000,
    onSessionExpired: () => {
      console.log('Counselor session expired. User will be redirected to login.');
    },
  });
  // Router and effect must be declared unconditionally (hooks rules)
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isValid) {
      router.push('/access-denied');
    }
  }, [isLoading, isValid, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#001D58] flex items-center justify-center">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-white/15 border-t-[#FFCA40] animate-spin motion-reduce:animate-none" />
          <p className="text-sm font-medium text-slate-300 animate-pulse motion-reduce:animate-none">
            {t('counselor.layout.loading', 'Memuat Portal Konselor...')}
          </p>
        </div>
      </div>
    );
  }

  if (!isValid) {
    return null;
  }

  return (
    <CounselorAlertsProvider>
      <div className="min-h-screen bg-[#001D58] text-[#F8FAFC] flex">
        <CounselorSidebar isMobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
        <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden relative">
          <CounselorHeader onMenuToggle={() => setMobileNavOpen(!mobileNavOpen)} />
          <main className="flex-1 overflow-y-auto bg-[#021029] p-4 md:p-6 lg:p-8">
            {children}
          </main>
          <CounselorFooter />
        </div>
      </div>
    </CounselorAlertsProvider>
  );
}
