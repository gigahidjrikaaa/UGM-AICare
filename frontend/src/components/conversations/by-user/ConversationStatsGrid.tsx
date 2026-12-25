'use client';

import React from 'react';
import { FiBarChart2, FiClock, FiMessageSquare, FiUsers } from 'react-icons/fi';
import type { ConversationStats } from './types';

interface ConversationStatsGridProps {
  stats: ConversationStats;
}

export const ConversationStatsGrid = React.memo(function ConversationStatsGrid({
  stats,
}: ConversationStatsGridProps) {
  const cards = [
    {
      icon: <FiBarChart2 className="h-4 w-4" />,
      label: 'Total Sessions',
      value: stats.total_sessions.toLocaleString(),
      sub: `${stats.total_users_with_conversations} users`,
    },
    {
      icon: <FiMessageSquare className="h-4 w-4" />,
      label: 'Conversations',
      value: stats.total_conversations.toLocaleString(),
      sub: `${stats.conversations_today} today`,
    },
    {
      icon: <FiUsers className="h-4 w-4" />,
      label: 'Avg Session',
      value: stats.avg_messages_per_session.toFixed(1),
      sub: 'messages',
    },
    {
      icon: <FiClock className="h-4 w-4" />,
      label: 'This Week',
      value: stats.conversations_this_week.toLocaleString(),
      sub: 'conversations',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#FFCA40]/10 p-2.5 text-[#FFCA40]">{card.icon}</div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/50">{card.label}</p>
              <p className="text-lg font-semibold text-white">{card.value}</p>
              <p className="text-[11px] text-white/40">{card.sub}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});
