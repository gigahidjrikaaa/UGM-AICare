'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiActivity,
  FiCalendar,
  FiMaximize2,
  FiMessageSquare,
  FiMinimize2,
  FiSend,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { ChatMessageItem } from './widget/ChatMessageItem';
import { pillColor } from './widget/types';
import { useAdminAikaChat } from './widget/useAdminAikaChat';

export default function AikaChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { apiBase, userId, messages, isLoading, currentThinking, activeAgents, sendMessage } =
    useAdminAikaChat();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen, scrollToBottom]);

  const handleCardSelection = useCallback(
    (text: string) => {
      if (isLoading) return;
      sendMessage(text);
    },
    [isLoading, sendMessage],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || isLoading || !apiBase || !userId) return;
      const question = input.trim();
      setInput('');
      sendMessage(question);
    },
    [apiBase, input, isLoading, sendMessage, userId],
  );

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group fixed bottom-6 right-6 z-50 rounded-full bg-[#FFCA40] p-4 text-[#001D58] shadow-lg transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#ffc107] hover:shadow-xl"
        aria-label="Open Aika Chat"
      >
        <div className="relative">
          <FiMessageSquare className="h-6 w-6" />
        </div>
        <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#001D58] px-3 py-1 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100">
          Chat with Aika
        </span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex flex-col rounded-2xl border border-white/10 bg-[#00153a]/95 shadow-2xl backdrop-blur-xl transition-[width,height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isMinimized ? 'h-14 w-72' : 'h-[600px] w-[400px]'
      }`}
    >
      <div
        className="flex cursor-pointer items-center justify-between rounded-t-2xl border-b border-white/10 bg-white/5 p-4"
        onClick={() => !isMinimized && setIsMinimized(true)}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-[#FFCA40] to-[#FFAB00] font-bold text-[#001D58]">
            A
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Aika Assistant</h3>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              <span className="text-[10px] uppercase tracking-wider text-white/60">Online</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label={isMinimized ? 'Maximize chat' : 'Minimize chat'}
          >
            {isMinimized ? <FiMaximize2 className="h-4 w-4" /> : <FiMinimize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
            className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-red-500/20 hover:text-red-400"
            aria-label="Close chat"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="py-8 text-center text-white/40">
                <div className="mb-3 text-4xl">👋</div>
                <p className="mb-4 text-sm">
                  Halo! Aku Aika, asisten AI untuk admin. Ada yang bisa aku bantu hari ini?
                </p>
                <div className="flex flex-wrap justify-center gap-2 px-2">
                  <button
                    type="button"
                    onClick={() => handleCardSelection('Tampilkan statistik platform hari ini')}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs transition-colors hover:bg-white/10"
                  >
                    <FiActivity className="h-3 w-3" /> Stats
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCardSelection('Ada berapa counselor yang tersedia?')}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs transition-colors hover:bg-white/10"
                  >
                    <FiUsers className="h-3 w-3" /> Counselors
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCardSelection('Ada appointment yang pending hari ini?')}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs transition-colors hover:bg-white/10"
                  >
                    <FiCalendar className="h-3 w-3" /> Appointments
                  </button>
                </div>
              </div>
            )}

            {messages.map((m) => (
              <ChatMessageItem
                key={m.id}
                message={m}
                currentThinking={currentThinking}
                onCardSelection={handleCardSelection}
              />
            ))}

            {isLoading && activeAgents.length > 0 && (
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[10px] uppercase tracking-wider text-white/40">Active Agents</div>
                {activeAgents.map((agent, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] ${
                        pillColor[agent.agent] || 'border-[#75BFFF]/40 bg-[#75BFFF]/20 text-[#75BFFF]'
                      }`}
                    >
                      {agent.name}
                    </span>
                    <span className="text-[10px] text-white/40">{agent.description}</span>
                  </div>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="rounded-b-2xl border-t border-white/10 bg-white/5 p-4">
            <div className="relative flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Aika..."
                className="flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-sm text-white placeholder-white/60 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40]/50 focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="rounded-xl bg-[#FFCA40] p-2.5 text-[#001D58] transition-colors hover:bg-[#ffc107] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send message"
              >
                <FiSend className="h-4 w-4" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
