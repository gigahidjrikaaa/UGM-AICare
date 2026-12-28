"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiMenu, HiViewGrid } from "react-icons/hi";
import { FiShield } from "react-icons/fi";
import { useWellnessState } from "@/hooks/useQuests";
import { useProfilePicture } from "@/hooks/useProfilePicture";
import { useI18n } from "@/i18n/I18nProvider";
import { headerNavItems, Z } from "@/lib/navigation";
import MobileNavMenu from "./MobileNavMenu";
import ProfileDropdown from "./ProfileDropdown";

const HEADER_NAV_KEY_MAP: Record<string, string> = {
  "/aika": "nav.talk_aika",
  "/resources": "nav.resources",
  "/about": "nav.about",
  "/about/features": "nav.features",
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]";

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen?: boolean;
}

export default function Header({ onToggleSidebar, isSidebarOpen = false }: HeaderProps) {
  const { data: session, status } = useSession();
  const { data: wellness } = useWellnessState();
  const { src: profilePictureSrc } = useProfilePicture();
  const { t } = useI18n();
  const pathname = usePathname();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Track scroll position
  useEffect(() => {
    const scrollContainer = document.getElementById("app-scroll-container");
    const target: (Window & typeof globalThis) | HTMLElement = scrollContainer ?? window;

    const getScrollTop = () => {
      if (target === window) {
        return window.scrollY;
      }
      return (target as HTMLElement).scrollTop;
    };

    const handleScroll = () => {
      setScrolled(getScrollTop() > 10);
    };

    handleScroll();
    target.addEventListener("scroll", handleScroll, { passive: true } as AddEventListenerOptions);

    return () => {
      target.removeEventListener("scroll", handleScroll as EventListener);
    };
  }, []);

  const toggleProfile = () => {
    setIsProfileOpen(!isProfileOpen);
    if (isMobileMenuOpen) setIsMobileMenuOpen(false);
  };

  const handleSignOut = () => {
    signOut({ callbackUrl: "/" });
  };

  const navLinks = headerNavItems();

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 ${Z.header} transition-[background-color,border-color,padding,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${scrolled
          ? "bg-[#001D58]/70 backdrop-blur-md border-b border-white/10 py-3 shadow-lg supports-backdrop-filter:bg-[#001D58]/60"
          : "bg-transparent py-5"
          }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">

            {/* Left Section: Logo & Nav */}
            <div className="flex items-center gap-8">
              {/* Primary Menu Trigger (left-aligned for visibility) */}
              {status === "authenticated" && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className={`md:hidden inline-flex items-center gap-2 px-3 py-2 rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/10 text-[#FFCA40] hover:bg-[#FFCA40]/20 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                    aria-label={t("header.open_menu", "Buka menu")}
                    aria-expanded={isMobileMenuOpen}
                    aria-haspopup="dialog"
                  >
                    <HiMenu className="w-5 h-5" />
                    <span className="text-xs font-semibold uppercase tracking-wider">{t("header.menu", "Menu")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSidebar}
                    className={`hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/10 text-[#FFCA40] hover:bg-[#FFCA40]/20 hover:border-[#FFCA40]/50 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                    aria-label={t("header.open_sidebar_menu", "Buka menu samping")}
                    aria-expanded={isSidebarOpen}
                    aria-haspopup="dialog"
                  >
                    <HiMenu className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">{t("header.menu", "Menu")}</span>
                  </button>
                </>
              )}

              {/* Logo */}
              <Link href="/" className={`flex items-center gap-3 group rounded-lg ${FOCUS_RING}`}>
                <div className="relative w-9 h-9 overflow-hidden rounded-full border-2 border-white/20 group-hover:border-[#FFCA40] transition-colors duration-300 shadow-md">
                  <Image
                    src="/UGM_Lambang.png"
                    alt={t("header.ugm_logo_alt", "Logo UGM")}
                    fill
                    sizes="36px"
                    className="object-cover"
                    priority
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-bold leading-none text-white tracking-wide group-hover:text-[#FFCA40] transition-colors">
                    UGM-AICare
                  </span>
                  <span className="text-[10px] uppercase tracking-widest text-white/60 font-medium mt-0.5">
                    {t("header.brand_subtitle", "Kesehatan Mental")}
                  </span>
                </div>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden md:flex items-center gap-6" aria-label={t("header.primary_nav", "Navigasi utama")}>
                {navLinks.map((item) => {
                  const isActive = pathname === item.href;
                  const navKey = HEADER_NAV_KEY_MAP[item.href];
                  const label = navKey ? t(navKey, item.label) : item.label;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`text-sm font-medium transition-colors duration-200 relative group rounded-sm ${FOCUS_RING} ${isActive ? 'text-[#FFCA40]' : 'text-white/70 hover:text-white'
                        }`}
                    >
                      {label}
                      <span className={`absolute -bottom-1 left-0 h-0.5 transition-[width,opacity,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${isActive ? 'w-full bg-[#FFCA40]' : 'w-0 bg-white opacity-0 group-hover:w-full group-hover:opacity-100'
                        }`} />
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Right Section: Actions */}
            <div className="flex items-center gap-4">
              {status === "authenticated" ? (
                <>
                  {/* Dashboard Button (Desktop) */}
                  <Link
                    href="/dashboard"
                    className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] text-white/80 group ${FOCUS_RING}`}
                  >
                    <HiViewGrid className="w-4 h-4 group-hover:text-[#FFCA40] transition-colors" />
                    <span className="text-xs font-medium uppercase tracking-wider">{t("header.dashboard", "Dasbor")}</span>
                  </Link>

                  {/* Proof Timeline Button (Desktop) */}
                  <Link
                    href="/proof"
                    className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] text-white/80 group ${FOCUS_RING}`}
                  >
                    <FiShield className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                    <span className="text-xs font-medium uppercase tracking-wider">{t("header.proof", "Bukti")}</span>
                  </Link>

                  {/* Profile Dropdown Trigger */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={toggleProfile}
                      aria-haspopup="menu"
                      aria-expanded={isProfileOpen}
                      aria-controls="profile-menu"
                      aria-label={t("header.open_profile_menu", "Buka menu profil")}
                      className={`relative w-9 h-9 rounded-full overflow-hidden border-2 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING} ${isProfileOpen ? "border-[#FFCA40]" : "border-white/20 hover:border-white/40"
                        }`}
                    >
                      <Image
                        src={profilePictureSrc}
                        alt={t("header.profile_alt", "Profil")}
                        fill
                        className="object-cover"
                      />
                    </button>

                    <ProfileDropdown
                      user={session.user}
                      isOpen={isProfileOpen}
                      wellness={wellness}
                      profilePictureSrc={profilePictureSrc}
                      onClose={() => setIsProfileOpen(false)}
                      onSignOut={handleSignOut}
                    />
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <Link
                    href="/signin"
                    className={`text-sm font-medium text-white/80 hover:text-white transition-colors rounded-sm ${FOCUS_RING}`}
                  >
                    {t("header.sign_in", "Masuk")}
                  </Link>
                  <Link
                    href="/signup"
                    className={`inline-flex min-h-10 items-center justify-center rounded-xl bg-[#FFCA40] px-4 py-2 text-sm font-semibold text-[#000B1F] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                  >
                    {t("header.get_started", "Mulai")}
                  </Link>
                </div>
              )}

              {/* Mobile menu trigger intentionally moved to left section for visibility */}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Menu */}
      <MobileNavMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
}
