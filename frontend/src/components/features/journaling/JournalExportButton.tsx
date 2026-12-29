"use client";

import React, { useState } from 'react';
import { FiDownload, FiFileText, FiFile } from 'react-icons/fi';
import { exportJournalEntries } from '@/services/api';
import { toast } from 'react-hot-toast';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface JournalExportButtonProps {
  className?: string;
}

export default function JournalExportButton({ className = '' }: JournalExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true);
    setIsDropdownOpen(false);

    try {
      const blob = await exportJournalEntries(format);

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;

      const timestamp = new Date().toISOString().split('T')[0];
      a.download = `journal_export_${timestamp}.${format}`;

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(`Journal exported as ${format.toUpperCase()} successfully!`);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export journal. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        disabled={isExporting}
        aria-haspopup="menu"
        aria-expanded={isDropdownOpen}
        className={`inline-flex min-h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-[#071A42]/90 px-3.5 py-2 text-xs font-medium text-[#F8FAFC] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`}
      >
        {isExporting ? (
          <>
            <span
              className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-[#FFCA40]/30 border-t-[#FFCA40] motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <FiDownload className="h-3.5 w-3.5 shrink-0 text-[#FFCA40]" aria-hidden="true" />
            <span>Export Journal</span>
          </>
        )}
      </button>

      {isDropdownOpen && !isExporting && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsDropdownOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="absolute right-0 z-20 mt-2 w-52 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/12 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => handleExport('csv')}
              className={`flex min-h-11 w-full items-center gap-3 border-b border-white/10 px-4 py-3 text-left ${SANCTUARY_MOTION.control} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${FOCUS_RING}`}
            >
              <FiFileText className="h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-[#F8FAFC]">Export as CSV</div>
                <div className="text-xs text-slate-400">Spreadsheet format</div>
              </div>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => handleExport('pdf')}
              className={`flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left ${SANCTUARY_MOTION.control} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${FOCUS_RING}`}
            >
              <FiFile className="h-4 w-4 shrink-0 text-[#E88D72]" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-[#F8FAFC]">Export as PDF</div>
                <div className="text-xs text-slate-400">Print-ready document</div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
