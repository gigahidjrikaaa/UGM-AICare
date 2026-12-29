"use client";

import React from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  FiAlertTriangle,
  FiChevronDown,
  FiClipboard,
  FiLogOut,
  FiUser,
} from 'react-icons/fi';

interface CounselorProfileMenuProps {
  isOpen: boolean;
  userName?: string | null;
  userEmail?: string | null;
  onToggle: () => void;
  onClose: () => void;
}

export const CounselorProfileMenu = React.memo(function CounselorProfileMenu({
  isOpen,
  userName,
  userEmail,
  onToggle,
  onClose,
}: CounselorProfileMenuProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 rounded-xl px-1.5 py-1 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
        aria-label="Open profile menu"
        title="Open profile menu"
      >
        <div className="w-9 h-9 bg-[#FFCA40]/15 border border-[#FFCA40]/35 rounded-full flex items-center justify-center text-sm font-semibold text-[#FFCA40]">
          {userName?.charAt(0) || 'C'}
        </div>
        <FiChevronDown size={15} className={`text-slate-400 transition-transform duration-150 motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-12 w-60 rounded-2xl border border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] p-2 z-30">
          <div className="px-3 py-2 border-b border-white/10 mb-1">
            <div className="text-sm font-medium text-[#F8FAFC] truncate">
              {userName || 'Counselor'}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {userEmail || 'counselor@aicare'}
            </div>
          </div>
          <Link
            href="/counselor/profile"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <FiUser size={14} />
            Profile
          </Link>
          <Link
            href="/counselor/cases"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <FiClipboard size={14} />
            My Cases
          </Link>
          <Link
            href="/counselor/escalations"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <FiAlertTriangle size={14} />
            Escalations
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/counselor' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#E88D72] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/13 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] transition-colors duration-150 motion-reduce:transition-none mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <FiLogOut size={14} />
            Sign out
          </button>
        </div>
      )}
    </>
  );
});
