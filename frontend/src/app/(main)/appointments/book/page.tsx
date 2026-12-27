"use client";

import { Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { addDays, addWeeks, format, startOfWeek } from 'date-fns';
import { toast } from 'react-hot-toast';
import {
  useAppointment,
  useCreateAppointment,
  useUpdateAppointment,
  useCounselorOptions,
  useAppointmentTypes,
} from '@/hooks/useAppointments';
import type { AppointmentType, Counselor } from '@/lib/appointments-api';
import { UGM_GMC } from '@/lib/crisisContacts';
import { generateTimeSlots, type TimeSlotOption } from './constants';
import { BookingSuccessView } from './components/BookingSuccessView';
import { BookingProgressStepper } from './components/BookingProgressStepper';
import { DateTimeStep } from './components/DateTimeStep';
import { ProviderTypeStep } from './components/ProviderTypeStep';
import { ConfirmBookingStep } from './components/ConfirmBookingStep';

function parsePositiveInt(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function BookingLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-transparent p-6 flex items-center justify-center">
      <div className="animate-pulse flex flex-col items-center">
        <div className="h-12 w-12 rounded-full bg-white/20 mb-4" />
        <div className="h-4 w-48 bg-white/20 rounded mb-2" />
        <div className="h-3 w-32 bg-white/10 rounded" />
      </div>
    </div>
  );
}

