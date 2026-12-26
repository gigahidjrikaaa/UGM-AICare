'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiAlertTriangle, FiEdit, FiSave, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { apiCall } from '@/utils/adminApi';
import CredentialsSection from './components/CredentialsSection';
import ProfessionalInfoCard from './components/ProfessionalInfoCard';
import ProfileSummaryCard from './components/ProfileSummaryCard';
import WeeklyAvailabilityCard from './components/WeeklyAvailabilityCard';
import type {
  CaseStats,
  CertificationEntry,
  CounselorProfile,
  EducationEntry,
  ScheduleSlot,
} from './types';
import { buildScheduleFromSlots, buildSlotsFromSchedule, WEEK_DAYS } from './utils';

export default function CounselorProfilePage() {
  const [profile, setProfile] = useState<CounselorProfile | null>(null);
  const [stats, setStats] = useState<CaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);

  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [bio, setBio] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [education, setEducation] = useState<EducationEntry[]>([]);
  const [certifications, setCertifications] = useState<CertificationEntry[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<Record<string, boolean>>({});

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiCall<CounselorProfile>('/api/v1/counselor/profile');
      if (!data) throw new Error('No profile data returned');
      setProfile(data);
      setAvailabilitySlots(buildSlotsFromSchedule(data.availability_schedule));
      setError(null);
    } catch (err) {
      console.error('Failed to load profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const data = await apiCall<CaseStats>('/api/v1/counselor/cases/stats');
      setStats(data ?? null);
    } catch {
      setStats(null);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    void loadStats();
  }, [loadProfile, loadStats]);

  const startEditing = useCallback(() => {
    if (!profile) return;
    setName(profile.name);
    setSpecialization(profile.specialization ?? '');
    setImageUrl(profile.image_url ?? '');
    setYearsOfExperience(profile.years_of_experience?.toString() ?? '');
    setConsultationFee(profile.consultation_fee?.toString() ?? '');
    setBio(profile.bio ?? '');
    setLanguagesText((profile.languages ?? []).join(', '));
    setEducation((profile.education ?? []).map((entry) => ({ ...entry })));
    setCertifications((profile.certifications ?? []).map((entry) => ({ ...entry })));
    setIsEditing(true);
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    const languages = languagesText
      .split(',')
      .map((lang) => lang.trim())
      .filter(Boolean);

    const trimmedImageUrl = imageUrl.trim();
    if (trimmedImageUrl) {
      try {
        if (new URL(trimmedImageUrl).protocol !== 'https:') {
          throw new Error('not https');
        }
      } catch {
        toast.error('Photo URL must be a valid https:// link');
        return;
      }
    }

    const parsedYears = yearsOfExperience.trim() ? Number(yearsOfExperience) : null;
    if (parsedYears != null && (!Number.isFinite(parsedYears) || parsedYears < 0 || parsedYears > 70)) {
      toast.error('Years of experience must be between 0 and 70');
      return;
    }

    const parsedFee = consultationFee.trim() ? Number(consultationFee) : null;
    if (parsedFee != null && (!Number.isFinite(parsedFee) || parsedFee < 0)) {
      toast.error('Consultation fee must be a positive number');
      return;
    }

    try {
      setIsSaving(true);
      const updated = await apiCall<CounselorProfile>('/api/v1/counselor/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          specialization: specialization.trim() || null,
          image_url: trimmedImageUrl || null,
          bio: bio.trim() || null,
          years_of_experience: parsedYears,
          consultation_fee: parsedFee,
          languages,
          education,
          certifications,
          availability_schedule: buildScheduleFromSlots(availabilitySlots),
        }),
      });
      if (updated) {
        setProfile(updated);
      } else {
        await loadProfile();
      }
      setIsEditing(false);
      toast.success('Profile updated');
    } catch (err) {
      console.error('Failed to save profile:', err);
      toast.error('Failed to save profile changes');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAvailability = useCallback(async () => {
    if (!profile) return;
    const next = !profile.is_available;
    try {
      setIsTogglingAvailability(true);
      const updated = await apiCall<CounselorProfile>('/api/v1/counselor/profile/availability', {
        method: 'PATCH',
        body: JSON.stringify({ is_available: next }),
      });
      if (updated) {
        setProfile(updated);
      } else {
        await loadProfile();
      }
      toast.success(next ? 'You are now available' : 'You are now unavailable');
    } catch (err) {
      console.error('Failed to toggle availability:', err);
      toast.error('Failed to update availability');
    } finally {
      setIsTogglingAvailability(false);
    }
  }, [loadProfile, profile]);

  const scheduleByDay = useMemo(() => {
    const grouped = new Map<string, ScheduleSlot[]>();
    for (const slot of profile?.availability_schedule ?? []) {
      const slots = grouped.get(slot.day) ?? [];
      slots.push(slot);
      grouped.set(slot.day, slots);
    }
    const known = WEEK_DAYS.filter((day) => grouped.has(day));
    const extras = [...grouped.keys()].filter((day) => !WEEK_DAYS.includes(day));
    return [...known, ...extras].map((day) => ({ day, slots: grouped.get(day) ?? [] }));
  }, [profile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFCA40] mb-4"></div>
          <p className="text-white/70">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-red-400 mb-4">
            <FiAlertTriangle className="w-12 h-12 mx-auto" />
          </div>
          <p className="text-red-300 font-semibold mb-2">Failed to load profile</p>
          <p className="text-red-300/70 text-sm mb-4">{error}</p>
          <button
            onClick={() => void loadProfile()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-sm text-red-300 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">My Profile</h1>
          <p className="text-white/60">Manage your professional information</p>
        </div>
        <div className="flex items-center gap-3">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-sm text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-2"
              >
                <FiX className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={() => void handleSave()}
                disabled={isSaving}
                className="px-4 py-2 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded-lg text-sm font-medium text-[#FFCA40] transition-[color,background-color,border-color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-2 disabled:opacity-50"
              >
                <FiSave className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button
              onClick={startEditing}
              className="px-4 py-2 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded-lg text-sm font-medium text-[#FFCA40] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-2"
            >
              <FiEdit className="w-4 h-4" />
              Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ProfileSummaryCard
          profile={profile}
          stats={stats}
          isEditing={isEditing}
          previewImageUrl={imageUrl}
          isTogglingAvailability={isTogglingAvailability}
          onToggleAvailability={() => void toggleAvailability()}
        />

        <div className="lg:col-span-2 space-y-6">
          <ProfessionalInfoCard
            profile={profile}
            isEditing={isEditing}
            name={name}
            onNameChange={setName}
            specialization={specialization}
            onSpecializationChange={setSpecialization}
            languagesText={languagesText}
            onLanguagesTextChange={setLanguagesText}
            yearsOfExperience={yearsOfExperience}
            onYearsOfExperienceChange={setYearsOfExperience}
            consultationFee={consultationFee}
            onConsultationFeeChange={setConsultationFee}
            imageUrl={imageUrl}
            onImageUrlChange={setImageUrl}
            bio={bio}
            onBioChange={setBio}
          />

          <CredentialsSection
            isEditing={isEditing}
            education={isEditing ? education : (profile.education ?? [])}
            onEducationChange={setEducation}
            certifications={isEditing ? certifications : (profile.certifications ?? [])}
            onCertificationsChange={setCertifications}
          />

          <WeeklyAvailabilityCard
            isEditing={isEditing}
            availabilitySlots={availabilitySlots}
            onAvailabilitySlotsChange={setAvailabilitySlots}
            scheduleByDay={scheduleByDay}
          />
        </div>
      </div>
    </div>
  );
}
