'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  SparklesIcon,
  CalendarIcon,
  ClockIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';
import { EASE } from './primitives';

interface GenerateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (params: GenerateReportParams) => Promise<void>;
}

export interface GenerateReportParams {
  report_type: 'weekly' | 'monthly' | 'ad_hoc';
  period_start?: string; // ISO datetime
  period_end?: string; // ISO datetime
  use_llm?: boolean; // Whether to use Gemini LLM for intelligent analysis
}

export function GenerateReportModal({ isOpen, onClose, onGenerate }: GenerateReportModalProps) {
  const [reportType, setReportType] = useState<'weekly' | 'monthly' | 'ad_hoc'>('ad_hoc');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [useLLM, setUseLLM] = useState(true); // Default to using LLM
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsGenerating(true);

    try {
      const params: GenerateReportParams = {
        report_type: reportType,
        use_llm: useLLM,
      };

      // Add dates if provided (for ad_hoc or overriding defaults)
      if (periodStart) {
        params.period_start = new Date(periodStart).toISOString();
      }
      if (periodEnd) {
        params.period_end = new Date(periodEnd).toISOString();
      }

      await onGenerate(params);

      // Reset form and close
      setReportType('ad_hoc');
      setPeriodStart('');
      setPeriodEnd('');
      setUseLLM(true);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  // Get default date ranges based on report type
  const getDefaultDates = () => {
    const now = new Date();
    const start = new Date();

    if (reportType === 'weekly') {
      start.setDate(now.getDate() - 7);
    } else if (reportType === 'monthly') {
      start.setDate(now.getDate() - 30);
    } else {
      start.setDate(now.getDate() - 7);
    }

    return {
      start: start.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0],
    };
  };

  const defaultDates = getDefaultDates();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#021029]/80"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 6 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)]"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]">
                      <SparklesIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-[#F8FAFC]">Generate IA Report</h2>
                      <p className="text-xs text-slate-400">AI-powered Insights Agent analysis</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
                    disabled={isGenerating}
                    aria-label="Close report modal"
                  >
                    <XMarkIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5 p-6">
                  <div>
                    <label className="mb-2.5 block text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                      Report Type
                    </label>
                    <div className="flex items-center rounded-xl border border-white/10 bg-[#071A42]/90 p-1">
                      {(['weekly', 'monthly', 'ad_hoc'] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setReportType(type)}
                          className={`relative flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
                            reportType === type
                              ? 'text-[#000B1F]'
                              : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
                          }`}
                        >
                          {reportType === type && (
                            <motion.span
                              layoutId="report-type-pill"
                              transition={{ duration: 0.2, ease: EASE }}
                              className="absolute inset-0 rounded-lg bg-[#FFCA40]"
                            />
                          )}
                          <span className="relative">
                            {type === 'ad_hoc' ? 'Custom' : type.charAt(0).toUpperCase() + type.slice(1)}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {reportType === 'weekly' && 'Analyze data from the last 7 days'}
                      {reportType === 'monthly' && 'Analyze data from the last 30 days'}
                      {reportType === 'ad_hoc' && 'Create a custom report with your own date range'}
                    </p>
                  </div>

                  {/* LLM Toggle */}
                  <div className="rounded-xl bg-[#021029]/70 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]">
                          <CpuChipIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <label htmlFor="use-llm" className="cursor-pointer text-sm font-medium text-[#F8FAFC]">
                            Gemini AI Analysis
                          </label>
                          <p className="text-xs leading-snug text-slate-400">
                            Intelligent summaries, pattern recognition, and recommendations
                          </p>
                        </div>
                      </div>
                      <button
                        id="use-llm"
                        type="button"
                        role="switch"
                        aria-checked={useLLM}
                        onClick={() => setUseLLM(!useLLM)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
                          useLLM ? 'bg-[#FFCA40]' : 'bg-white/15'
                        }`}
                      >
                        <span
                          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                            useLLM ? 'translate-x-5 bg-[#000B1F]' : 'translate-x-0 bg-slate-300'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Date Range */}
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="period-start" className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                        <span className="flex items-center gap-2">
                          <CalendarIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          Period Start Date
                        </span>
                      </label>
                      <input
                        id="period-start"
                        type="date"
                        value={periodStart || defaultDates.start}
                        onChange={(e) => setPeriodStart(e.target.value)}
                        className="w-full min-h-11 rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2.5 text-sm text-[#F8FAFC] outline-none transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [color-scheme:dark] focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25"
                      />
                      <p className="mt-1.5 text-xs text-slate-400">
                        Leave blank to use default ({reportType === 'weekly' ? '7' : reportType === 'monthly' ? '30' : '7'} days ago)
                      </p>
                    </div>

                    <div>
                      <label htmlFor="period-end" className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                        <span className="flex items-center gap-2">
                          <CalendarIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          Period End Date
                        </span>
                      </label>
                      <input
                        id="period-end"
                        type="date"
                        value={periodEnd || defaultDates.end}
                        onChange={(e) => setPeriodEnd(e.target.value)}
                        className="w-full min-h-11 rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2.5 text-sm text-[#F8FAFC] outline-none transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [color-scheme:dark] focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25"
                      />
                      <p className="mt-1.5 text-xs text-slate-400">
                        Leave blank to use current date/time
                      </p>
                    </div>
                  </div>

                  {/* Preview Info */}
                  <div className="flex items-start gap-3 rounded-xl border border-[#FFCA40]/28 bg-[#FFCA40]/10 p-4">
                    <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
                    <div className="flex-1">
                      <p className="mb-1 text-sm font-medium text-[#F8FAFC]">Report Preview</p>
                      <p className="text-xs leading-relaxed text-slate-300">
                        This will analyze <strong className="text-[#F8FAFC]">{reportType === 'weekly' ? '7' : reportType === 'monthly' ? '30' : 'custom'}</strong> days
                        of triage assessments, generate trending topics, calculate sentiment scores,
                        and identify high-risk cases.
                        {useLLM && (
                          <span className="mt-1 block text-[#8BB8E8]">
                            Gemini will provide intelligent summaries, pattern recognition, and actionable recommendations.
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div role="alert" className="rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 p-4">
                      <p className="text-sm text-[#F7C6B6]">{error}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={isGenerating}
                      className="flex-1 min-h-11 rounded-xl border border-white/20 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-200 transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isGenerating}
                      className="flex flex-1 min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-4 py-2.5 text-sm font-semibold text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] transition-[background-color,opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isGenerating ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#000B1F]/30 border-t-[#000B1F] motion-reduce:animate-none" aria-hidden="true" />
                          {useLLM ? 'AI Analyzing…' : 'Generating…'}
                        </>
                      ) : (
                        <>
                          <SparklesIcon className="h-4 w-4" aria-hidden="true" />
                          Generate Report
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
