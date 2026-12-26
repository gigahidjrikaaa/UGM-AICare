'use client';

import { FiBriefcase, FiMail, FiUser } from 'react-icons/fi';
import { formatFee, inputClass } from '../utils';
import type { CounselorProfile } from '../types';

interface ProfessionalInfoCardProps {
  profile: CounselorProfile;
  isEditing: boolean;
  name: string;
  onNameChange: (value: string) => void;
  specialization: string;
  onSpecializationChange: (value: string) => void;
  languagesText: string;
  onLanguagesTextChange: (value: string) => void;
  yearsOfExperience: string;
  onYearsOfExperienceChange: (value: string) => void;
  consultationFee: string;
  onConsultationFeeChange: (value: string) => void;
  imageUrl: string;
  onImageUrlChange: (value: string) => void;
  bio: string;
  onBioChange: (value: string) => void;
}

export default function ProfessionalInfoCard({
  profile,
  isEditing,
  name,
  onNameChange,
  specialization,
  onSpecializationChange,
  languagesText,
  onLanguagesTextChange,
  yearsOfExperience,
  onYearsOfExperienceChange,
  consultationFee,
  onConsultationFeeChange,
  imageUrl,
  onImageUrlChange,
  bio,
  onBioChange,
}: ProfessionalInfoCardProps) {
  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <FiBriefcase className="w-5 h-5 text-[#FFCA40]" />
        Professional Information
      </h3>
      <div className="space-y-4">
        <div>
          <label htmlFor="counselor-profile-name" className="text-xs text-white/60 block mb-1">
            Full Name
          </label>
          {isEditing ? (
            <input
              id="counselor-profile-name"
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className={inputClass}
            />
          ) : (
            <div className="flex items-center gap-2">
              <FiUser className="w-4 h-4 text-white/40" aria-hidden="true" />
              <span className="text-sm text-white">{profile.name}</span>
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-white/60 block mb-1">Email (account)</p>
          <div className="flex items-center gap-2">
            <FiMail className="w-4 h-4 text-white/40" aria-hidden="true" />
            <span className="text-sm text-white">{profile.user?.email ?? '—'}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="counselor-profile-specialization" className="text-xs text-white/60 block mb-1">
              Specialization
            </label>
            {isEditing ? (
              <input
                id="counselor-profile-specialization"
                type="text"
                value={specialization}
                onChange={(e) => onSpecializationChange(e.target.value)}
                placeholder="e.g. Clinical Psychology"
                className={inputClass}
              />
            ) : (
              <span className="text-sm text-white">{profile.specialization || 'Not set'}</span>
            )}
          </div>
          <div>
            <label htmlFor="counselor-profile-languages" className="text-xs text-white/60 block mb-1">
              Languages (comma-separated)
            </label>
            {isEditing ? (
              <input
                id="counselor-profile-languages"
                type="text"
                value={languagesText}
                onChange={(e) => onLanguagesTextChange(e.target.value)}
                placeholder="e.g. Indonesian, English"
                className={inputClass}
              />
            ) : (
              <span className="text-sm text-white">
                {(profile.languages ?? []).length > 0 ? profile.languages!.join(', ') : 'Not set'}
              </span>
            )}
          </div>
          <div>
            <label htmlFor="counselor-profile-experience" className="text-xs text-white/60 block mb-1">
              Years of Experience
            </label>
            {isEditing ? (
              <input
                id="counselor-profile-experience"
                type="number"
                min={0}
                max={70}
                value={yearsOfExperience}
                onChange={(e) => onYearsOfExperienceChange(e.target.value)}
                className={inputClass}
              />
            ) : (
              <span className="text-sm text-white">
                {profile.years_of_experience != null ? `${profile.years_of_experience} years` : 'Not set'}
              </span>
            )}
          </div>
          <div>
            <label htmlFor="counselor-profile-fee" className="text-xs text-white/60 block mb-1">
              Consultation Fee (Rp)
            </label>
            {isEditing ? (
              <input
                id="counselor-profile-fee"
                type="number"
                min={0}
                value={consultationFee}
                onChange={(e) => onConsultationFeeChange(e.target.value)}
                className={inputClass}
              />
            ) : (
              <span className="text-sm text-white">{formatFee(profile.consultation_fee)}</span>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="counselor-profile-image-url" className="text-xs text-white/60 block mb-1">
            Photo URL (https)
          </label>
          {isEditing ? (
            <input
              id="counselor-profile-image-url"
              type="url"
              value={imageUrl}
              onChange={(e) => onImageUrlChange(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className={inputClass}
            />
          ) : (
            <span className="text-sm text-white break-all">{profile.image_url || 'Not set'}</span>
          )}
        </div>
        <div>
          <label htmlFor="counselor-profile-bio" className="text-xs text-white/60 block mb-1">
            Bio
          </label>
          {isEditing ? (
            <textarea
              id="counselor-profile-bio"
              value={bio}
              onChange={(e) => onBioChange(e.target.value)}
              rows={4}
              placeholder="Your professional bio"
              className={`${inputClass} resize-none`}
            />
          ) : (
            <p className="text-sm text-white/80">{profile.bio || 'No bio set'}</p>
          )}
        </div>
      </div>
    </div>
  );
}
