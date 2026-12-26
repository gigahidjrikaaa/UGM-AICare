'use client';

import { memo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiBell,
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiClipboard,
  FiUser,
} from 'react-icons/fi';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { apiCall } from '@/utils/adminApi';
import type { InterventionPlan } from './interventionTypes';

function RiskLevelBadge({ level }: { level: number }) {
  switch (level) {
    case 0:
      return (
        <span className="rounded bg-green-500/20 px-2 py-1 text-xs text-green-300">
          Low
        </span>
      );
    case 1:
      return (
        <span className="rounded bg-yellow-500/20 px-2 py-1 text-xs text-yellow-300">
          Moderate
        </span>
      );
    case 2:
      return (
        <span className="rounded bg-orange-500/20 px-2 py-1 text-xs text-orange-300">
          High
        </span>
      );
    case 3:
      return (
        <span className="rounded bg-red-500/20 px-2 py-1 text-xs text-red-300">
          Critical
        </span>
      );
    default:
      return (
        <span className="rounded bg-slate-500/10 px-2 py-1 text-xs text-white/70">
          Unknown
        </span>
      );
  }
}

const InterventionPlanCard = memo(function InterventionPlanCard({
  plan,
  isExpanded,
  isNotifying,
  onToggleExpand,
  onNotifyClick,
}: {
  plan: InterventionPlan;
  isExpanded: boolean;
  isNotifying: boolean;
  onToggleExpand: (id: number) => void;
  onNotifyClick: (id: number, e: React.MouseEvent) => void;
}) {
  const progressPct =
    plan.total_steps > 0 ? (plan.completed_steps / plan.total_steps) * 100 : 0;

  return (
    <div className="group">
      <div
        className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-white/5"
        onClick={() => onToggleExpand(plan.id)}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/20 text-blue-300">
            <FiUser />
          </div>
          <div>
            <div className="font-semibold text-white">{plan.plan_title}</div>
            <div className="flex items-center gap-2 text-sm text-white/60">
              <span>{plan.user_name}</span>
              <span className="h-1 w-1 rounded-full bg-white/30" />
              <span>{new Date(plan.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <div className="mb-1 text-xs uppercase text-white/40">Risk Level</div>
            <RiskLevelBadge level={plan.risk_level} />
          </div>

          <div className="flex w-32 flex-col items-end">
            <div className="mb-1 text-xs uppercase text-white/40">Progress</div>
            <div className="mb-1 h-2 w-full rounded-full bg-white/10">
              <div
                className="h-2 rounded-full bg-green-500 transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="text-xs text-white/60">
              {plan.completed_steps}/{plan.total_steps} steps
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => onNotifyClick(plan.id, e)}
            disabled={isNotifying}
            className="rounded-full p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-[#FFCA40]"
            title="Notify User"
          >
            {isNotifying ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <FiBell size={20} />
            )}
          </button>

          <div className="text-white/40">
            {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="animate-in slide-in-from-top-2 border-t border-white/10 bg-black/20 p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase text-white/80">
                <FiCheckCircle /> Action Steps
              </h3>
              <div className="space-y-3">
                {plan.plan_data.plan_steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex gap-3 rounded border border-white/10 bg-white/5 p-3"
                  >
                    <div
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        step.completed
                          ? 'border-green-500 bg-green-500/20 text-green-500'
                          : 'border-white/30 text-transparent'
                      }`}
                    >
                      <FiCheckCircle size={12} />
                    </div>
                    <div>
                      <div
                        className={`font-medium ${
                          step.completed ? 'text-white/50 line-through' : 'text-white'
                        }`}
                      >
                        {step.title}
                      </div>
                      <div className="mt-1 text-sm text-white/60">{step.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase text-white/80">
                <FiClipboard /> Resources
              </h3>
              <div className="mb-6 space-y-3">
                {plan.plan_data.resource_cards.map((resource, idx) => (
                  <a
                    key={idx}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded border border-blue-500/30 bg-blue-500/10 p-3 transition-colors hover:bg-blue-500/20"
                  >
                    <div className="mb-1 font-medium text-blue-300">{resource.title}</div>
                    <div className="text-sm text-white/60">{resource.description}</div>
                  </a>
                ))}
              </div>

              <div className="rounded border border-white/10 bg-white/5 p-4">
                <div className="mb-2 text-xs uppercase text-white/40">User Details</div>
                <div className="mb-2 flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                    <FiUser size={14} />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{plan.user_name}</div>
                    <div className="text-xs text-white/60">{plan.user_email}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

interface InterventionPlansTabProps {
  plans: InterventionPlan[];
  loading: boolean;
}

export function InterventionPlansTab({ plans, loading }: InterventionPlansTabProps) {
  const [expandedPlanId, setExpandedPlanId] = useState<number | null>(null);
  const [notifying, setNotifying] = useState<number | null>(null);
  const [notifyTargetId, setNotifyTargetId] = useState<number | null>(null);

  const handleConfirmNotify = async () => {
    if (notifyTargetId === null) return;
    const planId = notifyTargetId;
    setNotifyTargetId(null);
    setNotifying(planId);
    try {
      await apiCall(`/api/v1/admin/interventions/plans/${planId}/notify`, {
        method: 'POST',
      });
      toast.success('Notification sent successfully');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to send notification');
    } finally {
      setNotifying(null);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm duration-500">
      {loading ? (
        <div className="p-8 text-center text-white/60">Loading plans...</div>
      ) : plans.length === 0 ? (
        <div className="p-8 text-center text-white/60">No intervention plans found.</div>
      ) : (
        <div className="divide-y divide-white/10">
          {plans.map((plan) => (
            <InterventionPlanCard
              key={plan.id}
              plan={plan}
              isExpanded={expandedPlanId === plan.id}
              isNotifying={notifying === plan.id}
              onToggleExpand={(id) =>
                setExpandedPlanId((prev) => (prev === id ? null : id))
              }
              onNotifyClick={(id, e) => {
                e.stopPropagation();
                setNotifyTargetId(id);
              }}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={notifyTargetId !== null}
        title="Notify User"
        message="Send notification to user about this plan?"
        confirmLabel="Send Notification"
        variant="info"
        onConfirm={() => void handleConfirmNotify()}
        onCancel={() => setNotifyTargetId(null)}
      />
    </div>
  );
}
