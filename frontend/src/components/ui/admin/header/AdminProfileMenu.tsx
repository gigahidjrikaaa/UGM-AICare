"use client";

import React, { Fragment } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  FiCalendar,
  FiChevronDown,
  FiClipboard,
  FiLogOut,
  FiPieChart,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { Popover, Transition } from '@headlessui/react';
import UserAvatar from '@/components/ui/profile/UserAvatar';

interface AdminProfileMenuProps {
  userName?: string | null;
  userEmail?: string | null;
  profilePictureSrc: string;
}

export const AdminProfileMenu = React.memo(function AdminProfileMenu({
  userName,
  userEmail,
  profilePictureSrc,
}: AdminProfileMenuProps) {
  return (
    <Popover className="relative">
      {({ open }) => (
        <>
          <Popover.Button className="flex items-center rounded-xl px-1.5 py-1 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] active:scale-[0.97] motion-reduce:transition-none">
            <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#FFCA40]/35 bg-[#FFCA40]/15">
              <UserAvatar
                src={profilePictureSrc !== '/default-avatar.png' ? profilePictureSrc : null}
                name={userName}
                initialsClassName="text-sm"
              />
            </div>
            <span className="ml-2.5 hidden text-sm text-[#F8FAFC] md:inline-block">
              {userName || 'Administrator'}
            </span>
            <FiChevronDown
              className={`ml-1 hidden text-slate-400 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none md:inline-block ${
                open ? 'rotate-180 transform' : ''
              }`}
              size={14}
            />
          </Popover.Button>
          <Transition
            as={Fragment}
            enter="transition duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            enterFrom="transform opacity-0 scale-98 translate-y-1"
            enterTo="transform opacity-100 scale-100 translate-y-0"
            leave="transition duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-98"
          >
            <Popover.Panel className="absolute right-0 mt-3 w-60 origin-top-right rounded-2xl border border-white/10 bg-[#04112E] p-2 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] focus:outline-none">
              <div className="mb-1 border-b border-white/10 px-3 py-2">
                <p className="truncate text-sm font-medium text-[#F8FAFC]">
                  {userName || 'Administrator'}
                </p>
                <p className="truncate text-xs text-slate-400">{userEmail}</p>
              </div>
              <Link
                href="/admin/profile"
                className="flex w-full items-center rounded-xl px-3 py-2 text-sm text-slate-300 transition-colors duration-150 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
              >
                <FiUser className="mr-2.5" size={14} /> Profile
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: '/admin' })}
                className="mt-0.5 flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-[#E88D72] transition-colors duration-150 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/13 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
              >
                <FiLogOut className="mr-2.5" size={14} />
                Sign Out
              </button>
            </Popover.Panel>
          </Transition>
        </>
      )}
    </Popover>
  );
});

const MOBILE_NAV_ITEMS = [
  { name: 'Dashboard', icon: FiPieChart, href: '/admin/dashboard' },
  { name: 'Appointments', icon: FiCalendar, href: '/admin/appointments' },
  { name: 'Users', icon: FiUsers, href: '/admin/users' },
  { name: 'Cases', icon: FiClipboard, href: '/admin/cases' },
] as const;

export const AdminMobileNav = React.memo(function AdminMobileNav({
  pathname,
}: {
  pathname: string;
}) {
  return (
    <div className="overflow-x-auto border-t border-white/10 md:hidden">
      <nav className="flex space-x-1 px-2 py-1.5">
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex flex-col items-center justify-center whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
                isActive
                  ? 'border border-[#FFCA40]/28 bg-[#FFCA40]/12 text-[#FFCA40]'
                  : 'border border-transparent text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
              }`}
            >
              <span
                className={`mb-0.5 ${
                  isActive ? 'text-[#FFCA40]' : 'text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-slate-200'
                }`}
              >
                <Icon size={16} />
              </span>
              {item.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
});
