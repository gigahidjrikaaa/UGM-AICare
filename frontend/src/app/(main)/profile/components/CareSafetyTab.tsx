"use client";

import React from "react";
import { FiPhone, FiShield, FiSliders, FiUsers } from "react-icons/fi";

import type { UserProfileOverviewResponse } from "@/types/profile";

import {
  AICARE_TEAM_NOTES_MAX_LENGTH,
  inputBaseClass,
  textareaBaseClass,
  type ProfileFormState,
} from "../types";

interface CareSafetyTabProps {
  profile: UserProfileOverviewResponse;
  form: ProfileFormState;
  isEditing: boolean;
  onUpdateField: (field: keyof ProfileFormState, value: ProfileFormState[keyof ProfileFormState]) => void;
}

export const CareSafetyTab = React.memo(function CareSafetyTab({
  profile,
  form,
  isEditing,
  onUpdateField,
}: CareSafetyTabProps) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      {/* Contact information */}
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 text-white">
          <FiPhone className="h-5 w-5 text-[#FFCA40]" />
          <h3 className="text-base font-semibold">Contact information</h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-white/50">Primary email</p>
            <p>{profile.contact.primary_email ?? "Not provided"}</p>
          </div>
          <div className="space-y-1">
            <label htmlFor="care-phone" className="block text-xs uppercase tracking-wide text-white/50">
              Primary phone
            </label>
            {isEditing ? (
              <input
                id="care-phone"
                value={form.phone}
                onChange={(event) => onUpdateField("phone", event.target.value)}
                className={inputBaseClass}
                placeholder="Primary phone"
              />
            ) : (
              <p>{profile.contact.phone ?? "Not provided"}</p>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor="care-alt-phone" className="block text-xs uppercase tracking-wide text-white/50">
              Alternate phone
            </label>
            {isEditing ? (
              <input
                id="care-alt-phone"
                value={form.alternate_phone}
                onChange={(event) => onUpdateField("alternate_phone", event.target.value)}
                className={inputBaseClass}
                placeholder="Alternate phone"
              />
            ) : (
              <p>{profile.contact.alternate_phone ?? "Not provided"}</p>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-white/50">Wallet address</p>
            <p>
              {profile.header.wallet_address
                ? `${profile.header.wallet_address.slice(0, 6)}...${profile.header.wallet_address.slice(-4)}`
                : "Not linked"}
            </p>
          </div>
          <div className="space-y-3 md:col-span-2">
            <p className="text-xs uppercase tracking-wide text-white/50">Emergency contact</p>
            <p className="text-xs leading-relaxed text-white/40">
              Reached only with your permission (Privacy & consent tab) and when your
              safety requires it.
            </p>
            {isEditing ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="emergency-contact-name" className="block text-xs uppercase tracking-wide text-white/50">
                    Name
                  </label>
                  <input
                    id="emergency-contact-name"
                    value={form.emergency_contact_name}
                    onChange={(event) => onUpdateField("emergency_contact_name", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Contact name"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="emergency-contact-relationship" className="block text-xs uppercase tracking-wide text-white/50">
                    Relationship
                  </label>
                  <input
                    id="emergency-contact-relationship"
                    value={form.emergency_contact_relationship}
                    onChange={(event) => onUpdateField("emergency_contact_relationship", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Relationship"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="emergency-contact-phone" className="block text-xs uppercase tracking-wide text-white/50">
                    Phone
                  </label>
                  <input
                    id="emergency-contact-phone"
                    value={form.emergency_contact_phone}
                    onChange={(event) => onUpdateField("emergency_contact_phone", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Phone number"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="emergency-contact-email" className="block text-xs uppercase tracking-wide text-white/50">
                    Email
                  </label>
                  <input
                    id="emergency-contact-email"
                    type="email"
                    value={form.emergency_contact_email}
                    onChange={(event) => onUpdateField("emergency_contact_email", event.target.value)}
                    className={inputBaseClass}
                    placeholder="Email address"
                  />
                </div>
              </div>
            ) : profile.contact.emergency_contact ? (
              <ul className="space-y-1 text-sm">
                <li>{profile.contact.emergency_contact.name}</li>
                <li className="text-white/60">{profile.contact.emergency_contact.relationship}</li>
                {profile.contact.emergency_contact.phone && (
                  <li>{profile.contact.emergency_contact.phone}</li>
                )}
                {profile.contact.emergency_contact.email && (
                  <li>{profile.contact.emergency_contact.email}</li>
                )}
              </ul>
            ) : (
              <p>No emergency contact on file.</p>
            )}
          </div>
        </div>
      </div>

      {/* Care-team wellbeing notes — READ-ONLY for students */}
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 text-white">
          <FiShield className="h-5 w-5 text-[#FFCA40]" />
          <h3 className="text-base font-semibold">Care team notes on your wellbeing</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-white/40">
          Maintained by your counselors and the AICare care team. If something here looks
          wrong, contact your counselor rather than trying to change it.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-white/50">Risk level</p>
            <p>{profile.safety.risk_level ?? "Not assessed"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-white/50">Focus areas</p>
            <p>{profile.safety.primary_concerns ?? "Not yet recorded"}</p>
          </div>
          <div className="md:col-span-2 space-y-2">
            <p className="text-xs uppercase tracking-wide text-white/50">Clinical summary</p>
            <p>
              {profile.safety.clinical_summary ??
                "Your care team's summary will appear here once available."}
            </p>
          </div>
          <div className="md:col-span-2 space-y-2">
            <label htmlFor="care-safety-plan-notes" className="block text-xs uppercase tracking-wide text-white/50">
              My safety plan
            </label>
            <p className="text-xs leading-relaxed text-white/40">
              Yours to write and keep — steps you plan to take when things feel heavy.
              Sharing it with your counselor makes it more useful.
            </p>
            {isEditing ? (
              <textarea
                id="care-safety-plan-notes"
                value={form.safety_plan_notes}
                onChange={(event) => onUpdateField("safety_plan_notes", event.target.value)}
                className={textareaBaseClass}
                rows={4}
                placeholder="Example: call my sister, use the box-breathing activity, keep a regular sleep time, book a counseling session if it lasts more than a week."
              />
            ) : (
              <p>
                {profile.safety.safety_plan_notes ??
                  "No safety plan written yet. Use Edit profile to add one."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Therapy overview */}
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 text-white">
          <FiUsers className="h-5 w-5 text-[#FFCA40]" />
          <h3 className="text-base font-semibold">Therapy overview</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-white/40">
          Record any therapist or counseling you see outside AICare so our team can
          coordinate support.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="care-therapist-name" className="block text-xs uppercase tracking-wide text-white/50">
              Therapist
            </label>
            {isEditing ? (
              <input
                id="care-therapist-name"
                value={form.current_therapist_name}
                onChange={(event) => onUpdateField("current_therapist_name", event.target.value)}
                className={inputBaseClass}
                placeholder="Therapist name"
              />
            ) : (
              <p>{profile.therapy.current_therapist_name ?? "Not assigned"}</p>
            )}
          </div>
          <div>
            <label htmlFor="care-therapist-contact" className="block text-xs uppercase tracking-wide text-white/50">
              Therapist contact
            </label>
            {isEditing ? (
              <input
                id="care-therapist-contact"
                value={form.current_therapist_contact}
                onChange={(event) => onUpdateField("current_therapist_contact", event.target.value)}
                className={inputBaseClass}
                placeholder="Contact details"
              />
            ) : (
              <p>{profile.therapy.current_therapist_contact ?? "Not available"}</p>
            )}
          </div>
          <div>
            <label htmlFor="care-therapy-modality" className="block text-xs uppercase tracking-wide text-white/50">
              Therapy modality
            </label>
            {isEditing ? (
              <input
                id="care-therapy-modality"
                value={form.therapy_modality}
                onChange={(event) => onUpdateField("therapy_modality", event.target.value)}
                className={inputBaseClass}
                placeholder="e.g. CBT"
              />
            ) : (
              <p>{profile.therapy.therapy_modality ?? "Pending"}</p>
            )}
          </div>
          <div>
            <label htmlFor="care-therapy-frequency" className="block text-xs uppercase tracking-wide text-white/50">
              Session cadence
            </label>
            {isEditing ? (
              <input
                id="care-therapy-frequency"
                value={form.therapy_frequency}
                onChange={(event) => onUpdateField("therapy_frequency", event.target.value)}
                className={inputBaseClass}
                placeholder="e.g. Weekly"
              />
            ) : (
              <p>{profile.therapy.therapy_frequency ?? "Not set"}</p>
            )}
          </div>
          <div className="md:col-span-2 space-y-2">
            <label htmlFor="care-therapy-notes" className="block text-xs uppercase tracking-wide text-white/50">
              Notes
            </label>
            {isEditing ? (
              <textarea
                id="care-therapy-notes"
                value={form.therapy_notes}
                onChange={(event) => onUpdateField("therapy_notes", event.target.value)}
                className={textareaBaseClass}
                rows={4}
                placeholder="Additional therapy notes"
              />
            ) : (
              <p>{profile.therapy.therapy_notes ?? "No therapy notes yet."}</p>
            )}
          </div>
        </div>
      </div>

      {/* Team notes */}
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-white/80 shadow-2xl backdrop-blur">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <FiSliders className="h-5 w-5 text-[#FFCA40]" />
          Notes for the AICare team
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-white/40">
          Share context that helps support staff prepare for your next interaction:
          current stressors, preferred support style, scheduling constraints.
        </p>
        {isEditing ? (
          <div className="mt-4 space-y-2">
            <label htmlFor="care-aicare-team-notes" className="block text-xs uppercase tracking-wide text-white/50">
              Team notes
            </label>
            <textarea
              id="care-aicare-team-notes"
              value={form.aicare_team_notes}
              onChange={(event) => onUpdateField("aicare_team_notes", event.target.value)}
              className={textareaBaseClass}
              rows={5}
              maxLength={AICARE_TEAM_NOTES_MAX_LENGTH}
              placeholder="Example: I feel overwhelmed near exam weeks, prefer short check-ins by chat, and need reminders two days before appointments."
            />
            <div className="flex items-center justify-between text-xs text-white/50">
              <span>Keep this practical and specific for your next support session.</span>
              <span>
                {form.aicare_team_notes.length}/{AICARE_TEAM_NOTES_MAX_LENGTH}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-3 leading-relaxed text-white/80">
            {profile.aicare_team_notes ??
              "No notes added yet. Use Edit profile to share context with the AICare team."}
          </p>
        )}
      </section>
    </div>
  );
});
