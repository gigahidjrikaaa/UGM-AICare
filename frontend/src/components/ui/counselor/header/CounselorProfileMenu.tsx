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
        className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-white/10 transition-colors"
        aria-label="Open profile menu"
        title="Open profile menu"
      >
        <div className="w-10 h-10 bg-linear-to-br from-[#FFCA40] to-[#FFD55C] rounded-full flex items-center justify-center font-semibold text-[#001d58]">
          {userName?.charAt(0) || 'C'}
        </div>
        <FiChevronDown size={16} className="text-white/70" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-12 w-60 rounded-xl border border-white/10 bg-[#00153f] shadow-2xl p-2 z-30">
          <div className="px-3 py-2 border-b border-white/10 mb-1">
            <div className="text-sm font-medium text-white truncate">
              {userName || 'Counselor'}
            </div>
            <div className="text-xs text-white/60 truncate">
              {userEmail || 'counselor@aicare'}
            </div>
          </div>
          <Link
            href="/counselor/profile"
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-white/85 hover:bg-white/10"
          >
            <FiUser size={14} />
            Profile
          </Link>
          <Link
            href="/counselor/cases"
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-white/85 hover:bg-white/10"
          >
            <FiClipboard size={14} />
            My Cases
          </Link>
          <Link
            href="/counselor/escalations"
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-white/85 hover:bg-white/10"
          >
            <FiAlertTriangle size={14} />
            Escalations
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/counselor' })}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-red-300 hover:bg-red-500/15 mt-1"
          >
            <FiLogOut size={14} />
            Sign out
          </button>
        </div>
      )}
    </>
  );
});
