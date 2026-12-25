'use client';

import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useModalA11y } from '@/hooks/useModalA11y';
import type { SurveyResponse } from '@/services/surveyApi';
import { AdminButton } from '@/components/ui/admin/kit';

interface SurveyResultsModalProps {
  isOpen: boolean;
  results: SurveyResponse[];
  onClose: () => void;
}

export function SurveyResultsModal({
  isOpen,
  results,
  onClose,
}: SurveyResultsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  useModalA11y(isOpen, modalRef, onClose);

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
      role="presentation"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0b193d] backdrop-blur-md rounded-xl border border-white/20 shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="results-survey-title"
        ref={modalRef}
        tabIndex={-1}
      >
        <div className="px-6 py-4 border-b border-white/20">
          <h3 id="results-survey-title" className="text-lg font-medium text-white">
            Survey Results
          </h3>
        </div>
        <div className="p-6">
          {results.length > 0 ? (
            <div className="space-y-4">
              {results.map((response) => (
                <div
                  key={response.id}
                  className="p-4 border border-white/20 rounded-lg bg-white/5"
                >
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-medium text-white">
                      User ID: {response.user_id}
                    </p>
                    <p className="text-xs text-white/50">
                      {new Date(response.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {response.answers.map((answer) => (
                      <div key={answer.id}>
                        <p className="text-sm font-medium text-white/70">
                          {answer.question_text}
                        </p>
                        <p className="text-sm text-white">{answer.answer_text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-white/50">
              No results found for this survey.
            </p>
          )}
        </div>
        <div className="px-6 py-4 border-t border-white/20 flex justify-end">
          <AdminButton onClick={onClose}>Close</AdminButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
