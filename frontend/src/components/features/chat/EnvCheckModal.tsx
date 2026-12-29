'use client';

import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { SanctuaryButton } from '@/components/ui/SanctuaryPrimitives';
import { SANCTUARY_SURFACES } from '@/lib/designSystem';

export interface EnvData {
  success: boolean;
  system_prompt: string;
  logs: string[];
  system_info: {
    python_version: string;
    environment: string;
    backend_base_url: string;
    database_url: string;
  };
  user_id: number;
  user_role: string;
}

interface EnvCheckModalProps {
  open: boolean;
  envPassword: string;
  envData: EnvData | null;
  loadingEnv: boolean;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function EnvCheckModal({
  open,
  envPassword,
  envData,
  loadingEnv,
  onPasswordChange,
  onSubmit,
  onClose,
}: EnvCheckModalProps) {
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      size="4xl"
      zIndexClassName="z-100"
      title="Check Environment"
      description="Lihat system prompt, info sistem, dan log terbaru."
      closeLabel="Tutup check env"
      panelClassName="border-white/10 bg-[#04112E]"
    >
      {!envData ? (
        <div className="flex flex-col gap-4">
          <label
            htmlFor="env-check-password"
            className="text-sm text-slate-300"
          >
            Masukkan password untuk melihat environment data:
          </label>
          <input
            id="env-check-password"
            type="password"
            value={envPassword}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Password"
            className={SANCTUARY_SURFACES.input}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSubmit();
            }}
          />
          <SanctuaryButton
            onClick={onSubmit}
            disabled={loadingEnv}
            className="w-full sm:w-auto sm:self-end"
          >
            {loadingEnv ? 'Loading...' : 'Submit'}
          </SanctuaryButton>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
            <h3 className="mb-2 text-sm font-semibold text-[#F8FAFC]">
              System Prompt
            </h3>
            <div className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-[#04112E] p-3 font-mono text-xs text-slate-200">
              {envData.system_prompt}
            </div>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
            <h3 className="mb-2 text-sm font-semibold text-[#F8FAFC]">
              System Info
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
              <div>
                <span className="text-slate-400">Environment:</span>
                <span className="ml-2 text-[#F8FAFC]">
                  {envData.system_info?.environment}
                </span>
              </div>
              <div>
                <span className="text-slate-400">User ID:</span>
                <span className="ml-2 font-mono tabular-nums text-[#F8FAFC]">
                  {envData.user_id}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Role:</span>
                <span className="ml-2 text-[#F8FAFC]">{envData.user_role}</span>
              </div>
              <div className="truncate">
                <span className="text-slate-400">Backend URL:</span>
                <span className="ml-2 font-mono text-[#F8FAFC]">
                  {envData.system_info?.backend_base_url}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#021029]/75 p-4">
            <h3 className="mb-2 text-sm font-semibold text-[#F8FAFC]">
              Recent Logs (Last 50 lines)
            </h3>
            <div className="max-h-96 overflow-y-auto rounded-lg border border-white/10 bg-[#04112E] p-3 font-mono text-xs text-slate-300">
              {envData.logs && envData.logs.length > 0 ? (
                envData.logs.map((log: string, index: number) => (
                  <div key={index} className="mb-1 border-b border-white/5 pb-1">
                    {log}
                  </div>
                ))
              ) : (
                <p className="text-slate-400">No logs available</p>
              )}
            </div>
          </section>
        </div>
      )}
    </AccessibleDialog>
  );
}
