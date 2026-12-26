'use client';

import { FiAward, FiPlus, FiTrash2 } from 'react-icons/fi';
import { inputClass } from '../utils';
import type { CertificationEntry, EducationEntry } from '../types';

interface CredentialsSectionProps {
  isEditing: boolean;
  education: EducationEntry[];
  onEducationChange: (next: EducationEntry[]) => void;
  certifications: CertificationEntry[];
  onCertificationsChange: (next: CertificationEntry[]) => void;
}

export default function CredentialsSection({
  isEditing,
  education,
  onEducationChange,
  certifications,
  onCertificationsChange,
}: CredentialsSectionProps) {
  return (
    <>
      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FiAward className="w-5 h-5 text-[#FFCA40]" />
            Education
          </h3>
          {isEditing && (
            <button
              onClick={() => onEducationChange([...education, { degree: '', institution: '' }])}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-xs text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-1.5"
            >
              <FiPlus className="w-3.5 h-3.5" />
              Add education
            </button>
          )}
        </div>
        {education.length === 0 && !isEditing ? (
          <p className="text-sm text-white/40">No education entries yet.</p>
        ) : (
          <div className="space-y-3">
            {education.map((entry, index) => (
              <div
                key={`education-${index}`}
                className="p-3 rounded-xl border border-white/10 bg-white/5 space-y-2"
              >
                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={entry.degree}
                      onChange={(e) => {
                        const next = [...education];
                        next[index] = { ...entry, degree: e.target.value };
                        onEducationChange(next);
                      }}
                      placeholder="Degree (e.g. S1 Psikologi)"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={entry.institution}
                      onChange={(e) => {
                        const next = [...education];
                        next[index] = { ...entry, institution: e.target.value };
                        onEducationChange(next);
                      }}
                      placeholder="Institution"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={entry.field_of_study ?? ''}
                      onChange={(e) => {
                        const next = [...education];
                        next[index] = { ...entry, field_of_study: e.target.value || undefined };
                        onEducationChange(next);
                      }}
                      placeholder="Field of study (optional)"
                      className={inputClass}
                    />
                    <input
                      type="number"
                      value={entry.year ?? ''}
                      onChange={(e) => {
                        const next = [...education];
                        next[index] = {
                          ...entry,
                          year: e.target.value ? Number(e.target.value) : undefined,
                        };
                        onEducationChange(next);
                      }}
                      placeholder="Year (optional)"
                      className={inputClass}
                    />
                    <button
                      onClick={() => onEducationChange(education.filter((_, i) => i !== index))}
                      className="sm:col-span-2 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-xs text-red-300 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center justify-center gap-1.5"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                      Remove entry
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-white">
                        {entry.degree || 'Degree not set'}
                        {entry.year ? <span className="text-white/50"> · {entry.year}</span> : null}
                      </p>
                      <p className="text-xs text-white/60">
                        {[entry.institution, entry.field_of_study].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FiAward className="w-5 h-5 text-[#FFCA40]" />
            Certifications
          </h3>
          {isEditing && (
            <button
              onClick={() =>
                onCertificationsChange([
                  ...certifications,
                  { name: '', issuing_organization: '' },
                ])
              }
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-xs text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-1.5"
            >
              <FiPlus className="w-3.5 h-3.5" />
              Add certification
            </button>
          )}
        </div>
        {certifications.length === 0 && !isEditing ? (
          <p className="text-sm text-white/40">No certifications recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {certifications.map((entry, index) => (
              <div
                key={`certification-${index}`}
                className="p-3 rounded-xl border border-white/10 bg-white/5 space-y-2"
              >
                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={entry.name}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[index] = { ...entry, name: e.target.value };
                        onCertificationsChange(next);
                      }}
                      placeholder="Certification name"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={entry.issuing_organization}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[index] = { ...entry, issuing_organization: e.target.value };
                        onCertificationsChange(next);
                      }}
                      placeholder="Issuing organization"
                      className={inputClass}
                    />
                    <input
                      type="number"
                      value={entry.year ?? ''}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[index] = {
                          ...entry,
                          year: e.target.value ? Number(e.target.value) : undefined,
                        };
                        onCertificationsChange(next);
                      }}
                      placeholder="Year (optional)"
                      className={inputClass}
                    />
                    <button
                      onClick={() =>
                        onCertificationsChange(certifications.filter((_, i) => i !== index))
                      }
                      className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-xs text-red-300 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center justify-center gap-1.5"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                      Remove entry
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-white">
                      {entry.name || 'Certification not set'}
                      {entry.year ? <span className="text-white/50"> · {entry.year}</span> : null}
                    </p>
                    <p className="text-xs text-white/60">{entry.issuing_organization || '—'}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
