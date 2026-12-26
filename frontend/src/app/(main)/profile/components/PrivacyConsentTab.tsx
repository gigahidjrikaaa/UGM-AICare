"use client";

import React from "react";
import { format } from "date-fns";
import { FiCheckCircle, FiGlobe } from "react-icons/fi";

import ConsentSwitch from "@/components/ui/ConsentSwitch";
import type { AIMemoryFact, UserProfileOverviewResponse } from "@/types/profile";

import {
  inputBaseClass,
  textareaBaseClass,
  type ConsentField,
  type ProfileFormState,
} from "../types";

interface PrivacyConsentTabProps {
  profile: UserProfileOverviewResponse;
  form: ProfileFormState;
  isEditing: boolean;
  allowCheckins: boolean;
  isSavingCheckinSetting: boolean;
  checkinSettingError: string | null;
  aiMemoryFacts: AIMemoryFact[];
  aiMemoryFactsLoading: boolean;
  aiMemoryFactsError: string | null;
  onCheckinToggle: (enabled: boolean) => void;
  onConsentToggle: (field: ConsentField, enabled: boolean) => void;
  onForgetFact: (factId: number) => void;
  onUpdateField: (field: keyof ProfileFormState, value: ProfileFormState[keyof ProfileFormState]) => void;
}

