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
          <Popover.Button className="flex items-center rounded-full p-1 transition-[background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/[0.07] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]/50 active:scale-[0.97]">
            <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#FFCA40]/20 ring-1 ring-[#FFCA40]/45">
              <UserAvatar
                src={profilePictureSrc !== '/default-avatar.png' ? profilePictureSrc : null}
                name={userName}
                initialsClassName="text-sm"
              />
            </div>
            <span className="ml-2.5 hidden text-sm text-white/85 md:inline-block">
              {userName || 'Administrator'}
            </span>
            <FiChevronDown
              className={`ml-1 hidden text-white/50 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] md:inline-block ${
                open ? 'rotate-180 transform' : ''
              }`}
              size={14}
            />
          </Popover.Button>
          <Transition
            as={Fragment}
            enter="transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
            enterFrom="transform opacity-0 scale-95 translate-y-1"
            enterTo="transform opacity-100 scale-100 translate-y-0"
            leave="transition duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-97"
          >
            <Popover.Panel className="absolute right-0 mt-3 w-60 origin-top-right rounded-[1.5rem] bg-[#020b22]/95 py-2 shadow-[0_20px_70px_-16px_rgba(0,0,0,0.65)] ring-1 ring-white/12 focus:outline-none">
              <div className="border-b border-white/[0.06] px-4 pb-3 pt-2">
                <p className="truncate text-sm font-medium text-white">
                  {userName || 'Administrator'}
                </p>
                <p className="truncate text-xs text-white/40">{userEmail}</p>
              </div>
              <Link
                href="/admin/profile"
                className="flex w-full items-center px-4 py-2.5 text-sm text-white/65 transition-colors duration-500 hover:bg-white/[0.05] hover:text-[#FFCA40]"
              >
                <FiUser className="mr-2.5" size={15} /> Profile
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: '/admin' })}
                className="flex w-full items-center px-4 py-2.5 text-left text-sm text-white/65 transition-colors duration-500 hover:bg-red-500/10 hover:text-red-300"
              >
                <FiLogOut className="mr-2.5" size={15} />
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
    <div className="overflow-x-auto border-t border-white/[0.07] md:hidden">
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
              className={`group flex flex-col items-center justify-center whitespace-nowrap rounded-2xl px-3 py-2 text-xs font-medium transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                isActive
                  ? 'bg-[#FFCA40]/12 text-[#FFCA40]'
                  : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span
                className={`mb-0.5 ${
                  isActive ? 'text-[#FFCA40]' : 'text-white/50 group-hover:text-white/80'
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
