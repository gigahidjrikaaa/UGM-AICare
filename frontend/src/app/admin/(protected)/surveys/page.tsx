'use client';

import { AnimatePresence } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { AdminButton, AdminInput, AdminPageHeader } from '@/components/ui/admin/kit';
import { SurveyMobileList } from './components/SurveyMobileList';
import { SurveyTable } from './components/SurveyTable';
import { CreateSurveyModal } from './components/CreateSurveyModal';
import { EditSurveyModal } from './components/EditSurveyModal';
import { SurveyResultsModal } from './components/SurveyResultsModal';
import { useSurveyManagement } from './hooks/useSurveyManagement';

export default function SurveyManagementPage() {
  const {
    paginated,
    start,
    sort,
    expanded,
    search,
    currentPage,
    totalPages,
    surveyCategoryOptions,
    isCreateModalOpen,
    setIsCreateModalOpen,
    newSurvey,
    optionInputs,
    setOptionInputs,
    createErrors,
    isEditModalOpen,
    selectedSurvey,
    editMeta,
    editQuestions,
    editOptionInputs,
    setEditOptionInputs,
    editErrors,
    isResultsModalOpen,
    setIsResultsModalOpen,
    surveyResults,
    deleteTarget,
    setDeleteTarget,
    setCurrentPage,
    handleSearchChange,
    cycleSort,
    toggleExpanded,
    handleToggleSurveyActive,
    handleEditModalOpen,
    handleEditModalClose,
    handleResultsModalOpen,
    handleNewSurveyChange,
    handleNewSurveyQuestionsChange,
    handleAddQuestion,
    handleRemoveQuestion,
    handleAddOption,
    handleRemoveOption,
    handleCreateSurvey,
    handleEditMetaChange,
    handleEditQuestionsChange,
    handleEditAddQuestion,
    handleEditRemoveQuestion,
    handleEditAddOption,
    handleEditRemoveOption,
    handleUpdateSurvey,
    confirmDeleteSurvey,
  } = useSurveyManagement();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Survey Management"
        subtitle="Create, edit, and review surveys shared with students."
        actions={
          <AdminButton variant="primary" onClick={() => setIsCreateModalOpen(true)}>
            <FiPlus className="h-4 w-4" />
            Create Survey
          </AdminButton>
        }
      />

      <div className="bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 overflow-hidden">
        <div className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <AdminInput
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search surveys by title or description..."
            />
          </div>
        </div>

        <SurveyMobileList
          surveys={paginated}
          startIndex={start}
          onToggleActive={handleToggleSurveyActive}
          onEdit={handleEditModalOpen}
          onViewResponses={handleResultsModalOpen}
          onRequestDelete={setDeleteTarget}
        />

        <SurveyTable
          surveys={paginated}
          startIndex={start}
          sort={sort}
          expanded={expanded}
          onCycleSort={cycleSort}
          onToggleExpanded={toggleExpanded}
          onToggleActive={handleToggleSurveyActive}
          onEdit={handleEditModalOpen}
          onViewResponses={handleResultsModalOpen}
          onRequestDelete={setDeleteTarget}
        />

        <div className="p-4 flex items-center justify-center gap-2">
          <AdminButton
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </AdminButton>
          <span className="text-sm text-white/70">
            Page {currentPage} of {totalPages}
          </span>
          <AdminButton
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </AdminButton>
        </div>
      </div>

      <AnimatePresence>
        <CreateSurveyModal
          isOpen={isCreateModalOpen}
          newSurvey={newSurvey}
          optionInputs={optionInputs}
          errors={createErrors}
          categoryOptions={surveyCategoryOptions}
          onClose={() => setIsCreateModalOpen(false)}
          onFieldChange={handleNewSurveyChange}
          onQuestionsChange={handleNewSurveyQuestionsChange}
          onOptionInputsChange={setOptionInputs}
          onAddQuestion={handleAddQuestion}
          onRemoveQuestion={handleRemoveQuestion}
          onAddOption={handleAddOption}
          onRemoveOption={handleRemoveOption}
          onSubmit={handleCreateSurvey}
        />
      </AnimatePresence>

      <AnimatePresence>
        {selectedSurvey && (
          <EditSurveyModal
            isOpen={isEditModalOpen}
            editMeta={editMeta}
            editQuestions={editQuestions}
            editOptionInputs={editOptionInputs}
            errors={editErrors}
            categoryOptions={surveyCategoryOptions}
            onClose={handleEditModalClose}
            onMetaChange={handleEditMetaChange}
            onQuestionsChange={handleEditQuestionsChange}
            onOptionInputsChange={setEditOptionInputs}
            onAddQuestion={handleEditAddQuestion}
            onRemoveQuestion={handleEditRemoveQuestion}
            onAddOption={handleEditAddOption}
            onRemoveOption={handleEditRemoveOption}
            onSubmit={handleUpdateSurvey}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        <SurveyResultsModal
          isOpen={isResultsModalOpen}
          results={surveyResults}
          onClose={() => setIsResultsModalOpen(false)}
        />
      </AnimatePresence>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Delete Survey"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" permanently? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={confirmDeleteSurvey}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
