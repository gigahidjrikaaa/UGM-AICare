"use client";

import { memo } from "react";
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiCpu,
  FiDatabase,
  FiExternalLink,
  FiPlay,
  FiRefreshCw,
  FiShield,
  FiTrendingUp,
  FiUserCheck,
  FiXCircle,
} from "react-icons/fi";
import { EmptyState } from "@/components/ui/admin/kit";
import type {
  AdminAutopilotAction,
  AdminAutopilotStatus,
} from "@/services/adminAutopilotApi";
import {
  AutopilotRiskBadge,
  AutopilotStatusBadge,
  FilterTab,
} from "./AutopilotBadges";

const REVIEWABLE = new Set(["awaiting_approval"]);

const PROCESS_STEPS = [
  {
    icon: FiCpu,
    title: "1. Agent Trigger",
    desc: "AI proposes an action based on context",
    color: "text-emerald-400",
  },
  {
    icon: FiShield,
    title: "2. Policy Check",
    desc: "Evaluated against risk rules",
    color: "text-blue-400",
  },
  {
    icon: FiClock,
    title: "3. Queue / Review",
    desc: "High risk? Wait for human approval",
    color: "text-amber-400",
  },
  {
    icon: FiPlay,
    title: "4. Execution",
    desc: "Worker picks up approved tasks",
    color: "text-cyan-400",
  },
  {
    icon: FiDatabase,
    title: "5. On-Chain",
    desc: "Result verified on blockchain",
    color: "text-[#75BFFF]",
  },
] as const;

interface AutopilotActionCardProps {
  action: AdminAutopilotAction;
  isActing: boolean;
  actingType: "approve" | "reject" | null;
  onApprove: (action: AdminAutopilotAction) => void;
  onReject: (action: AdminAutopilotAction) => void;
}

