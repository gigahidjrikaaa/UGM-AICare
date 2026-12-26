"use client";

import React, { useState } from 'react';
import { FiDownload, FiFileText, FiFile } from 'react-icons/fi';
import { exportJournalEntries } from '@/services/api';
import { toast } from 'react-hot-toast';
import { FOCUS_RING } from '@/components/ui/a11y';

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
      toast.error(`Failed to export journal. Please try again.`);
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
        className={`w-full min-h-11 inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 bg-gradient-to-r from-[#FFCA40]/20 to-[#FFB700]/20 border border-[#FFCA40]/30 text-white rounded-xl hover:from-[#FFCA40]/30 hover:to-[#FFB700]/30 transition-[background-color,border-color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
      >
        {isExporting ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 shrink-0 border-b-2 border-[#FFCA40]" aria-hidden="true"></div>
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <FiDownload className="shrink-0 text-[#FFCA40]" aria-hidden="true" />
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
            className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-2rem)] bg-[#0a1628]/95 backdrop-blur-xl border border-white/20 rounded-xl shadow-xl z-20 overflow-hidden"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => handleExport('csv')}
              className={`w-full min-h-11 px-4 py-3 text-left hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-3 border-b border-white/10 last:border-b-0 ${FOCUS_RING}`}
            >
              <FiFileText className="shrink-0 text-green-400" size={18} aria-hidden="true" />
              <div>
                <div className="font-medium text-white">Export as CSV</div>
                <div className="text-xs text-white/50">Spreadsheet format</div>
              </div>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => handleExport('pdf')}
              className={`w-full min-h-11 px-4 py-3 text-left hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-3 ${FOCUS_RING}`}
            >
              <FiFile className="shrink-0 text-red-400" size={18} aria-hidden="true" />
              <div>
                <div className="font-medium text-white">Export as PDF</div>
                <div className="text-xs text-white/50">Print-ready document</div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
