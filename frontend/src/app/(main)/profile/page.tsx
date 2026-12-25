"use client";

import React from "react";
import clsx from "clsx";
import { FiXCircle } from "react-icons/fi";

import GlobalSkeleton from "@/components/ui/GlobalSkeleton";

import { ActivityTab } from "./components/ActivityTab";
import { CareSafetyTab } from "./components/CareSafetyTab";
import { PrivacyConsentTab } from "./components/PrivacyConsentTab";
import { ProfileHeader } from "./components/ProfileHeader";
import { StickyEditBar } from "./components/StickyEditBar";
import { useProfileOverview } from "./hooks/useProfileOverview";
import { PROFILE_TABS } from "./types";

export default function ProfilePage() {
  const {
    status,
    profile,
    profileLoading,
    profileError,
    allowCheckins,
    isSavingCheckinSetting,
    checkinSettingError,
    showQr,
    setShowQr,
    timelineFilter,
    setTimelineFilter,
    activeTab,
    setActiveTab,
    isEditing,
    isSavingProfile,
    form,
    showAllTimelineEntries,
    aiMemoryFacts,
    aiMemoryFactsLoading,
    aiMemoryFactsError,
    filteredTimeline,
    hasFormChanges,
    headerImageSrc,
    academicSummary,
    headerMetrics,
    fetchProfile,
    handleCheckinToggle,
    handleConsentToggle,
    handleForgetAIMemoryFact,
    handleCopyCheckInCode,
    updateFormField,
    handleTimelineToggle,
    handleEnterEditMode,
    handleCancelEdit,
    handleSaveProfile,
  } = useProfileOverview();

  if (status === "loading" || profileLoading) {
    return (
      <div className="relative min-h-screen pt-16">
        <div className="relative z-10">
          <GlobalSkeleton />
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white shadow-2xl backdrop-blur">
          <FiXCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-white/70">{profileError}</p>
          <button
            type="button"
            onClick={() => fetchProfile()}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FFCA40] px-6 py-2 text-sm font-semibold text-[#001D58] transition hover:bg-[#ffd45c]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile || !form) {
    return null;
  }

  const firstName =
    (isEditing ? form.preferred_name : profile.header.preferred_name) ??
    profile.header.full_name ??
    "Friend";

  return (
    <div className="relative min-h-screen">
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-24">
        <ProfileHeader
          profile={profile}
          form={form}
          firstName={firstName}
          isEditing={isEditing}
          isSavingProfile={isSavingProfile}
          hasFormChanges={hasFormChanges}
          headerImageSrc={headerImageSrc}
          academicSummary={academicSummary}
          headerMetrics={headerMetrics}
          showQr={showQr}
          onToggleQr={() => setShowQr((prev) => !prev)}
          onCopyCheckInCode={handleCopyCheckInCode}
          onEnterEditMode={handleEnterEditMode}
          onCancelEdit={handleCancelEdit}
          onSaveProfile={handleSaveProfile}
          onUpdateField={updateFormField}
        />

        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Profile sections">
          {PROFILE_TABS.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.value)}
                className={clsx(
                  "rounded-full border px-5 py-2 text-sm font-semibold transition",
                  isActive
                    ? "border-[#FFCA40] bg-[#FFCA40] text-[#001D58]"
                    : "border-white/15 bg-white/5 text-white/70 hover:border-[#FFCA40] hover:text-[#FFCA40]",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "activity" && (
          <ActivityTab
            timelineFilter={timelineFilter}
            onFilterChange={setTimelineFilter}
            filteredTimeline={filteredTimeline}
            showAllTimelineEntries={showAllTimelineEntries}
            onToggleTimeline={handleTimelineToggle}
          />
        )}

        {activeTab === "care" && (
          <CareSafetyTab
            profile={profile}
            form={form}
            isEditing={isEditing}
            onUpdateField={updateFormField}
          />
        )}

        {activeTab === "privacy" && (
          <PrivacyConsentTab
            profile={profile}
            form={form}
            isEditing={isEditing}
            allowCheckins={allowCheckins}
            isSavingCheckinSetting={isSavingCheckinSetting}
            checkinSettingError={checkinSettingError}
            aiMemoryFacts={aiMemoryFacts}
            aiMemoryFactsLoading={aiMemoryFactsLoading}
            aiMemoryFactsError={aiMemoryFactsError}
            onCheckinToggle={handleCheckinToggle}
            onConsentToggle={handleConsentToggle}
            onForgetFact={handleForgetAIMemoryFact}
            onUpdateField={updateFormField}
          />
        )}
      </div>

      {isEditing && (
        <StickyEditBar
          hasFormChanges={hasFormChanges}
          isSavingProfile={isSavingProfile}
          onCancel={handleCancelEdit}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
