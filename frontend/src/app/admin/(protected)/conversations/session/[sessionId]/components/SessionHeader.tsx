"use client";

import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/Button";
import {
  FiAlertTriangle as FlagIcon,
  FiArrowLeft as ArrowLeft,
  FiClock as Clock,
  FiDownload as Download,
  FiFileText as FileText,
  FiMessageCircle as ChatIcon,
} from "@/icons";
import { SessionStatCard } from "./SessionStatCard";
import type { FlagResponse, SessionDetailResponse } from "./sessionTypes";

function humanDuration(mins: number) {
  if (!mins || mins < 1) return "< 1 min";
  if (mins < 60) return `${Math.round(mins)} min`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return `${h}h ${m}m`;
}

interface SessionHeaderProps {
  data: SessionDetailResponse;
  shortId: string;
  activeFlag: FlagResponse | null;
  onBack: () => void;
  onNewFlag: () => void;
  onManageFlag: (flag: FlagResponse) => void;
  onExport: (kind: "txt" | "csv") => void;
}

export function SessionHeader({
  data,
  shortId,
  activeFlag,
  onBack,
  onNewFlag,
  onManageFlag,
  onExport,
}: SessionHeaderProps) {
  const firstAgo = formatDistanceToNow(new Date(data.first_message_time), {
    addSuffix: true,
  });
  const lastAgo = formatDistanceToNow(new Date(data.last_message_time), {
    addSuffix: true,
  });

  return (
    <>
      <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <ChatIcon className="h-6 w-6 text-[#FFCA40]" />
            <h1 className="truncate text-xl font-bold text-white">
              Session ...{shortId}
            </h1>
            <span className="max-w-50 truncate rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-white/50">
              {data.user_id_hash}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onNewFlag}>
              <FlagIcon className="mr-1 h-4 w-4" /> Flag
            </Button>
            <Button variant="outline" size="sm" onClick={() => onExport("txt")}>
              <FileText className="mr-1 h-4 w-4" /> TXT
            </Button>
            <Button variant="outline" size="sm" onClick={() => onExport("csv")}>
              <Download className="mr-1 h-4 w-4" /> CSV
            </Button>
          </div>
        </div>
        {data.user?.email && (
          <div className="ml-30 mt-2 flex items-center gap-2 text-xs text-white/50">
            <span>
              User: <span className="font-mono">{data.user.email}</span>
            </span>
            {data.user.role && (
              <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px]">
                {data.user.role}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SessionStatCard
          label="Message Pairs"
          value={data.conversation_count}
          icon={ChatIcon}
        />
        <SessionStatCard
          label="Duration"
          value={humanDuration(data.total_duration_minutes)}
          icon={Clock}
        />
        <SessionStatCard label="First Message" value={firstAgo} icon={Clock} />
        <SessionStatCard label="Last Message" value={lastAgo} icon={Clock} />
      </div>

      {activeFlag && (
        <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <FlagIcon className="h-4 w-4 text-yellow-300" />
              <span className="font-medium text-yellow-200">Flagged</span>
              <span className="rounded border border-yellow-400/20 bg-yellow-400/10 px-2 py-0.5 text-[11px] text-yellow-300">
                {activeFlag.status}
              </span>
              <span className="text-xs text-yellow-200/60">
                {formatDistanceToNow(new Date(activeFlag.updated_at), {
                  addSuffix: true,
                })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {(activeFlag.tags || []).slice(0, 3).map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="rounded border border-yellow-400/15 bg-yellow-400/10 px-1.5 py-0.5 text-[10px] text-yellow-200"
                >
                  {t}
                </span>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onManageFlag(activeFlag)}
              >
                Manage
              </Button>
            </div>
          </div>
          {activeFlag.reason && (
            <p className="mt-2 text-sm text-yellow-100/80">{activeFlag.reason}</p>
          )}
        </div>
      )}
    </>
  );
}
