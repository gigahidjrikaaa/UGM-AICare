'use client';

import React from 'react';
import { Edit3, XCircle } from 'lucide-react';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import {
  FOCUS_RING,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';

interface CancelAppointmentDialogProps {
  open: boolean;
  isProcessing: boolean;
  cancelReason: string;
  onReasonChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function CancelAppointmentDialog({
  open,
  isProcessing,
  cancelReason,
  onReasonChange,
  onClose,
  onSubmit,
}: CancelAppointmentDialogProps) {
  return (
    <AccessibleDialog
      open={open}
      onClose={() => {
        if (!isProcessing) onClose();
      }}
      size="md"
      title="Batalkan Janji Temu"
      description="Apakah kamu yakin ingin membatalkan jadwal ini?"
      icon={
        <div className="rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 p-2">
          <XCircle className="h-5 w-5 text-[#E88D72]" aria-hidden="true" />
        </div>
      }
      closeLabel="Tutup"
      panelClassName="border-white/10 bg-[#04112E]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className={`min-h-11 rounded-xl border border-white/15 bg-transparent px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isProcessing || !cancelReason.trim()}
            className={`min-h-11 rounded-xl border border-[#E88D72]/40 bg-[#E88D72]/20 px-4 py-2 text-sm font-semibold text-[#F7C6B6] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/30 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            {isProcessing ? 'Membatalkan...' : 'Ya, Batalkan'}
          </button>
        </>
      }
    >
      <div>
        <label
          htmlFor="cancel-appointment-reason"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          Alasan Pembatalan
        </label>
        <textarea
          id="cancel-appointment-reason"
          value={cancelReason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="Jelaskan singkat alasan pembatalan"
          className={`${SANCTUARY_SURFACES.input} resize-none`}
          rows={3}
          disabled={isProcessing}
        />
      </div>
    </AccessibleDialog>
  );
}

interface RescheduleAppointmentDialogProps {
  open: boolean;
  isProcessing: boolean;
  newDateTime: string;
  onDateTimeChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function RescheduleAppointmentDialog({
  open,
  isProcessing,
  newDateTime,
  onDateTimeChange,
  onClose,
  onSubmit,
}: RescheduleAppointmentDialogProps) {
  return (
    <AccessibleDialog
      open={open}
      onClose={() => {
        if (!isProcessing) onClose();
      }}
      size="md"
      title="Reschedule Janji Temu"
      description="Pilih tanggal dan waktu baru untuk sesi konseling."
      icon={
        <div className="rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-2">
          <Edit3 className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
        </div>
      }
      closeLabel="Tutup"
      panelClassName="border-white/10 bg-[#04112E]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className={`min-h-11 rounded-xl border border-white/15 bg-transparent px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isProcessing || !newDateTime}
            className={`min-h-11 rounded-xl bg-[#FFCA40] px-4 py-2 text-sm font-semibold text-[#000B1F] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            {isProcessing ? 'Menyimpan...' : 'Simpan Jadwal'}
          </button>
        </>
      }
    >
      <div>
        <label
          htmlFor="reschedule-datetime"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          Tanggal & Waktu Baru
        </label>
        <input
          id="reschedule-datetime"
          type="datetime-local"
          value={newDateTime}
          onChange={(e) => onDateTimeChange(e.target.value)}
          className={SANCTUARY_SURFACES.input}
          disabled={isProcessing}
          aria-label="Pilih tanggal dan waktu baru"
        />
      </div>
    </AccessibleDialog>
  );
}
