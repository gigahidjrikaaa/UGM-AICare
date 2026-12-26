"use client";

import React from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import {
  FiActivity,
  FiAward,
  FiCopy,
  FiDownload,
  FiEdit3,
  FiGlobe,
  FiMapPin,
  FiRefreshCw,
  FiSave,
  FiTrendingUp,
  FiUsers,
  FiX,
} from "react-icons/fi";

import SafeAvatar from "@/components/ui/profile/SafeAvatar";
import WalletLinkButton from "@/components/ui/WalletLinkButton";
import type { UserProfileOverviewResponse } from "@/types/profile";

import { inputBaseClass, type HeaderMetric, type ProfileFormState } from "../types";

const METRIC_ICONS: Record<HeaderMetric["kind"], React.JSX.Element> = {
  joy: <FiAward className="h-4 w-4" />,
  harmony: <FiGlobe className="h-4 w-4" />,
  current_streak: <FiTrendingUp className="h-4 w-4" />,
  longest_streak: <FiActivity className="h-4 w-4" />,
};

interface ProfileHeaderProps {
  profile: UserProfileOverviewResponse;
  form: ProfileFormState;
  firstName: string;
  isEditing: boolean;
  isSavingProfile: boolean;
  hasFormChanges: boolean;
  headerImageSrc: string;
  academicSummary: string;
  headerMetrics: HeaderMetric[];
  showQr: boolean;
  onToggleQr: () => void;
  onCopyCheckInCode: () => void;
  onEnterEditMode: () => void;
  onCancelEdit: () => void;
  onSaveProfile: () => void;
  onUpdateField: (field: keyof ProfileFormState, value: ProfileFormState[keyof ProfileFormState]) => void;
}

