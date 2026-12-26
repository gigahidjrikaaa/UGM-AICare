'use client';

import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { createCampaign, updateCampaign } from '@/services/adminCampaignApi';
import { extractTargetAudienceType } from '@/lib/campaignUtils';
import type {
  Campaign,
  CampaignPriority,
  CampaignStatus,
  CreateCampaignRequest,
  TargetAudience,
} from '@/types/admin/campaigns';
import { BasicInfoFields } from './form/BasicInfoFields';
import { MessageTemplateSection } from './form/MessageTemplateSection';
import { TriggerRulesSection, type CampaignTriggerDraft } from './form/TriggerRulesSection';

export interface CampaignFormModalProps {
  campaign?: Campaign | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function CampaignFormModal({ campaign, onClose, onSuccess }: CampaignFormModalProps) {
  const isEditing = !!campaign;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialTargetAudience = campaign?.target_audience
    ? (extractTargetAudienceType(campaign.target_audience) as TargetAudience) || 'all_users'
    : 'all_users';

  const [name, setName] = useState(campaign?.name || '');
  const [description, setDescription] = useState(campaign?.description || '');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>(initialTargetAudience);
  const [messageTemplate, setMessageTemplate] = useState(campaign?.message_template || '');
  const [status, setStatus] = useState<CampaignStatus>(campaign?.status || 'draft');
  const [priority, setPriority] = useState<CampaignPriority>(campaign?.priority || 'medium');
  const [schedule, setSchedule] = useState(campaign?.schedule || '');
  const [triggers, setTriggers] = useState<CampaignTriggerDraft[]>(
    campaign?.triggers?.map((t) => ({
      trigger_type: t.trigger_type,
      conditions: t.conditions,
      is_active: t.is_active,
    })) || [],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const data: CreateCampaignRequest = {
        name,
        description: description || undefined,
        target_audience: targetAudience,
        message_template: messageTemplate,
        status,
        priority,
        schedule: schedule || undefined,
        triggers: triggers.length > 0 ? triggers : undefined,
      };

      if (isEditing) {
        await updateCampaign(campaign.id, data);
      } else {
        await createCampaign(data);
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save campaign');
    } finally {
      setIsSubmitting(false);
    }
  };

  const addTrigger = useCallback(() => {
    setTriggers((prev) => [
      ...prev,
      {
        trigger_type: 'sentiment_threshold',
        conditions: { operator: 'less_than', value: 50 },
        is_active: true,
      },
    ]);
  }, []);

  const removeTrigger = useCallback((index: number) => {
    setTriggers((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateTrigger = useCallback(
    (index: number, field: keyof CampaignTriggerDraft, value: unknown) => {
      setTriggers((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], [field]: value };
        return updated;
      });
    },
    [],
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-linear-to-br from-[#001a47] to-[#00153a] shadow-2xl"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#001a47]/95 px-6 py-4 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-white">
              {isEditing ? 'Edit Campaign' : 'Create New Campaign'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 transition-colors hover:bg-white/10"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-6 w-6 text-white/60" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
                {error}
              </div>
            )}

            <BasicInfoFields
              name={name}
              description={description}
              targetAudience={targetAudience}
              priority={priority}
              status={status}
              schedule={schedule}
              onNameChange={setName}
              onDescriptionChange={setDescription}
              onTargetAudienceChange={setTargetAudience}
              onPriorityChange={setPriority}
              onStatusChange={setStatus}
              onScheduleChange={setSchedule}
            />

            <MessageTemplateSection
              messageTemplate={messageTemplate}
              onMessageTemplateChange={setMessageTemplate}
            />

            <TriggerRulesSection
              triggers={triggers}
              onAddTrigger={addTrigger}
              onRemoveTrigger={removeTrigger}
              onUpdateTrigger={updateTrigger}
            />

            <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/5 px-6 py-3 font-medium text-white transition-colors hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-[#FFCA40] px-6 py-3 font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/20 transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFCA40]/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : isEditing ? 'Update Campaign' : 'Create Campaign'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
