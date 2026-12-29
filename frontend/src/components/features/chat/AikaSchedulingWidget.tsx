import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronRight, Loader2, UserRound } from 'lucide-react';
import {
  createAppointment,
  getAppointmentTypes,
  getCounselorOptions,
  type Appointment as ApiAppointment,
  type AppointmentType,
  type Counselor,
} from '@/lib/appointments-api';
import {
  FOCUS_RING,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';
import { SanctuaryAlert } from '@/components/ui/SanctuaryPrimitives';
import type { Appointment } from '@/types/chat';

interface AikaSchedulingWidgetProps {
  onScheduled?: (appointment: Appointment) => void;
  onAikaFollowup?: (text: string) => void;
}

function mapApiAppointmentToChat(appointment: ApiAppointment): Appointment {
  return {
    id: appointment.id,
    student_id: appointment.user_id,
    counselor_id: appointment.counselor_id,
    appointment_datetime: appointment.appointment_datetime,
    appointment_type_id: appointment.appointment_type_id,
    status: appointment.status === 'moved' ? 'scheduled' : appointment.status,
    notes: appointment.notes ?? undefined,
    counselor: appointment.counselor
      ? {
          id: appointment.counselor.id,
          full_name: appointment.counselor.name,
          specialization: appointment.counselor.specialization
            ? [appointment.counselor.specialization]
            : undefined,
        }
      : undefined,
    appointment_type: appointment.appointment_type
      ? {
          id: appointment.appointment_type.id,
          name: appointment.appointment_type.name,
          description: appointment.appointment_type.description ?? undefined,
        }
      : undefined,
  };
}

export function AikaSchedulingWidget({
  onScheduled,
  onAikaFollowup,
}: AikaSchedulingWidgetProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [counselors, setCounselors] = useState<Counselor[]>([]);
  const [types, setTypes] = useState<AppointmentType[]>([]);

  const [selectedCounselorId, setSelectedCounselorId] = useState<number | null>(null);
  const [selectedTypeId, setSelectedTypeId] = useState<number | null>(null);
  const [selectedDateTime, setSelectedDateTime] = useState('');
  const [notes, setNotes] = useState('');
  const [createdAppointment, setCreatedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    let ignore = false;

    const loadSchedulingData = async () => {
      setLoadingInitial(true);
      setError(null);
      try {
        const [counselorOptions, appointmentTypes] = await Promise.all([
          getCounselorOptions(true),
          getAppointmentTypes(),
        ]);

        if (ignore) return;

        setCounselors(counselorOptions);
        setTypes(appointmentTypes);
        if (counselorOptions.length > 0) setSelectedCounselorId(counselorOptions[0].id);
        if (appointmentTypes.length > 0) setSelectedTypeId(appointmentTypes[0].id);
      } catch (fetchError) {
        if (!ignore) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : 'Gagal memuat data penjadwalan.',
          );
        }
      } finally {
        if (!ignore) setLoadingInitial(false);
      }
    };

    loadSchedulingData();
    return () => {
      ignore = true;
    };
  }, []);

  const selectedCounselor = useMemo(
    () => counselors.find((item) => item.id === selectedCounselorId) ?? null,
    [counselors, selectedCounselorId],
  );

  const selectedType = useMemo(
    () => types.find((item) => item.id === selectedTypeId) ?? null,
    [types, selectedTypeId],
  );

  const canSubmit = Boolean(selectedCounselorId && selectedTypeId && selectedDateTime);

  const handleBookAppointment = async () => {
    if (!canSubmit || !selectedCounselorId || !selectedTypeId) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const apiAppointment = await createAppointment({
        counselor_id: selectedCounselorId,
        appointment_type_id: selectedTypeId,
        appointment_datetime: new Date(selectedDateTime).toISOString(),
        notes: notes.trim() || undefined,
      });

      const mapped = mapApiAppointmentToChat(apiAppointment);
      setCreatedAppointment(mapped);
      onScheduled?.(mapped);
      onAikaFollowup?.(
        `Saya sudah jadwalkan konseling dengan ${mapped.counselor?.full_name || 'psikolog'} pada ${mapped.appointment_datetime}.`,
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Gagal membuat janji temu.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdAppointment) {
    return (
      <SanctuaryAlert tone="sage" className="mt-3">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-[#B8E6D6]">
            Janji temu berhasil dibuat
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">
            {createdAppointment.counselor?.full_name || 'Psikolog'} •{' '}
            {new Date(createdAppointment.appointment_datetime).toLocaleString('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>
        </div>
      </SanctuaryAlert>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-[#04112E]/95 p-4 text-[#F8FAFC]">
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
        <p className="text-sm font-semibold">Penjadwalan Konseling</p>
      </div>

      <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
        <span className={step >= 1 ? 'text-[#FFCA40]' : ''}>1. Konselor</span>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        <span className={step >= 2 ? 'text-[#FFCA40]' : ''}>2. Tipe</span>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        <span className={step >= 3 ? 'text-[#FFCA40]' : ''}>3. Waktu</span>
      </div>

      {loadingInitial ? (
        <div className="flex items-center gap-2 py-2 text-xs text-slate-300">
          <Loader2
            className="h-4 w-4 animate-spin text-[#6EC4A7] motion-reduce:animate-none"
            aria-hidden="true"
          />
          Memuat data jadwal...
        </div>
      ) : (
        <div className="space-y-3">
          {step === 1 && (
            <div className="space-y-3">
              <label
                htmlFor="schedule-counselor"
                className="block text-xs font-medium text-slate-300"
              >
                Pilih konselor
              </label>
              <select
                id="schedule-counselor"
                value={selectedCounselorId ?? ''}
                onChange={(event) => setSelectedCounselorId(Number(event.target.value))}
                className={SANCTUARY_SURFACES.input}
              >
                {counselors.map((item) => (
                  <option key={item.id} value={item.id} className="bg-[#04112E]">
                    {item.name}
                    {item.specialization ? ` • ${item.specialization}` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!selectedCounselorId}
                className={`min-h-11 w-full rounded-xl bg-[#FFCA40] px-4 py-2.5 text-sm font-semibold text-[#000B1F] disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
              >
                Lanjut ke tipe konseling
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <label
                htmlFor="schedule-type"
                className="block text-xs font-medium text-slate-300"
              >
                Pilih jenis konseling
              </label>
              <select
                id="schedule-type"
                value={selectedTypeId ?? ''}
                onChange={(event) => setSelectedTypeId(Number(event.target.value))}
                className={SANCTUARY_SURFACES.input}
              >
                {types.map((item) => (
                  <option key={item.id} value={item.id} className="bg-[#04112E]">
                    {item.name} ({item.duration_minutes} menit)
                  </option>
                ))}
              </select>
              {selectedType?.description && (
                <p className="text-xs leading-relaxed text-slate-400">
                  {selectedType.description}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`min-h-10 rounded-xl border border-white/15 bg-transparent px-3 py-2 text-xs font-medium text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  disabled={!selectedTypeId}
                  className={`min-h-10 rounded-xl bg-[#FFCA40] px-3 py-2 text-xs font-semibold text-[#000B1F] disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                >
                  Lanjut ke waktu
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl bg-[#021029]/80 px-3 py-2 text-xs text-slate-300">
                <UserRound className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
                <span>{selectedCounselor?.name || 'Konselor'}</span>
              </div>
              <label
                htmlFor="schedule-datetime"
                className="block text-xs font-medium text-slate-300"
              >
                Pilih tanggal & waktu
              </label>
              <input
                id="schedule-datetime"
                type="datetime-local"
                value={selectedDateTime}
                onChange={(event) => setSelectedDateTime(event.target.value)}
                className={SANCTUARY_SURFACES.input}
                aria-label="Pilih tanggal dan waktu konseling"
              />
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                placeholder="Catatan opsional untuk konselor"
                className={`${SANCTUARY_SURFACES.input} resize-none`}
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`min-h-10 rounded-xl border border-white/15 bg-transparent px-3 py-2 text-xs font-medium text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleBookAppointment}
                  disabled={!canSubmit || isSubmitting}
                  className={`min-h-10 rounded-xl bg-[#FFCA40] px-3 py-2 text-xs font-semibold text-[#000B1F] disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                >
                  {isSubmitting ? 'Membuat...' : 'Buat Janji Temu'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <SanctuaryAlert tone="terracotta" className="mt-3 text-xs">
          {error}
        </SanctuaryAlert>
      )}
    </div>
  );
}
