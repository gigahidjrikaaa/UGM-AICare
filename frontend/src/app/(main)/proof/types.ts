import type { ProofActionItem } from "@/services/proofApi";

export type FilterTab = "all" | "confirmed" | "pending" | "failed";

export type ColorSet = { text: string; bg: string; border: string };

const ACTION_TYPE_LABELS: Record<string, string> = {
  create_checkin: "Check-in Created",
  create_case: "Escalation Case Created",
  mint_badge: "Achievement Badge Minted",
  publish_attestation: "Attestation Published",
};

const POLICY_LABELS: Record<string, string> = {
  allow: "Auto-approved",
  deny: "Blocked",
};

export function humanActionType(raw: string): string {
  return ACTION_TYPE_LABELS[raw] ?? raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function humanPolicyDecision(raw: string): string {
  return POLICY_LABELS[raw] ?? raw;
}

export function statusStyle(status: string): ColorSet & { label: string } {
  switch (status) {
    case "confirmed":
      return { label: "Confirmed", text: "text-emerald-300", bg: "bg-emerald-400/10", border: "border-emerald-400/30" };
    case "running":
      return { label: "Running", text: "text-blue-300", bg: "bg-blue-400/10", border: "border-blue-400/30" };
    case "queued":
      return { label: "Queued", text: "text-white/60", bg: "bg-white/5", border: "border-white/10" };
    case "failed":
      return { label: "Failed", text: "text-red-300", bg: "bg-red-400/10", border: "border-red-400/30" };
    case "dead_letter":
      return { label: "Dead Letter", text: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/30" };
    default:
      return { label: status, text: "text-white/60", bg: "bg-white/5", border: "border-white/10" };
  }
}

export function policyStyle(decision: string): ColorSet {
  switch (decision) {
    case "allow":
      return { text: "text-emerald-300", bg: "bg-emerald-400/10", border: "border-emerald-400/30" };
    case "deny":
      return { text: "text-red-300", bg: "bg-red-400/10", border: "border-red-400/30" };
    default:
      return { text: "text-white/60", bg: "bg-white/5", border: "border-white/10" };
  }
}

export function isPending(status: string): boolean {
  return ["queued", "running"].includes(status);
}

export function isFailed(status: string): boolean {
  return ["failed", "dead_letter"].includes(status);
}

export function matchesFilter(item: ProofActionItem, filter: FilterTab): boolean {
  if (filter === "all") return true;
  if (filter === "confirmed") return item.status === "confirmed";
  if (filter === "pending") return isPending(item.status);
  if (filter === "failed") return isFailed(item.status);
  return true;
}
