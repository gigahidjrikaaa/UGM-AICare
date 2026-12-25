import type { TimelineEntry, UserProfileOverviewResponse, UserProfileOverviewUpdate } from "@/types/profile";

export type ProfileTab = "activity" | "care" | "privacy";

export const PROFILE_TABS: Array<{ value: ProfileTab; label: string }> = [
  { value: "activity", label: "Activity" },
  { value: "care", label: "Care & safety" },
  { value: "privacy", label: "Privacy & consent" },
];

export type ConsentField =
  | "consent_ai_memory"
  | "consent_proactive_chat"
  | "consent_data_sharing"
  | "consent_research"
  | "consent_peer_support"
  | "consent_emergency_contact"
  | "consent_marketing";

export type TimelineFilter = "all" | "journal" | "conversation" | "appointment" | "badge";

export type ProfileFormState = {
  preferred_name: string;
  pronouns: string;
  profile_photo_url: string;
  city: string;
  university: string;
  major: string;
  year_of_study: string;
  phone: string;
  alternate_phone: string;
  emergency_contact_name: string;
  emergency_contact_relationship: string;
  emergency_contact_phone: string;
  emergency_contact_email: string;
  safety_plan_notes: string;
  current_therapist_name: string;
  current_therapist_contact: string;
  therapy_modality: string;
  therapy_frequency: string;
  therapy_notes: string;
  aicare_team_notes: string;
  preferred_language: string;
  preferred_timezone: string;
  accessibility_needs: string;
  communication_preferences: string;
  interface_preferences: string;
  consent_data_sharing: boolean;
  consent_research: boolean;
  consent_emergency_contact: boolean;
  consent_marketing: boolean;
  consent_ai_memory: boolean;
  consent_proactive_chat: boolean;
  consent_peer_support: boolean;
};

export const TIMELINE_FILTER_OPTIONS: Array<{ value: TimelineFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "journal", label: "Journal" },
  { value: "conversation", label: "Conversations" },
  { value: "appointment", label: "Appointments" },
  { value: "badge", label: "Badges" },
];

export const inputBaseClass =
  "w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/40";

export const textareaBaseClass =
  "w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/40";

export const TIMELINE_PREVIEW_COUNT = 5;
export const AICARE_TEAM_NOTES_MAX_LENGTH = 600;

export type HeaderMetric = {
  label: string;
  value: string;
  kind: "joy" | "harmony" | "current_streak" | "longest_streak";
};

export type TimelineProps = {
  entries: TimelineEntry[];
  isExpanded: boolean;
  onToggle: () => void;
  initialCount?: number;
  emptyMessage?: string;
};

export function mapProfileToForm(profile: UserProfileOverviewResponse): ProfileFormState {
  return {
    preferred_name: profile.header.preferred_name ?? "",
    pronouns: profile.header.pronouns ?? "",
    profile_photo_url: profile.header.profile_photo_url ?? "",
    city: profile.header.city ?? "",
    university: profile.header.university ?? "",
    major: profile.header.major ?? "",
    year_of_study: profile.header.year_of_study ?? "",
    phone: profile.contact.phone ?? "",
    alternate_phone: profile.contact.alternate_phone ?? "",
    emergency_contact_name: profile.contact.emergency_contact?.name ?? "",
    emergency_contact_relationship: profile.contact.emergency_contact?.relationship ?? "",
    emergency_contact_phone: profile.contact.emergency_contact?.phone ?? "",
    emergency_contact_email: profile.contact.emergency_contact?.email ?? "",
    safety_plan_notes: profile.safety.safety_plan_notes ?? "",
    current_therapist_name: profile.therapy.current_therapist_name ?? "",
    current_therapist_contact: profile.therapy.current_therapist_contact ?? "",
    therapy_modality: profile.therapy.therapy_modality ?? "",
    therapy_frequency: profile.therapy.therapy_frequency ?? "",
    therapy_notes: profile.therapy.therapy_notes ?? "",
    aicare_team_notes: profile.aicare_team_notes ?? "",
    preferred_language: profile.localization.preferred_language ?? "",
    preferred_timezone: profile.localization.preferred_timezone ?? "",
    accessibility_needs: profile.localization.accessibility_needs ?? "",
    communication_preferences: profile.localization.communication_preferences ?? "",
    interface_preferences: profile.localization.interface_preferences ?? "",
    consent_data_sharing: profile.consent.consent_data_sharing,
    consent_research: profile.consent.consent_research,
    consent_emergency_contact: profile.consent.consent_emergency_contact,
    consent_marketing: profile.consent.consent_marketing,
    consent_ai_memory: profile.consent.consent_ai_memory,
    consent_proactive_chat: profile.consent.consent_proactive_chat,
    consent_peer_support: profile.consent.consent_peer_support,
  };
}

export const toNullableString = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
};

export const buildUpdatePayload = (state: ProfileFormState): UserProfileOverviewUpdate => ({
  preferred_name: toNullableString(state.preferred_name),
  pronouns: toNullableString(state.pronouns),
  profile_photo_url: toNullableString(state.profile_photo_url),
  phone: toNullableString(state.phone),
  alternate_phone: toNullableString(state.alternate_phone),
  emergency_contact_name: toNullableString(state.emergency_contact_name),
  emergency_contact_relationship: toNullableString(state.emergency_contact_relationship),
  emergency_contact_phone: toNullableString(state.emergency_contact_phone),
  emergency_contact_email: toNullableString(state.emergency_contact_email),
  safety_plan_notes: toNullableString(state.safety_plan_notes),
  current_therapist_name: toNullableString(state.current_therapist_name),
  current_therapist_contact: toNullableString(state.current_therapist_contact),
  therapy_modality: toNullableString(state.therapy_modality),
  therapy_frequency: toNullableString(state.therapy_frequency),
  therapy_notes: toNullableString(state.therapy_notes),
  aicare_team_notes: toNullableString(state.aicare_team_notes),
  preferred_language: toNullableString(state.preferred_language),
  preferred_timezone: toNullableString(state.preferred_timezone),
  accessibility_needs: toNullableString(state.accessibility_needs),
  communication_preferences: toNullableString(state.communication_preferences),
  interface_preferences: toNullableString(state.interface_preferences),
  city: toNullableString(state.city),
  university: toNullableString(state.university),
  major: toNullableString(state.major),
  year_of_study: toNullableString(state.year_of_study),
  consent_data_sharing: state.consent_data_sharing,
  consent_research: state.consent_research,
  consent_emergency_contact: state.consent_emergency_contact,
  consent_marketing: state.consent_marketing,
  consent_ai_memory: state.consent_ai_memory,
  consent_proactive_chat: state.consent_proactive_chat,
  consent_peer_support: state.consent_peer_support,
});
