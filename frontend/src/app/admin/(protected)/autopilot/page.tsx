"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { FiCpu, FiRefreshCw } from "react-icons/fi";

import { AdminButton, AdminPageHeader } from "@/components/ui/admin/kit";
import NoteInputDialog from "@/components/ui/NoteInputDialog";
import {
  approveAutopilotAction,
  getAutopilotPolicy,
  getAutopilotStatus,
  listAutopilotActions,
  rejectAutopilotAction,
  updateAutopilotPolicy,
  type AdminAutopilotAction,
  type AdminAutopilotPolicy,
  type AdminAutopilotStatus,
} from "@/services/adminAutopilotApi";
import { AutopilotActionsTab } from "./components/AutopilotActionsTab";
import {
  AutopilotPolicyTab,
  type PolicyFormState,
} from "./components/AutopilotPolicyTab";

const REVIEWABLE = new Set(["awaiting_approval"]);

interface DialogConfig {
  isOpen: boolean;
  type: "approve" | "reject" | null;
  actionId: number | null;
  title: string;
  message: string;
  inputLabel: string;
  inputPlaceholder: string;
  confirmLabel: string;
  cancelLabel: string;
}

const INITIAL_DIALOG: DialogConfig = {
  isOpen: false,
  type: null,
  actionId: null,
  title: "",
  message: "",
  inputLabel: "",
  inputPlaceholder: "",
  confirmLabel: "",
  cancelLabel: "",
};

function AdminAutopilotContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: "actions" | "policy" = tabParam === "policy" ? "policy" : "actions";

  const handleTabChange = useCallback(
    (nextTab: "actions" | "policy") => {
      const target = nextTab === "policy" ? "/admin/autopilot?tab=policy" : "/admin/autopilot";
      router.replace(target, { scroll: false });
    },
    [router],
  );

  const [items, setItems] = useState<AdminAutopilotAction[]>([]);
  const [status, setStatus] = useState<AdminAutopilotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("awaiting_approval");
  const [actingId, setActingId] = useState<number | null>(null);

  const [policy, setPolicy] = useState<AdminAutopilotPolicy | null>(null);
  const [form, setForm] = useState<PolicyFormState | null>(null);
  const [loadingPolicy, setLoadingPolicy] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const [dialogConfig, setDialogConfig] = useState<DialogConfig>(INITIAL_DIALOG);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [response, statusResponse] = await Promise.all([
        listAutopilotActions({ status: statusFilter || undefined, limit: 100 }),
        getAutopilotStatus(),
      ]);
      setItems(response.items);
      setStatus(statusResponse);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load autopilot actions");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadPolicyData = useCallback(async () => {
    try {
      setLoadingPolicy(true);
      const next = await getAutopilotPolicy();
      setPolicy(next);
      setForm({ ...next });
    } catch (error) {
      console.error(error);
      toast.error("Failed to load autopilot policy");
    } finally {
      setLoadingPolicy(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "actions") {
      load().catch(() => undefined);
    } else {
      loadPolicyData().catch(() => undefined);
    }
  }, [activeTab, load, loadPolicyData]);

  const reviewableCount = useMemo(
    () => items.filter((item) => REVIEWABLE.has(item.status)).length,
    [items],
  );

  const stats = useMemo(() => {
    const total = items.length;
    const completed = items.filter((i) =>
      ["confirmed", "executed"].includes(i.status),
    ).length;
    const failed = items.filter((i) => i.status === "failed").length;
    return { total, completed, failed };
  }, [items]);

  const hasPolicyChanges = useMemo(() => {
    if (!policy || !form) return false;
    return (
      policy.autopilot_enabled !== form.autopilot_enabled ||
      policy.onchain_placeholder !== form.onchain_placeholder ||
      policy.worker_interval_seconds !== form.worker_interval_seconds
    );
  }, [policy, form]);

  const updateForm = useCallback(
    <K extends keyof PolicyFormState>(key: K, value: PolicyFormState[K]) => {
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    },
    [],
  );

  const onSavePolicy = useCallback(async () => {
    if (!form || !policy) return;
    try {
      setSavingPolicy(true);
      const updated = await updateAutopilotPolicy({
        autopilot_enabled: form.autopilot_enabled,
        onchain_placeholder: form.onchain_placeholder,
        worker_interval_seconds: form.worker_interval_seconds,
      });
      setPolicy(updated);
      setForm({ ...updated });
      toast.success("Autopilot policy updated");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update autopilot policy");
    } finally {
      setSavingPolicy(false);
    }
  }, [form, policy]);

  const handleApproveClick = useCallback((action: AdminAutopilotAction) => {
    setDialogConfig({
      isOpen: true,
      type: "approve",
      actionId: action.id,
      title: `Approve Action #${action.id}`,
      message: `Are you sure you want to approve this ${action.action_type} action? It will be queued for execution.`,
      inputLabel: "Approval Note (Optional)",
      inputPlaceholder: "Enter any notes for this approval...",
      confirmLabel: "Approve",
      cancelLabel: "Cancel",
    });
  }, []);

  const handleRejectClick = useCallback((action: AdminAutopilotAction) => {
    setDialogConfig({
      isOpen: true,
      type: "reject",
      actionId: action.id,
      title: `Reject Action #${action.id}`,
      message: `Are you sure you want to reject this ${action.action_type} action? This action will not be executed.`,
      inputLabel: "Rejection Note (Required)",
      inputPlaceholder: "Enter reason for rejection...",
      confirmLabel: "Reject",
      cancelLabel: "Cancel",
    });
  }, []);

  const handleDialogConfirm = useCallback(
    async (note: string) => {
      const { actionId, type } = dialogConfig;
      if (!actionId || !type) return;

      setDialogConfig((prev) => ({ ...prev, isOpen: false }));

      try {
        setActingId(actionId);
        if (type === "approve") {
          await approveAutopilotAction(actionId, note || undefined);
          toast.success(`Approved action #${actionId}`);
        } else {
          await rejectAutopilotAction(actionId, note);
          toast.success(`Rejected action #${actionId}`);
        }
        await load();
      } catch (error) {
        console.error(error);
        toast.error(
          type === "approve" ? "Failed to approve action" : "Failed to reject action",
        );
      } finally {
        setActingId(null);
      }
    },
    [dialogConfig, load],
  );

  const closeDialog = useCallback(() => {
    setDialogConfig((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          icon={<FiCpu className="h-8 w-8" />}
          title="Autopilot"
          subtitle="Monitor and manage autonomous agent actions. Configure runtime policies and review high-risk decisions."
          actions={
            activeTab === "actions" ? (
              <AdminButton onClick={() => void load()}>
                <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh Data
              </AdminButton>
            ) : (
              <AdminButton onClick={() => void loadPolicyData()}>
                <FiRefreshCw className={loadingPolicy ? "animate-spin" : ""} /> Refresh
              </AdminButton>
            )
          }
        />

        <div className="flex border-b border-white/10">
          <button
            type="button"
            onClick={() => handleTabChange("actions")}
            className={`border-b-2 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === "actions"
                ? "border-[#FFCA40] text-[#FFCA40]"
                : "border-transparent text-white/60 hover:border-white/20 hover:text-white"
            }`}
          >
            Actions
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("policy")}
            className={`border-b-2 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === "policy"
                ? "border-[#FFCA40] text-[#FFCA40]"
                : "border-transparent text-white/60 hover:border-white/20 hover:text-white"
            }`}
          >
            Policy
          </button>
        </div>
      </div>

      {activeTab === "actions" ? (
        <AutopilotActionsTab
          status={status}
          items={items}
          loading={loading}
          statusFilter={statusFilter}
          reviewableCount={reviewableCount}
          stats={stats}
          actingId={actingId}
          dialogType={dialogConfig.type}
          onStatusFilterChange={setStatusFilter}
          onApproveClick={handleApproveClick}
          onRejectClick={handleRejectClick}
        />
      ) : (
        <AutopilotPolicyTab
          loadingPolicy={loadingPolicy}
          savingPolicy={savingPolicy}
          form={form}
          hasPolicyChanges={hasPolicyChanges}
          onUpdateForm={updateForm}
          onSavePolicy={() => void onSavePolicy()}
        />
      )}

      <NoteInputDialog
        isOpen={dialogConfig.isOpen}
        title={dialogConfig.title}
        message={dialogConfig.message}
        inputLabel={dialogConfig.inputLabel}
        inputPlaceholder={dialogConfig.inputPlaceholder}
        confirmLabel={dialogConfig.confirmLabel}
        cancelLabel={dialogConfig.cancelLabel}
        onConfirm={handleDialogConfirm}
        onCancel={closeDialog}
      />
    </div>
  );
}

export default function AdminAutopilotPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#FFCA40]/30 border-t-[#FFCA40]" />
        </div>
      }
    >
      <AdminAutopilotContent />
    </Suspense>
  );
}
