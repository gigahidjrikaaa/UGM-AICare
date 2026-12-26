"use client";

import React from "react";
import { toast } from "react-hot-toast";
import {
  FiBookmark,
  FiCheck,
  FiChevronRight,
  FiExternalLink,
  FiInfo,
  FiLoader,
  FiShield,
  FiUser,
  FiZap,
} from "react-icons/fi";
import { HiOutlineAcademicCap } from "react-icons/hi2";

import type { SimasterImportData } from "../types";

export const ReadyStep = React.memo(function ReadyStep({
  onStart,
  onManual,
}: {
  onStart: () => void;
  onManual: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3">
        <div className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <FiZap className="h-5 w-5 text-[#FFCA40]" />
          <span className="text-sm text-white/80">Impor data dalam hitungan detik</span>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <FiShield className="h-5 w-5 text-green-400" />
          <span className="text-sm text-white/80">Aman & data diproses di browser Anda</span>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <FiCheck className="h-5 w-5 text-blue-400" />
          <span className="text-sm text-white/80">NIM, nama, fakultas, dan jurusan</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#FFCA40] px-6 py-4 font-semibold text-[#232946] transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFD866] hover:shadow-lg hover:shadow-[#FFCA40]/20"
      >
        <HiOutlineAcademicCap className="h-5 w-5" />
        Mulai Import dari SIMASTER
        <FiChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
      </button>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-start gap-3">
          <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />
          <p className="text-xs text-white/50">
            Anda akan diminta login ke SIMASTER di tab baru. Script ekstraksi berjalan
            di browser Anda. Password SIMASTER Anda tidak pernah dibagikan ke kami.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 pt-6">
        <button
          type="button"
          onClick={onManual}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-transparent px-6 py-3 text-sm text-white/60 transition-[border-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/40 hover:text-white/80"
        >
          <FiUser className="h-4 w-4" />
          Atau isi profil manual
        </button>
      </div>
    </div>
  );
});

export const WaitingStep = React.memo(function WaitingStep({
  bookmarkletCode,
  isDragging,
  onDragChange,
  onBack,
}: {
  bookmarkletCode: string;
  isDragging: boolean;
  onDragChange: (dragging: boolean) => void;
  onBack: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border-2 border-dashed border-[#FFCA40]/50 bg-[#FFCA40]/5 p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFCA40] text-sm font-bold text-[#232946]">
            1
          </div>
          <span className="font-medium text-white">Seret tombol ini ke Bookmark Bar</span>
        </div>

        <div className="flex flex-col items-center gap-4">
          <a
            href={bookmarkletCode}
            onClick={(e) => {
              e.preventDefault();
              toast("Seret tombol ini ke bookmark bar browser Anda!", { icon: "👆" });
            }}
            onDragStart={() => onDragChange(true)}
            onDragEnd={() => {
              onDragChange(false);
              toast.success("Bagus! Sekarang buka SIMASTER dan klik bookmark tersebut.", { duration: 5000 });
            }}
            className={`inline-flex cursor-grab items-center gap-2 rounded-lg bg-[#FFCA40] px-5 py-3 font-semibold text-[#232946] shadow-lg transition-[transform,opacity,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:cursor-grabbing ${
              isDragging ? "scale-95 opacity-70" : "hover:scale-105 hover:shadow-xl"
            }`}
            draggable="true"
          >
            <FiBookmark className="h-5 w-5" />
            📥 Import SIMASTER
          </a>

          <div className="flex items-center gap-2 text-xs text-white/50">
            <svg className="h-4 w-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
            </svg>
            Seret ke atas ke bookmark bar
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-white/5 p-3">
          <p className="text-xs text-white/60">
            <strong className="text-white/80">Tidak melihat Bookmark Bar?</strong><br />
            Tekan <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+Shift+B</kbd> (Windows) atau <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">Cmd+Shift+B</kbd> (Mac)
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
            2
          </div>
          <div className="flex-1">
            <p className="font-medium text-white">Buka SIMASTER & Login</p>
            <p className="mt-1 text-sm text-white/60">
              Login dengan akun UGM Anda, lalu buka halaman profil/biodata
            </p>
            <a
              href="https://simaster.ugm.ac.id"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/20"
            >
              <FiExternalLink className="h-4 w-4" />
              Buka SIMASTER
            </a>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
            3
          </div>
          <div>
            <p className="font-medium text-white">Klik Bookmark</p>
            <p className="mt-1 text-sm text-white/60">
              Di halaman profil SIMASTER, klik bookmark &quot;📥 Import SIMASTER&quot; yang sudah disimpan
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
        <div className="flex items-start gap-3">
          <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
          <div>
            <p className="text-sm text-blue-300">
              Setelah klik bookmark di SIMASTER, Anda akan otomatis kembali ke halaman ini dengan data profil Anda.
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full text-center text-sm text-white/40 hover:text-white/60"
      >
        ← Kembali
      </button>
    </div>
  );
});

const PREVIEW_FIELDS: Array<{ key: keyof SimasterImportData; label: string }> = [
  { key: "nim", label: "NIM" },
  { key: "name", label: "Nama" },
  { key: "email", label: "Email" },
  { key: "faculty", label: "Fakultas" },
  { key: "department", label: "Departemen" },
  { key: "major", label: "Program Studi" },
  { key: "batch_year", label: "Angkatan" },
];

export const PreviewStep = React.memo(function PreviewStep({
  importData,
  onConfirm,
  onCancel,
}: {
  importData: SimasterImportData;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4">
        <div className="flex items-center gap-3">
          <FiCheck className="h-5 w-5 text-green-400" />
          <div>
            <p className="font-medium text-green-300">Data Berhasil Diambil!</p>
            <p className="text-sm text-green-300/70">Periksa data di bawah sebelum mengimpor</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {PREVIEW_FIELDS.map(({ key, label }) => {
          const val = importData[key];
          if (!val) return null;
          return (
            <div key={key} className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-3">
              <span className="text-sm text-white/60">{label}</span>
              <span className="font-medium text-white">{val}</span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onConfirm}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-6 py-4 font-semibold text-[#232946] transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFD866]"
      >
        <FiCheck className="h-5 w-5" />
        Konfirmasi & Simpan ke Profil
      </button>

      <button
        type="button"
        onClick={onCancel}
        className="w-full text-center text-sm text-white/40 hover:text-white/60"
      >
        Batalkan
      </button>
    </div>
  );
});

export function ImportingStep() {
  return (
    <div className="space-y-6 text-center">
      <FiLoader className="mx-auto h-12 w-12 animate-spin text-[#FFCA40]" />
      <div>
        <p className="text-lg font-medium text-white">Menyimpan data...</p>
        <p className="mt-2 text-sm text-white/60">Mohon tunggu sebentar</p>
      </div>
    </div>
  );
}

export function SuccessStep() {
  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20">
        <FiCheck className="h-8 w-8 text-green-400" />
      </div>
      <div>
        <p className="text-lg font-medium text-green-300">Import Berhasil!</p>
        <p className="mt-2 text-sm text-white/60">
          Data SIMASTER Anda telah disimpan. Mengalihkan ke profil...
        </p>
      </div>
      <div className="flex justify-center">
        <div className="h-1 w-32 overflow-hidden rounded-full bg-white/10">
          <div className="h-full animate-[progress_2.5s_ease-out_forwards] bg-green-400" />
        </div>
      </div>
    </div>
  );
}
