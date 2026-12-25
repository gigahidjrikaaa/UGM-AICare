'use client';

import { AdminInput, AdminTextarea } from '@/components/ui/admin/kit';

export interface CounselorProfileFormValues {
  name?: string;
  specialization?: string;
  image_url?: string;
  bio?: string;
  years_of_experience?: number;
  consultation_fee?: number;
}

interface CounselorProfileFieldsProps {
  values: CounselorProfileFormValues;
  onChange: (patch: Partial<CounselorProfileFormValues>) => void;
  namePlaceholder?: string;
  specializationPlaceholder?: string;
  bioPlaceholder?: string;
}

export function CounselorProfileFields({
  values,
  onChange,
  namePlaceholder = 'Dr. John Doe',
  specializationPlaceholder = 'Clinical Psychology, CBT, etc.',
  bioPlaceholder = 'Brief professional biography, approach to therapy, areas of expertise...',
}: CounselorProfileFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-white/90 mb-2">
            Full Name <span className="text-red-400">*</span>
          </label>
          <AdminInput
            type="text"
            required
            value={values.name ?? ''}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder={namePlaceholder}
            title="Full name"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-white/90 mb-2">
            Specialization
          </label>
          <AdminInput
            type="text"
            value={values.specialization ?? ''}
            onChange={(e) => onChange({ specialization: e.target.value })}
            placeholder={specializationPlaceholder}
            title="Specialization"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-white/90 mb-2">
          Photo URL (https)
        </label>
        <AdminInput
          type="url"
          value={values.image_url ?? ''}
          onChange={(e) =>
            onChange({ image_url: e.target.value || undefined })
          }
          placeholder="https://example.com/photo.jpg"
          title="Photo URL"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-white/90 mb-2">
          Professional Bio
        </label>
        <AdminTextarea
          value={values.bio ?? ''}
          onChange={(e) => onChange({ bio: e.target.value })}
          rows={4}
          placeholder={bioPlaceholder}
          title="Professional bio"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-white/90 mb-2">
            Years of Experience
          </label>
          <AdminInput
            type="number"
            min="0"
            max="70"
            value={values.years_of_experience ?? ''}
            onChange={(e) =>
              onChange({
                years_of_experience: e.target.value
                  ? Number.parseInt(e.target.value, 10)
                  : undefined,
              })
            }
            placeholder="e.g. 5"
            title="Years of experience"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-white/90 mb-2">
            Consultation Fee (Rp)
          </label>
          <AdminInput
            type="number"
            min="0"
            value={values.consultation_fee ?? ''}
            onChange={(e) =>
              onChange({
                consultation_fee: e.target.value
                  ? Number.parseFloat(e.target.value)
                  : undefined,
              })
            }
            placeholder="e.g. 150000"
            title="Consultation fee"
          />
        </div>
      </div>
    </>
  );
}
