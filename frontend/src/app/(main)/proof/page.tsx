"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";

import { FOCUS_RING } from "@/components/ui/a11y";
import { FiActivity, FiAlertTriangle, FiArrowLeft, FiInfo, FiRefreshCw } from "@/icons";
import { listProofActions, type ProofActionItem } from "@/services/proofApi";

import { ProofInfoModal } from "./components/ProofInfoModal";
import { ProofActionCard, ProofTimelineSkeleton } from "./components/ProofTimelineItem";
import { isFailed, isPending, matchesFilter, type FilterTab } from "./types";

export default function ProofPage() {
  const [items, setItems] = useState<ProofActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  const fetchActions = useCallback(async () => {
    setError(null);
    try {
      const response = await listProofActions({ limit: 100 });
      setItems(response.items);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load proof timeline.";
      setError(message);
      toast.error("Failed to load proof timeline.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    void fetchActions();
  }, [fetchActions]);

  useEffect(() => {
    void fetchActions();
  }, [fetchActions]);

  const counts = useMemo(
    () => ({
      confirmed: items.filter((i) => i.status === "confirmed").length,
      pending: items.filter((i) => isPending(i.status)).length,
      failed: items.filter((i) => isFailed(i.status)).length,
    }),
    [items],
  );

  const filtered = useMemo(
    () => items.filter((i) => matchesFilter(i, filter)),
    [items, filter],
  );

  const tabs: { key: FilterTab; label: string; count: number }[] = useMemo(
    () => [
      { key: "all", label: "All", count: items.length },
      { key: "confirmed", label: "Confirmed", count: counts.confirmed },
      { key: "pending", label: "Pending", count: counts.pending },
      { key: "failed", label: "Failed", count: counts.failed },
    ],
    [items.length, counts.confirmed, counts.pending, counts.failed],
  );

  return (
    <div className="min-h-screen text-white">
      <div className="mx-auto max-w-4xl space-y-8 px-4 pb-16 pt-24">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-widest text-[#FFCA40]/70">
              Onchain Verification
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white">Proof Timeline</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              Every consequential action Aika takes is recorded here as it moves through the
              policy engine. Confirmed entries carry a live transaction hash on BSC Testnet.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsInfoOpen(true)}
              title="How does this work?"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm text-emerald-300 transition hover:bg-emerald-400/20"
            >
              <FiInfo className="h-4 w-4" />
              How it works
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:border-[#FFCA40] hover:text-[#FFCA40] disabled:opacity-40"
            >
              <FiRefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
            >
              <FiArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
          </div>
        </div>

        <ProofInfoModal open={isInfoOpen} onClose={() => setIsInfoOpen(false)} />

        {!loading && items.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-3 gap-3"
          >
            {[
              { label: "Confirmed", value: counts.confirmed, text: "text-emerald-300", card: "border-emerald-400/20 bg-emerald-400/5" },
              { label: "Pending", value: counts.pending, text: "text-yellow-300", card: "border-yellow-400/20 bg-yellow-400/5" },
              { label: "Failed", value: counts.failed, text: "text-red-300", card: "border-red-400/20 bg-red-400/5" },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`rounded-2xl border p-4 text-center ${stat.card}`}
              >
                <p className={`text-2xl font-bold ${stat.text}`}>{stat.value}</p>
                <p className="mt-0.5 text-xs text-white/50">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                filter === tab.key
                  ? "border-[#FFCA40]/40 bg-[#FFCA40]/10 text-[#FFCA40]"
                  : "border-white/10 text-white/50 hover:border-white/30 hover:text-white/80"
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs ${
                    filter === tab.key
                      ? "bg-[#FFCA40]/20 text-[#FFCA40]"
                      : "bg-white/10 text-white/50"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <ProofTimelineSkeleton />
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-400/30 bg-red-500/10 px-6 py-12 text-center"
          >
            <FiAlertTriangle className="mx-auto mb-3 h-10 w-10 text-red-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-white">Unable to load proof timeline</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-red-100/80">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className={`mt-5 inline-flex items-center gap-2 rounded-full border border-red-300/40 bg-red-500/20 px-5 py-2 text-sm font-medium text-red-100 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-red-500/30 ${FOCUS_RING}`}
            >
              <FiRefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 py-16 text-center">
            <FiActivity className="mx-auto mb-3 h-10 w-10 text-white/20" />
            <p className="text-sm text-white/50">
              {filter === "all"
                ? "No autopilot actions yet. Aika will record actions here as she works."
                : `No ${filter} actions.`}
            </p>
          </div>
        ) : (
          <div className="relative">
            <div className="absolute bottom-0 left-3.5 top-8 z-0 w-px bg-white/10" />
            <div className="space-y-0">
              {filtered.map((item, idx) => (
                <ProofActionCard key={item.id} item={item} index={idx} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
