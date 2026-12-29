"use client";

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  FiUsers,
  FiMessageSquare,
  FiCalendar,
  FiList,
  FiShield,
  FiLogOut,
  FiHelpCircle,
  FiHeart,
  FiUser,
  FiUserCheck,
  FiBarChart2,
  FiClipboard,
  FiActivity,
  FiBookOpen,
  FiTrendingUp,
  FiMonitor,
  FiTarget,
  FiZap,
  FiDatabase,
  FiEye,
  FiKey,
  FiTerminal,
  FiLink,
  FiChevronDown,
} from 'react-icons/fi';
import SidebarLink from './SidebarLink';

import MobileNavDrawer from '../MobileNavDrawer';

// Reorganized navigation: clearer operational categories for admin workflows
const navGroups = [
  {
    label: 'Analytics',
    items: [
      { name: 'Insights Analytics', icon: <FiTrendingUp size={17} />, href: '/admin/insights' },
      { name: 'Retention Analytics', icon: <FiTarget size={17} />, href: '/admin/retention' },
    ],
  },
  {
    label: 'Care Records',
    items: [
      { name: 'Screening', icon: <FiList size={17} />, href: '/admin/screening' },
    ],
  },
  {
    label: 'People',
    items: [
      { name: 'Patients', icon: <FiUser size={17} />, href: '/admin/patients' },
      { name: 'Users', icon: <FiUsers size={17} />, href: '/admin/users' },
      { name: 'Counselors', icon: <FiUserCheck size={17} />, href: '/admin/counselors' },
      { name: 'Conversations', icon: <FiMessageSquare size={17} />, href: '/admin/conversations' },
      { name: 'Activities', icon: <FiActivity size={17} />, href: '/admin/activities' },
    ],
  },
  {
    label: 'Automation',
    items: [
      { name: 'Agent Decisions', icon: <FiEye size={17} />, href: '/admin/agent-decisions' },
      { name: 'Autopilot Queue', icon: <FiZap size={17} />, href: '/admin/autopilot' },
      { name: 'Autopilot Policy', icon: <FiShield size={17} />, href: '/admin/autopilot?tab=policy' },
    ],
  },
  {
    label: 'Programs',
    items: [
      { name: 'Intervention Plans', icon: <FiClipboard size={17} />, href: '/admin/interventions' },
      { name: 'Outreach', icon: <FiTarget size={17} />, href: '/admin/outreach', relatedPaths: ['/admin/campaigns', '/admin/email-templates'] },
      { name: 'CBT Modules', icon: <FiHeart size={17} />, href: '/admin/cbt-modules' },
      { name: 'Quest Templates', icon: <FiZap size={17} />, href: '/admin/quests' },
      { name: 'Content Resources', icon: <FiBookOpen size={17} />, href: '/admin/content-resources' },
      { name: 'Surveys', icon: <FiHelpCircle size={17} />, href: '/admin/surveys' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { name: 'Blockchain Hub', icon: <FiLink size={17} />, href: '/admin/blockchain' },
      { name: 'LangGraph Monitoring', icon: <FiMonitor size={17} />, href: '/admin/langgraph' },
      { name: 'Testing Console', icon: <FiTerminal size={17} />, href: '/admin/testing' },
      { name: 'Database Viewer', icon: <FiDatabase size={17} />, href: '/admin/database' },
      { name: 'API Key Monitor', icon: <FiKey size={17} />, href: '/admin/api-keys' },
    ],
  },
];

const secondaryNavItems = [
  { name: 'My Profile', icon: <FiUser size={17} />, href: '/admin/profile' },
];

export default function AdminSidebar({
  isMobileOpen = false,
  onMobileClose = () => { },
}: {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  // groupId scopes the morphing active-pill layoutId per container
  // (desktop aside and mobile drawer are both mounted simultaneously).
  const renderSidebarContent = (groupId: string) => (
    <>
      {/* Logo/Header */}
      <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-5">
        <Link href="/admin/dashboard" className="group flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]">
          <Image
            src="/UGM_Lambang.png"
            alt="UGM Logo"
            width={34}
            height={34}
            className="mr-3 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-90 motion-reduce:transition-none"
          />
          <div>
            <h2 className="text-base font-semibold leading-tight tracking-tight text-[#F8FAFC] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40] motion-reduce:transition-none">AICare</h2>
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FFCA40]">
              <FiShield size={10} />
              Admin Panel
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <ul className="space-y-0.5">
          <SidebarLink href="/admin/dashboard" icon={<FiBarChart2 size={17} />} label="Overview" groupId={groupId} />
          <SidebarLink href="/admin/cases" icon={<FiShield size={17} />} label="Care Queue" groupId={groupId}
            relatedPaths={['/admin/flags', '/admin/quick-triage']} />
          <SidebarLink href="/admin/appointments" icon={<FiCalendar size={17} />} label="Appointments" groupId={groupId} />
        </ul>
        {navGroups.map(group => (
          <details key={group.label + pathname} className="group/nav"
            open={group.items.some(item => [item.href, ...('relatedPaths' in item ? item.relatedPaths ?? [] : [])].some(path => {
              const basePath = path.split('?')[0];
              return pathname === basePath || pathname.startsWith(basePath + '/');
            }))}>
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-sm font-medium text-slate-300 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] [&::-webkit-details-marker]:hidden">
              {group.label}
              <FiChevronDown aria-hidden="true" className="text-slate-400 transition-transform duration-150 motion-reduce:transition-none group-open/nav:rotate-180" />
            </summary>
            <ul className="space-y-0.5 pl-2">
              {group.items.map(item => (
                <SidebarLink key={item.href} href={item.href} icon={item.icon} label={item.name} groupId={groupId} relatedPaths={'relatedPaths' in item ? item.relatedPaths : undefined} />
              ))}
            </ul>
          </details>
        ))}
        <hr className="my-3 border-white/10" />
        <div>
          <p className="mb-1.5 px-3 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">Account &amp; System</p>
          <ul className="space-y-0.5">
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
      <div className="mt-auto shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/admin' })}
          className="group flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/13 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
        >
          <FiLogOut className="mr-3 shrink-0 text-slate-400 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#E88D72]" size={17} />
          <span className="truncate">Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#04112E] md:flex">
        {renderSidebarContent('desktop')}
      </aside>
      <MobileNavDrawer isOpen={isMobileOpen} onClose={onMobileClose}>
        {renderSidebarContent('mobile')}
      </MobileNavDrawer>
    </>
  );
}
