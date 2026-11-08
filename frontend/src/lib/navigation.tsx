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
  { id: "core", title: "Dukungan Inti" },
  { id: "space", title: "Ruangku" },
  { id: "explore", title: "Jelajahi" },
  { id: "admin", title: "Alat Admin" },
];

export const navItems: NavItem[] = [
  // Dukungan Inti
  { href: "/aika", label: "Bicara dengan Aika", icon: <BsChatDots size={18} />, group: "core", featured: true, header: true },
  { href: "/journaling", label: "Jurnal", icon: <FiActivity size={18} />, group: "core", featured: true },
  { href: "/peer-support", label: "Dukungan Sebaya", icon: <FiUsers size={18} />, group: "core", featured: true },
  { href: "/appointments", label: "Janji Temu", icon: <BsCalendar size={18} />, group: "core", featured: true },
  { href: "/quests", label: "Misi", icon: <FiZap size={18} />, group: "core", featured: true },
  // Ruangku
  { href: "/dashboard", label: "Dasbor", icon: <FiGrid size={18} />, group: "space" },
  { href: "/insights", label: "Wawasan", icon: <FiActivity size={18} />, group: "space" },
  { href: "/proof", label: "Lini Masa Bukti", icon: <FiCheckCircle size={18} />, group: "space" },
  { href: "/profile", label: "Profil", icon: <FiUser size={18} />, group: "space" },
  { href: "/resources", label: "Sumber Daya", icon: <FiBookOpen size={18} />, group: "space", header: true },
  // Jelajahi
  { href: "/carequest/game", label: "CareQuest", icon: <FiMapPin size={18} />, group: "explore" },
  { href: "/about", label: "Tentang", icon: <FiInfo size={18} />, group: "explore", header: true },
  { href: "/about/features", label: "Fitur", icon: <FiBookOpen size={18} />, group: "explore", header: true },
  // Alat Admin
  { href: "/admin/dashboard", label: "Dasbor Admin", icon: <FiPieChart size={18} />, group: "admin", adminOnly: true },
  { href: "/admin/users", label: "Kelola Pengguna", icon: <FiUsers size={18} />, group: "admin", adminOnly: true },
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
