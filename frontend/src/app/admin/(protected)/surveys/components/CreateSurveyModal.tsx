'use client';

import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useModalA11y } from '@/hooks/useModalA11y';
import { QuestionListEditor } from '@/components/surveys/QuestionListEditor';
import { AdminButton, AdminInput, AdminSelect, AdminSelectOption, AdminTextarea } from '@/components/ui/admin/kit';
import type { NewSurveyState, QuestionErrorMap } from '../types';

interface CreateSurveyModalProps {
  isOpen: boolean;
  newSurvey: NewSurveyState;
  optionInputs: string[];
  errors: QuestionErrorMap;
  categoryOptions: string[];
  onClose: () => void;
  onFieldChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => void;
  onQuestionsChange: (questions: NewSurveyState['questions']) => void;
  onOptionInputsChange: (inputs: string[]) => void;
  onAddQuestion: () => void;
  onRemoveQuestion: (index: number) => void;
  onAddOption: (index: number) => void;
  onRemoveOption: (qIdx: number, optValue: string) => void;
  onSubmit: () => void;
}

export function CreateSurveyModal({
  isOpen,
  newSurvey,
  optionInputs,
  errors,
  categoryOptions,
  onClose,
  onFieldChange,
  onQuestionsChange,
  onOptionInputsChange,
  onAddQuestion,
  onRemoveQuestion,
  onAddOption,
  onRemoveOption,
  onSubmit,
}: CreateSurveyModalProps) {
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
        className="bg-[#0b193d] backdrop-blur-md rounded-xl border border-white/20 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-survey-title"
        ref={modalRef}
        tabIndex={-1}
      >
        <div className="px-6 py-4 border-b border-white/20">
          <h3 id="create-survey-title" className="text-lg font-medium text-white">
            Create New Survey
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-1">
            <label htmlFor="title" className="block text-sm font-medium text-white/70">
              Title
            </label>
            <AdminInput
              id="title"
              name="title"
              type="text"
              value={newSurvey.title}
              onChange={onFieldChange}
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="category" className="block text-sm font-medium text-white/70">
              Category
            </label>
            <AdminSelect
              id="category"
              name="category"
              value={newSurvey.category}
              onChange={onFieldChange}
            >
              <AdminSelectOption value="">Select category</AdminSelectOption>
              {categoryOptions.map((category) => (
                <AdminSelectOption key={category} value={category}>
                  {category}
                </AdminSelectOption>
              ))}
            </AdminSelect>
          </div>
          <div className="space-y-1">
            <label htmlFor="description" className="block text-sm font-medium text-white/70">
              Description
            </label>
            <AdminTextarea
              id="description"
              name="description"
              value={newSurvey.description}
              onChange={onFieldChange}
              className="min-h-[120px]"
            />
          </div>
          <div>
            <h4 className="text-md font-medium text-white mb-2">Questions</h4>
            <QuestionListEditor
              questions={newSurvey.questions}
              optionInputs={optionInputs}
              errors={errors}
              mode="create"
              onQuestionsChange={onQuestionsChange}
              onOptionInputsChange={onOptionInputsChange}
              onAddQuestion={onAddQuestion}
              onRemoveQuestion={onRemoveQuestion}
              onAddOption={onAddOption}
              onRemoveOption={onRemoveOption}
            />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-white/20 flex justify-end space-x-3">
          <AdminButton onClick={onClose}>Cancel</AdminButton>
          <AdminButton variant="primary" onClick={onSubmit}>
            Create
          </AdminButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
