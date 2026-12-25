'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useUpdateCounselor } from '@/hooks/useCounselors';
import type * as api from '@/lib/appointments-api';
import { AdminButton } from '@/components/ui/admin/kit';
import { AvailabilityGrid } from './AvailabilityGrid';
import { CounselorProfileFields } from './CounselorProfileFields';
import { LanguagesAndCredentialsFields } from './LanguagesAndCredentialsFields';
import { useCounselorCredentialsState } from './useCounselorCredentialsState';

export function EditCounselorModal({
  counselor,
  onClose,
}: {
  counselor: api.CounselorResponse;
  onClose: () => void;
}) {
  const updateMutation = useUpdateCounselor();

  const [formData, setFormData] = useState<api.CounselorUpdate>({
    name: counselor.name,
    specialization: counselor.specialization,
    image_url: counselor.image_url,
    bio: counselor.bio,
    years_of_experience: counselor.years_of_experience,
    consultation_fee: counselor.consultation_fee,
    is_available: counselor.is_available,
  });

  const credentials = useCounselorCredentialsState({
    initialLanguages: counselor.languages ?? [],
    initialEducation: counselor.education ?? [],
    initialCertifications: counselor.certifications ?? [],
    initialSchedule: counselor.availability_schedule,
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const payload: api.CounselorUpdate = {
      ...formData,
      ...credentials.getNormalizedPayload(),
    };

    updateMutation.mutate(
      { id: counselor.id, data: payload },
      {
        onSuccess: () => {
          toast.success('Counselor profile updated successfully');
          onClose();
        },
        onError: (error: Error) => {
          toast.error(`Failed to update profile: ${error.message}`);
        },
      },
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-linear-to-br from-[#001D58] via-[#00246F] to-[#00308F] rounded-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden border border-white/20 shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-linear-to-r from-[#001D58] to-[#00308F] border-b border-white/10 backdrop-blur-sm p-6 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">Edit counselor profile</h2>
            <p className="text-white/60 text-sm mt-2">
              Editing: <span className="text-[#FFCA40] font-medium">{counselor.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors group"
            aria-label="Close modal"
          >
            <FiX size={24} className="text-white/60 group-hover:text-white transition-colors" />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(95vh-160px)] custom-scrollbar">
          <form id="edit-counselor-form" onSubmit={handleSubmit} className="p-6 space-y-8">
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">1</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Profile Information</h3>
                  <p className="text-white/50 text-sm">
                    Edit headline details, credentials, and pricing
                  </p>
                </div>
              </div>

              <CounselorProfileFields
                values={formData}
                onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
                namePlaceholder="Counselor full name"
                specializationPlaceholder="Areas of focus or modalities"
                bioPlaceholder="Summarize experience, therapeutic style, and focus areas."
              />

              <LanguagesAndCredentialsFields
                languages={credentials.languages}
                languageInput={credentials.languageInput}
                onLanguageInputChange={credentials.setLanguageInput}
                onAddLanguage={credentials.addLanguage}
                onRemoveLanguage={credentials.removeLanguage}
                educationEntries={credentials.educationEntries}
                onEducationFieldChange={credentials.handleEducationFieldChange}
                onAddEducation={credentials.addEducationEntry}
                onRemoveEducation={credentials.removeEducationEntry}
                certificationEntries={credentials.certificationEntries}
                onCertificationFieldChange={credentials.handleCertificationFieldChange}
                onAddCertification={credentials.addCertificationEntry}
                onRemoveCertification={credentials.removeCertificationEntry}
              />
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">2</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Weekly Availability Schedule</h3>
                  <p className="text-white/50 text-sm">
                    Adjust hourly availability blocks for the week
                  </p>
                </div>
              </div>
              <p className="text-xs text-white/60 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                <strong>How to use:</strong> Click and drag across cells to set availability, or
                click day/hour headers to toggle entire columns or rows at once.
              </p>
              <AvailabilityGrid
                slots={credentials.availabilitySlots}
                onSetSlot={credentials.setTimeSlot}
                onToggleDay={credentials.toggleDayColumn}
                onToggleHour={credentials.toggleHourRow}
              />
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">3</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Appointment Settings</h3>
                  <p className="text-white/50 text-sm">
                    Control the overall availability status for this counselor
                  </p>
                </div>
              </div>
              <div className="flex items-center p-4 bg-white/5 rounded-lg border border-white/10">
                <input
                  type="checkbox"
                  id="edit_is_available"
                  checked={formData.is_available ?? false}
                  onChange={(event) =>
                    setFormData({ ...formData, is_available: event.target.checked })
                  }
                  className="w-4 h-4 text-[#FFCA40] bg-white/5 border-white/20 rounded focus:ring-[#FFCA40]"
                />
                <label htmlFor="edit_is_available" className="ml-3 text-sm font-medium text-white/80">
                  Mark as available for new appointments
                </label>
              </div>
              <p className="mt-2 text-xs text-white/50 ml-4">
                Disable to temporarily pause bookings without removing the counselor.
              </p>
            </div>
          </form>
        </div>

        <div className="sticky bottom-0 bg-linear-to-r from-[#001D58] to-[#00308F] border-t border-white/10 p-6 backdrop-blur-sm">
          <div className="flex justify-end gap-3">
            <AdminButton onClick={onClose}>Cancel</AdminButton>
            <AdminButton
              type="submit"
              form="edit-counselor-form"
              variant="primary"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Updating...' : 'Save Changes'}
            </AdminButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
