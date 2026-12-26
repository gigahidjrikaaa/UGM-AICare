"use client";

import { useEffect, useMemo, useState } from "react";
import { FiEdit, FiKey, FiRefreshCw, FiSave, FiShield, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";

import { FOCUS_RING } from "@/components/ui/a11y";
import { changeAdminPassword, fetchAdminProfile, updateAdminProfile } from "@/utils/adminApi";
import type { AdminProfileResponse, AdminProfileUpdatePayload } from "@/types/admin/profile";

const INPUT_CLASS =
  "w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/40 disabled:cursor-not-allowed disabled:opacity-60";

const BTN_TRANSITION = "transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]";

const initialProfileForm = {
  email: "",
  name: "",
  firstName: "",
  lastName: "",
  phone: "",
  allowEmailCheckins: true,
};

type ProfileForm = typeof initialProfileForm;
type ProfileTextField = Exclude<keyof ProfileForm, "allowEmailCheckins">;

const PRIMARY_KEY_FIELDS: Array<keyof ProfileForm> = ["email"];

const PROFILE_TEXT_FIELDS: ReadonlyArray<{
  key: ProfileTextField;
  id: string;
  label: string;
  type: "email" | "text" | "tel";
  placeholder: string;
  required?: boolean;
  fullWidth?: boolean;
}> = [
  { key: "email", id: "admin-profile-email", label: "Email address", type: "email", placeholder: "Enter your email address", required: true },
  { key: "name", id: "admin-profile-name", label: "Display name", type: "text", placeholder: "Display name" },
  { key: "firstName", id: "admin-profile-first-name", label: "First name", type: "text", placeholder: "First name" },
  { key: "lastName", id: "admin-profile-last-name", label: "Last name", type: "text", placeholder: "Last name" },
  { key: "phone", id: "admin-profile-phone", label: "Phone number", type: "tel", placeholder: "Phone number", fullWidth: true },
];

const initialPasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

type PasswordField = keyof typeof initialPasswordForm;

const PASSWORD_FIELDS: ReadonlyArray<{
  key: PasswordField;
  id: string;
  label: string;
  minLength?: number;
}> = [
  { key: "currentPassword", id: "admin-current-password", label: "Current password" },
  { key: "newPassword", id: "admin-new-password", label: "New password", minLength: 8 },
  { key: "confirmPassword", id: "admin-confirm-password", label: "Confirm new password", minLength: 8 },
];

function mapResponseToForm(profile: AdminProfileResponse): ProfileForm {
  return {
    email: profile.email ?? "",
    name: profile.name ?? "",
    firstName: profile.first_name ?? "",
    lastName: profile.last_name ?? "",
    phone: profile.phone ?? "",
    allowEmailCheckins: profile.allow_email_checkins ?? true,
  };
}

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<ProfileForm>({ ...initialProfileForm });
  const [originalProfile, setOriginalProfile] = useState<ProfileForm>({ ...initialProfileForm });
  const [isEditing, setIsEditing] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState(initialPasswordForm);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [timestamps, setTimestamps] = useState<{ createdAt?: string | null; updatedAt?: string | null }>({});

  const loadProfile = async () => {
    setLoadError(null);
    setProfileLoading(true);
    try {
      const data = await fetchAdminProfile();
      const mapped = mapResponseToForm(data);
      setProfile(mapped);
      setOriginalProfile(mapped);
      setTimestamps({ createdAt: data.created_at, updatedAt: data.updated_at });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load profile";
      setLoadError(message);
      toast.error(message);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const hasProfileChanges = useMemo(
    () => JSON.stringify(profile) !== JSON.stringify(originalProfile),
    [profile, originalProfile],
  );

  const isFieldDisabled = (field: keyof ProfileForm) => !isEditing || PRIMARY_KEY_FIELDS.includes(field);

  const handleProfileChange = (field: keyof ProfileForm, value: string | boolean) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleCancelEdit = () => {
    setProfile(originalProfile);
    setActionError(null);
    setIsEditing(false);
  };

  const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    if (!hasProfileChanges) {
      toast.success("Profile is already up to date");
      setIsEditing(false);
      return;
    }

    setProfileSaving(true);
    const payload: AdminProfileUpdatePayload = {
      email: profile.email,
      name: profile.name || undefined,
      first_name: profile.firstName || undefined,
      last_name: profile.lastName || undefined,
      phone: profile.phone || undefined,
      allow_email_checkins: profile.allowEmailCheckins,
    };

    try {
      const updated = await updateAdminProfile(payload);
      const mapped = mapResponseToForm(updated);
      setProfile(mapped);
      setOriginalProfile(mapped);
      setTimestamps({ createdAt: updated.created_at, updatedAt: updated.updated_at });
      setIsEditing(false);
      toast.success("Profile updated successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update profile";
      setActionError(message);
      toast.error(message);
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = (field: keyof typeof initialPasswordForm, value: string) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      const message = "New password and confirmation do not match";
      setActionError(message);
      toast.error(message);
      return;
    }

    setPasswordSaving(true);
    try {
      await changeAdminPassword({
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
      });
      toast.success("Password updated successfully");
      setPasswordForm(initialPasswordForm);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update password";
      setActionError(message);
      toast.error(message);
    } finally {
      setPasswordSaving(false);
    }
  };

  if (profileLoading) {
    return (
      <div role="status" className="flex items-center justify-center py-12 text-white/70">
        <div className="flex items-center gap-3">
          <FiRefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
          <span>Loading profile...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 text-white">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-3xl font-semibold">
          <FiShield className="h-6 w-6 text-[#FFCA40]" aria-hidden="true" />
          Admin Profile
        </h1>
        <p className="text-sm text-white/70">
          Manage your administrative account details and security preferences.
        </p>
      </header>

      {(loadError || actionError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100"
        >
          <span>{loadError || actionError}</span>
          {loadError ? (
            <button
              type="button"
              onClick={() => void loadProfile()}
              className={`rounded-lg border border-red-300/40 px-3 py-1 text-xs font-semibold hover:bg-red-500/20 ${FOCUS_RING}`}
            >
              Retry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className={`rounded-lg p-1 text-red-200 hover:bg-red-500/20 ${FOCUS_RING}`}
            >
              <FiX className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-white">Profile details</h2>
          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={profileSaving}
                className={`inline-flex items-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-sm font-semibold text-white ${BTN_TRANSITION} hover:border-white/40 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS_RING}`}
              >
                <FiX className="h-4 w-4" aria-hidden="true" />
                Cancel
              </button>
            )}
            <button
              type={isEditing ? "submit" : "button"}
              form={isEditing ? "admin-profile-form" : undefined}
              onClick={!isEditing ? () => setIsEditing(true) : undefined}
              disabled={profileSaving}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${BTN_TRANSITION} disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS_RING} ${
                isEditing
                  ? "bg-[#FFCA40] text-[#001D58] hover:bg-[#ffd45c]"
                  : "border border-white/20 bg-transparent text-white hover:border-[#FFCA40] hover:text-[#FFCA40]"
              }`}
            >
              {isEditing ? (
                profileSaving ? (
                  <>
                    <FiRefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    <FiSave className="h-4 w-4" aria-hidden="true" />
                    Save
                  </>
                )
              ) : (
                <>
                  <FiEdit className="h-4 w-4" aria-hidden="true" />
                  Edit
                </>
              )}
            </button>
          </div>
        </div>

        <form id="admin-profile-form" className="space-y-6" onSubmit={handleProfileSubmit}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {PROFILE_TEXT_FIELDS.map(({ key, id, label, type, placeholder, required, fullWidth }) => (
              <div key={key} className={`space-y-2 ${fullWidth ? "md:col-span-2" : ""}`}>
                <label htmlFor={id} className="block text-sm font-medium text-white/80">
                  {label}
                </label>
                <input
                  id={id}
                  type={type}
                  required={required}
                  value={profile[key]}
                  onChange={(event) => handleProfileChange(key, event.target.value)}
                  placeholder={placeholder}
                  disabled={isFieldDisabled(key)}
                  className={INPUT_CLASS}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            <div>
              <h3 className="text-sm font-medium text-white">Email check-ins</h3>
              <p className="text-xs text-white/60">
                Receive notifications and wellbeing reminders via email.
              </p>
            </div>
            <label htmlFor="admin-profile-checkins" className="inline-flex cursor-pointer items-center gap-2 text-sm">
              <span className="text-white/70">Enabled</span>
              <input
                id="admin-profile-checkins"
                type="checkbox"
                className="h-4 w-4"
                checked={profile.allowEmailCheckins}
                onChange={(event) => handleProfileChange("allowEmailCheckins", event.target.checked)}
                disabled={isFieldDisabled("allowEmailCheckins")}
              />
            </label>
          </div>

          <div className="border-t border-white/10 pt-4 text-sm text-white/60">
            <p>Created: {timestamps.createdAt ? new Date(timestamps.createdAt).toLocaleString() : "--"}</p>
            <p>Last updated: {timestamps.updatedAt ? new Date(timestamps.updatedAt).toLocaleString() : "--"}</p>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-white">
          <FiKey className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
          Change password
        </h2>
        <form className="space-y-4" onSubmit={handlePasswordSubmit}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PASSWORD_FIELDS.map(({ key, id, label, minLength }) => (
              <div key={key} className={`space-y-2 ${key === "currentPassword" ? "md:col-span-2" : ""}`}>
                <label htmlFor={id} className="block text-sm font-medium text-white/80">
                  {label}
                </label>
                <input
                  id={id}
                  type="password"
                  required
                  minLength={minLength}
                  value={passwordForm[key]}
                  onChange={(event) => handlePasswordChange(key, event.target.value)}
                  placeholder={label}
                  className={INPUT_CLASS}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-white/55">
            <p>Passwords must be at least 8 characters and include upper, lower, and numeric characters.</p>
            <button
              type="submit"
              disabled={passwordSaving}
              className={`inline-flex items-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-sm font-semibold text-white ${BTN_TRANSITION} hover:border-[#FFCA40] hover:text-[#FFCA40] disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS_RING}`}
            >
              {passwordSaving ? (
                <>
                  <FiRefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating...
                </>
              ) : (
                <>
                  <FiKey className="h-4 w-4" aria-hidden="true" />
                  Update password
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
