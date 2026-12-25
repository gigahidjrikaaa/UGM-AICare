'use client';

import ChatThread, { type ChatThreadMessage } from '@/components/ui/admin/ChatThread';

interface CounselorChatTabProps {
  counselorThreadId: number | null;
  counselorChatMessages: ChatThreadMessage[];
  currentUserId: number | undefined;
  crisisFlagged: boolean;
  sending: boolean;
  onStartChat: () => void;
  onCloseThread: () => void;
  onSendMessage: (content: string) => Promise<ChatThreadMessage | null>;
}

export function CounselorChatTab({
  counselorThreadId,
  counselorChatMessages,
  currentUserId,
  crisisFlagged,
  sending,
  onStartChat,
  onCloseThread,
  onSendMessage,
}: CounselorChatTabProps) {
  return (
    <section className="mt-5">
      {counselorThreadId !== null ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <p className="text-sm font-semibold text-foreground">Konselor</p>
            <button
              type="button"
              onClick={onCloseThread}
              className="text-xs text-muted-foreground underline transition hover:text-foreground"
            >
              Tutup thread
            </button>
          </div>
          <div className="h-[460px]">
            <ChatThread
              messages={counselorChatMessages}
              currentUserId={currentUserId}
              onSend={onSendMessage}
              emptyTitle="Mulai percakapan dengan konselor"
              emptyHint="Tulis apa yang sedang kamu alami. Konselor akan membalas di sini."
              composerPlaceholder="Tulis pesan untuk konselor…"
              showCrisisBanner={crisisFlagged}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Konselor juga bisa mengirim email kepadamu; balasan lewat email tetap masuk ke thread
            ini dan ditandai sebagai pesan email.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Chat langsung dengan konselor profesional. Jika kamu punya kasus aktif, pesanmu
            otomatis diarahkan ke konselor penanggung jawab.
          </p>
          <button
            type="button"
            onClick={onStartChat}
            disabled={sending}
            className="mt-4 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#00153a] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {sending ? 'Menyiapkan…' : 'Mulai chat dengan konselor'}
          </button>
        </div>
      )}
    </section>
  );
}
