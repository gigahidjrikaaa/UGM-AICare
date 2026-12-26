// frontend/src/components/ui/MobileNavMenu.tsx
"use client";

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { HiX } from 'react-icons/hi';
import { FiLink, FiCheckCircle } from 'react-icons/fi';
import { navGroups, navItemsForGroup, Z, type NavGroupId } from '@/lib/navigation';

// Define props for the component
interface MobileNavMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileNavMenu({ isOpen, onClose }: MobileNavMenuProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin' || session?.user?.role === 'admin_viewer' || session?.user?.role === 'therapist';

  // Close on Escape, matching ProfileDropdown's behavior
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop overlay - above the header so the whole page dims */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`md:hidden fixed inset-0 bg-black/30 backdrop-blur-md ${Z.drawerBackdrop}`}
            aria-hidden="true"
          />

          {/* Sidebar container - Enhanced iOS Glassmorphism */}
          <motion.div
            key="mobile-nav-menu"
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0 }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 30,
              opacity: { duration: 0.3 }
            }}
            className={`md:hidden fixed top-0 left-0 bottom-0 ${Z.drawer} w-[85%] max-w-[320px] bg-white/10 backdrop-blur-2xl border-r border-white/20 shadow-2xl flex flex-col`}
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
          >
            {/* Header within the sidebar */}
            <div className="flex justify-end items-center p-6 border-b border-white/10 bg-white/5">
              <motion.button
                onClick={onClose}
                whileHover={{
                  scale: 1.1,
                  backgroundColor: "rgba(255,255,255,0.15)"
                }}
                whileTap={{ scale: 0.9 }}
                className="p-3 rounded-2xl bg-white/5 text-white/70 hover:text-white hover:bg-white/10 border border-white/10 transition-colors"
                aria-label="Close menu"
              >
                <HiX size={18} />
              </motion.button>
            </div>

            {/* Navigation Links - Enhanced iOS Style */}
            <nav className="flex-1 p-6 overflow-y-auto" aria-label="Main menu">
              <div className="space-y-5">
                {navGroups.map((group, groupIndex) => {
                  const groupItems = navItemsForGroup(group.id as NavGroupId, isAdmin);
                  if (groupItems.length === 0) {
                    return null;
                  }

                  return (
                    <section key={group.id} aria-label={group.title}>
                      <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                        {group.title}
                      </p>
                      <ul className="space-y-2">
                        {groupItems.map((item, itemIndex) => (
                          <motion.li
                            key={item.href}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.06 * (groupIndex * 4 + itemIndex), duration: 0.3 }}
                          >
                            {(() => {
                              const isActive = pathname === item.href;
                              return (
                                <Link
                                  href={item.href}
                                  onClick={onClose}
                                  aria-current={isActive ? "page" : undefined}
                                  className={`flex items-center px-4 py-4 rounded-2xl transition-[color,background-color,border-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group relative overflow-hidden ${
                                    isActive
                                      ? item.featured
                                        ? 'text-[#FFCA40] border border-[#FFCA40]/45 bg-[#FFCA40]/18 shadow-[0_0_22px_rgba(255,202,64,0.18)]'
                                        : 'text-white border border-white/20 bg-white/12'
                                      : item.featured
                                      ? 'text-white border border-[#FFCA40]/25 bg-[#FFCA40]/8 hover:bg-[#FFCA40]/14'
                                      : 'text-white/80 hover:text-white hover:bg-white/10'
                                  }`}
                                >
                                  {isActive && item.featured && (
                                    <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-6 w-1 rounded-full bg-[#FFCA40]" aria-hidden="true" />
                                  )}
                                  <span className="flex items-center w-full relative">
                                    <motion.div
                                      className="absolute inset-0 bg-linear-to-r from-white/5 to-white/8 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                                      whileHover={{
                                        boxShadow: "0 0 20px rgba(255,202,64,0.15), inset 0 1px 0 rgba(255,255,255,0.05)"
                                      }}
                                    />
                                    <motion.span
                                      className={`mr-4 shrink-0 transition-colors duration-300 relative z-10 ${item.featured ? 'text-[#FFCA40]' : 'text-white/60 group-hover:text-[#FFCA40]'}`}
                                      whileHover={{ scale: 1.2 }}
                                    >
                                      {item.icon}
                                    </motion.span>
                                    <span className="truncate font-medium relative z-10">{item.label}</span>
                                    {item.adminOnly && (
                                      <span className="ml-2 text-[10px] uppercase bg-blue-500/30 text-blue-300 px-1.5 py-0.5 rounded relative z-10">Admin</span>
                                    )}
                                    <motion.span
                                      className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity duration-300 relative z-10 flex items-center"
                                      initial={{ x: -10 }}
                                      whileHover={{ x: 0 }}
                                    >
                                      <svg className="w-4 h-4 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </motion.span>
                                  </span>
                                </Link>
                              );
                            })()}
                          </motion.li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </nav>

             {/* Session-aware wallet link card (decoupled from Web3 SDKs) */}
             <div className="p-6 border-t border-white/10 mt-auto bg-white/5">
               <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
                 <div className="flex items-center gap-2 mb-2">
                   <FiLink className="w-4 h-4 text-[#FFCA40]" aria-hidden="true" />
                   <span className="text-xs font-medium text-white/80">Dompet</span>
                   {session?.user?.wallet_address && (
                     <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400">
                       <FiCheckCircle className="w-3 h-3" aria-hidden="true" />
                       Terhubung
                     </span>
                   )}
                 </div>
                 {session?.user?.wallet_address && (
                   <div className="mb-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                     <code className="text-xs text-white/65 font-mono">
                       {`${session.user.wallet_address.slice(0, 6)}...${session.user.wallet_address.slice(-4)}`}
                     </code>
                   </div>
                 )}
                 <Link
                   href="/profile#wallet"
                   onClick={onClose}
                   className="flex w-full items-center justify-center rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/12 px-3 py-2.5 text-xs font-medium text-[#FFCA40] transition-colors hover:border-[#FFCA40]/45 hover:bg-[#FFCA40]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
                 >
                   {session?.user?.wallet_address ? 'Kelola Dompet' : 'Hubungkan Dompet'}
                 </Link>
               </div>
             </div>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
