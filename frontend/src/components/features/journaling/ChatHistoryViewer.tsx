// frontend/src/components/features/journaling/ChatHistoryViewer.tsx
"use client";

import React, { useState, useEffect } from 'react';
import apiClient from '@/services/api';
import { Message } from '@/types/chat';
import { MessageBubble } from '@/components/features/chat/MessageBubble';
import { SanctuaryAlert, SanctuaryCard } from '@/components/ui/SanctuaryPrimitives';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiLoader, FiMessageSquare } from 'react-icons/fi';

interface HistoryItem extends Message {
  session_id: string;
}

export default function ChatHistoryViewer() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get<HistoryItem[]>('/history');
        setHistory(response.data);
      } catch (err) {
        console.error('Error fetching chat history:', err);
        setError('Failed to load chat history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <SanctuaryCard padding="lg" className="flex min-h-60 items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-300">
          <FiLoader className="h-4 w-4 animate-spin text-[#8BB8E8] motion-reduce:animate-none" aria-hidden="true" />
          <span>Loading chat history...</span>
        </div>
      </SanctuaryCard>
    );
  }

  if (error) {
    return (
      <SanctuaryAlert tone="terracotta">
        <span>{error}</span>
      </SanctuaryAlert>
    );
  }

  if (history.length === 0) {
    return (
      <SanctuaryCard padding="lg" className="text-center">
        <FiMessageSquare className="mx-auto mb-2.5 h-6 w-6 text-[#8BB8E8]" aria-hidden="true" />
        <p className="text-sm text-slate-300">No conversation history found yet.</p>
        <p className="mt-1 text-xs text-slate-400">
          Past conversations with Aika will appear here for quiet review.
        </p>
      </SanctuaryCard>
    );
  }

  return (
    <SanctuaryCard padding="md" className="min-h-[60vh]">
      <div className="space-y-5 text-[#EFE6D5]">
        {history.map((msg, index) => (
          <div key={index}>
            {(index === 0 ||
              new Date(msg.timestamp).toDateString() !==
                new Date(history[index - 1].timestamp).toDateString()) && (
              <div className="my-4 border-y border-white/10 py-1.5 text-center text-xs font-medium text-slate-400 tabular-nums">
                {format(new Date(msg.timestamp), 'EEEE, d MMMM yyyy', { locale: id })}
              </div>
            )}
            <MessageBubble message={msg} />
          </div>
        ))}
      </div>
    </SanctuaryCard>
  );
}
