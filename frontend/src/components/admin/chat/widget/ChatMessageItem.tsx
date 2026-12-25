'use client';

import React from 'react';
import { FiActivity, FiCalendar, FiShield } from 'react-icons/fi';
import CounselorCard, { type Counselor } from '@/components/features/chat/CounselorCard';
import TimeSlotCard, { type TimeSlot } from '@/components/features/chat/TimeSlotCard';
import { pillColor, riskLevelColors, type OrchestrateChatMessage } from './types';

interface ChatMessageItemProps {
  message: OrchestrateChatMessage;
  currentThinking: string | null;
  onCardSelection: (text: string) => void;
}

export const ChatMessageItem = React.memo(function ChatMessageItem({
  message: m,
  currentThinking,
  onCardSelection,
}: ChatMessageItemProps) {
  return (
    <div className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
          m.role === 'user'
            ? 'rounded-tr-none bg-[#FFCA40] text-[#001D58]'
            : 'rounded-tl-none border border-white/5 bg-white/10 text-white/90'
        }`}
      >
        {m.pending && currentThinking ? (
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FFCA40]"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FFCA40]"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FFCA40]"
                style={{ animationDelay: '300ms' }}
              />
            </div>
            <span className="text-xs text-white/60">{currentThinking}</span>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words">{m.content}</p>
        )}

        {m.role === 'assistant' && !m.pending && (
          <div className="mt-2 flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {m.resolvedAgent && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    pillColor[m.resolvedAgent] || 'border-gray-500/40 bg-slate-500/10 text-white/70'
                  }`}
                >
                  {m.resolvedAgent}
                </span>
              )}
              {m.agentsInvoked?.map((agent, idx) => (
                <span
                  key={idx}
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    pillColor[agent] || 'border-gray-500/40 bg-slate-500/10 text-white/70'
                  }`}
                >
                  {agent}
                </span>
              ))}
            </div>

            {m.riskLevel && m.riskLevel !== 'none' && (
              <div
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] ${
                  riskLevelColors[m.riskLevel]?.bg || 'bg-slate-500/10'
                } ${riskLevelColors[m.riskLevel]?.text || 'text-white/70'}`}
              >
                <FiShield className="h-3 w-3" />
                <span className="font-medium">Risk: {m.riskLevel}</span>
                {m.riskScore !== undefined && (
                  <span className="text-white/40">({(m.riskScore * 100).toFixed(0)}%)</span>
                )}
              </div>
            )}

            {typeof m.metrics?.processing_time_ms === 'number' && (
              <span className="text-[10px] text-white/30">
                {m.metrics.processing_time_ms.toFixed(0)}ms
              </span>
            )}
          </div>
        )}
      </div>

      {m.role === 'assistant' && m.interventionPlan && (
        <div className="mt-2 max-w-[90%] rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-xs">
          <div className="mb-2 flex items-center gap-2 font-medium text-green-300">
            <FiActivity className="h-3.5 w-3.5" />
            Intervention Plan
          </div>
          <div className="space-y-1 text-white/70">
            {Boolean(m.interventionPlan.immediate_actions) && (
              <p>
                <span className="text-white/40">Actions:</span>{' '}
                {JSON.stringify(m.interventionPlan.immediate_actions)}
              </p>
            )}
            {m.interventionPlan.priority && (
              <p>
                <span className="text-white/40">Priority:</span> {m.interventionPlan.priority}
              </p>
            )}
          </div>
        </div>
      )}

      {m.role === 'assistant' && m.appointment && (
        <div className="mt-2 max-w-[90%] rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs">
          <div className="mb-2 flex items-center gap-2 font-medium text-blue-300">
            <FiCalendar className="h-3.5 w-3.5" />
            Appointment Created
          </div>
          <div className="space-y-1 text-white/70">
            {m.appointment.counselor?.full_name && (
              <p>
                <span className="text-white/40">Counselor:</span> {m.appointment.counselor.full_name}
              </p>
            )}
            {m.appointment.appointment_datetime && (
              <p>
                <span className="text-white/40">Time:</span>{' '}
                {new Date(m.appointment.appointment_datetime).toLocaleString('id-ID')}
              </p>
            )}
            {m.appointment.status && (
              <p>
                <span className="text-white/40">Status:</span> {m.appointment.status}
              </p>
            )}
          </div>
        </div>
      )}

      {m.role === 'assistant' && Array.isArray(m.metrics?.tool_calls) && (
        <div className="custom-scrollbar mt-2 w-full overflow-x-auto pb-2">
          <div className="flex gap-3 px-1">
            {m.metrics.tool_calls.map((tool: Record<string, unknown>) => {
              const toolResult = tool.result as Record<string, unknown> | undefined;
              if (tool.tool_name === 'get_available_counselors' && toolResult?.counselors) {
                return (toolResult.counselors as Counselor[]).map((counselor) => (
                  <CounselorCard
                    key={counselor.id}
                    counselor={counselor}
                    onSelect={(c: Counselor) => onCardSelection(`Saya pilih ${c.name} (ID: ${c.id})`)}
                  />
                ));
              }
              if (tool.tool_name === 'suggest_appointment_times' && toolResult?.suggestions) {
                return (toolResult.suggestions as TimeSlot[]).map((slot, sIdx: number) => (
                  <TimeSlotCard
                    key={sIdx}
                    slot={slot}
                    onSelect={(s: TimeSlot) =>
                      onCardSelection(`Saya pilih waktu ${s.time_label} (${s.datetime})`)
                    }
                  />
                ));
              }
              return null;
            })}
          </div>
        </div>
      )}
    </div>
  );
});
