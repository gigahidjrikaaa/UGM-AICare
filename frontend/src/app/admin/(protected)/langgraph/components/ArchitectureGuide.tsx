'use client';

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  AgentRolesTab,
  BdiModelTab,
  CaseExamplesTab,
  LangGraphTheoryTab,
} from './ArchitectureGuideTabs';

type GuideTabId = 'agents' | 'bdi' | 'cases' | 'theory';

const GUIDE_TABS: ReadonlyArray<{ id: GuideTabId; label: string }> = [
  { id: 'agents', label: 'Agent Roles' },
  { id: 'bdi', label: 'BDI Model' },
  { id: 'cases', label: 'Case Examples' },
  { id: 'theory', label: 'LangGraph' },
];

export function ArchitectureGuide() {
  const [activeTab, setActiveTab] = useState<GuideTabId>('agents');
  const [activeCaseId, setActiveCaseId] = useState<string>('crisis');

  return (
    <div className="overflow-hidden rounded-3xl border border-white/5 bg-[#00153a]/20 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/5 bg-linear-to-r from-white/5 to-transparent p-8">
        <h2 className="flex items-center gap-3 text-xl font-bold text-white">
          <span className="text-2xl">📚</span> Thesis Architecture Alignment
        </h2>
        <div className="flex rounded-xl border border-white/5 bg-black/20 p-1">
          {GUIDE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-5 py-2 text-sm font-bold transition-[color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                activeTab === tab.id
                  ? 'scale-105 bg-[#FFCA40] text-[#001D58] shadow-lg'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8">
        <AnimatePresence mode="wait">
          {activeTab === 'agents' && <AgentRolesTab />}
          {activeTab === 'bdi' && <BdiModelTab />}
          {activeTab === 'cases' && (
            <CaseExamplesTab
              activeCaseId={activeCaseId}
              onSelectCase={setActiveCaseId}
            />
          )}
          {activeTab === 'theory' && <LangGraphTheoryTab />}
        </AnimatePresence>
      </div>
    </div>
  );
}
