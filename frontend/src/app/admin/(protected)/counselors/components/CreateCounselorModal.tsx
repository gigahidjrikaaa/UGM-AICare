'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiUserPlus, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useCreateCounselor } from '@/hooks/useCounselors';
import * as api from '@/lib/appointments-api';
import {
  AdminButton,
  AdminSelect,
  AdminSelectOption,
} from '@/components/ui/admin/kit';
import { AvailabilityGrid } from './AvailabilityGrid';
import { CounselorProfileFields } from './CounselorProfileFields';
import { LanguagesAndCredentialsFields } from './LanguagesAndCredentialsFields';
import { useCounselorCredentialsState } from './useCounselorCredentialsState';

export function CreateCounselorModal({ onClose }: { onClose: () => void }) {
  const createMutation = useCreateCounselor();
  const [counselorUsers, setCounselorUsers] = useState<api.CounselorUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [formData, setFormData] = useState<api.CounselorCreate>({
    user_id: 0,
    name: '',
    specialization: '',
    is_available: true,
  });

  const credentials = useCounselorCredentialsState();

  useEffect(() => {
    const fetchCounselors = async () => {
      try {
        const users = await api.getCounselorUsers();
        setCounselorUsers(users);
      } catch (error) {
        toast.error('Failed to load counselor users');
        console.error(error);
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchCounselors();
  }, []);

  const handleUserSelect = (userId: number) => {
    const user = counselorUsers.find((u) => u.id === userId);
    if (!user) return;
    setSelectedUserId(userId);
    setFormData((previous) => ({
      ...previous,
      user_id: userId,
      name: user.name || user.email || previous.name,
    }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedUserId) {
      toast.error('Please select a counselor user');
      return;
    }

    const payload: api.CounselorCreate = {
      ...formData,
      user_id: selectedUserId,
      ...credentials.getNormalizedPayload(),
    };

    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Counselor profile created successfully!');
        onClose();
      },
      onError: (error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'Failed to create profile';
        toast.error(message);
      },
    });
  };

  const hasAvailability = credentials.availabilitySlots.some((s) => s.available);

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
        <div className="sticky top-0 z-10 bg-linear-to-r from-[#001D58] to-[#00308F] border-b border-white/10 backdrop-blur-sm">
          <div className="p-6 flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                <FiUserPlus className="text-[#FFCA40]" />
                Create counselor profile
              </h2>
              <p className="text-white/60 text-sm mt-2">
                Add a new counselor to the system with detailed information and availability schedule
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

          <div className="px-6 pb-4">
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${selectedUserId ? 'bg-green-500 text-white' : 'bg-white/10 text-white/70'} transition-colors`}>
                  {selectedUserId ? <FiCheck /> : '1'}
                </div>
                <span className={selectedUserId ? 'text-green-400' : 'text-white/50'}>Select Counselor</span>
              </div>
              <div className="flex-1 h-px bg-white/10" />
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${formData.name ? 'bg-green-500 text-white' : 'bg-white/10 text-white/70'} transition-colors`}>
                  {formData.name ? <FiCheck /> : '2'}
                </div>
                <span className={formData.name ? 'text-green-400' : 'text-white/50'}>Profile Info</span>
              </div>
              <div className="flex-1 h-px bg-white/10" />
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasAvailability ? 'bg-green-500 text-white' : 'bg-white/10 text-white/70'} transition-colors`}>
                  {hasAvailability ? <FiCheck /> : '3'}
                </div>
                <span className={hasAvailability ? 'text-green-400' : 'text-white/50'}>Availability</span>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[calc(95vh-200px)] custom-scrollbar">
          <form id="create-counselor-form" onSubmit={handleSubmit} className="p-6 space-y-8">
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">1</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Select Counselor User</h3>
                  <p className="text-white/50 text-sm">Choose from users with counselor role</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-white/90 mb-2">
                  Counselor User <span className="text-red-400">*</span>
                </label>
                {loadingUsers ? (
                  <div className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white/50 text-center flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#FFCA40]" />
                    Loading counselors...
                  </div>
                ) : (
                  <>
                    <AdminSelect
                      required
                      value={selectedUserId || ''}
                      onChange={(e) => handleUserSelect(parseInt(e.target.value, 10))}
                      title="Select counselor user"
                    >
                      <AdminSelectOption value="">Select a counselor...</AdminSelectOption>
                      {counselorUsers.map((user) => (
                        <AdminSelectOption key={user.id} value={user.id}>
                          {user.name || user.email} ({user.email})
                        </AdminSelectOption>
                      ))}
                    </AdminSelect>
                    {selectedUserId && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg"
                      >
                        <p className="text-green-400 text-sm flex items-center gap-2">
                          <FiCheck /> Counselor selected:{' '}
                          {counselorUsers.find((u) => u.id === selectedUserId)?.name ||
                            counselorUsers.find((u) => u.id === selectedUserId)?.email}
                        </p>
                      </motion.div>
                    )}
                  </>
                )}
                <p className="mt-2 text-xs text-white/50">
                  Only users with counselor role are shown. Name field will auto-populate upon selection.
                </p>
              </div>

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
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">2</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Profile Information</h3>
                  <p className="text-white/50 text-sm">Enter counselor details and credentials</p>
                </div>
              </div>
              <CounselorProfileFields
                values={formData}
                onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
              />
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                  <span className="text-[#FFCA40] text-xl font-bold">3</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Weekly Availability Schedule</h3>
                  <p className="text-white/50 text-sm">Set up hourly availability blocks for the week</p>
                </div>
              </div>
              <p className="text-xs text-white/60 mb-3 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                <strong>How to use:</strong> Click and drag across cells to toggle availability, or click day headers / hour labels to toggle entire columns/rows at once.
              </p>
              <AvailabilityGrid
                slots={credentials.availabilitySlots}
                onSetSlot={credentials.setTimeSlot}
                onToggleDay={credentials.toggleDayColumn}
                onToggleHour={credentials.toggleHourRow}
              />
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <div className="flex items-center p-4 bg-white/5 rounded-lg border border-white/10">
                <input
                  type="checkbox"
                  id="is_available"
                  checked={formData.is_available}
                  onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                  className="w-4 h-4 text-[#FFCA40] bg-white/5 border-white/20 rounded focus:ring-[#FFCA40]"
                />
                <label htmlFor="is_available" className="ml-3 text-sm font-medium text-white/80">
                  Mark as available for appointments immediately
                </label>
              </div>
              <p className="mt-2 text-xs text-white/50 ml-4">
                You can toggle availability later from the counselor list
              </p>
            </div>
          </form>
        </div>

        <div className="sticky bottom-0 bg-linear-to-r from-[#001D58] to-[#00308F] border-t border-white/10 p-6 backdrop-blur-sm">
          <div className="flex justify-end gap-3">
            <AdminButton onClick={onClose}>Cancel</AdminButton>
            <AdminButton
              type="submit"
              form="create-counselor-form"
              variant="primary"
              disabled={createMutation.isPending || !selectedUserId}
            >
              {createMutation.isPending ? 'Creating...' : 'Create Profile'}
            </AdminButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