export const ProfileHeader = React.memo(function ProfileHeader({
  profile,
  form,
  firstName,
  isEditing,
  isSavingProfile,
  hasFormChanges,
  headerImageSrc,
  academicSummary,
  headerMetrics,
  showQr,
  onToggleQr,
  onCopyCheckInCode,
  onEnterEditMode,
  onCancelEdit,
  onSaveProfile,
  onUpdateField,
}: ProfileHeaderProps) {
  return (
    <header className="rounded-3xl border border-white/10 bg-linear-to-br from-white/10 to-white/5 p-8 shadow-2xl backdrop-blur">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/60">Profile overview</p>
          <h1 className="text-3xl font-semibold text-white">Welcome back, {firstName}</h1>
          <p className="text-sm text-white/70">Manage your personal profile details.</p>
        </div>
        <div className="flex flex-col items-stretch gap-3 text-sm text-white/70 md:items-end">
          {isEditing && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white/80">
              <FiEdit3 className="h-3 w-3" />
              Editing mode
            </span>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={onCancelEdit}
                  disabled={isSavingProfile}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-sm font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <FiX className="h-4 w-4" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onSaveProfile}
                  disabled={isSavingProfile || !hasFormChanges}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FFCA40] px-4 py-2 text-sm font-semibold text-[#001D58] transition hover:bg-[#ffd45c] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSavingProfile ? (
                    <>
                      <FiRefreshCw className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave className="h-4 w-4" />
                      Save changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onEnterEditMode}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-sm font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
                >
                  <FiEdit3 className="h-4 w-4" />
                  Edit profile
                </button>
                <Link
                  href="/profile/simaster-import"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-sm font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
                >
                  <FiDownload className="h-4 w-4" />
                  Import from SIMASTER
                </Link>
              </>
            )}
          </div>
          <p className="text-xs text-white/50">
            {isEditing
              ? "Editable fields live on the Care & safety tab — save when you're done."
              : "Keep your personal details current to tailor AICare to you."}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <SafeAvatar src={headerImageSrc} alt={profile.header.full_name || "Profile"} className="h-24 w-24" />
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-bold text-white">
                {profile.header.full_name || firstName}
              </h2>
              {(profile.header.pronouns || form.pronouns.trim()) && (
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white/80">
                  {isEditing ? form.pronouns || profile.header.pronouns : profile.header.pronouns}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-white/70">{academicSummary}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/60">
              {profile.header.age !== null && profile.header.age !== undefined && (
                <span className="inline-flex items-center gap-1">
                  <FiUsers className="h-3 w-3" /> {profile.header.age} years old
                </span>
              )}
              {(profile.header.city || form.city.trim()) && (
                <span className="inline-flex items-center gap-1">
                  <FiMapPin className="h-3 w-3" /> {isEditing ? form.city || profile.header.city : profile.header.city}
                </span>
              )}
              {(profile.header.university || form.university.trim()) && (
                <span className="inline-flex items-center gap-1">
                  <FiGlobe className="h-3 w-3" /> {isEditing ? form.university || profile.header.university : profile.header.university}
                </span>
              )}
            </div>
            {isEditing && (
              <div className="mt-4 grid gap-4 text-sm text-white/80 md:grid-cols-2">
                <div>
                  <label htmlFor="profile-preferred-name" className="block text-xs uppercase tracking-wide text-white/50">
                    Preferred name
                  </label>
                  <input
                    id="profile-preferred-name"
                    value={form.preferred_name}
                    onChange={(event) => onUpdateField("preferred_name", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Preferred name"
                  />
                </div>
                <div>
                  <label htmlFor="profile-pronouns" className="block text-xs uppercase tracking-wide text-white/50">
                    Pronouns
                  </label>
                  <input
                    id="profile-pronouns"
                    value={form.pronouns}
                    onChange={(event) => onUpdateField("pronouns", event.target.value)}
                    className={inputBaseClass}
                    placeholder="e.g. she/her"
                  />
                </div>
                <div>
                  <label htmlFor="profile-photo-url" className="block text-xs uppercase tracking-wide text-white/50">
                    Profile photo URL
                  </label>
                  <input
                    id="profile-photo-url"
                    value={form.profile_photo_url}
                    onChange={(event) => onUpdateField("profile_photo_url", event.target.value)}
                    className={inputBaseClass}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label htmlFor="profile-city" className="block text-xs uppercase tracking-wide text-white/50">
                    City / Location
                  </label>
                  <input
                    id="profile-city"
                    value={form.city}
                    onChange={(event) => onUpdateField("city", event.target.value)}
                    className={inputBaseClass}
                    placeholder="City"
                  />
                </div>
                <div>
                  <label htmlFor="profile-university" className="block text-xs uppercase tracking-wide text-white/50">
                    University
                  </label>
                  <input
                    id="profile-university"
                    value={form.university}
                    onChange={(event) => onUpdateField("university", event.target.value)}
                    className={inputBaseClass}
                    placeholder="University"
                  />
                </div>
                <div>
                  <label htmlFor="profile-major" className="block text-xs uppercase tracking-wide text-white/50">
                    Major
                  </label>
                  <input
                    id="profile-major"
                    value={form.major}
                    onChange={(event) => onUpdateField("major", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Major"
                  />
                </div>
                <div>
                  <label htmlFor="profile-year-of-study" className="block text-xs uppercase tracking-wide text-white/50">
                    Year of study
                  </label>
                  <input
                    id="profile-year-of-study"
                    value={form.year_of_study}
                    onChange={(event) => onUpdateField("year_of_study", event.target.value)}
                    className={inputBaseClass}
                    placeholder="2026"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-white/5 p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">Live check-in ID</p>
              <p className="mt-1 text-lg font-semibold">
                {profile.header.check_in_code.slice(0, 8).toUpperCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={onCopyCheckInCode}
              className="rounded-full border border-white/20 p-2 text-white/80 transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
              title="Copy check-in code"
            >
              <FiCopy className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleQr}
            className="mt-4 w-full rounded-full bg-[#FFCA40] py-2 text-sm font-semibold text-[#001D58] transition hover:bg-[#ffd45c]"
          >
            {showQr ? "Hide QR" : "Show QR Code"}
          </button>
          {showQr && (
            <div className="mt-4 flex justify-center rounded-xl bg-white p-4">
              <QRCode value={profile.header.check_in_code} className="h-28 w-28" />
            </div>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-white/40">
            Show this code (or QR) at the clinic front desk when you arrive for an
            appointment, so staff can find your booking.
          </p>
        </div>
      </div>

      <div id="wallet" className="mt-6 flex scroll-mt-24 flex-wrap items-center justify-between gap-4">
        <div className="text-white">
          <p className="text-xs uppercase tracking-wide text-white/50">Open Campus ID</p>
          <p className="mt-1 text-sm text-white/70">Link your wallet to mint achievement badges on-chain</p>
        </div>
        <WalletLinkButton />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {headerMetrics.map((metric) => (
          <div
            key={metric.label}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white"
          >
            <span className="rounded-full bg-[#FFCA40]/10 p-2 text-[#FFCA40]">
              {METRIC_ICONS[metric.kind]}
            </span>
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">{metric.label}</p>
              <p className="text-lg font-semibold">{metric.value}</p>
            </div>
          </div>
        ))}
      </div>
    </header>
  );
});
