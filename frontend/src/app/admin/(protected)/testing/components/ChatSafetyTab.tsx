'use client';

import { FiPlay, FiSearch, FiUsers, FiZap } from 'react-icons/fi';

interface ChatSafetyTabProps {
  disabledAction: boolean;
  fullFlowMessages: string;
  onFullFlowMessagesChange: (value: string) => void;
  onRunFullUserFlow: () => void;
  onRealChatScenario: () => void;
  onConversationScenario: () => void;
  onListUsers: () => void;
}

export function ChatSafetyTab({
  disabledAction,
  fullFlowMessages,
  onFullFlowMessagesChange,
  onRunFullUserFlow,
  onRealChatScenario,
  onConversationScenario,
  onListUsers,
}: ChatSafetyTabProps) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="rounded-lg border border-white/10 bg-white/5 p-3 lg:col-span-2">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
          Full User Flow Simulation
        </h2>
        <p className="mb-3 text-xs text-white/60">
          Runs one end-to-end flow: simulate chat, inspect AI response, verify escalation, check assigned counselor, and confirm counselor visibility.
        </p>
        <label className="text-xs text-white/60">
          User messages (one line = one chat turn)
          <textarea
            rows={5}
            value={fullFlowMessages}
            onChange={(event) => onFullFlowMessagesChange(event.target.value)}
            className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-2 text-sm text-white"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRunFullUserFlow}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/15 px-3 py-2 text-sm text-[#FFCA40] disabled:opacity-50"
          >
            <FiZap /> Run Full User Flow
          </button>
          <button
            type="button"
            onClick={onRealChatScenario}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300 disabled:opacity-50"
          >
            <FiPlay /> Real Chat Only
          </button>
          <button
            type="button"
            onClick={onConversationScenario}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <FiSearch /> STA Classification Only
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-white/70">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
          Validation Checklist
        </h2>
        <ul className="list-disc space-y-1 pl-4">
          <li>AI returns responses for each user turn.</li>
          <li>Escalation is detected or skipped based on risk outcome.</li>
          <li>If escalated, case id and assignment are returned.</li>
          <li>Counselor visibility check confirms case appears in counselor page flow.</li>
          <li>Autopilot actions for the same session are listed.</li>
        </ul>
        <button
          type="button"
          onClick={onListUsers}
          disabled={disabledAction}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          <FiUsers /> Validate User Pool
        </button>
      </div>
    </div>
  );
}
