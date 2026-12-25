"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

import { useWellnessState } from "@/hooks/useQuests";
import { sanitizeProfilePhotoInput } from "@/lib/imageUrl";
import apiClient, {
  deleteUserAIMemoryFact,
  fetchUserAIMemoryFacts,
  fetchUserProfileOverview,
  updateUserProfileOverview,
} from "@/services/api";
import type { AIMemoryFact, UserProfileOverviewResponse } from "@/types/profile";

import {
  buildUpdatePayload,
  mapProfileToForm,
  type ConsentField,
  type HeaderMetric,
  type ProfileFormState,
  type ProfileTab,
  type TimelineFilter,
} from "../types";

export function useProfileOverview() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { data: wellness } = useWellnessState();

  const [profile, setProfile] = useState<UserProfileOverviewResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [allowCheckinsOverride, setAllowCheckinsOverride] = useState<boolean | null>(null);
  const [isSavingCheckinSetting, setIsSavingCheckinSetting] = useState(false);
  const [checkinSettingError, setCheckinSettingError] = useState<string | null>(null);

  const [showQr, setShowQr] = useState(false);
  const [timelineFilter, setTimelineFilterState] = useState<TimelineFilter>("all");
  const [activeTab, setActiveTab] = useState<ProfileTab>("activity");

  const [isEditing, setIsEditing] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [showAllTimelineEntries, setShowAllTimelineEntries] = useState(false);

  const [aiMemoryFacts, setAiMemoryFacts] = useState<AIMemoryFact[]>([]);
  const [aiMemoryFactsLoading, setAiMemoryFactsLoading] = useState(false);
  const [aiMemoryFactsError, setAiMemoryFactsError] = useState<string | null>(null);

  const allowCheckins =
    allowCheckinsOverride ??
    profile?.consent.allow_email_checkins ??
    (session?.user as { allow_email_checkins?: boolean })?.allow_email_checkins ??
    true;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/signin?callbackUrl=/profile");
    }
  }, [router, status]);

  const loadProfileData = useCallback(async () => {
    try {
      try {
        await apiClient.post("/profile/refresh-stats");
      } catch (error) {
        console.warn("Failed to refresh user stats (non-critical)", error);
      }

      const data = await fetchUserProfileOverview();
      setProfile(data);
      setAllowCheckinsOverride(data.consent.allow_email_checkins);
      setForm(mapProfileToForm(data));
      setShowAllTimelineEntries(false);

      setAiMemoryFactsLoading(true);
      setAiMemoryFactsError(null);
      try {
        const facts = await fetchUserAIMemoryFacts();
        setAiMemoryFacts(facts);
      } catch (error) {
        console.warn("Failed to load AI memory facts (non-critical)", error);
        setAiMemoryFactsError("We could not load your AI memory facts right now.");
      } finally {
        setAiMemoryFactsLoading(false);
      }
    } catch (error) {
      console.error("Failed to load profile overview", error);
      setProfileError(
        "We could not load your profile information. Please try again shortly.",
      );
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    await loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    if (status === "authenticated") {
      void loadProfileData();
    }
  }, [loadProfileData, status]);

  const setTimelineFilter = useCallback((filter: TimelineFilter) => {
    setTimelineFilterState(filter);
    setShowAllTimelineEntries(false);
  }, []);

  const handleCheckinToggle = useCallback(
    async (enabled: boolean) => {
      const previous = allowCheckins;
      setAllowCheckinsOverride(enabled);
      setIsSavingCheckinSetting(true);
      setCheckinSettingError(null);

      try {
        await apiClient.put("/profile/settings/checkins", { allow_email_checkins: enabled });
        toast.success(enabled ? "Email check-ins enabled" : "Email check-ins disabled");
      } catch (error) {
        console.error("Failed to update check-in preference", error);
        setCheckinSettingError("Could not update your preference. Please try again.");
        setAllowCheckinsOverride(previous);
      } finally {
        setIsSavingCheckinSetting(false);
      }
    },
    [allowCheckins],
  );

  const handleConsentToggle = useCallback(
    async (field: ConsentField, enabled: boolean) => {
      if (!profile || !form) {
        return;
      }

      const previous = form[field];
      setForm((prev) => (prev ? { ...prev, [field]: enabled } : prev));
      try {
        const updated = await updateUserProfileOverview({ [field]: enabled });
        setProfile(updated);
        setForm((prev) => (prev ? { ...prev, [field]: enabled } : prev));
        toast.success(enabled ? "Preference saved" : "Preference updated");
      } catch (error) {
        console.error(`Failed to update ${field}`, error);
        toast.error("Could not save that change. Please try again.");
        setForm((prev) => (prev ? { ...prev, [field]: previous } : prev));
      }
    },
    [form, profile],
  );

  const handleForgetAIMemoryFact = useCallback(async (factId: number) => {
    try {
      await deleteUserAIMemoryFact(factId);
      setAiMemoryFacts((prev) => prev.filter((f) => f.id !== factId));
      toast.success("Forgot memory fact");
    } catch (error) {
      console.error("Failed to forget AI memory fact", error);
      toast.error("Failed to forget memory fact");
    }
  }, []);

  const handleCopyCheckInCode = useCallback(async () => {
    if (!profile?.header.check_in_code) {
      return;
    }
    try {
      await navigator.clipboard.writeText(profile.header.check_in_code);
      toast.success("Check-in code copied to clipboard");
    } catch (error) {
      console.error("Failed to copy check-in code", error);
      toast.error("Unable to copy check-in code");
    }
  }, [profile]);

  const updateFormField = useCallback(
    (field: keyof ProfileFormState, value: ProfileFormState[keyof ProfileFormState]) => {
      setForm((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          [field]: value,
        } as ProfileFormState;
      });
    },
    [],
  );

  const handleTimelineToggle = useCallback(() => {
    setShowAllTimelineEntries((prev) => !prev);
  }, []);

  const handleEnterEditMode = useCallback(() => {
    if (!profile) {
      return;
    }
    setForm(mapProfileToForm(profile));
    setIsEditing(true);
    setActiveTab("care");
  }, [profile]);

  const handleCancelEdit = useCallback(() => {
    if (profile) {
      setForm(mapProfileToForm(profile));
    }
    setIsEditing(false);
  }, [profile]);

  const handleSaveProfile = useCallback(async () => {
    if (!profile || !form) {
      return;
    }

    if (form.profile_photo_url.trim()) {
      const sanitizedPhotoUrl = sanitizeProfilePhotoInput(form.profile_photo_url);
      if (!sanitizedPhotoUrl) {
        toast.error("Please provide a valid http(s) profile photo URL.");
        return;
      }
      if (sanitizedPhotoUrl !== form.profile_photo_url.trim()) {
        setForm((prev) => (prev ? { ...prev, profile_photo_url: sanitizedPhotoUrl } : prev));
      }
    }

    setIsSavingProfile(true);
    try {
      const normalizedForm = {
        ...form,
        profile_photo_url: sanitizeProfilePhotoInput(form.profile_photo_url) ?? "",
      };
      const payload = buildUpdatePayload(normalizedForm);
      const updated = await updateUserProfileOverview(payload);
      setProfile(updated);
      setForm(mapProfileToForm(updated));
      setIsEditing(false);
      toast.success("Profile updated");
    } catch (error) {
      console.error("Failed to update profile", error);
      toast.error("Could not save your profile. Please try again.");
    } finally {
      setIsSavingProfile(false);
    }
  }, [form, profile]);

  const hasFormChanges = useMemo(() => {
    if (!profile || !form) {
      return false;
    }
    return JSON.stringify(form) !== JSON.stringify(mapProfileToForm(profile));
  }, [form, profile]);

  useEffect(() => {
    if (!isEditing || !hasFormChanges) {
      return;
    }
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isEditing, hasFormChanges]);

  const filteredTimeline = useMemo(() => {
    const entries = profile?.timeline ?? [];
    return timelineFilter === "all"
      ? entries
      : entries.filter((entry) => entry.kind === timelineFilter);
  }, [profile, timelineFilter]);

  const headerImageSrc = useMemo(() => {
    if (!profile) {
      return "/default-avatar.png";
    }
    if (isEditing && form) {
      return form.profile_photo_url.trim() || profile.header.avatar_url || "/default-avatar.png";
    }
    return profile.header.avatar_url || "/default-avatar.png";
  }, [form, isEditing, profile]);

  const academicSummary = useMemo(() => {
    if (!profile) {
      return "Your year and study program will appear here.";
    }
    const source = isEditing && form ? form : null;
    const year = (source ? source.year_of_study : profile.header.year_of_study)?.trim();
    const major = (source ? source.major : profile.header.major)?.trim();
    const parts: string[] = [];
    if (year) {
      parts.push(`Class of ${year}`);
    }
    if (major) {
      parts.push(major);
    }
    return parts.length ? parts.join(" \u2022 ") : "Your year and study program will appear here.";
  }, [form, isEditing, profile]);

  const headerMetrics = useMemo<HeaderMetric[]>(() => {
    if (!profile) return [];

    return [
      {
        label: "JOY",
        value: wellness ? `${wellness.joy_balance}` : "—",
        kind: "joy",
      },
      {
        label: "Harmony",
        value: wellness ? `${wellness.harmony_score}` : "—",
        kind: "harmony",
      },
      {
        label: "Current Streak",
        value: `${profile.header.current_streak} days`,
        kind: "current_streak",
      },
      {
        label: "Longest Streak",
        value: `${profile.header.longest_streak} days`,
        kind: "longest_streak",
      },
    ];
  }, [profile, wellness]);

  return {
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
  };
}
