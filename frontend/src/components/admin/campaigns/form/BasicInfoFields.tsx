'use client';

import React from 'react';
import {
  TARGET_AUDIENCE_LABELS,
  type CampaignPriority,
  type CampaignStatus,
  type TargetAudience,
} from '@/types/admin/campaigns';

interface BasicInfoFieldsProps {
  name: string;
  description: string;
  targetAudience: TargetAudience;
  priority: CampaignPriority;
  status: CampaignStatus;
  schedule: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onTargetAudienceChange: (value: TargetAudience) => void;
  onPriorityChange: (value: CampaignPriority) => void;
  onStatusChange: (value: CampaignStatus) => void;
  onScheduleChange: (value: string) => void;
}

export function BasicInfoFields({
  name,
  description,
  targetAudience,
  priority,
  status,
  schedule,
  onNameChange,
  onDescriptionChange,
  onTargetAudienceChange,
  onPriorityChange,
  onStatusChange,
  onScheduleChange,
}: BasicInfoFieldsProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Basic Information</h3>

      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-medium text-white/80">
          Campaign Name *
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          required
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          placeholder="e.g., Weekly Mental Health Check-in"
        />
      </div>

      <div>
        <label htmlFor="description" className="mb-2 block text-sm font-medium text-white/80">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          placeholder="Describe the purpose of this campaign..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="target-audience" className="mb-2 block text-sm font-medium text-white/80">
            Target Audience *
          </label>
          <select
            id="target-audience"
            value={targetAudience}
            onChange={(e) => onTargetAudienceChange(e.target.value as TargetAudience)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          >
            {Object.entries(TARGET_AUDIENCE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="priority" className="mb-2 block text-sm font-medium text-white/80">
            Priority
          </label>
          <select
            id="priority"
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value as CampaignPriority)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        <div>
          <label htmlFor="status" className="mb-2 block text-sm font-medium text-white/80">
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as CampaignStatus)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="schedule" className="mb-2 block text-sm font-medium text-white/80">
          Schedule (Cron Expression)
        </label>
        <input
          id="schedule"
          type="text"
          value={schedule}
          onChange={(e) => onScheduleChange(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          placeholder="e.g., 0 10 * * 1 (Every Monday at 10 AM)"
        />
        <p className="mt-1 text-xs text-white/40">
          Optional: Use cron syntax for scheduled execution
        </p>
      </div>
    </div>
  );
}
