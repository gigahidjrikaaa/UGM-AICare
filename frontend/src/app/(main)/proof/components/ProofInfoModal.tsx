"use client";

import React from "react";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";

import { FiActivity, FiAward, FiCheck, FiCopy, FiExternalLink, FiShield, FiX } from "@/icons";

const CopyableAddress = React.memo(function CopyableAddress({
  address,
  label,
}: {
  address: string;
  label: string;
}) {
  const short = `${address.slice(0, 10)}...${address.slice(-8)}`;
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast.success("Address copied");
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span className="text-xs text-white/50">{label}</span>
      <code className="rounded bg-white/5 px-2 py-1 font-mono text-xs text-white/60">{short}</code>
      <button type="button" onClick={handleCopy} className="rounded p-1 text-white/40 transition hover:text-white">
        <FiCopy className="h-3.5 w-3.5" />
      </button>
      <a
        href={`https://testnet.bscscan.com/address/${address}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
      >
        BSCScan <FiExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
});

const BADGE_GROUPS = [
  { category: "Streaks", items: ["3-day streak", "7-day streak", "14-day streak", "30-day streak"] },
  { category: "Journaling", items: ["First journal entry", "25 entries milestone", "Long-form entry (500+ words)"] },
  { category: "Engagement", items: ["First Aika session", "Extended chat session (20+ messages)"] },
  { category: "Onboarding", items: ["First activity completed"] },
];

export const ProofInfoModal = React.memo(function ProofInfoModal({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#001D58]/90 shadow-2xl backdrop-blur-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#001D58]/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/10">
              <FiShield className="h-4 w-4 text-emerald-400" />
            </div>
            <h2 className="text-base font-semibold text-white">How Proof Works</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-white/50 transition hover:border-white/30 hover:text-white"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          <section>
            <div className="mb-3 flex items-center gap-2">
              <FiActivity className="h-4 w-4 text-[#FFCA40]" />
              <h3 className="text-sm font-semibold uppercase tracking-widest text-[#FFCA40]/80">
                Proof Timeline
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-white/70">
              Every consequential action that Aika takes — creating an escalation case, minting a
              badge, publishing an attestation — passes through a policy engine before
              it executes. This page records the entire lifecycle of each action:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-white/60">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 rounded-full border border-white/10 bg-white/5 px-1.5 py-px text-[10px] text-white/40 shrink-0">1</span>
                <span><span className="text-white/80">Queued</span> — Aika decides an action is warranted and submits it.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-1.5 py-px text-[10px] text-emerald-400 shrink-0">2</span>
                <span><span className="text-white/80">Policy evaluated</span> — Actions are automatically allowed or denied based on action type and risk level.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-1.5 py-px text-[10px] text-emerald-400 shrink-0">3</span>
                <span><span className="text-white/80">Executed &amp; confirmed</span> — Allowed actions run, and the transaction hash is stored permanently.</span>
              </li>
            </ul>
            <p className="mt-3 text-sm text-white/50">
              The timeline is your personal audit log. It shows what Aika did, why it was allowed,
              and where it landed onchain.
            </p>
          </section>

          <div className="border-t border-white/10" />

          <section>
            <div className="mb-3 flex items-center gap-2">
              <FiShield className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-semibold uppercase tracking-widest text-sky-400/80">
                Attestation System
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-white/70">
              When a confirmed autopilot action carries real-world consequences — like creating a
              counseling case for a student in distress — it writes an immutable attestation record
              to <span className="font-mono text-xs text-white/80">BSCAttestationRegistry.sol</span> on BSC Testnet.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              Each attestation captures: the action type, the authorizing policy decision, a
              timestamp, and who (human or system) approved it. Because these records live on a
              public blockchain, they cannot be modified or deleted after the fact. Anyone can
              verify that a specific AI decision occurred, exactly when it occurred.
            </p>
            <p className="mt-3 text-sm text-white/50">
              This addresses a real concern with autonomous AI systems acting on behalf of
              vulnerable users: accountability. The attestation ledger makes Aika&apos;s decisions
              auditable well beyond the lifetime of this application.
            </p>
            <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-400/5 px-4 py-3">
              <p className="text-xs font-medium text-sky-300">BSCAttestationRegistry.sol</p>
              <CopyableAddress
                address="0x6F91e908833FcECEbAdFEEC5Ee6576916E34e09F"
                label="BSC Testnet (Chain ID 97)"
              />
            </div>
          </section>

          <div className="border-t border-white/10" />

          <section>
            <div className="mb-3 flex items-center gap-2">
              <FiAward className="h-4 w-4 text-[#FFCA40]" />
              <h3 className="text-sm font-semibold uppercase tracking-widest text-[#FFCA40]/80">
                Achievement Badges
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-white/70">
              Wellness milestones are minted as ERC1155 NFTs to your connected wallet via
              <span className="font-mono text-xs text-white/80"> UGMJournalBadges.sol</span>.
              Unlike points or streaks that live inside this app, these are tokens you actually own
              — transferable, verifiable, and permanent on BSC Testnet regardless of whether this
              platform continues to exist.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BADGE_GROUPS.map((group) => (
                <div key={group.category} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                  <p className="mb-2 text-xs font-semibold text-[#FFCA40]/70">{group.category}</p>
                  <ul className="space-y-1">
                    {group.items.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs text-white/60">
                        <FiCheck className="h-3 w-3 shrink-0 text-emerald-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/50">
              To see your badges, go to <span className="text-white/70">Dashboard → Achievements → &quot;Sync badges&quot;</span>. Your wallet must be connected and linked to your account.
            </p>
            <div className="mt-4 rounded-xl border border-[#FFCA40]/20 bg-[#FFCA40]/5 px-4 py-3">
              <p className="text-xs font-medium text-[#FFCA40]">UGMJournalBadges.sol (ERC1155)</p>
              <CopyableAddress
                address="0x8c251c055BC712246392C8229e5ad95859c48AFe"
                label="BSC Testnet (Chain ID 97)"
              />
            </div>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
});
