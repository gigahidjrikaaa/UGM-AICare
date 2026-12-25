"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { FiLoader } from "react-icons/fi";
import { HiOutlineAcademicCap } from "react-icons/hi2";

import apiClient from "@/services/api";

import {
  ImportingStep,
  PreviewStep,
  ReadyStep,
  SuccessStep,
  WaitingStep,
} from "./components/SimasterSteps";
import { buildBookmarkletCode, type ImportStep, type SimasterImportData } from "./types";

export default function SimasterImportPage() {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const parsedUrlData = useMemo(() => {
    const dataParam = searchParams.get("data");
    if (!dataParam) {
      return { data: null as SimasterImportData | null, invalid: false };
    }
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(dataParam)))) as SimasterImportData;
      return { data: decoded, invalid: false };
    } catch {
      return { data: null as SimasterImportData | null, invalid: true };
    }
  }, [searchParams]);

  const [stepOverride, setStepOverride] = useState<ImportStep | null>(null);
  const [dataCleared, setDataCleared] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const importData = dataCleared ? null : parsedUrlData.data;
  const currentStep: ImportStep =
    stepOverride ?? (importData ? "preview" : "ready");

  const bookmarkletCode = useMemo(() => {
    const returnUrl = typeof window !== "undefined" ? window.location.origin : "";
    return buildBookmarkletCode(returnUrl);
  }, []);

  useEffect(() => {
    if (parsedUrlData.invalid) {
      toast.error("Data tidak valid. Silakan coba lagi.");
    }
  }, [parsedUrlData.invalid]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  const handleProceedToWaiting = useCallback(() => {
    setStepOverride("waiting");
  }, []);

  const handleConfirmImport = useCallback(async () => {
    if (!importData) return;

    setStepOverride("importing");
    try {
      await apiClient.post("/api/v1/profile/import-simaster", {
        nim: importData.nim,
        name: importData.name,
        email: importData.email,
        faculty: importData.faculty,
        department: importData.department,
        major: importData.major,
        batch_year: importData.batch_year,
      });
      setStepOverride("success");
      toast.success("Data SIMASTER berhasil diimpor!");

      setTimeout(() => {
        router.push("/profile");
      }, 2500);
    } catch (error) {
      console.error("Import failed:", error);
      toast.error("Gagal mengimpor data. Silakan coba lagi.");
      setStepOverride("preview");
    }
  }, [importData, router]);

  const handleCancelPreview = useCallback(() => {
    setDataCleared(true);
    setStepOverride("ready");
    router.replace("/profile/simaster-import");
  }, [router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#232946] via-[#1a1f35] to-[#0d0f1a]">
        <FiLoader className="h-8 w-8 animate-spin text-[#FFCA40]" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#232946] via-[#1a1f35] to-[#0d0f1a]">
      <div className="relative z-10 mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-lg">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFCA40]/20">
              <HiOutlineAcademicCap className="h-8 w-8 text-[#FFCA40]" />
            </div>
            <h1 className="text-2xl font-bold text-white">Import dari SIMASTER</h1>
            <p className="mt-2 text-sm text-white/60">
              Isi profil otomatis dengan data akademik UGM Anda
            </p>
          </div>

          {currentStep === "ready" && (
            <ReadyStep
              onStart={handleProceedToWaiting}
              onManual={() => router.push("/profile")}
            />
          )}

          {currentStep === "waiting" && (
            <WaitingStep
              bookmarkletCode={bookmarkletCode}
              isDragging={isDragging}
              onDragChange={setIsDragging}
              onBack={() => setStepOverride("ready")}
            />
          )}

          {currentStep === "preview" && importData && (
            <PreviewStep
              importData={importData}
              onConfirm={handleConfirmImport}
              onCancel={handleCancelPreview}
            />
          )}

          {currentStep === "importing" && <ImportingStep />}
          {currentStep === "success" && <SuccessStep />}
        </div>
      </div>

      <style jsx>{`
        @keyframes progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
}
