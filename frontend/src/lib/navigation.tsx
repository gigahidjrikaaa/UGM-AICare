// frontend/src/lib/navigation.tsx
// Single source of truth for student-side navigation.
// Header inline links, AppSidebar, and MobileNavMenu all render from this
// config so the three surfaces can't drift apart again.
"use client";

import type { ReactNode } from "react";
import {
  BsChatDots,
  BsCalendar,
  FiActivity,
  FiUsers,
  FiPieChart,
  FiBookOpen,
  FiUser,
  FiGrid,
  FiZap,
  FiInfo,
  FiCheckCircle,
} from "@/icons";
import { FiMapPin } from "react-icons/fi";

export type NavGroupId = "core" | "space" | "explore" | "admin";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  group: NavGroupId;
  /** Only visible to admin/counselor roles */
  adminOnly?: boolean;
  /** Render in the desktop header inline links (visible signed-out too) */
  header?: boolean;
  /** Core-support item: gets the gold accent treatment in drawers */
  featured?: boolean;
}

export const navGroups: Array<{ id: NavGroupId; title: string }> = [
  { id: "core", title: "Core Support" },
  { id: "space", title: "My Space" },
  { id: "explore", title: "Explore" },
  { id: "admin", title: "Admin Tools" },
];

export const navItems: NavItem[] = [
  // Core Support
  { href: "/aika", label: "Talk to Aika", icon: <BsChatDots size={18} />, group: "core", featured: true, header: true },
  { href: "/journaling", label: "Journaling", icon: <FiActivity size={18} />, group: "core", featured: true },
  { href: "/peer-support", label: "Peer Support", icon: <FiUsers size={18} />, group: "core", featured: true },
  { href: "/appointments", label: "Appointments", icon: <BsCalendar size={18} />, group: "core", featured: true },
  { href: "/quests", label: "Quest Board", icon: <FiZap size={18} />, group: "core", featured: true },
  // My Space
  { href: "/dashboard", label: "Dashboard", icon: <FiGrid size={18} />, group: "space" },
  { href: "/insights", label: "Insights", icon: <FiActivity size={18} />, group: "space" },
  { href: "/proof", label: "Proof Timeline", icon: <FiCheckCircle size={18} />, group: "space" },
  { href: "/profile", label: "Profile", icon: <FiUser size={18} />, group: "space" },
  { href: "/resources", label: "Resources", icon: <FiBookOpen size={18} />, group: "space", header: true },
  // Explore
  { href: "/carequest/game", label: "CareQuest", icon: <FiMapPin size={18} />, group: "explore" },
  { href: "/about", label: "About", icon: <FiInfo size={18} />, group: "explore", header: true },
  { href: "/about/features", label: "Features", icon: <FiBookOpen size={18} />, group: "explore", header: true },
  // Admin Tools
  { href: "/admin/dashboard", label: "Admin Dashboard", icon: <FiPieChart size={18} />, group: "admin", adminOnly: true },
  { href: "/admin/users", label: "Manage Users", icon: <FiUsers size={18} />, group: "admin", adminOnly: true },
];

/** Items for one drawer group, with role gating applied. */
export function navItemsForGroup(groupId: NavGroupId, isAdmin: boolean): NavItem[] {
  return navItems.filter((item) => item.group === groupId && (!item.adminOnly || isAdmin));
}

/** Items shown as inline links in the desktop header. */
export function headerNavItems(): NavItem[] {
  return navItems.filter((item) => item.header);
}

/**
 * Shared stacking scale for global chrome.
 * Drawers and their backdrops sit above the header so the whole page
 * (header included) dims consistently while a drawer is open.
 */
export const Z = {
  header: "z-100",
  drawerBackdrop: "z-[110]",
  drawer: "z-[120]",
} as const;
