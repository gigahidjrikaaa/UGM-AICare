"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ReactElement } from 'react';
import { EASE } from '@/components/admin/dashboard/primitives';

interface SidebarLinkProps {
  href: string;
  icon: ReactElement;
  label: string;
  /** Unique per nav container — scopes the shared layoutId so the active
   * pill only morphs within its own sidebar (desktop vs mobile drawer). */
  groupId?: string;
  relatedPaths?: string[];
}

export default function SidebarLink({ href, icon, label, groupId = 'default', relatedPaths = [] }: SidebarLinkProps) {
  const pathname = usePathname();
  const isActive = [href, ...relatedPaths].some(path =>
    pathname === path || pathname.startsWith(path + '/')
  );


  return (
    <li>
      <Link
        href={href}
        aria-current={pathname === href ? "page" : isActive ? "location" : undefined}
        className={`relative flex min-h-10 items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] group ${
          isActive
            ? 'text-[#FFCA40]'
            : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId={`nav-active-pill-${groupId}`}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute inset-0 rounded-xl border border-[#FFCA40]/28 bg-[#FFCA40]/12"
          />
        )}
        <span className={`relative mr-3 shrink-0 ${isActive ? 'text-[#FFCA40]' : 'text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-slate-200'}`}>
          {icon}
        </span>
        <span className="relative truncate">{label}</span>
      </Link>
    </li>
  );
}
