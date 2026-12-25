'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  cleanupTestingData,
  createTestingUser,
  getTestingLogTail,
  listTestingUsers,
  seedScreeningProfiles,
  seedTestingDatabase,
} from '@/services/adminTestingApi';
import {
  nowTime,
  parseTestUsers,
  stringify,
  type TabKey,
  type TerminalEntry,
  type TestUser,
} from '../types';
import { useTestingSimulations } from './useTestingSimulations';

export function useAdminTesting() {
  const [activeTab, setActiveTab] = useState<TabKey>('core');
  const [terminalEntries, setTerminalEntries] = useState<TerminalEntry[]>([]);
  const [backendLogLines, setBackendLogLines] = useState<string[]>([]);
  const [logContains, setLogContains] = useState('');
  const [autoRefreshLogs, setAutoRefreshLogs] = useState(true);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [testUsers, setTestUsers] = useState<TestUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState(0);

  const [seedUsersCount, setSeedUsersCount] = useState(5);
  const [seedCounselorsCount, setSeedCounselorsCount] = useState(2);
  const [seedAdminsCount, setSeedAdminsCount] = useState(1);
  const [seedScreeningProfilesCount, setSeedScreeningProfilesCount] = useState(12);
  const [seedScreeningAttentionRatio, setSeedScreeningAttentionRatio] = useState(0.35);
  const [seedScreeningIncludeCritical, setSeedScreeningIncludeCritical] = useState(true);

  const appendTerminal = useCallback(
    (level: TerminalEntry['level'], message: string) => {
      setTerminalEntries((prev) => [
        ...prev.slice(-299),
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          time: nowTime(),
          level,
          message,
        },
      ]);
    },
    [],
  );

  const refreshBackendLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);
      const response = await getTestingLogTail({
        lines: 250,
        contains: logContains || undefined,
      });
      setBackendLogLines(response.lines);
    } catch (error) {
      console.error(error);
      appendTerminal(
        'error',
        `Failed to fetch backend logs: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    } finally {
      setLoadingLogs(false);
    }
  }, [appendTerminal, logContains]);

  const refreshTestUsers = useCallback(async () => {
    try {
      const response = await listTestingUsers();
      const parsed = parseTestUsers(response.users);
      setTestUsers(parsed);
      setSelectedUserId((current) =>
        current > 0 && parsed.some((user) => user.id === current)
          ? current
          : (parsed[0]?.id ?? 0),
      );
      appendTerminal('info', `Loaded ${parsed.length} test users`);
    } catch (error) {
      console.error(error);
      appendTerminal(
        'error',
        `Failed to load test users: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }, [appendTerminal]);

  const runAction = useCallback(
    async (name: string, fn: () => Promise<unknown>) => {
      setLoadingAction(name);
      appendTerminal('info', `$ ${name}`);
      try {
        const result = await fn();
        appendTerminal('success', stringify(result));
      } catch (error) {
        console.error(error);
        appendTerminal(
          'error',
          error instanceof Error ? error.message : 'Unknown error',
        );
        toast.error(`${name} failed`);
      } finally {
        setLoadingAction(null);
      }
    },
    [appendTerminal],
  );

  const onSeedDatabase = useCallback(async () => {
    await runAction('seed database', () =>
      seedTestingDatabase({
        users_count: seedUsersCount,
        counselors_count: seedCounselorsCount,
        admins_count: seedAdminsCount,
      }),
    );
    await refreshTestUsers();
  }, [refreshTestUsers, runAction, seedAdminsCount, seedCounselorsCount, seedUsersCount]);

  const onListUsers = useCallback(async () => {
    await runAction('list testing users', async () => {
      const response = await listTestingUsers();
      const parsed = parseTestUsers(response.users);
      setTestUsers(parsed);
      return { total: response.total, users: parsed };
    });
  }, [runAction]);

  const onSeedScreening = useCallback(async () => {
    await runAction('seed screening profiles', () =>
      seedScreeningProfiles({
        profiles_count: seedScreeningProfilesCount,
        include_critical: seedScreeningIncludeCritical,
        requires_attention_ratio: seedScreeningAttentionRatio,
      }),
    );
  }, [
    runAction,
    seedScreeningAttentionRatio,
    seedScreeningIncludeCritical,
    seedScreeningProfilesCount,
  ]);

  const applyScreeningSeedPreset = useCallback(
    (preset: 'balanced' | 'elevated' | 'critical_demo') => {
      if (preset === 'balanced') {
        setSeedScreeningProfilesCount(Math.max(testUsers.length, 12));
        setSeedScreeningAttentionRatio(0.3);
        setSeedScreeningIncludeCritical(false);
        appendTerminal('info', 'Applied screening preset: Balanced cohort');
        return;
      }
      if (preset === 'elevated') {
        setSeedScreeningProfilesCount(Math.max(testUsers.length, 16));
        setSeedScreeningAttentionRatio(0.5);
        setSeedScreeningIncludeCritical(true);
        appendTerminal('info', 'Applied screening preset: Elevated risk cohort');
        return;
      }
      setSeedScreeningProfilesCount(Math.max(testUsers.length, 20));
      setSeedScreeningAttentionRatio(0.75);
      setSeedScreeningIncludeCritical(true);
      appendTerminal('info', 'Applied screening preset: Critical-heavy demo cohort');
    },
    [appendTerminal, testUsers.length],
  );

  const onCleanup = useCallback(async () => {
    await runAction('cleanup testing data', () =>
      cleanupTestingData({
        delete_all_test_users: true,
        delete_conversations: true,
      }),
    );
    await refreshTestUsers();
  }, [refreshTestUsers, runAction]);

  const onCreateUser = useCallback(
    async (role: 'user' | 'counselor' | 'admin') => {
      await runAction(`create ${role} test user`, () =>
        createTestingUser({
          name: `Testing ${role} ${new Date().toISOString().slice(11, 19)}`,
          role,
          major: role === 'user' ? 'Teknik Informatika' : undefined,
          year_of_study: role === 'user' ? '3' : undefined,
          city: 'Yogyakarta',
        }),
      );
      await refreshTestUsers();
    },
    [refreshTestUsers, runAction],
  );

  const onToggleAutoRefresh = useCallback(
    () => setAutoRefreshLogs((prev) => !prev),
    [],
  );
  const onRefreshLogs = useCallback(
    () => void refreshBackendLogs(),
    [refreshBackendLogs],
  );

  useEffect(() => {
    refreshBackendLogs().catch(() => {});
    refreshTestUsers().catch(() => {});
  }, [refreshBackendLogs, refreshTestUsers]);

  useEffect(() => {
    if (!autoRefreshLogs) return;
    const interval = window.setInterval(() => {
      refreshBackendLogs().catch(() => {});
    }, 5000);
    return () => window.clearInterval(interval);
  }, [autoRefreshLogs, refreshBackendLogs]);

  const loadingLabel = useMemo(
    () => (loadingAction ? `Running: ${loadingAction}` : 'Idle'),
    [loadingAction],
  );
  const selectedUser = useMemo(
    () => testUsers.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, testUsers],
  );
  const disabledAction = Boolean(loadingAction);

  const simulations = useTestingSimulations({
    selectedUserId,
    appendTerminal,
    runAction,
    setLoadingAction,
    refreshBackendLogs,
  });

  return {
    activeTab,
    setActiveTab,
    terminalEntries,
    backendLogLines,
    logContains,
    setLogContains,
    autoRefreshLogs,
    loadingLogs,
    loadingLabel,
    disabledAction,
    testUsers,
    selectedUserId,
    setSelectedUserId,
    selectedUser,
    seedUsersCount,
    setSeedUsersCount,
    seedCounselorsCount,
    setSeedCounselorsCount,
    seedAdminsCount,
    setSeedAdminsCount,
    seedScreeningProfilesCount,
    setSeedScreeningProfilesCount,
    seedScreeningAttentionRatio,
    setSeedScreeningAttentionRatio,
    seedScreeningIncludeCritical,
    setSeedScreeningIncludeCritical,
    onSeedDatabase,
    onListUsers,
    onSeedScreening,
    applyScreeningSeedPreset,
    onCleanup,
    onCreateUser,
    onToggleAutoRefresh,
    onRefreshLogs,
    ...simulations,
  };
}
