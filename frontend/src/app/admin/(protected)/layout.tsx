"use client";

import { ReactNode, useState } from 'react';
import AdminHeader from '@/components/ui/admin/AdminHeader';
import AdminSidebar from '@/components/ui/admin/AdminSidebar';
import AdminFooter from '@/components/ui/admin/AdminFooter';
import AikaChatWidget from '@/components/admin/chat/AikaChatWidget';
import { useAdminSessionGuard } from '@/hooks/useAdminSessionGuard';
import { useAdminSessionExpiry } from '@/hooks/useSessionExpiry';
import { AdminSSEProvider } from '@/contexts/AdminSSEContext';
import { useI18n } from '@/i18n/I18nProvider';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Monitor for backend token expiry and auto sign-out
  useAdminSessionExpiry();

  // Use the session guard hook to automatically handle expiry and validation
  const { isValid, isLoading } = useAdminSessionGuard({
    redirectPath: '/admin',
    checkInterval: 60000, // Check every minute
    onSessionExpired: () => {
      console.log('Admin session expired. User will be redirected to login.');
    },
  });

  // Show loading state while checking session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#001D58] flex items-center justify-center">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-white/15 border-t-[#FFCA40] animate-spin motion-reduce:animate-none" />
          <p className="text-sm font-medium text-slate-300 animate-pulse motion-reduce:animate-none">
            {t('admin.layout.loading', 'Memuat Panel Admin...')}
          </p>
        </div>
      </div>
    );
  }

  // If session is invalid, show redirecting message (hook handles actual redirect)
  if (!isValid) {
    return (
      <div className="min-h-screen bg-[#001D58] flex items-center justify-center">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-1.5">
          <div className="text-[#F8FAFC] text-base font-semibold">
            {t('admin.layout.session_expired', 'Sesi Berakhir')}
          </div>
          <div className="text-slate-400 text-sm">
            {t('admin.layout.redirecting', 'Mengalihkan ke halaman masuk...')}
          </div>
        </div>
      </div>
    );
  }

  // Render layout if authenticated as admin
  return (
    <AdminSSEProvider>
      <div className="min-h-screen bg-[#001D58] text-[#F8FAFC] flex">
        <AdminSidebar isMobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
        <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden relative">
          <AdminHeader onMenuToggle={() => setMobileNavOpen(!mobileNavOpen)} />
          <main className="min-w-0 flex-1 overflow-y-auto bg-[#021029] p-4 md:p-6 lg:p-8">
            {children}
          </main>
          <AdminFooter />
          <AikaChatWidget />
        </div>
      </div>
    </AdminSSEProvider>
  );
}
