'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import BadgesTab from '@/components/admin/blockchain/BadgesTab';
import { AdminPageHeader } from '@/components/ui/admin/kit';
import { ContractHealthTab } from './components/ContractHealthTab';
import { AttestationMonitorTab } from './components/AttestationMonitorTab';

type BlockchainTab = 'contracts' | 'attestations' | 'badges';

export default function AdminBlockchainPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get('tab');
  const defaultTab: BlockchainTab =
    initialTab === 'attestations' ||
    initialTab === 'badges' ||
    initialTab === 'contracts'
      ? initialTab
      : 'contracts';

  const [activeTab, setActiveTab] = useState<BlockchainTab>(defaultTab);
  const [mountedTabs, setMountedTabs] = useState<Set<string>>(
    new Set([defaultTab]),
  );

  const switchTab = (tab: BlockchainTab) => {
    setActiveTab(tab);
    setMountedTabs((prev) => {
      const next = new Set(prev);
      next.add(tab);
      return next;
    });
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('tab', tab);
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}?${params.toString()}`,
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-4">
        <AdminPageHeader
          title="Blockchain"
          subtitle="Monitor smart contract health and attestation operations."
        />
      </div>

      <div className="flex flex-wrap gap-6 border-b border-white/10">
        <button
          type="button"
          onClick={() => switchTab('contracts')}
          className={`pb-3 text-sm font-medium transition-colors ${
            activeTab === 'contracts'
              ? 'border-b-2 border-[#FFCA40] text-[#FFCA40]'
              : 'border-b-2 border-transparent text-white/60 hover:text-white'
          }`}
        >
          Contract Health
        </button>
        <button
          type="button"
          onClick={() => switchTab('attestations')}
          className={`pb-3 text-sm font-medium transition-colors ${
            activeTab === 'attestations'
              ? 'border-b-2 border-[#FFCA40] text-[#FFCA40]'
              : 'border-b-2 border-transparent text-white/60 hover:text-white'
          }`}
        >
          Attestation Monitor
        </button>
        <button
          type="button"
          onClick={() => switchTab('badges')}
          className={`pb-3 text-sm font-medium transition-colors ${
            activeTab === 'badges'
              ? 'border-b-2 border-[#FFCA40] text-[#FFCA40]'
              : 'border-b-2 border-transparent text-white/60 hover:text-white'
          }`}
        >
          EDU Badges
        </button>
      </div>

      <div className="mt-6">
        {mountedTabs.has('contracts') && (
          <div className={activeTab === 'contracts' ? 'block' : 'hidden'}>
            <ContractHealthTab />
          </div>
        )}
        {mountedTabs.has('attestations') && (
          <div className={activeTab === 'attestations' ? 'block' : 'hidden'}>
            <AttestationMonitorTab />
          </div>
        )}
        {mountedTabs.has('badges') && (
          <div className={activeTab === 'badges' ? 'block' : 'hidden'}>
            <BadgesTab />
          </div>
        )}
      </div>
    </div>
  );
}
