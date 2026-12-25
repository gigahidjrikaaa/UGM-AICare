"use client";

import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/Button";
import { FiSearch as Search } from "@/icons";
import { SessionStatCard } from "./SessionStatCard";
import type { FlagResponse, SessionDetailResponse } from "./sessionTypes";

interface SessionInsightsAndFlagsProps {
  data: SessionDetailResponse;
  filter: string;
  filteredCount: number;
  sessionFlags: FlagResponse[];
  onFilterChange: (value: string) => void;
  onNewFlag: () => void;
  onEditFlag: (flag: FlagResponse) => void;
}

export function SessionInsightsAndFlags({
  data,
  filter,
  filteredCount,
  sessionFlags,
  onFilterChange,
  onNewFlag,
  onEditFlag,
}: SessionInsightsAndFlagsProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm lg:col-span-2">
        <h2 className="mb-3 text-base font-semibold text-white">
          Conversation Insights
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <SessionStatCard
            label="Avg User Len"
            value={data.analysis.avg_user_message_length.toFixed(1)}
          />
          <SessionStatCard
            label="Avg AI Len"
            value={data.analysis.avg_ai_message_length.toFixed(1)}
          />
          <SessionStatCard
            label="User Chars"
            value={data.analysis.total_user_chars.toLocaleString()}
          />
          <SessionStatCard
            label="AI Chars"
            value={data.analysis.total_ai_chars.toLocaleString()}
          />
        </div>
        {data.analysis.top_keywords && data.analysis.top_keywords.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs text-white/50">Top Keywords</p>
            <div className="flex flex-wrap gap-1.5">
              {data.analysis.top_keywords.map(([word, count], i) => (
                <span
                  key={`${word}-${i}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/60"
                >
                  <span className="font-medium">{word}</span>
                  <span className="text-white/30">{count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
          <h2 className="mb-3 text-sm font-semibold text-white">Search</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              value={filter}
              onChange={(e) => onFilterChange(e.target.value)}
              placeholder="Search messages..."
              className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
            />
          </div>
          <p className="mt-2 text-[11px] text-white/40">
            {filteredCount} of {data.conversations.length} turns
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Flags ({sessionFlags.length})
            </h2>
            <Button variant="outline" size="sm" onClick={onNewFlag}>
              New
            </Button>
          </div>
          {sessionFlags.length === 0 ? (
            <p className="text-xs text-white/30">No flags for this session</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-auto">
              {sessionFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="rounded-lg border border-white/10 bg-white/5 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span
                        className={`rounded border px-1.5 py-0.5 ${
                          flag.status === "open"
                            ? "border-yellow-400/20 bg-yellow-500/10 text-yellow-200"
                            : flag.status === "resolved"
                            ? "border-green-400/20 bg-green-500/10 text-green-200"
                            : "border-white/10 bg-white/5 text-white/40"
                        }`}
                      >
                        {flag.status}
                      </span>
                      <span className="text-white/30">
                        {formatDistanceToNow(new Date(flag.updated_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEditFlag(flag)}
                    >
                      Edit
                    </Button>
                  </div>
                  {flag.reason && (
                    <p className="mt-1.5 text-xs text-white/60">{flag.reason}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
