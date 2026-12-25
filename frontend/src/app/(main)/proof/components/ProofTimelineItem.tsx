"use client";

import React from "react";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";

import { FiCheck, FiClock, FiCopy, FiExternalLink, FiShield, FiX } from "@/icons";
import type { ProofActionItem } from "@/services/proofApi";

import {
  humanActionType,
  humanPolicyDecision,
  isFailed,
  policyStyle,
  statusStyle,
} from "../types";

export const TimelineDot = React.memo(function TimelineDot({ status }: { status: string }) {
  const style = statusStyle(status);
  let Icon = FiClock;
  if (status === "confirmed") Icon = FiCheck;
  else if (isFailed(status)) Icon = FiX;

  return (
    <div
      className={`relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${style.border} ${style.bg}`}
    >
      <Icon className={`h-4 w-4 ${style.text}`} />
    </div>
  );
});

export const TxHashDisplay = React.memo(function TxHashDisplay({
  tx_hash,
  explorer_tx_url,
}: {
  tx_hash: string;
  explorer_tx_url?: string | null;
}) {
  const short = `${tx_hash.slice(0, 10)}...${tx_hash.slice(-8)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tx_hash);
      toast.success("Transaction hash copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="rounded-lg bg-white/5 px-3 py-1.5 font-mono text-xs text-white/60">
        {short}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy full transaction hash"
        className="rounded-lg border border-white/10 p-1.5 text-white/40 transition hover:border-white/30 hover:text-white"
      >
        <FiCopy className="h-3.5 w-3.5" />
      </button>
      {explorer_tx_url ? (
        <a
          href={explorer_tx_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300 transition hover:bg-emerald-400/20"
        >
          <FiExternalLink className="h-3.5 w-3.5" />
          View on BSCScan
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/40">
          <FiShield className="h-3.5 w-3.5" />
          No explorer link
        </span>
      )}
    </div>
  );
});

export function ProofTimelineSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex animate-pulse gap-4">
          <div className="mt-1 h-8 w-8 shrink-0 rounded-full bg-white/10" />
          <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-full bg-white/10" />
              <div className="h-5 w-24 rounded-full bg-white/10" />
            </div>
            <div className="h-5 w-48 rounded bg-white/10" />
            <div className="h-3 w-64 rounded bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export const ProofActionCard = React.memo(function ProofActionCard({
  item,
  index,
}: {
  item: ProofActionItem;
  index: number;
}) {
  const status = statusStyle(item.status);
  const policy = policyStyle(item.policy_decision);

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.25 }}
      className="flex gap-4 pb-6"
    >
      <TimelineDot status={item.status} />

      <div className="flex-1 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-colors hover:border-white/20 hover:bg-white/[0.07]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.bg} ${status.border} ${status.text}`}
            >
              {status.label}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs ${policy.bg} ${policy.border} ${policy.text}`}
            >
              {humanPolicyDecision(item.policy_decision)}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/40">
              Risk: {item.risk_level}
            </span>
          </div>
          <p className="text-xs text-white/30">#{item.id}</p>
        </div>

        <p className="mt-3 text-base font-semibold text-white">
          {humanActionType(item.action_type)}
        </p>

        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-white/40">
          <span>Queued {new Date(item.created_at).toLocaleString()}</span>
          {item.executed_at && (
            <span>· Executed {new Date(item.executed_at).toLocaleString()}</span>
          )}
        </div>

        {item.tx_hash && (
          <div className="mt-4">
            <TxHashDisplay
              tx_hash={item.tx_hash}
              explorer_tx_url={item.explorer_tx_url}
            />
          </div>
        )}

        {item.approval_notes && (
          <div className="mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/60">
            <span className="font-medium text-white/80">Review note: </span>
            {item.approval_notes}
          </div>
        )}
      </div>
    </motion.div>
  );
});
