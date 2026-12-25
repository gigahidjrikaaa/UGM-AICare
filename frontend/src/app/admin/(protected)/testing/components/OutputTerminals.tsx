'use client';

import type { TerminalEntry } from '../types';

export function OutputTerminals({
  terminalEntries,
  backendLogLines,
}: {
  terminalEntries: TerminalEntry[];
  backendLogLines: string[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="rounded-xl border border-white/10 bg-black/50 p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/70">
          Terminal Output
        </h2>
        <div className="max-h-105 overflow-auto rounded-lg border border-white/10 bg-black/60 p-3 font-mono text-xs text-green-300">
          {terminalEntries.length === 0 ? (
            <p className="text-white/40">No command output yet.</p>
          ) : (
            terminalEntries.map((entry) => (
              <div key={entry.id} className="mb-1 whitespace-pre-wrap wrap-break-word">
                <span className="text-white/40">[{entry.time}]</span>{' '}
                <span
                  className={
                    entry.level === 'error'
                      ? 'text-red-300'
                      : entry.level === 'success'
                        ? 'text-emerald-300'
                        : 'text-cyan-300'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-black/50 p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/70">
          Backend Log Tail
        </h2>
        <div className="max-h-105 overflow-auto rounded-lg border border-white/10 bg-black/60 p-3 font-mono text-xs text-white/80">
          {backendLogLines.length === 0 ? (
            <p className="text-white/40">No log lines returned.</p>
          ) : (
            backendLogLines.map((line, index) => (
              <div
                key={`${index}-${line.slice(0, 16)}`}
                className="whitespace-pre-wrap wrap-break-word text-white/75"
              >
                {line}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