const AutopilotActionCard = memo(function AutopilotActionCard({
  action,
  isActing,
  actingType,
  onApprove,
  onReject,
}: AutopilotActionCardProps) {
  const isReviewable = REVIEWABLE.has(action.status);

  return (
    <div
      className={`group rounded-xl border p-4 transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isReviewable
          ? "border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40"
          : "border-white/10 bg-white/5 hover:border-white/20"
      }`}
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-3">
            <span className="font-mono text-xs text-white/40">#{action.id}</span>
            <h3 className="truncate font-semibold text-white">{action.action_type}</h3>
            <AutopilotStatusBadge status={action.status} />
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm text-white/60 sm:grid-cols-2 md:grid-cols-3">
            <div className="flex items-center gap-2">
              <span className="text-white/40">Risk:</span>
              <AutopilotRiskBadge level={action.risk_level} />
            </div>
            <div className="flex items-center gap-2 truncate" title={action.policy_decision}>
              <span className="text-white/40">Policy:</span>
              <span className="truncate">{action.policy_decision}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/40">Created:</span>
              <span>{new Date(action.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          {(action.error_message || action.approval_notes) && (
            <div className="mt-3 rounded border border-white/5 bg-black/20 px-3 py-2 text-xs">
              {action.error_message && (
                <div className="flex items-start gap-2 text-red-300">
                  <FiXCircle className="mt-0.5 shrink-0" /> {action.error_message}
                </div>
              )}
              {action.approval_notes && (
                <div className="mt-1 flex items-start gap-2 text-amber-200/70">
                  <FiUserCheck className="mt-0.5 shrink-0" /> Note: {action.approval_notes}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start md:self-center">
          {action.explorer_tx_url && (
            <a
              href={action.explorer_tx_url}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-white/10 p-2 text-white/60 transition-colors hover:border-emerald-500/30 hover:text-emerald-400"
              title="View on Blockchain Explorer"
            >
              <FiExternalLink className="h-5 w-5" />
            </a>
          )}

          {isReviewable && (
            <>
              <button
                type="button"
                onClick={() => onApprove(action)}
                disabled={isActing}
                className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 font-medium text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isActing && actingType === "approve" ? (
                  <FiRefreshCw className="animate-spin" />
                ) : (
                  <FiCheckCircle />
                )}
                Approve
              </button>
              <button
                type="button"
                onClick={() => onReject(action)}
                disabled={isActing}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-red-400 transition-colors hover:border-red-500/30 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiXCircle />
                Reject
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

export interface AutopilotActionsTabProps {
  status: AdminAutopilotStatus | null;
  items: AdminAutopilotAction[];
  loading: boolean;
  statusFilter: string;
  reviewableCount: number;
  stats: { total: number; completed: number; failed: number };
  actingId: number | null;
  dialogType: "approve" | "reject" | null;
  onStatusFilterChange: (value: string) => void;
  onApproveClick: (action: AdminAutopilotAction) => void;
  onRejectClick: (action: AdminAutopilotAction) => void;
}

export function AutopilotActionsTab({
  status,
  items,
  loading,
  statusFilter,
  reviewableCount,
  stats,
  actingId,
  dialogType,
  onStatusFilterChange,
  onApproveClick,
  onRejectClick,
}: AutopilotActionsTabProps) {
  const successRate =
    stats.total > 0 ? Math.round((stats.completed / (stats.total || 1)) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div
          className={`rounded-xl border p-4 ${
            status?.enabled
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "border-red-500/20 bg-red-500/5"
          }`}
        >
          <div className="mb-1 text-sm text-white/60">System Status</div>
          <div
            className={`flex items-center gap-2 text-xl font-bold ${
              status?.enabled ? "text-emerald-400" : "text-red-400"
            }`}
          >
            <FiCheckCircle /> {status?.enabled ? "Active" : "Disabled"}
          </div>
          <div className="mt-2 text-xs text-white/40">
            Worker Interval: {status?.worker_interval_seconds ?? "-"}s
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            !status?.onchain_placeholder
              ? "border-cyan-500/20 bg-cyan-500/5"
              : "border-amber-500/20 bg-amber-500/5"
          }`}
        >
          <div className="mb-1 text-sm text-white/60">Execution Mode</div>
          <div
            className={`flex items-center gap-2 text-xl font-bold ${
              !status?.onchain_placeholder ? "text-cyan-400" : "text-amber-400"
            }`}
          >
            {!status?.onchain_placeholder ? <FiActivity /> : <FiAlertTriangle />}
            {!status?.onchain_placeholder ? "Live Blockchain" : "Placeholder"}
          </div>
          <div className="mt-2 text-xs text-white/40">
            {!status?.onchain_placeholder
              ? "Transactions are broadcast on-chain"
              : "Transactions are simulated"}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="mb-1 text-sm text-white/60">Queue Health</div>
          <div className="flex items-center gap-2 text-xl font-bold text-white">
            <FiClock className="text-[#FFCA40]" /> {reviewableCount} Pending
          </div>
          <div className="mt-2 text-xs text-white/40">Requires immediate attention</div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="mb-1 text-sm text-white/60">Success Rate</div>
          <div className="flex items-center gap-2 text-xl font-bold text-white">
            <FiTrendingUp className="text-[#34D399]" />
            {successRate}%
          </div>
          <div className="mt-2 text-xs text-white/40">
            {stats.completed} successes, {stats.failed} failures
          </div>
        </div>
      </div>

      <section className="relative overflow-hidden rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="absolute right-0 top-0 p-4 opacity-5">
          <FiCpu className="h-64 w-64" />
        </div>

        <h2 className="mb-6 flex items-center gap-2 text-lg font-semibold text-white">
          <FiActivity className="text-[#FFCA40]" /> How Autopilot Works
        </h2>

        <div className="relative">
          <div className="absolute left-0 top-1/2 z-0 hidden h-0.5 w-full -translate-y-1/2 bg-linear-to-r from-emerald-500/20 via-[#FFCA40]/20 to-[#75BFFF]/20 md:block" />

          <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-5">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.title}
                className="group flex flex-col items-center rounded-lg border border-white/5 bg-[#0A1628] p-4 text-center transition-[border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/20"
              >
                <div
                  className={`mb-3 rounded-full bg-white/5 p-3 transition-transform group-hover:scale-110 ${step.color}`}
                >
                  <step.icon className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-medium text-white">{step.title}</h3>
                <p className="mt-1 text-xs text-white/50">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap border-b border-white/10">
        <FilterTab
          value="awaiting_approval"
          label="Review Needed"
          icon={FiAlertTriangle}
          count={reviewableCount}
          isActive={statusFilter === "awaiting_approval"}
          onSelect={onStatusFilterChange}
        />
        <FilterTab
          value=""
          label="All Actions"
          icon={FiDatabase}
          count={items.length}
          isActive={statusFilter === ""}
          onSelect={onStatusFilterChange}
        />
        <FilterTab
          value="running"
          label="In Progress"
          icon={FiPlay}
          isActive={statusFilter === "running"}
          onSelect={onStatusFilterChange}
        />
        <FilterTab
          value="confirmed"
          label="Completed"
          icon={FiCheckCircle}
          isActive={statusFilter === "confirmed"}
          onSelect={onStatusFilterChange}
        />
        <FilterTab
          value="failed"
          label="Failed"
          icon={FiXCircle}
          isActive={statusFilter === "failed"}
          onSelect={onStatusFilterChange}
        />
      </div>

      {loading ? (
        <div className="flex animate-pulse flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 p-12">
          <div className="mb-4 h-8 w-8 rounded-full bg-white/10" />
          <p className="text-white/40">Loading actions...</p>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FiDatabase className="h-12 w-12" />}
          title="No actions found"
          hint="Try changing the filter or refresh the list"
        />
      ) : (
        <div className="grid gap-3">
          {items.map((action) => (
            <AutopilotActionCard
              key={action.id}
              action={action}
              isActing={actingId === action.id}
              actingType={dialogType}
              onApprove={onApproveClick}
              onReject={onRejectClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}
