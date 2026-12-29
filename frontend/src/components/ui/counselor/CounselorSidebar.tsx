"use client";

import Image from 'next/image';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {FiHome, FiClipboard, FiCalendar, FiUsers, FiUser, FiLogOut, FiHeart, FiAlertTriangle, FiMail, FiMessageSquare, FiFileText, FiBookOpen, FiEye, FiActivity} from 'react-icons/fi';
import SidebarLink from '../admin/SidebarLink';

import MobileNavDrawer from '../MobileNavDrawer';

const navGroups = [
  {
    label: 'Clinical Workflow',
    items: [
      { name: 'Dashboard', icon: <FiHome size={18}/>, href: '/counselor/dashboard' },
      { name: 'Escalations', icon: <FiAlertTriangle size={18}/>, href: '/counselor/escalations' },
      { name: 'My Cases', icon: <FiClipboard size={18}/>, href: '/counselor/cases' },
      { name: 'Session Notes', icon: <FiFileText size={18}/>, href: '/counselor/notes' },
      { name: 'Appointments', icon: <FiCalendar size={18}/>, href: '/counselor/appointments' },
      { name: 'Messages', icon: <FiMail size={18}/>, href: '/counselor/messages' },
      { name: 'Patients & Contacts', icon: <FiUsers size={18}/>, href: '/counselor/patients' },
    ]
  },
  {
    label: 'Care Intelligence',
    items: [
      { name: 'Peer Support', icon: <FiHeart size={18}/>, href: '/counselor/peer-support' },
      { name: 'Supervision', icon: <FiUsers size={18}/>, href: '/counselor/supervision' },
      { name: 'Conversations', icon: <FiMessageSquare size={18}/>, href: '/counselor/conversations' },
      { name: 'Progress Tracking', icon: <FiActivity size={18}/>, href: '/counselor/progress' },
      { name: 'Treatment Plans', icon: <FiBookOpen size={18}/>, href: '/counselor/treatment-plans' },
      { name: 'Agent Decisions', icon: <FiEye size={18}/>, href: '/counselor/agent-decisions' },
    ]
  }
];

const secondaryNavItems = [
  { name: 'My Profile', icon: <FiUser size={18}/>, href: '/counselor/profile' },
];

export default function CounselorSidebar({
  isMobileOpen = false,
  onMobileClose = () => {},
}: {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const renderSidebarContent = (groupId: string) => (
    <>
      {/* Logo/Header */}
      <div className="p-4 border-b border-white/10 h-16 flex items-center shrink-0">
        <Link href="/counselor/dashboard" className="flex items-center group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]">
          <Image
            src="/UGM_Lambang.png"
            alt="UGM Logo"
            width={34}
            height={34}
            className="mr-2.5 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-90 motion-reduce:transition-none"
          />
          <div>
            <h2 className="font-semibold text-base text-[#F8FAFC] leading-tight transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40] motion-reduce:transition-none">AICare</h2>
            <p className="text-[11px] font-medium text-[#6EC4A7] flex items-center">
              <FiHeart className="mr-1" size={10} aria-hidden="true" />
              Counselor Portal
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Counselor navigation" className="flex-1 p-3 space-y-4 overflow-y-auto">
        {navGroups.map(group => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[10px] uppercase tracking-[0.14em] text-slate-400 font-medium">{group.label}</p>
            <ul className="space-y-1 list-none m-0 p-0">
              {group.items.map(item => (
                <SidebarLink
                  key={item.href}
                  href={item.href}
                  icon={item.icon}
                  label={item.name}
                  groupId={groupId}
                />
              ))}
            </ul>
          </div>
        ))}
        <hr className="my-3 border-white/10" />
        <div>
          <p className="px-3 mb-1.5 text-[10px] uppercase tracking-[0.14em] text-slate-400 font-medium">Account</p>
          <ul className="space-y-1 list-none m-0 p-0">
            {secondaryNavItems.map(item => (
              <SidebarLink
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.name}
                groupId={groupId}
              />
            ))}
          </ul>
        </div>
      </nav>

      {/* Footer / Sign Out */}
      <div className="p-3 border-t border-white/10 mt-auto shrink-0">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/counselor' })}
          className="flex items-center w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none group text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/13 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
        >
          <FiLogOut className="mr-3 shrink-0 text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#E88D72]" size={17} aria-hidden="true" />
          <span className="truncate">Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="w-64 bg-[#04112E] h-screen sticky top-0 shrink-0 overflow-y-auto hidden md:flex flex-col border-r border-white/10">
        {renderSidebarContent('counselor-desktop')}
      </aside>
      <MobileNavDrawer isOpen={isMobileOpen} onClose={onMobileClose}>
        {renderSidebarContent('counselor-mobile')}
      </MobileNavDrawer>
    </>
  );
}
