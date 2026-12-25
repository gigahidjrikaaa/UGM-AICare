'use client';

import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import {
  type AutopilotReplayRequest,
  type FullUserFlowSimulationResponse,
  runAutopilotReplay,
  runRQ1BatchTest,
  runRQ2Validation,
  runRQ3Generate,
  runRQ3PrivacyTest,
  simulateConversation,
  simulateFullUserFlow,
  simulateRealChat,
} from '@/services/adminTestingApi';
import {
  SCENARIO_PRESETS,
  stringify,
  type AutopilotActionType,
  type AutopilotRisk,
  type AutopilotScenario,
  type TerminalEntry,
} from '../types';

const DEFAULT_FULL_FLOW_MESSAGES =
  'Aku ngerasa semuanya berat banget minggu ini\nAku jadi susah tidur dan panik tiap malam\nAku takut aku nggak kuat ngejalanin ini';

interface UseTestingSimulationsParams {
  selectedUserId: number;
  appendTerminal: (level: TerminalEntry['level'], message: string) => void;
  runAction: (name: string, fn: () => Promise<unknown>) => Promise<void>;
  setLoadingAction: (action: string | null) => void;
  refreshBackendLogs: () => Promise<void>;
}

export function useTestingSimulations({
  selectedUserId,
  appendTerminal,
  runAction,
  setLoadingAction,
  refreshBackendLogs,
}: UseTestingSimulationsParams) {
  const [replayTimeoutSeconds, setReplayTimeoutSeconds] = useState(240);
  const [autopilotScenario, setAutopilotScenario] =
    useState<AutopilotScenario>('attestation_pipeline');
  const [actionAType, setActionAType] = useState<AutopilotActionType>(
    SCENARIO_PRESETS.attestation_pipeline.actionAType,
  );
  const [actionARisk, setActionARisk] = useState<AutopilotRisk>(
    SCENARIO_PRESETS.attestation_pipeline.actionARisk,
  );
  const [actionBType, setActionBType] = useState<AutopilotActionType>(
    SCENARIO_PRESETS.attestation_pipeline.actionBType,
  );
  const [actionBRisk, setActionBRisk] = useState<AutopilotRisk>(
    SCENARIO_PRESETS.attestation_pipeline.actionBRisk,
  );
  const [autoApproveReplay, setAutoApproveReplay] = useState(true);
  const [replayWaitTimeoutSeconds, setReplayWaitTimeoutSeconds] = useState(90);
  const [replayWaitIntervalSeconds, setReplayWaitIntervalSeconds] = useState(2);

  const [fullFlowMessages, setFullFlowMessages] = useState(DEFAULT_FULL_FLOW_MESSAGES);
  const [latestFullFlowResult, setLatestFullFlowResult] =
    useState<FullUserFlowSimulationResponse | null>(null);

  const onConversationScenario = useCallback(async () => {
    if (!selectedUserId) {
      toast.error('Please select a test user first');
      return;
    }
    await runAction('simulate conversation (STA classification)', () =>
      simulateConversation({
        user_id: selectedUserId,
        auto_classify: true,
        messages: [
          'Aku lagi capek banget sama deadline tugas, rasanya ga sanggup',
          'Tidurku berantakan dan jadi sulit fokus kuliah',
        ],
      }),
    );
  }, [runAction, selectedUserId]);

  const onRealChatScenario = useCallback(async () => {
    if (!selectedUserId) {
      toast.error('Please select a test user first');
      return;
    }
    await runAction('simulate real chat (Aika + STA/TCA)', () =>
      simulateRealChat({
        user_id: selectedUserId,
        user_messages: [
          'Aku merasa gagal terus belakangan ini',
          'Aku jadi cemas tiap malam mikirin skripsi',
          'Bisa bantu aku langkah kecil buat hari ini?',
        ],
        enable_sta: true,
        enable_sca: true,
      }),
    );
  }, [runAction, selectedUserId]);

  const onRunFullUserFlow = useCallback(async () => {
    if (!selectedUserId) {
      toast.error('Please select a test user first');
      return;
    }
    const userMessages = fullFlowMessages
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 20);
    if (userMessages.length === 0) {
      toast.error('Please provide at least one message for simulation');
      return;
    }

    const actionName = 'simulate full user flow (chat -> escalation -> assignment)';
    setLoadingAction(actionName);
    appendTerminal('info', `$ ${actionName}`);
    try {
      const result = await simulateFullUserFlow({
        user_id: selectedUserId,
        user_messages: userMessages,
        enable_sta: true,
        enable_sca: true,
      });
      setLatestFullFlowResult(result);
      appendTerminal('success', stringify(result));
    } catch (error) {
      console.error(error);
      appendTerminal(
        'error',
        error instanceof Error ? error.message : 'Unknown error',
      );
      toast.error(`${actionName} failed`);
    } finally {
      setLoadingAction(null);
    }
  }, [appendTerminal, fullFlowMessages, selectedUserId, setLoadingAction]);

  const onRunAutopilotReplay = useCallback(async () => {
    const payload: AutopilotReplayRequest = {
      scenario: autopilotScenario,
      action_a_type: actionAType,
      action_a_risk: actionARisk,
      action_b_type: actionBType,
      action_b_risk: actionBRisk,
      auto_approve: autoApproveReplay,
      wait_timeout_seconds: replayWaitTimeoutSeconds,
      wait_interval_seconds: replayWaitIntervalSeconds,
    };
    await runAction('run autopilot replay', () =>
      runAutopilotReplay(replayTimeoutSeconds, payload),
    );
    await refreshBackendLogs();
  }, [
    actionARisk,
    actionAType,
    actionBRisk,
    actionBType,
    autoApproveReplay,
    autopilotScenario,
    refreshBackendLogs,
    replayTimeoutSeconds,
    replayWaitIntervalSeconds,
    replayWaitTimeoutSeconds,
    runAction,
  ]);

  const applyScenarioPreset = useCallback((scenario: AutopilotScenario) => {
    const preset = SCENARIO_PRESETS[scenario];
    setAutopilotScenario(scenario);
    setActionAType(preset.actionAType);
    setActionARisk(preset.actionARisk);
    setActionBType(preset.actionBType);
    setActionBRisk(preset.actionBRisk);
  }, []);

  const onRunRQ1 = useCallback(
    () => runAction('run RQ1 batch test', runRQ1BatchTest),
    [runAction],
  );
  const onRunRQ2 = useCallback(
    () => runAction('run RQ2 orchestration validation', runRQ2Validation),
    [runAction],
  );
  const onRunRQ3Generate = useCallback(
    () => runAction('run RQ3 coaching generation', runRQ3Generate),
    [runAction],
  );
  const onRunRQ3Privacy = useCallback(
    () => runAction('run RQ3 privacy preservation', runRQ3PrivacyTest),
    [runAction],
  );

  return {
    replayTimeoutSeconds,
    setReplayTimeoutSeconds,
    autopilotScenario,
    actionAType,
    setActionAType,
    actionARisk,
    setActionARisk,
    actionBType,
    setActionBType,
    actionBRisk,
    setActionBRisk,
    autoApproveReplay,
    setAutoApproveReplay,
    replayWaitTimeoutSeconds,
    setReplayWaitTimeoutSeconds,
    replayWaitIntervalSeconds,
    setReplayWaitIntervalSeconds,
    fullFlowMessages,
    setFullFlowMessages,
    latestFullFlowResult,
    onConversationScenario,
    onRealChatScenario,
    onRunFullUserFlow,
    onRunAutopilotReplay,
    applyScenarioPreset,
    onRunRQ1,
    onRunRQ2,
    onRunRQ3Generate,
    onRunRQ3Privacy,
  };
}