function BookAppointmentContent() {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const preselectedCounselorId = useMemo(
    () => parsePositiveInt(searchParams.get('counselor')),
    [searchParams],
  );
  const rescheduleId = useMemo(
    () => parsePositiveInt(searchParams.get('reschedule')),
    [searchParams],
  );

  const [step, setStep] = useState(1);
  const [dateChoice, setDateChoice] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<TimeSlotOption | null>(null);
  const [counselorChoice, setCounselorChoice] = useState<Counselor | null>(null);
  const [typeChoice, setTypeChoice] = useState<AppointmentType | null>(null);
  const [weekChoice, setWeekChoice] = useState<Date | null>(null);
  const [notesChoice, setNotesChoice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const createAppointmentMutation = useCreateAppointment();
  const updateAppointmentMutation = useUpdateAppointment();
  const { data: counselors = [], isLoading: isLoadingCounselors } = useCounselorOptions(true);
  const { data: appointmentTypes = [], isLoading: isLoadingTypes } = useAppointmentTypes();
  const { data: rescheduleAppointment } = useAppointment(rescheduleId);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/signin?callbackUrl=/appointments/book');
    }
  }, [status, router]);

  const rescheduleDate = useMemo(() => {
    if (!rescheduleAppointment) return null;
    const parsed = new Date(rescheduleAppointment.appointment_datetime);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [rescheduleAppointment]);

  const defaultCounselor = useMemo<Counselor | null>(() => {
    if (rescheduleAppointment) {
      return (
        counselors.find((c) => c.id === rescheduleAppointment.counselor_id) ??
        rescheduleAppointment.counselor
      );
    }
    if (preselectedCounselorId !== null) {
      return (
        counselors.find((c) => c.id === preselectedCounselorId && c.is_available) ?? null
      );
    }
    return null;
  }, [rescheduleAppointment, preselectedCounselorId, counselors]);

  const defaultType = useMemo<AppointmentType | null>(() => {
    if (!rescheduleAppointment) return null;
    return (
      appointmentTypes.find((t) => t.id === rescheduleAppointment.appointment_type_id) ??
      rescheduleAppointment.appointment_type
    );
  }, [rescheduleAppointment, appointmentTypes]);

  const selectedDate = dateChoice ?? (rescheduleDate ? format(rescheduleDate, 'yyyy-MM-dd') : null);
  const selectedCounselor = counselorChoice ?? defaultCounselor;
  const selectedType = typeChoice ?? defaultType;
  const notes = notesChoice ?? rescheduleAppointment?.notes ?? '';
  const currentWeekStart = useMemo(
    () => weekChoice ?? startOfWeek(rescheduleDate ?? new Date(), { weekStartsOn: 1 }),
    [weekChoice, rescheduleDate],
  );

  const timeSlots = useMemo(
    () => (selectedDate ? generateTimeSlots(selectedDate) : []),
    [selectedDate],
  );

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i)),
    [currentWeekStart],
  );

  const nextWeek = useCallback(() => {
    setWeekChoice((prev) => addWeeks(prev ?? currentWeekStart, 1));
  }, [currentWeekStart]);

  const prevWeek = useCallback(() => {
    setWeekChoice((prev) => {
      const base = prev ?? currentWeekStart;
      return base > new Date() ? addWeeks(base, -1) : base;
    });
  }, [currentWeekStart]);

  const handleBookAnotherAppointment = useCallback(() => {
    setStep(1);
    setDateChoice(null);
    setSelectedTime(null);
    setCounselorChoice(null);
    setTypeChoice(null);
    setWeekChoice(null);
    setNotesChoice(null);
    setSuccess(false);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!selectedDate || !selectedTime || !selectedCounselor || !selectedType) {
      toast.error('Please complete all required fields');
      return;
    }

    setLoading(true);
    try {
      const appointmentDateTime = new Date(`${selectedDate}T${selectedTime.time}:00`).toISOString();
      if (rescheduleId !== null && rescheduleAppointment) {
        await updateAppointmentMutation.mutateAsync({
          id: rescheduleId,
          data: {
            appointment_datetime: appointmentDateTime,
            notes: notes || undefined,
            status: 'scheduled',
          },
        });
        toast.success('Appointment rescheduled successfully!');
      } else {
        await createAppointmentMutation.mutateAsync({
          counselor_id: selectedCounselor.id,
          appointment_type_id: selectedType.id,
          appointment_datetime: appointmentDateTime,
          notes: notes || undefined,
          status: 'scheduled',
        });
        toast.success('Appointment booked successfully!');
      }

      setSuccess(true);
    } catch (error) {
      console.error('Error booking appointment:', error);
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          toast.error('Please log in again to book an appointment');
          router.push('/signin?callbackUrl=/appointments/book');
        } else if (error.message.includes('conflict') || error.message.includes('already have')) {
          toast.error(
            'You already have an appointment at this time. Please choose a different time slot.',
          );
        } else {
          toast.error(error.message || 'Something went wrong. Please try again.');
        }
      } else {
        toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [
    selectedDate,
    selectedTime,
    selectedCounselor,
    selectedType,
    notes,
    rescheduleId,
    rescheduleAppointment,
    updateAppointmentMutation,
    createAppointmentMutation,
    router,
  ]);

  if (status === 'loading' || status === 'unauthenticated') {
    return <BookingLoadingSkeleton />;
  }

  if (success) {
    return (
      <BookingSuccessView
        selectedCounselor={selectedCounselor}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        selectedType={selectedType}
        onBookAnother={handleBookAnotherAppointment}
      />
    );
  }

  const isRescheduling = rescheduleId !== null && Boolean(rescheduleAppointment);

  return (
    <div className="min-h-screen bg-transparent pt-24 pb-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white">
            {isRescheduling ? 'Reschedule Appointment' : 'Schedule an Appointment'}
          </h1>
          <p className="text-gray-300 mt-2 max-w-xl mx-auto">
            {isRescheduling
              ? `Choose a new date and time for your session with ${rescheduleAppointment?.counselor.name}.`
              : "Book a session with Gadjah Mada Medical Center's psychological services team"}
          </p>
        </div>

        <BookingProgressStepper step={step} />

        <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6 sm:p-8">
          {step === 1 && (
            <DateTimeStep
              currentWeekStart={currentWeekStart}
              weekDates={weekDates}
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              timeSlots={timeSlots}
              onPrevWeek={prevWeek}
              onNextWeek={nextWeek}
              onSelectDate={setDateChoice}
              onSelectTime={setSelectedTime}
              onContinue={() => selectedDate && selectedTime && setStep(2)}
            />
          )}

          {step === 2 && (
            <ProviderTypeStep
              counselors={counselors}
              isLoadingCounselors={isLoadingCounselors}
              selectedCounselor={selectedCounselor}
              onSelectCounselor={setCounselorChoice}
              appointmentTypes={appointmentTypes}
              isLoadingTypes={isLoadingTypes}
              selectedType={selectedType}
              onSelectType={setTypeChoice}
              lockedForReschedule={isRescheduling}
              onBack={() => setStep(1)}
              onContinue={() => selectedCounselor && selectedType && setStep(3)}
            />
          )}

          {step === 3 && (
            <ConfirmBookingStep
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              selectedCounselor={selectedCounselor}
              selectedType={selectedType}
              notes={notes}
              onChangeNotes={setNotesChoice}
              loading={loading}
              onBack={() => setStep(2)}
              onSubmit={handleSubmit}
            />
          )}
        </div>

        <div className="mt-8 text-center text-gray-300 text-sm">
          <p>
            Need assistance? Contact {UGM_GMC.name} at{' '}
            <a href={UGM_GMC.telHref} className="text-[#FFCA40] hover:underline">
              {UGM_GMC.displayPhone}
            </a>{' '}
            ({UGM_GMC.operatingHours})
          </p>
        </div>
      </div>
    </div>
  );
}

export default function BookAppointmentPage() {
  return (
    <Suspense fallback={<BookingLoadingSkeleton />}>
      <BookAppointmentContent />
    </Suspense>
  );
}
