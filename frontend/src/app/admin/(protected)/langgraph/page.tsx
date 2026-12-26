/**
 * LangGraph Monitoring Dashboard
 * 
 * Purpose: Real-time monitoring and analytics for all LangGraph StateGraphs
 * User Role: Admin only
 */

'use client';

import { useState } from 'react';
import { AgenticArchitectureGraph } from './components/AgenticArchitectureGraph';
import { AnalyticsOverview } from './components/AnalyticsOverview';
import { ExecutionHistoryTable } from './components/ExecutionHistoryTable';
// Removing AlertsPanel and AgentDetailsPanel for the strict brutalist dashboard 
// since we now display everything in the high-density grid.
import { useLangGraphHealth } from './hooks/useLangGraphHealth';

export default function LangGraphMonitoringPage() {
  const [analyticsDays, setAnalyticsDays] = useState(7);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const { data, error, refetch } = useLangGraphHealth(30);

  return (
    <div className="space-y-6 text-white">
      {/* Page Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
        <div>
          <h1 className="text-3xl font-bold text-white">LangGraph Observability</h1>
          <p className="mt-1 text-sm text-white/60">
            Financial & technical telemetry across active agent graphs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-white/10 bg-white/5 p-1 text-xs" role="group" aria-label="Telemetry window">
            {[7, 30, 90].map((days) => (
              <button
                type="button"
                key={days}
                onClick={() => setAnalyticsDays(days)}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  analyticsDays === days
                    ? 'bg-[#FFCA40] text-[#001D58] font-semibold'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>

          {/* Overall Status Badge */}
          {data && (
            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${
              data.overall_status === 'healthy' ? 'border-emerald-500/20 text-emerald-400 bg-emerald-500/10' :
              data.overall_status === 'degraded' ? 'border-amber-500/20 text-amber-400 bg-amber-500/10' :
              'border-red-500/20 text-red-400 bg-red-500/10'
            }`}>
              <span className={`h-2 w-2 rounded-full ${
                data.overall_status === 'healthy' ? 'bg-emerald-400' :
                data.overall_status === 'degraded' ? 'bg-amber-400' :
                'bg-red-400'
              }`} aria-hidden="true" />
              System: {data.overall_status}
            </div>
          )}
        </div>
      </header>

      {/* Financial & Health Ribbon */}
      <AnalyticsOverview days={analyticsDays} />

      {/* Error State */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
          <p>Failed to sync telemetry: {error}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-200 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-red-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-12 gap-6">
        <section className="col-span-12 lg:col-span-6 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
          <h2 className="text-sm font-semibold text-white/80 border-b border-white/10 pb-3">
            Agentic Architecture Topology
          </h2>
          <AgenticArchitectureGraph
            onNodeClick={setSelectedAgentId}
            healthData={data}
          />
        </section>

        <section className="col-span-12 lg:col-span-6 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
          <h2 className="text-sm font-semibold text-white/80 border-b border-white/10 pb-3">
            Recent Execution Trace
          </h2>
          <ExecutionHistoryTable limit={15} />
        </section>
      </div>

      {selectedAgentId && (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md text-sm">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <span className="font-semibold text-white">Selected Node Inspector</span>
            <button
              type="button"
              onClick={() => setSelectedAgentId(null)}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/75 hover:bg-white/10 hover:text-white transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Close
            </button>
          </div>
          <div className="text-white/75 space-y-1">
            <p><span className="font-semibold text-[#FFCA40]">Node ID:</span> {selectedAgentId}</p>
            <p className="text-xs text-white/60">
              Deep-dive execution traces are available in the execution table above.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
