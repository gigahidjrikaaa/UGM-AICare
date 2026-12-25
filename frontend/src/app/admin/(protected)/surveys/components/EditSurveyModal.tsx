'use client';

import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useModalA11y } from '@/hooks/useModalA11y';
import { QuestionListEditor } from '@/components/surveys/QuestionListEditor';
import {
  AdminButton,
  AdminInput,
  AdminSelect,
  AdminSelectOption,
  AdminTextarea,
} from '@/components/ui/admin/kit';
import type { QuestionDraft } from '@/types/surveys';
import type { EditSurveyMeta, QuestionErrorMap } from '../types';

interface EditSurveyModalProps {
  isOpen: boolean;
  editMeta: EditSurveyMeta;
  editQuestions: QuestionDraft[];
  editOptionInputs: string[];
  errors: QuestionErrorMap;
  categoryOptions: string[];
  onClose: () => void;
  onMetaChange: (patch: Partial<EditSurveyMeta>) => void;
  onQuestionsChange: (questions: QuestionDraft[]) => void;
  onOptionInputsChange: (inputs: string[]) => void;
  onAddQuestion: () => void;
  onRemoveQuestion: (index: number) => void;
  onAddOption: (index: number) => void;
  onRemoveOption: (qIdx: number, optValue: string) => void;
  onSubmit: () => void;
}

export function EditSurveyModal({
  isOpen,
  editMeta,
  editQuestions,
  editOptionInputs,
  errors,
  categoryOptions,
  onClose,
  onMetaChange,
  onQuestionsChange,
  onOptionInputsChange,
  onAddQuestion,
  onRemoveQuestion,
  onAddOption,
  onRemoveOption,
  onSubmit,
}: EditSurveyModalProps) {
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
        aria-labelledby="edit-survey-title"
        ref={modalRef}
        tabIndex={-1}
      >
        <div className="px-6 py-4 border-b border-white/20">
          <h3 id="edit-survey-title" className="text-lg font-medium text-white">
            Edit Survey
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-1">
            <label htmlFor="edit-title" className="block text-sm font-medium text-white/70">
              Title
            </label>
            <AdminInput
              id="edit-title"
              name="title"
              type="text"
              value={editMeta.title}
              onChange={(e) => onMetaChange({ title: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="edit-category" className="block text-sm font-medium text-white/70">
              Category
            </label>
            <AdminSelect
              id="edit-category"
              name="category"
              value={editMeta.category}
              onChange={(e) => onMetaChange({ category: e.target.value })}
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
            <label htmlFor="edit-description" className="block text-sm font-medium text-white/70">
              Description
            </label>
            <AdminTextarea
              id="edit-description"
              value={editMeta.description}
              onChange={(e) => onMetaChange({ description: e.target.value })}
              className="min-h-[120px]"
            />
          </div>
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={editMeta.is_active}
                onChange={(e) => onMetaChange({ is_active: e.target.checked })}
                className="h-4 w-4 text-[#FFCA40] focus:ring-[#FFCA40] bg-white/10 border-white/20 rounded"
              />
              <span className="ml-2 text-sm text-white/70">Active</span>
            </label>
          </div>
          <div>
            <h4 className="text-md font-medium text-white mb-2">Questions</h4>
            <QuestionListEditor
              questions={editQuestions}
              optionInputs={editOptionInputs}
              errors={errors}
              mode="edit"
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
            Update
          </AdminButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
