'use client';

import React from 'react';
import { FiUsers } from 'react-icons/fi';
import ChatThread, { type ChatThreadMessage } from '@/components/ui/admin/ChatThread';
import type { PeerCircleInfo, PeerPairing } from '@/services/peerSupportApi';

interface PeerSupporterTabProps {
  pairing: PeerPairing | null;
  circles: PeerCircleInfo[];
  peerChatMessages: ChatThreadMessage[];
  currentUserId: number | undefined;
  crisisFlagged: boolean;
  requesting: boolean;
  onRequestSupport: () => void;
  onClosePairing: () => void;
  onSendMessage: (content: string) => Promise<ChatThreadMessage | null>;
  onToggleCircle: (circle: PeerCircleInfo) => void;
}

const PeerCircleCard = React.memo(function PeerCircleCard({
  circle,
  onToggle,
}: {
  circle: PeerCircleInfo;
  onToggle: (circle: PeerCircleInfo) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 transition hover:border-[#FFCA40]/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">{circle.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{circle.member_count} anggota</p>
        </div>
        <button
          type="button"
          onClick={() => onToggle(circle)}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
            circle.is_member
              ? 'border-border text-muted-foreground hover:text-foreground'
              : 'border-[#FFCA40]/40 bg-[#FFCA40]/10 text-[#FFCA40]'
          }`}
        >
          {circle.is_member ? 'Keluar' : 'Gabung'}
        </button>
      </div>
      {circle.description && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{circle.description}</p>
      )}
    </div>
  );
});

export function PeerSupporterTab({
  pairing,
  circles,
  peerChatMessages,
  currentUserId,
  crisisFlagged,
  requesting,
  onRequestSupport,
  onClosePairing,
  onSendMessage,
  onToggleCircle,
}: PeerSupporterTabProps) {
  return (
    <section className="mt-5">
      {pairing && pairing.status === 'active' ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <p className="text-sm font-semibold text-foreground">
              {pairing.supporter?.name ?? 'Peer supporter'}
            </p>
            <button
              type="button"
              onClick={onClosePairing}
              className="text-xs text-muted-foreground underline transition hover:text-foreground"
            >
              Tutup percakapan
            </button>
          </div>
          <div className="h-[460px]">
            <ChatThread
              messages={peerChatMessages}
              currentUserId={currentUserId}
              onSend={onSendMessage}
              emptyTitle="Mulai percakapan"
              emptyHint="Peer supporter kamu siap mendengarkan."
              composerPlaceholder="Tulis pesan untuk peer supporter…"
              showCrisisBanner={crisisFlagged}
            />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Belum terhubung dengan peer supporter. Minta dukungan untuk chat 1-on-1 dengan mahasiswa
            terlatih yang didampingi konselor.
          </p>
          <button
            type="button"
            onClick={onRequestSupport}
            disabled={requesting}
            className="mt-4 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#00153a] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {requesting ? 'Mencarikan peer supporter…' : 'Minta dukungan'}
          </button>
        </div>
      )}

      <h2 className="mt-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <FiUsers className="text-[#FFCA40]" /> Peer circles
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Grup kecil dimoderasi peer supporter.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {circles.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada circle aktif.</p>
        ) : (
          circles.map((circle) => (
            <PeerCircleCard key={circle.id} circle={circle} onToggle={onToggleCircle} />
          ))
        )}
      </div>
    </section>
  );
}
