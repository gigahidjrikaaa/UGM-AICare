// src/components/features/chat/AppointmentCard.tsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  Edit3,
  AlertCircle,
  Languages,
  Briefcase,
  Phone,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { Appointment } from '@/types/chat';
import { cn } from '@/lib/utils';
import { SEJIWA, UGM_CRISIS_CENTER } from '@/lib/crisisContacts';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import {
  CancelAppointmentDialog,
  RescheduleAppointmentDialog,
} from './AppointmentDialogs';

interface AppointmentCardProps {
  appointment: Appointment;
  onCancel?: (appointmentId: number, reason: string) => void;
  onReschedule?: (appointmentId: number, newDateTime: string) => void;
}

export function AppointmentCard({
  appointment,
  onCancel,
  onReschedule,
}: AppointmentCardProps) {
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [newDateTime, setNewDateTime] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const appointmentDate = parseISO(appointment.appointment_datetime);
  const formattedDate = format(appointmentDate, 'EEEE, dd MMMM yyyy', {
    locale: idLocale,
  });
  const formattedTime = format(appointmentDate, 'HH:mm');

  const statusConfig = {
    scheduled: {
      className: 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]',
      icon: CheckCircle2,
      label: 'Terjadwal',
    },
    completed: {
      className: 'border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]',
      icon: CheckCircle2,
      label: 'Selesai',
    },
    cancelled: {
      className: 'border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]',
      icon: XCircle,
      label: 'Dibatalkan',
    },
    no_show: {
      className: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
      icon: AlertCircle,
      label: 'Tidak Hadir',
    },
  };

  const status = statusConfig[appointment.status];
  const StatusIcon = status.icon;

  const handleCancelSubmit = async () => {
    if (!onCancel || !cancelReason.trim()) return;
    setIsProcessing(true);
    try {
      await onCancel(appointment.id, cancelReason);
      setShowCancelDialog(false);
      setCancelReason('');
    } catch (error) {
      console.error('Failed to cancel appointment:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!onReschedule || !newDateTime) return;
    setIsProcessing(true);
    try {
      await onReschedule(appointment.id, newDateTime);
      setShowRescheduleDialog(false);
      setNewDateTime('');
    } catch (error) {
      console.error('Failed to reschedule appointment:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
      className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/95"
    >
      <div className="border-b border-white/10 bg-[#021029]/80 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-2.5">
            <Calendar className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold text-[#F8FAFC] sm:text-base">
                Konseling Terjadwal
              </h4>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium',
                  status.className,
                )}
              >
                <StatusIcon className="h-3 w-3" aria-hidden="true" />
                {status.label}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Janji temu telah tersimpan. Simpan waktunya dan hadir dengan tenang.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-lg border border-white/10 bg-[#021029] p-2">
            <Calendar className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-medium text-slate-400">Tanggal & Waktu</p>
            <p className="text-sm font-semibold capitalize text-[#F8FAFC]">
              {formattedDate}
            </p>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#FFCA40]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formattedTime} WIB</span>
            </div>
          </div>
        </div>

        {appointment.counselor && (
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-lg border border-white/10 bg-[#021029] p-2">
              <User className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-medium text-slate-400">Psikolog</p>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                {appointment.counselor.full_name}
              </p>
              {appointment.counselor.specialization &&
                appointment.counselor.specialization.length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{appointment.counselor.specialization.join(', ')}</span>
                  </div>
                )}
              {appointment.counselor.languages &&
                appointment.counselor.languages.length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                    <Languages className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{appointment.counselor.languages.join(', ')}</span>
                  </div>
                )}
            </div>
          </div>
        )}

        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-lg border border-white/10 bg-[#021029] p-2">
            <MapPin className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-medium text-slate-400">Lokasi</p>
            <p className="text-sm font-semibold text-[#F8FAFC]">
              {appointment.location || 'GMC - Grhatama Pustaka UGM, Lantai 2'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Jl. Sosio Humaniora, Bulaksumur, Yogyakarta
            </p>
          </div>
        </div>

        {appointment.appointment_type && (
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-lg border border-white/10 bg-[#021029] p-2">
              <Briefcase className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-medium text-slate-400">Jenis Konseling</p>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                {appointment.appointment_type.name}
              </p>
              {appointment.appointment_type.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  {appointment.appointment_type.description}
                </p>
              )}
            </div>
          </div>
        )}

        {appointment.notes && (
          <div className="rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/10 p-3.5">
            <p className="mb-1 text-xs font-semibold text-[#FFCA40]">Catatan</p>
            <p className="text-xs leading-relaxed text-[#EFE6D5]">
              {appointment.notes}
            </p>
          </div>
        )}

        {appointment.status === 'cancelled' && appointment.cancellation_reason && (
          <div className="rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 p-3.5">
            <p className="mb-1 text-xs font-semibold text-[#E88D72]">
              Alasan Pembatalan
            </p>
            <p className="text-xs leading-relaxed text-[#F7C6B6]">
              {appointment.cancellation_reason}
            </p>
          </div>
        )}

        {appointment.status === 'scheduled' && (
          <div className="flex gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setShowRescheduleDialog(true)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-4 py-2.5 text-xs font-semibold text-[#000B1F] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Reschedule
            </button>
            <button
              type="button"
              onClick={() => setShowCancelDialog(true)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 px-4 py-2.5 text-xs font-semibold text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/22 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Batalkan
            </button>
          </div>
        )}

        <div className="space-y-1.5 rounded-xl border border-[#E88D72]/28 bg-[#E88D72]/10 p-3.5">
          <p className="text-xs font-semibold text-[#F7C6B6]">Kontak Darurat</p>
          <p className="flex items-center gap-2 text-xs text-slate-200">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#E88D72]" aria-hidden="true" />
            <span>{UGM_CRISIS_CENTER.title}:</span>
            <a
              href={UGM_CRISIS_CENTER.telHref}
              className={`font-mono font-semibold tabular-nums text-[#F7C6B6] underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline ${FOCUS_RING}`}
            >
              {UGM_CRISIS_CENTER.displayPhone}
            </a>
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-200">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#E88D72]" aria-hidden="true" />
            <span>SEJIWA:</span>
            <a
              href={SEJIWA.telHref}
              aria-label={`${SEJIWA.displayPhone} (${SEJIWA.extensionHintId})`}
              className={`font-mono font-semibold tabular-nums text-[#F7C6B6] underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline ${FOCUS_RING}`}
            >
              {SEJIWA.displayPhone}
            </a>
          </p>
        </div>
      </div>

      <CancelAppointmentDialog
        open={showCancelDialog}
        isProcessing={isProcessing}
        cancelReason={cancelReason}
        onReasonChange={setCancelReason}
        onClose={() => setShowCancelDialog(false)}
        onSubmit={handleCancelSubmit}
      />

      <RescheduleAppointmentDialog
        open={showRescheduleDialog}
        isProcessing={isProcessing}
        newDateTime={newDateTime}
        onDateTimeChange={setNewDateTime}
        onClose={() => setShowRescheduleDialog(false)}
        onSubmit={handleRescheduleSubmit}
      />
    </motion.div>
  );
}
