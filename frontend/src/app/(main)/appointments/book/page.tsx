"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { addDays, addWeeks, startOfWeek } from 'date-fns';
import { toast } from 'react-hot-toast';
import {
  useCreateAppointment,
  useCounselorOptions,
  useAppointmentTypes,
} from '@/hooks/useAppointments';
import type { AppointmentType, Counselor } from '@/lib/appointments-api';
import { generateTimeSlots, type TimeSlotOption } from './constants';
import { BookingSuccessView } from './components/BookingSuccessView';
import { BookingProgressStepper } from './components/BookingProgressStepper';
import { DateTimeStep } from './components/DateTimeStep';
import { ProviderTypeStep } from './components/ProviderTypeStep';
import { ConfirmBookingStep } from './components/ConfirmBookingStep';

export default function BookAppointmentPage() {
  const { status } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<TimeSlotOption | null>(null);
  const [selectedCounselor, setSelectedCounselor] = useState<Counselor | null>(null);
  const [selectedType, setSelectedType] = useState<AppointmentType | null>(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 }),
  );
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const createAppointmentMutation = useCreateAppointment();
  const { data: counselors = [], isLoading: isLoadingCounselors } = useCounselorOptions(true);
  const { data: appointmentTypes = [], isLoading: isLoadingTypes } = useAppointmentTypes();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/signin?callbackUrl=/appointments');
    }
  }, [status, router]);

  const timeSlots = useMemo(
    () => (selectedDate ? generateTimeSlots(selectedDate) : []),
    [selectedDate],
  );

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i)),
    [currentWeekStart],
  );

  const nextWeek = useCallback(() => {
    setCurrentWeekStart((prev) => addWeeks(prev, 1));
  }, []);

  const prevWeek = useCallback(() => {
    setCurrentWeekStart((prev) => (prev > new Date() ? addWeeks(prev, -1) : prev));
  }, []);

  const handleBookAnotherAppointment = useCallback(() => {
    setStep(1);
    setSelectedDate(null);
    setSelectedTime(null);
    setSelectedCounselor(null);
    setSelectedType(null);
    setNotes('');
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
      await createAppointmentMutation.mutateAsync({
        counselor_id: selectedCounselor.id,
        appointment_type_id: selectedType.id,
        appointment_datetime: appointmentDateTime,
        notes: notes || undefined,
        status: 'scheduled',
      });

      setSuccess(true);
      toast.success('Appointment booked successfully!');
    } catch (error) {
      console.error('Error booking appointment:', error);
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          toast.error('Please log in again to book an appointment');
          router.push('/login');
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
  }, [selectedDate, selectedTime, selectedCounselor, selectedType, notes, createAppointmentMutation, router]);

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] p-6 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-white/20 mb-4" />
          <div className="h-4 w-48 bg-white/20 rounded mb-2" />
          <div className="h-3 w-32 bg-white/10 rounded" />
        </div>
      </div>
    );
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] pt-24 pb-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white">Schedule an Appointment</h1>
          <p className="text-gray-300 mt-2 max-w-xl mx-auto">
            Book a session with Gadjah Mada Medical Center&apos;s psychological services team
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
              onSelectDate={setSelectedDate}
              onSelectTime={setSelectedTime}
              onContinue={() => selectedDate && selectedTime && setStep(2)}
            />
          )}

          {step === 2 && (
            <ProviderTypeStep
              counselors={counselors}
              isLoadingCounselors={isLoadingCounselors}
              selectedCounselor={selectedCounselor}
              onSelectCounselor={setSelectedCounselor}
              appointmentTypes={appointmentTypes}
              isLoadingTypes={isLoadingTypes}
              selectedType={selectedType}
              onSelectType={setSelectedType}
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
              onChangeNotes={setNotes}
              loading={loading}
              onBack={() => setStep(2)}
              onSubmit={handleSubmit}
            />
          )}
        </div>

        <div className="mt-8 text-center text-gray-400 text-sm">
          <p>
            Need assistance? Contact the UGM Medical Center at{' '}
            <a href="tel:+62274123456" className="text-[#FFCA40] hover:underline">
              +62 274 123456
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
