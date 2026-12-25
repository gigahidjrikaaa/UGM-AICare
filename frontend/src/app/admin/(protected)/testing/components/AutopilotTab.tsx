'use client';

import { FiZap } from 'react-icons/fi';
import {
  SCENARIO_PRESETS,
  type AutopilotActionType,
  type AutopilotRisk,
  type AutopilotScenario,
} from '../types';

interface AutopilotTabProps {
  disabledAction: boolean;
  autopilotScenario: AutopilotScenario;
  actionAType: AutopilotActionType;
  actionARisk: AutopilotRisk;
  actionBType: AutopilotActionType;
  actionBRisk: AutopilotRisk;
  replayTimeoutSeconds: number;
  replayWaitTimeoutSeconds: number;
  replayWaitIntervalSeconds: number;
  autoApproveReplay: boolean;
  onApplyScenarioPreset: (scenario: AutopilotScenario) => void;
  onActionATypeChange: (value: AutopilotActionType) => void;
  onActionARiskChange: (value: AutopilotRisk) => void;
  onActionBTypeChange: (value: AutopilotActionType) => void;
  onActionBRiskChange: (value: AutopilotRisk) => void;
  onReplayTimeoutSecondsChange: (value: number) => void;
  onReplayWaitTimeoutSecondsChange: (value: number) => void;
  onReplayWaitIntervalSecondsChange: (value: number) => void;
  onAutoApproveReplayChange: (value: boolean) => void;
  onRunAutopilotReplay: () => void;
}

const ACTION_TYPES: AutopilotActionType[] = [
  'publish_attestation',
  'mint_badge',
  'create_checkin',
  'create_case',
];

const RISK_LEVELS: AutopilotRisk[] = [
  'none',
  'low',
  'moderate',
  'high',
  'critical',
];

export function AutopilotTab({
  disabledAction,
  autopilotScenario,
  actionAType,
  actionARisk,
  actionBType,
  actionBRisk,
  replayTimeoutSeconds,
  replayWaitTimeoutSeconds,
  replayWaitIntervalSeconds,
  autoApproveReplay,
  onApplyScenarioPreset,
  onActionATypeChange,
  onActionARiskChange,
  onActionBTypeChange,
  onActionBRiskChange,
  onReplayTimeoutSecondsChange,
  onReplayWaitTimeoutSecondsChange,
  onReplayWaitIntervalSecondsChange,
  onAutoApproveReplayChange,
  onRunAutopilotReplay,
}: AutopilotTabProps) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="rounded-lg border border-white/10 bg-white/5 p-3 lg:col-span-2">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
          Autopilot Replay Scenario
        </h2>
        <p className="mb-3 text-xs text-white/60">
          Executes `scripts/replay_autopilot_demo.py` via backend and returns artifact/log tail for judge-ready demo proof with scenario metadata.
        </p>

        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="text-xs text-white/60 sm:col-span-2">
            Scenario Preset
            <select
              value={autopilotScenario}
              onChange={(event) =>
                onApplyScenarioPreset(event.target.value as AutopilotScenario)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-2 text-sm text-white"
            >
              {Object.entries(SCENARIO_PRESETS).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <p className="sm:col-span-2 rounded-md border border-white/10 bg-black/20 p-2 text-xs text-white/70">
            {SCENARIO_PRESETS[autopilotScenario].description}
          </p>
          <label className="text-xs text-white/60">
            Action A Type
            <select
              value={actionAType}
              onChange={(event) =>
                onActionATypeChange(event.target.value as AutopilotActionType)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            >
              {ACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-white/60">
            Action A Risk
            <select
              value={actionARisk}
              onChange={(event) =>
                onActionARiskChange(event.target.value as AutopilotRisk)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            >
              {RISK_LEVELS.map((risk) => (
                <option key={risk} value={risk}>
                  {risk}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-white/60">
            Action B Type
            <select
              value={actionBType}
              onChange={(event) =>
                onActionBTypeChange(event.target.value as AutopilotActionType)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            >
              {ACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-white/60">
            Action B Risk
            <select
              value={actionBRisk}
              onChange={(event) =>
                onActionBRiskChange(event.target.value as AutopilotRisk)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            >
              {RISK_LEVELS.map((risk) => (
                <option key={risk} value={risk}>
                  {risk}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-white/60">
            Process timeout (seconds)
            <input
              type="number"
              min={30}
              max={900}
              value={replayTimeoutSeconds}
              onChange={(event) =>
                onReplayTimeoutSecondsChange(Number(event.target.value) || 240)
              }
              className="mt-1 rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Wait timeout (seconds)
            <input
              type="number"
              min={10}
              max={600}
              value={replayWaitTimeoutSeconds}
              onChange={(event) =>
                onReplayWaitTimeoutSecondsChange(Number(event.target.value) || 90)
              }
              className="mt-1 rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Poll interval (seconds)
            <input
              type="number"
              min={0.2}
              max={10}
              step={0.2}
              value={replayWaitIntervalSeconds}
              onChange={(event) =>
                onReplayWaitIntervalSecondsChange(Number(event.target.value) || 2)
              }
              className="mt-1 rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
          <label className="mb-0.5 inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#001D58]/60 px-2 py-2 text-xs text-white/80">
            <input
              type="checkbox"
              checked={autoApproveReplay}
              onChange={(event) => onAutoApproveReplayChange(event.target.checked)}
            />
            Auto-approve gated actions
          </label>
          <button
            type="button"
            onClick={onRunAutopilotReplay}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/15 px-3 py-2 text-sm text-[#FFCA40] disabled:opacity-50"
          >
            <FiZap /> Run Autopilot Replay
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-white/70">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
          Expected Validation
        </h2>
        <ul className="list-disc space-y-1 pl-4">
          <li>Two actions are enqueued based on selected scenario and action parameters.</li>
          <li>Policy decisions (`allow` / `require_approval`) reflect selected risk levels.</li>
          <li>Tx hashes and explorer links are present once actions are confirmed.</li>
          <li>Artifact includes scenario description and exact parameters used.</li>
        </ul>
      </div>
    </div>
  );
}
