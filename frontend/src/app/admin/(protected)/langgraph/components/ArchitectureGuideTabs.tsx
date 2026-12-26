'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AGENT_BDI,
  BDI_COLUMNS,
  CASE_SCENARIOS,
  ORCHESTRATOR_CODE_SNIPPET,
  THEORY_ITEMS,
} from './architectureGuideData';

export function AgentRolesTab() {
  return (
    <motion.div
      key="agents"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {AGENT_BDI.map((agent) => (
        <div
          key={agent.id}
          className="group rounded-2xl border border-white/5 bg-white/5 p-6 transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:bg-white/10 hover:shadow-2xl hover:shadow-blue-500/10"
        >
          <div className="mb-4 flex items-center gap-4">
            <span className="rounded-xl bg-white/5 p-3 text-3xl transition-transform group-hover:scale-110">
              {agent.icon}
            </span>
            <div>
              <h3 className="text-lg font-bold text-white transition-colors group-hover:text-[#FFCA40]">
                {agent.name}
              </h3>
              <span className="text-xs font-bold uppercase tracking-widest text-white/30">
                {agent.role}
              </span>
            </div>
          </div>
          <p className="mb-6 text-sm leading-relaxed text-white/60">
            {agent.description}
          </p>
          <div className="rounded-xl border border-white/5 bg-black/20 p-4">
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Core Intention
            </div>
            <div className="text-sm italic text-white/80">
              &ldquo;{agent.bdi.intention}&rdquo;
            </div>
          </div>
        </div>
      ))}
    </motion.div>
  );
}

export function BdiModelTab() {
  return (
    <motion.div
      key="bdi"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-8"
    >
      <div className="rounded-2xl border border-white/5 bg-linear-to-r from-blue-500/10 to-[#38BDF8]/10 p-8 text-center">
        <h3 className="mb-4 text-2xl font-bold text-white">
          Belief-Desire-Intention (BDI) Architecture
        </h3>
        <p className="mx-auto max-w-3xl text-lg leading-relaxed text-white/60">
          The BDI model characterizes an agent using its mental state. In UGM-AICare,
          this maps to LangGraph State (Beliefs), Conditional Edges (Desires), and
          Node Functions (Intentions).
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {BDI_COLUMNS.map((col) => (
          <div
            key={col.title}
            className="group relative overflow-hidden rounded-2xl border border-white/5 bg-white/5 p-8 transition-colors hover:bg-white/10"
          >
            <div className="absolute right-0 top-0 p-6 text-8xl opacity-5 transition-opacity group-hover:opacity-10">
              {col.icon}
            </div>
            <h4 className={`mb-4 text-xl font-bold ${col.titleClass}`}>
              {col.title}
            </h4>
            <p className="mb-6 text-sm text-white/50">{col.sub}</p>
            <ul className="space-y-3">
              {col.items.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm text-white/70"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${col.dotClass}`} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function CaseExamplesTab({
  activeCaseId,
  onSelectCase,
}: {
  activeCaseId: string;
  onSelectCase: (id: string) => void;
}) {
  const activeCase =
    CASE_SCENARIOS.find((c) => c.id === activeCaseId) ?? CASE_SCENARIOS[0];

  return (
    <motion.div
      key="cases"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap gap-3">
        {CASE_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => onSelectCase(sc.id)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              activeCaseId === sc.id
                ? `${sc.bgColor} ${sc.borderColor} scale-105 text-white shadow-lg`
                : 'border-white/5 bg-white/5 text-white/40 hover:text-white'
            }`}
          >
            <span>{sc.emoji}</span> {sc.title}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeCase.id}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          className={`space-y-6 rounded-2xl border p-6 ${activeCase.borderColor} ${activeCase.bgColor}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <span className="text-3xl">{activeCase.emoji}</span>
                <h3 className="text-xl font-bold text-white">
                  {activeCase.title}
                </h3>
              </div>
              <div
                className={`inline-block rounded-lg bg-black/30 px-3 py-1 font-mono text-xs font-bold ${activeCase.triggerColor}`}
              >
                {activeCase.trigger}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="mb-1 text-[10px] uppercase tracking-wider text-white/30">
                Example message
              </div>
              <div className="max-w-xs text-sm italic text-white/70">
                {activeCase.example}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 text-xs font-bold uppercase tracking-widest text-white/40">
              Execution Path
            </div>
            <div className="relative space-y-3">
              <div className="absolute bottom-5 left-5 top-5 w-px bg-white/10" />
              {activeCase.steps.map((step, i) => (
                <div key={step.node} className="flex items-start gap-4 pl-2">
                  <div className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-[11px] font-bold text-white/50">
                    {i + 1}
                  </div>
                  <div className={`flex-1 rounded-xl px-4 py-3 ${step.color}`}>
                    <div className="text-sm font-bold">{step.node}</div>
                    <div className="mt-0.5 text-xs opacity-70">{step.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/5 bg-black/20 p-4">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                Agents Fired
              </div>
              {activeCase.agentsFired.length === 0 ? (
                <span className="text-sm italic text-white/30">
                  None — direct response
                </span>
              ) : (
                activeCase.agentsFired.map((a) => (
                  <div
                    key={a}
                    className="mb-1 flex items-center gap-2 text-sm text-white/80"
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> {a}
                  </div>
                ))
              )}
            </div>
            <div className="rounded-xl border border-white/5 bg-black/20 p-4">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-red-400">
                Agents Silent
              </div>
              {activeCase.agentsSilent.map((a) => (
                <div
                  key={a}
                  className="mb-1 flex items-center gap-2 text-sm text-white/50"
                >
                  <span className="h-2 w-2 rounded-full bg-red-400/40" /> {a}
                </div>
              ))}
            </div>
          </div>

          {activeCase.note && (
            <div className="rounded-xl border border-[#75BFFF]/20 bg-[#75BFFF]/10 px-4 py-3 text-xs leading-relaxed text-[#75BFFF]/90">
              ℹ️ {activeCase.note}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

export function LangGraphTheoryTab() {
  return (
    <motion.div
      key="theory"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="grid grid-cols-1 gap-8 lg:grid-cols-2"
    >
      <div className="space-y-8">
        <div>
          <h3 className="mb-4 text-2xl font-bold text-white">
            LangGraph Implementation
          </h3>
          <p className="leading-relaxed text-white/60">
            LangGraph provides the structural framework to implement the BDI
            architecture. Each node represents a distinct cognitive step;
            conditional edges model the routing logic.
          </p>
        </div>
        <div className="space-y-4">
          {THEORY_ITEMS.map((item) => (
            <div
              key={item.tag}
              className="flex items-start gap-5 rounded-2xl border border-white/5 bg-white/5 p-6 transition-colors hover:bg-white/10"
            >
              <div
                className={`shrink-0 rounded-xl p-3 font-mono text-xs ${item.badgeClass}`}
              >
                {item.tag}
              </div>
              <div>
                <h4 className="mb-1 font-bold text-white">{item.title}</h4>
                <p className="text-sm text-white/50">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative overflow-auto rounded-2xl border border-white/5 bg-black/30 p-8 font-mono text-sm text-white/70">
        <div className="absolute right-4 top-4 text-xs font-bold uppercase tracking-widest text-white/20">
          aika_orchestrator_graph.py
        </div>
        <pre className="relative z-10 whitespace-pre-wrap text-xs leading-relaxed">
          {ORCHESTRATOR_CODE_SNIPPET}
        </pre>
      </div>
    </motion.div>
  );
}
