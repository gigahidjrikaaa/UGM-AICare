'use client';

import { useCallback, useState } from 'react';
import type * as api from '@/lib/appointments-api';
import {
  buildScheduleFromSlots,
  buildSlotsFromSchedule,
  createDefaultWorkingHoursSlots,
  setSlotAvailability,
  toggleDayAvailability,
  toggleHourAvailability,
} from '../scheduleUtils';

interface UseCounselorCredentialsOptions {
  initialLanguages?: string[];
  initialEducation?: api.Education[];
  initialCertifications?: api.Certification[];
  initialSchedule?: api.AvailabilitySchedule[];
}

export function useCounselorCredentialsState(
  options: UseCounselorCredentialsOptions = {},
) {
  const [languages, setLanguages] = useState<string[]>(
    options.initialLanguages ?? [],
  );
  const [languageInput, setLanguageInput] = useState('');
  const [educationEntries, setEducationEntries] = useState<api.Education[]>(
    options.initialEducation ?? [],
  );
  const [certificationEntries, setCertificationEntries] = useState<
    api.Certification[]
  >(options.initialCertifications ?? []);
  const [availabilitySlots, setAvailabilitySlots] = useState<api.TimeSlot[]>(
    () =>
      options.initialSchedule && options.initialSchedule.length > 0
        ? buildSlotsFromSchedule(options.initialSchedule)
        : createDefaultWorkingHoursSlots(),
  );

  const setTimeSlot = useCallback(
    (day: api.TimeSlot['day'], hour: number, available: boolean) => {
      setAvailabilitySlots((previous) =>
        setSlotAvailability(previous, day, hour, available),
      );
    },
    [],
  );

  const toggleDayColumn = useCallback((day: api.TimeSlot['day']) => {
    setAvailabilitySlots((previous) => toggleDayAvailability(previous, day));
  }, []);

  const toggleHourRow = useCallback((hour: number) => {
    setAvailabilitySlots((previous) => toggleHourAvailability(previous, hour));
  }, []);

  const addLanguage = useCallback(() => {
    const trimmed = languageInput.trim();
    if (!trimmed) return;
    setLanguages((previous) => {
      const exists = previous.some(
        (language) => language.toLowerCase() === trimmed.toLowerCase(),
      );
      return exists ? previous : [...previous, trimmed];
    });
    setLanguageInput('');
  }, [languageInput]);

  const removeLanguage = useCallback((language: string) => {
    setLanguages((previous) =>
      previous.filter(
        (item) => item.toLowerCase() !== language.toLowerCase(),
      ),
    );
  }, []);

  const addEducationEntry = useCallback(() => {
    setEducationEntries((previous) => [
      ...previous,
      { degree: '', institution: '' },
    ]);
  }, []);

  const removeEducationEntry = useCallback((index: number) => {
    setEducationEntries((previous) =>
      previous.filter((_, entryIndex) => entryIndex !== index),
    );
  }, []);

  const handleEducationFieldChange = useCallback(
    (index: number, field: keyof api.Education, value: string) => {
      setEducationEntries((previous) =>
        previous.map((entry, entryIndex) => {
          if (entryIndex !== index) return entry;
          const updated = { ...entry };
          if (field === 'degree') updated.degree = value;
          else if (field === 'institution') updated.institution = value;
          else if (field === 'field_of_study') updated.field_of_study = value;
          else if (field === 'year') {
            const numeric = value ? Number.parseInt(value, 10) : undefined;
            updated.year = Number.isFinite(numeric) ? numeric : undefined;
          }
          return updated;
        }),
      );
    },
    [],
  );

  const addCertificationEntry = useCallback(() => {
    setCertificationEntries((previous) => [
      ...previous,
      { name: '', issuing_organization: '' },
    ]);
  }, []);

  const removeCertificationEntry = useCallback((index: number) => {
    setCertificationEntries((previous) =>
      previous.filter((_, entryIndex) => entryIndex !== index),
    );
  }, []);

  const handleCertificationFieldChange = useCallback(
    (index: number, field: keyof api.Certification, value: string) => {
      setCertificationEntries((previous) =>
        previous.map((entry, entryIndex) => {
          if (entryIndex !== index) return entry;
          const updated = { ...entry };
          if (field === 'name') updated.name = value;
          else if (field === 'issuing_organization') {
            updated.issuing_organization = value;
          } else if (field === 'expiry_date') {
            updated.expiry_date = value || undefined;
          } else if (field === 'year') {
            const numeric = value ? Number.parseInt(value, 10) : undefined;
            updated.year = Number.isFinite(numeric) ? numeric : undefined;
          }
          return updated;
        }),
      );
    },
    [],
  );

  const getNormalizedPayload = useCallback(() => {
    const availabilitySchedule = buildScheduleFromSlots(availabilitySlots);

    const normalizedLanguages = languages
      .map((language) => language.trim())
      .filter((language, index, self) => {
        if (!language) return false;
        const firstIndex = self.findIndex(
          (item) => item.toLowerCase() === language.toLowerCase(),
        );
        return firstIndex === index;
      });

    const normalizedEducation = educationEntries
      .map((entry) => ({
        degree: entry.degree?.trim() ?? '',
        institution: entry.institution?.trim() ?? '',
        field_of_study: entry.field_of_study?.trim() || undefined,
        year: entry.year,
      }))
      .filter((entry) => entry.degree !== '' || entry.institution !== '');

    const normalizedCertifications = certificationEntries
      .map((entry) => ({
        name: entry.name?.trim() ?? '',
        issuing_organization: entry.issuing_organization?.trim() ?? '',
        year: entry.year,
        expiry_date: entry.expiry_date || undefined,
      }))
      .filter(
        (entry) => entry.name !== '' && entry.issuing_organization !== '',
      );

    return {
      languages: normalizedLanguages.length ? normalizedLanguages : undefined,
      education: normalizedEducation.length ? normalizedEducation : undefined,
      certifications: normalizedCertifications.length
        ? normalizedCertifications
        : undefined,
      availability_schedule: availabilitySchedule.length
        ? availabilitySchedule
        : undefined,
    };
  }, [
    availabilitySlots,
    certificationEntries,
    educationEntries,
    languages,
  ]);

  return {
    languages,
    languageInput,
    setLanguageInput,
    addLanguage,
    removeLanguage,
    educationEntries,
    addEducationEntry,
    removeEducationEntry,
    handleEducationFieldChange,
    certificationEntries,
    addCertificationEntry,
    removeCertificationEntry,
    handleCertificationFieldChange,
    availabilitySlots,
    setTimeSlot,
    toggleDayColumn,
    toggleHourRow,
    getNormalizedPayload,
  };
}