export const PrivacyConsentTab = React.memo(function PrivacyConsentTab({
  profile,
  form,
  isEditing,
  allowCheckins,
  isSavingCheckinSetting,
  checkinSettingError,
  aiMemoryFacts,
  aiMemoryFactsLoading,
  aiMemoryFactsError,
  onCheckinToggle,
  onConsentToggle,
  onForgetFact,
  onUpdateField,
}: PrivacyConsentTabProps) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 text-white">
          <FiCheckCircle className="h-5 w-5 text-[#FFCA40]" />
          <h3 className="text-base font-semibold">Consent & privacy</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-white/40">
          Everything here applies immediately, and each change is recorded with a
          timestamp in your consent history.
        </p>
        <div className="mt-4 space-y-4">
          <ConsentSwitch
            label="Email check-ins"
            checked={allowCheckins}
            onChange={onCheckinToggle}
            disabled={isSavingCheckinSetting}
          />
          {checkinSettingError && (
            <p className="text-xs text-red-400">{checkinSettingError}</p>
          )}

          <ConsentSwitch
            label="Allow Aika to remember facts about you"
            description="Facts Aika learns (like your name or preferences) are encrypted, and you can delete each one below."
            checked={form.consent_ai_memory}
            onChange={(enabled) => onConsentToggle("consent_ai_memory", enabled)}
          />

          <ConsentSwitch
            label="Izinkan Aika mengobrol duluan"
            description="Aika bisa mengirim pesan follow-up rencana intervensi kamu (opt-in)."
            checked={form.consent_proactive_chat}
            onChange={(enabled) => onConsentToggle("consent_proactive_chat", enabled)}
          />

          <ConsentSwitch
            label="Share anonymised insights to improve AICare"
            description="Aggregated, de-identified data only — never your identity or journal contents."
            checked={form.consent_data_sharing}
            onChange={(enabled) => onConsentToggle("consent_data_sharing", enabled)}
          />

          <ConsentSwitch
            label="Participate in wellbeing research studies"
            description="Only anonymised data is used, per UGM research ethics rules."
            checked={form.consent_research}
            onChange={(enabled) => onConsentToggle("consent_research", enabled)}
          />

          <ConsentSwitch
            label="Allow AICare to reach your emergency contact when needed"
            description="Used only when your safety is at risk and counselors cannot reach you."
            checked={form.consent_emergency_contact}
            onChange={(enabled) => onConsentToggle("consent_emergency_contact", enabled)}
          />

          <ConsentSwitch
            label="Receive wellbeing updates and programme invitations"
            checked={form.consent_marketing}
            onChange={(enabled) => onConsentToggle("consent_marketing", enabled)}
          />

          <ConsentSwitch
            label="Ikut program peer support"
            description="Wajib aktif sebelum kamu bisa dipasangkan dengan peer supporter atau bergabung ke peer circle."
            checked={form.consent_peer_support}
            onChange={(enabled) => onConsentToggle("consent_peer_support", enabled)}
          />
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
          <p className="text-xs uppercase tracking-wide text-white/50">Remembered facts</p>
          <p className="mt-1 text-xs leading-relaxed text-white/40">
            What Aika currently remembers about you. Deleting a fact applies to future
            conversations immediately.
          </p>
          {aiMemoryFactsLoading ? (
            <p className="mt-3 text-sm text-white/60">Loading…</p>
          ) : aiMemoryFactsError ? (
            <p className="mt-3 text-sm text-red-400">{aiMemoryFactsError}</p>
          ) : !aiMemoryFacts.length ? (
            <p className="mt-3 text-sm text-white/60">No facts saved yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-white/40">
                  <tr>
                    <th className="py-2 pr-4">Fact</th>
                    <th className="py-2 pr-4">Learned</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {aiMemoryFacts.map((fact) => (
                    <tr key={fact.id}>
                      <td className="py-3 pr-4 text-white/80">{fact.fact}</td>
                      <td className="py-3 pr-4 text-white/60">{format(new Date(fact.created_at), "PP")}</td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => onForgetFact(fact.id)}
                          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
                        >
                          Forget
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-2 text-white">
            <FiGlobe className="h-5 w-5 text-[#FFCA40]" />
            <h3 className="text-base font-semibold">Personal preferences</h3>
          </div>
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="privacy-preferred-language" className="block text-xs uppercase tracking-wide text-white/50">
                Preferred language
              </label>
              {isEditing ? (
                <input
                  id="privacy-preferred-language"
                  value={form.preferred_language}
                  onChange={(event) => onUpdateField("preferred_language", event.target.value)}
                  className={inputBaseClass}
                  placeholder="Preferred language"
                />
              ) : (
                <p>{profile.localization.preferred_language ?? "English"}</p>
              )}
            </div>
            <div>
              <label htmlFor="privacy-timezone" className="block text-xs uppercase tracking-wide text-white/50">
                Timezone
              </label>
              {isEditing ? (
                <input
                  id="privacy-timezone"
                  value={form.preferred_timezone}
                  onChange={(event) => onUpdateField("preferred_timezone", event.target.value)}
                  className={inputBaseClass}
                  placeholder="Timezone (e.g. Asia/Jakarta)"
                />
              ) : (
                <p>{profile.localization.preferred_timezone ?? "Asia/Jakarta"}</p>
              )}
            </div>
            <div>
              <label htmlFor="privacy-accessibility-needs" className="block text-xs uppercase tracking-wide text-white/50">
                Accessibility notes
              </label>
              {isEditing ? (
                <textarea
                  id="privacy-accessibility-needs"
                  value={form.accessibility_needs}
                  onChange={(event) => onUpdateField("accessibility_needs", event.target.value)}
                  className={textareaBaseClass}
                  rows={3}
                  placeholder="Tell us what helps you engage comfortably"
                />
              ) : (
                <p>
                  {profile.localization.accessibility_needs ??
                    "Let us know what helps you engage comfortably."}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="privacy-communication-prefs" className="block text-xs uppercase tracking-wide text-white/50">
                Preferred communication
              </label>
              {isEditing ? (
                <textarea
                  id="privacy-communication-prefs"
                  value={form.communication_preferences}
                  onChange={(event) => onUpdateField("communication_preferences", event.target.value)}
                  className={textareaBaseClass}
                  rows={3}
                  placeholder="How should we reach you?"
                />
              ) : (
                <p>{profile.localization.communication_preferences ?? "Email & in-app messages"}</p>
              )}
            </div>
            <div>
              <label htmlFor="privacy-interface-prefs" className="block text-xs uppercase tracking-wide text-white/50">
                Interface preferences
              </label>
              {isEditing ? (
                <textarea
                  id="privacy-interface-prefs"
                  value={form.interface_preferences}
                  onChange={(event) => onUpdateField("interface_preferences", event.target.value)}
                  className={textareaBaseClass}
                  rows={3}
                  placeholder="UI adjustments that work best for you"
                />
              ) : (
                <p>{profile.localization.interface_preferences ?? "Standard experience"}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
