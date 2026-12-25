'use client';

import type * as api from '@/lib/appointments-api';
import { FiAward, FiBook, FiGlobe } from 'react-icons/fi';
import { AdminButton, AdminInput } from '@/components/ui/admin/kit';

export interface LanguagesAndCredentialsFieldsProps {
  languages: string[];
  languageInput: string;
  onLanguageInputChange: (value: string) => void;
  onAddLanguage: () => void;
  onRemoveLanguage: (language: string) => void;
  educationEntries: api.Education[];
  onEducationFieldChange: (
    index: number,
    field: keyof api.Education,
    value: string,
  ) => void;
  onAddEducation: () => void;
  onRemoveEducation: (index: number) => void;
  certificationEntries: api.Certification[];
  onCertificationFieldChange: (
    index: number,
    field: keyof api.Certification,
    value: string,
  ) => void;
  onAddCertification: () => void;
  onRemoveCertification: (index: number) => void;
}

export function LanguagesAndCredentialsFields({
  languages,
  languageInput,
  onLanguageInputChange,
  onAddLanguage,
  onRemoveLanguage,
  educationEntries,
  onEducationFieldChange,
  onAddEducation,
  onRemoveEducation,
  certificationEntries,
  onCertificationFieldChange,
  onAddCertification,
  onRemoveCertification,
}: LanguagesAndCredentialsFieldsProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
          <FiGlobe className="text-[#FFCA40]" aria-hidden="true" />
          Languages
        </h4>
        {languages.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {languages.map((language) => (
              <span
                key={language}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sm text-white/80"
              >
                {language}
                <button
                  type="button"
                  onClick={() => onRemoveLanguage(language)}
                  className="text-white/50 hover:text-white transition-colors"
                  aria-label={`Remove ${language}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-white/50 text-sm">
            No languages added yet. Add at least one to help match counselors with clients.
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <AdminInput
            type="text"
            value={languageInput}
            onChange={(event) => onLanguageInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onAddLanguage();
              }
            }}
            className="flex-1"
            placeholder="e.g. English, Bahasa Indonesia"
            title="Add language"
          />
          <AdminButton
            variant="primary"
            onClick={onAddLanguage}
            disabled={languageInput.trim().length === 0}
          >
            Add language
          </AdminButton>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-lg font-semibold text-white flex items-center gap-2">
              <FiBook className="text-[#FFCA40]" aria-hidden="true" />
              Education &amp; Training
            </h4>
            <p className="text-white/50 text-sm">
              Record degrees, institutions, and areas of study.
            </p>
          </div>
          <AdminButton size="sm" onClick={onAddEducation}>
            Add education
          </AdminButton>
        </div>

        {educationEntries.length === 0 ? (
          <p className="text-white/50 text-sm">
            No education entries yet. Add at least one credential to showcase the counselor&apos;s qualifications.
          </p>
        ) : (
          <div className="space-y-3">
            {educationEntries.map((entry, index) => (
              <div
                key={`education-${index}`}
                className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Degree / Program
                    </label>
                    <AdminInput
                      type="text"
                      value={entry.degree || ''}
                      onChange={(event) =>
                        onEducationFieldChange(index, 'degree', event.target.value)
                      }
                      placeholder="e.g. M.Psi Clinical Psychology"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Institution
                    </label>
                    <AdminInput
                      type="text"
                      value={entry.institution || ''}
                      onChange={(event) =>
                        onEducationFieldChange(index, 'institution', event.target.value)
                      }
                      placeholder="e.g. Universitas Gadjah Mada"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Graduation Year
                    </label>
                    <AdminInput
                      type="number"
                      min="1900"
                      max="2100"
                      value={entry.year ?? ''}
                      onChange={(event) =>
                        onEducationFieldChange(index, 'year', event.target.value)
                      }
                      placeholder="e.g. 2020"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Field of Study
                    </label>
                    <AdminInput
                      type="text"
                      value={entry.field_of_study || ''}
                      onChange={(event) =>
                        onEducationFieldChange(index, 'field_of_study', event.target.value)
                      }
                      placeholder="e.g. Cognitive Behavioral Therapy"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <AdminButton
                    variant="danger"
                    size="sm"
                    onClick={() => onRemoveEducation(index)}
                  >
                    Remove education
                  </AdminButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-lg font-semibold text-white flex items-center gap-2">
              <FiAward className="text-[#FFCA40]" aria-hidden="true" />
              Certifications &amp; Licenses
            </h4>
            <p className="text-white/50 text-sm">
              Capture relevant certifications and professional memberships.
            </p>
          </div>
          <AdminButton size="sm" onClick={onAddCertification}>
            Add certification
          </AdminButton>
        </div>

        {certificationEntries.length === 0 ? (
          <p className="text-white/50 text-sm">
            No certifications recorded yet. Add licenses, trainings, or memberships relevant to this counselor.
          </p>
        ) : (
          <div className="space-y-3">
            {certificationEntries.map((entry, index) => (
              <div
                key={`certification-${index}`}
                className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Certification Name
                    </label>
                    <AdminInput
                      type="text"
                      value={entry.name || ''}
                      onChange={(event) =>
                        onCertificationFieldChange(index, 'name', event.target.value)
                      }
                      placeholder="e.g. Licensed Clinical Counselor"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Issuing Organization
                    </label>
                    <AdminInput
                      type="text"
                      value={entry.issuing_organization || ''}
                      onChange={(event) =>
                        onCertificationFieldChange(
                          index,
                          'issuing_organization',
                          event.target.value,
                        )
                      }
                      placeholder="e.g. HIMPSI"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Issued Year
                    </label>
                    <AdminInput
                      type="number"
                      min="1900"
                      max="2100"
                      value={entry.year ?? ''}
                      onChange={(event) =>
                        onCertificationFieldChange(index, 'year', event.target.value)
                      }
                      placeholder="e.g. 2021"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1">
                      Expiry Date
                    </label>
                    <AdminInput
                      type="date"
                      value={entry.expiry_date ?? ''}
                      onChange={(event) =>
                        onCertificationFieldChange(index, 'expiry_date', event.target.value)
                      }
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <AdminButton
                    variant="danger"
                    size="sm"
                    onClick={() => onRemoveCertification(index)}
                  >
                    Remove certification
                  </AdminButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
