import React from 'react';
import type { Message } from '@/types/chat';
import { InterventionPlan } from '../InterventionPlan';
import { AppointmentCard } from '../AppointmentCard';
import { AgentActivityLog } from '../AgentActivityLog';
import { AikaSchedulingWidget } from '../AikaSchedulingWidget';
import CounselorCard from '../CounselorCard';
import TimeSlotCard from '../TimeSlotCard';

interface ToolCallEntry {
  tool_name?: string;
  result?: {
    counselors?: Array<{ id: number | string; name: string; [key: string]: unknown }>;
    suggestions?: Array<{ time_label: string; datetime: string; [key: string]: unknown }>;
  };
}

interface MessageAttachmentsProps {
  message: Message;
  isUser: boolean;
  toolCalls: ToolCallEntry[];
  widgetAppointment: Message['appointment'] | null;
  shouldShowSchedulingWidget: boolean;
  onCardSelect?: (text: string) => void;
  onCancelAppointment?: (appointmentId: number, reason: string) => Promise<void>;
  onRescheduleAppointment?: (appointmentId: number, newDateTime: string) => Promise<void>;
  onScheduledAppointment: (appointment: Message['appointment']) => void;
}

export const MessageAttachments = React.memo(function MessageAttachments({
  message,
  isUser,
  toolCalls,
  widgetAppointment,
  shouldShowSchedulingWidget,
  onCardSelect,
  onCancelAppointment,
  onRescheduleAppointment,
  onScheduledAppointment,
}: MessageAttachmentsProps) {
  if (isUser || message.isLoading) {
    return null;
  }

  return (
    <>
      {toolCalls.length > 0 && (
        <div className="mt-2 w-full max-w-xs md:max-w-md lg:max-w-lg">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-sm">
            <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
              {toolCalls.map((tool) => {
                if (tool.tool_name === 'get_available_counselors' && tool.result?.counselors) {
                  return tool.result.counselors.map((counselor) => (
                    <CounselorCard
                      key={counselor.id}
                      counselor={counselor as unknown as React.ComponentProps<typeof CounselorCard>['counselor']}
                      onSelect={(c) => onCardSelect?.(`Saya pilih ${c.name} (ID: ${c.id})`)}
                    />
                  ));
                }
                if (tool.tool_name === 'suggest_appointment_times' && tool.result?.suggestions) {
                  return tool.result.suggestions.map((slot, sIdx) => (
                    <TimeSlotCard
                      key={`${slot.datetime}-${sIdx}`}
                      slot={slot as unknown as React.ComponentProps<typeof TimeSlotCard>['slot']}
                      onSelect={(s) =>
                        onCardSelect?.(`Saya pilih waktu ${s.time_label} (${s.datetime})`)
                      }
                    />
                  ));
                }
                return null;
              })}
            </div>
          </div>
        </div>
      )}

      {message.interventionPlan && (
        <div className="max-w-xs md:max-w-md lg:max-w-lg mt-2">
          <InterventionPlan plan={message.interventionPlan} />
        </div>
      )}

      {(message.appointment || widgetAppointment) && (
        <div className="max-w-xs md:max-w-md lg:max-w-lg mt-2">
          <AppointmentCard
            appointment={(message.appointment || widgetAppointment)!}
            onCancel={onCancelAppointment}
            onReschedule={onRescheduleAppointment}
          />
        </div>
      )}

      {shouldShowSchedulingWidget && (
        <div className="max-w-xs md:max-w-md lg:max-w-lg mt-2">
          <AikaSchedulingWidget
            onScheduled={onScheduledAppointment}
            onAikaFollowup={(text) => onCardSelect?.(text)}
          />
        </div>
      )}

      {message.agentActivity && (
        <div className="max-w-xs md:max-w-md lg:max-w-lg mt-2">
          <AgentActivityLog agentActivity={message.agentActivity} />
        </div>
      )}
    </>
  );
});
