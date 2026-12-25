"use client";

import { memo } from "react";
import type { ConversationDetail } from "./sessionTypes";

const ChatTurn = memo(function ChatTurn({
  turn,
}: {
  turn: ConversationDetail;
}) {
  return (
    <div className="space-y-3">
      {turn.message && (
        <div className="flex justify-end">
          <div className="max-w-[85%] lg:max-w-3xl">
            <div className="mb-1 flex items-center justify-end gap-2 text-[10px] text-white/30">
              <span>User</span>
              <span>{new Date(turn.timestamp).toLocaleString()}</span>
            </div>
            <div className="rounded-xl rounded-br-none bg-blue-600/80 px-4 py-3 text-white">
              <p className="whitespace-pre-wrap wrap-break-word text-sm">
                {turn.message}
              </p>
            </div>
          </div>
        </div>
      )}
      {turn.response && (
        <div className="flex justify-start">
          <div className="max-w-[85%] lg:max-w-3xl">
            <div className="mb-1 flex items-center gap-2 text-[10px] text-white/30">
              <span>AI</span>
              <span>{new Date(turn.timestamp).toLocaleString()}</span>
              {typeof turn.sentiment_score === "number" && (
                <span
                  className={`rounded border px-1 py-0.5 text-[10px] ${
                    turn.sentiment_score >= 0.2
                      ? "border-green-400/20 bg-green-600/15 text-green-300"
                      : turn.sentiment_score <= -0.2
                      ? "border-red-400/20 bg-red-600/15 text-red-300"
                      : "border-white/10 bg-white/5 text-white/40"
                  }`}
                >
                  {turn.sentiment_score >= 0.2
                    ? "positive"
                    : turn.sentiment_score <= -0.2
                    ? "negative"
                    : "neutral"}
                </span>
              )}
            </div>
            <div className="rounded-xl rounded-bl-none border border-white/10 bg-white/10 px-4 py-3 text-white/90">
              <p className="whitespace-pre-wrap wrap-break-word text-sm">
                {turn.response}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export function SessionChatTimeline({
  conversations,
}: {
  conversations: ConversationDetail[];
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <h2 className="text-base font-semibold text-white">Chat Timeline</h2>
        <span className="text-[11px] text-white/30">Newest at bottom</span>
      </div>
      <div className="max-h-[65vh] overflow-y-auto p-5">
        {conversations.length === 0 ? (
          <div className="py-8 text-center text-white/40">
            No messages match your filter.
          </div>
        ) : (
          <div className="space-y-5">
            {conversations.map((c) => (
              <ChatTurn key={c.id} turn={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
