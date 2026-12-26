'use client';

import type { ReactNode } from 'react';
import {
  FiBookOpen,
  FiGrid,
  FiShield,
  FiTerminal,
  FiZap,
} from 'react-icons/fi';
import { AdminPageHeader } from '@/components/ui/admin/kit';
import type { TabKey } from './types';
import { CoreDataTab } from './components/CoreDataTab';
import { ChatSafetyTab } from './components/ChatSafetyTab';
import { ResearchTab } from './components/ResearchTab';
import { AutopilotTab } from './components/AutopilotTab';
import { LogsTab } from './components/LogsTab';
import { FullFlowResultCard } from './components/FullFlowResultCard';
import { OutputTerminals } from './components/OutputTerminals';
import { useAdminTesting } from './hooks/useAdminTesting';

const TAB_ITEMS: Array<{ key: TabKey; label: string; icon: ReactNode }> = [
  { key: 'core', label: 'Core Data', icon: <FiGrid /> },
  { key: 'chat', label: 'Chat & Safety', icon: <FiShield /> },
  { key: 'research', label: 'Research', icon: <FiBookOpen /> },
  { key: 'autopilot', label: 'Autopilot', icon: <FiZap /> },
  { key: 'logs', label: 'Logs', icon: <FiTerminal /> },
];

export default function AdminTestingPage() {
  const testing = useAdminTesting();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={<FiTerminal />}
        title="Testing Console"
        subtitle="Admin-only testing page to run demonstration flows and capture logs for debugging/reporting."
        actions={
          <span className="rounded-md border border-white/15 bg-[#001D58] px-3 py-1 text-xs text-white/80">
            {testing.loadingLabel}
          </span>
        }
      />

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {TAB_ITEMS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => testing.setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-[color,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                testing.activeTab === tab.key
                  ? 'bg-[#FFCA40]/20 text-[#FFCA40]'
                  : 'border border-white/15 text-white/70 hover:border-white/30 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-white/10 bg-[#001D58]/40 p-3 text-xs text-white/70">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Selected user:{' '}
              <span className="text-white">
                {testing.selectedUser
                  ? `${testing.selectedUser.name} (#${testing.selectedUser.id})`
                  : 'None'}
              </span>
            </span>
            <span>
              Test users: <span className="text-white">{testing.testUsers.length}</span>
            </span>
            <span>
              Status: <span className="text-white">{testing.loadingLabel}</span>
            </span>
          </div>
        </div>

        {testing.activeTab === 'core' && (
          <CoreDataTab
            disabledAction={testing.disabledAction}
            seedUsersCount={testing.seedUsersCount}
            seedCounselorsCount={testing.seedCounselorsCount}
            seedAdminsCount={testing.seedAdminsCount}
            seedScreeningProfilesCount={testing.seedScreeningProfilesCount}
            seedScreeningAttentionRatio={testing.seedScreeningAttentionRatio}
            seedScreeningIncludeCritical={testing.seedScreeningIncludeCritical}
            testUsers={testing.testUsers}
            selectedUserId={testing.selectedUserId}
            selectedUser={testing.selectedUser}
            onSeedUsersCountChange={testing.setSeedUsersCount}
            onSeedCounselorsCountChange={testing.setSeedCounselorsCount}
            onSeedAdminsCountChange={testing.setSeedAdminsCount}
            onSeedScreeningProfilesCountChange={testing.setSeedScreeningProfilesCount}
            onSeedScreeningAttentionRatioChange={testing.setSeedScreeningAttentionRatio}
            onSeedScreeningIncludeCriticalChange={testing.setSeedScreeningIncludeCritical}
            onSelectedUserIdChange={testing.setSelectedUserId}
            onSeedDatabase={testing.onSeedDatabase}
            onListUsers={testing.onListUsers}
            onCreateUser={testing.onCreateUser}
            onCleanup={testing.onCleanup}
            onApplyScreeningPreset={testing.applyScreeningSeedPreset}
            onSeedScreening={testing.onSeedScreening}
          />
        )}

        {testing.activeTab === 'chat' && (
          <ChatSafetyTab
            disabledAction={testing.disabledAction}
            fullFlowMessages={testing.fullFlowMessages}
            onFullFlowMessagesChange={testing.setFullFlowMessages}
            onRunFullUserFlow={testing.onRunFullUserFlow}
            onRealChatScenario={testing.onRealChatScenario}
            onConversationScenario={testing.onConversationScenario}
            onListUsers={testing.onListUsers}
          />
        )}

        {testing.activeTab === 'research' && (
          <ResearchTab
            disabledAction={testing.disabledAction}
            onRunRQ1={testing.onRunRQ1}
            onRunRQ2={testing.onRunRQ2}
            onRunRQ3Generate={testing.onRunRQ3Generate}
            onRunRQ3Privacy={testing.onRunRQ3Privacy}
          />
        )}

        {testing.activeTab === 'autopilot' && (
          <AutopilotTab
            disabledAction={testing.disabledAction}
            autopilotScenario={testing.autopilotScenario}
            actionAType={testing.actionAType}
            actionARisk={testing.actionARisk}
            actionBType={testing.actionBType}
            actionBRisk={testing.actionBRisk}
            replayTimeoutSeconds={testing.replayTimeoutSeconds}
            replayWaitTimeoutSeconds={testing.replayWaitTimeoutSeconds}
            replayWaitIntervalSeconds={testing.replayWaitIntervalSeconds}
            autoApproveReplay={testing.autoApproveReplay}
            onApplyScenarioPreset={testing.applyScenarioPreset}
            onActionATypeChange={testing.setActionAType}
            onActionARiskChange={testing.setActionARisk}
            onActionBTypeChange={testing.setActionBType}
            onActionBRiskChange={testing.setActionBRisk}
            onReplayTimeoutSecondsChange={testing.setReplayTimeoutSeconds}
            onReplayWaitTimeoutSecondsChange={testing.setReplayWaitTimeoutSeconds}
            onReplayWaitIntervalSecondsChange={testing.setReplayWaitIntervalSeconds}
            onAutoApproveReplayChange={testing.setAutoApproveReplay}
            onRunAutopilotReplay={testing.onRunAutopilotReplay}
          />
        )}

        {testing.activeTab === 'logs' && (
          <LogsTab
            logContains={testing.logContains}
            loadingLogs={testing.loadingLogs}
            autoRefreshLogs={testing.autoRefreshLogs}
            onLogContainsChange={testing.setLogContains}
            onRefreshLogs={testing.onRefreshLogs}
            onToggleAutoRefresh={testing.onToggleAutoRefresh}
          />
        )}
      </div>

      {testing.latestFullFlowResult && (
        <FullFlowResultCard result={testing.latestFullFlowResult} />
      )}

      <OutputTerminals
        terminalEntries={testing.terminalEntries}
        backendLogLines={testing.backendLogLines}
      />
    </div>
  );
}
