'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { ChatThreadMessage } from '@/components/ui/admin/ChatThread';
import { useSSE } from '@/hooks/useSSE';
import {
  closeCounselingThread,
  closePairing,
  createCounselorThread,
  getCounselingMessages,
  getMyPairing,
  getMyUnreadCounts,
  getPairingMessages,
  getPeerConsent,
  joinPeerCircle,
  leavePeerCircle,
  listPeerCircles,
  requestPeerSupport,
  sendCounselingMessage,
  sendPairingMessage,
  setPeerConsent,
  type PeerCircleInfo,
  type PeerMessage,
  type PeerPairing,
} from '@/services/peerSupportApi';
export type PeerSupportTab = 'peer' | 'counselor';

function extractErrorDetail(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    return String(
      (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? '',
    );
  }
  return '';
}

function appendUniqueMessage(prev: PeerMessage[], message: PeerMessage): PeerMessage[] {
  return prev.some((m) => m.id === message.id) ? prev : [...prev, message];
}

function toChatMessages(items: PeerMessage[]): ChatThreadMessage[] {
  return items.map((m) => ({
    id: m.id,
    senderId: m.sender_id,
    content: m.content,
    createdAt: m.created_at,
    crisisFlagged: m.crisis_flagged,
  }));
}

export function usePeerSupportHub() {
  const [loading, setLoading] = useState(true);
  const [consent, setConsent] = useState(false);
  const [pairing, setPairing] = useState<PeerPairing | null>(null);
  const [circles, setCircles] = useState<PeerCircleInfo[]>([]);
  const [unread, setUnread] = useState({ pairing: 0, counseling: 0 });
  const [requesting, setRequesting] = useState(false);
  const [tab, setTab] = useState<PeerSupportTab>('peer');

  const [peerThread, setPeerThread] = useState(false);
  const [peerMessages, setPeerMessages] = useState<PeerMessage[]>([]);

  const [counselorThreadId, setCounselorThreadId] = useState<number | null>(null);
  const [counselorMessages, setCounselorMessages] = useState<PeerMessage[]>([]);

  const [sending, setSending] = useState(false);
  const [crisisFlagged, setCrisisFlagged] = useState(false);

  const loadInitial = useCallback(async () => {
    try {
      const [consentData, pairingData, circleData, unreadData] = await Promise.all([
        getPeerConsent().catch(() => null),
        getMyPairing().catch(() => null),
        listPeerCircles().catch(() => []),
        getMyUnreadCounts().catch(() => ({ pairing: 0, counseling: 0 })),
      ]);
      setConsent(consentData?.consent_peer_support ?? false);
      setPairing(pairingData?.pairing ?? null);
      setCircles(circleData);
      setUnread(unreadData);
      if (pairingData?.pairing) setPeerThread(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const peerChatMessages = useMemo(() => toChatMessages(peerMessages), [peerMessages]);
  const counselorChatMessages = useMemo(
    () => toChatMessages(counselorMessages),
    [counselorMessages],
  );

  useEffect(() => {
    if (!peerThread || !pairing) return;
    let active = true;
    getPairingMessages(pairing.id)
      .then((msgs) => {
        if (active) setPeerMessages(msgs);
      })
      .catch((error) => {
        if (active) {
          toast.error(extractErrorDetail(error) || 'Gagal memuat pesan peer support.');
        }
      });
    return () => {
      active = false;
    };
  }, [peerThread, pairing]);

  useEffect(() => {
    if (counselorThreadId === null) return;
    let active = true;
    getCounselingMessages(counselorThreadId)
      .then((msgs) => {
        if (active) setCounselorMessages(msgs);
      })
      .catch((error) => {
        if (active) {
          toast.error(extractErrorDetail(error) || 'Gagal memuat pesan konselor.');
        }
      });
    return () => {
      active = false;
    };
  }, [counselorThreadId]);

  const handleSseEvent = useCallback(
    (event: { type: string; data: unknown }) => {
      const data = (event.data ?? {}) as Record<string, unknown>;
      const incoming: PeerMessage = {
        id: Number(data.message_id),
        sender_id: Number(data.sender_id),
        content: String(data.content ?? ''),
        created_at: String(data.created_at ?? new Date().toISOString()),
      };
      const threadType = String(data.thread_type ?? '');
      const threadId = Number(data.thread_id);
      if (threadType === 'pairing' && peerThread && pairing && threadId === pairing.id) {
        setPeerMessages((prev) => appendUniqueMessage(prev, incoming));
      }
      if (
        threadType === 'counseling' &&
        counselorThreadId !== null &&
        threadId === counselorThreadId
      ) {
        setCounselorMessages((prev) => appendUniqueMessage(prev, incoming));
      }
    },
    [peerThread, pairing, counselorThreadId],
  );

  useSSE({
    url: '/api/v1/sse/events',
    eventTypes: ['peer_message'],
    onEvent: handleSseEvent,
  });

  const handleRequestSupport = useCallback(async () => {
    setRequesting(true);
    try {
      const result = await requestPeerSupport();
      setPairing(result.pairing);
      setPeerThread(true);
      setTab('peer');
      toast.success('Terhubung dengan peer supporter. Tulis pesan pertamamu!');
    } catch (error) {
      toast.error(
        extractErrorDetail(error) || 'Belum ada peer supporter yang tersedia. Coba lagi nanti.',
      );
    } finally {
      setRequesting(false);
    }
  }, []);

  const handleStartCounselorChat = useCallback(async () => {
    setSending(true);
    try {
      const thread = await createCounselorThread();
      setCounselorThreadId(thread.id);
      setTab('counselor');
      setCounselorMessages(await getCounselingMessages(thread.id).catch(() => []));
      toast.success('Thread dengan konselor siap');
    } catch (error) {
      toast.error(
        extractErrorDetail(error) || 'Belum ada konselor yang tersedia. Coba lagi nanti.',
      );
    } finally {
      setSending(false);
    }
  }, []);

  const handleToggleConsent = useCallback(async () => {
    try {
      const result = await setPeerConsent(!consent);
      setConsent(result.consent_peer_support);
      toast.success(
        result.consent_peer_support ? 'Peer support diaktifkan' : 'Peer support dimatikan',
      );
    } catch {
      toast.error('Gagal mengubah pengaturan');
    }
  }, [consent]);

  const handleJoinCircle = useCallback(async (circle: PeerCircleInfo) => {
    try {
      const updated = circle.is_member
        ? await leavePeerCircle(circle.id)
        : await joinPeerCircle(circle.id);
      setCircles((prev) => prev.map((c) => (c.id === circle.id ? updated : c)));
    } catch (error) {
      toast.error(extractErrorDetail(error) || 'Gagal mengubah keanggotaan');
    }
  }, []);

  const sendPeerMessage = useCallback(
    async (content: string): Promise<ChatThreadMessage | null> => {
      if (!pairing) return null;
      try {
        const sent = await sendPairingMessage(pairing.id, content);
        setPeerMessages((prev) => appendUniqueMessage(prev, sent));
        if (sent.crisis_flagged) setCrisisFlagged(true);
        return {
          id: sent.id,
          senderId: sent.sender_id,
          content: sent.content,
          createdAt: sent.created_at,
          crisisFlagged: sent.crisis_flagged,
        };
      } catch (error) {
        toast.error(extractErrorDetail(error) || 'Gagal mengirim pesan. Coba lagi.');
        return null;
      }
    },
    [pairing],
  );

  const sendToCounselor = useCallback(
    async (content: string): Promise<ChatThreadMessage | null> => {
      if (counselorThreadId === null) return null;
      try {
        const sent = await sendCounselingMessage(counselorThreadId, content);
        setCounselorMessages((prev) => appendUniqueMessage(prev, sent));
        if (sent.crisis_flagged) setCrisisFlagged(true);
        return {
          id: sent.id,
          senderId: sent.sender_id,
          content: sent.content,
          createdAt: sent.created_at,
          crisisFlagged: sent.crisis_flagged,
        };
      } catch (error) {
        toast.error(extractErrorDetail(error) || 'Gagal mengirim pesan. Coba lagi.');
        return null;
      }
    },
    [counselorThreadId],
  );

  const handleClosePairing = useCallback(async () => {
    if (!pairing) return;
    try {
      const result = await closePairing(pairing.id);
      setPairing(result.pairing);
      setPeerThread(false);
      toast('Percakapan ditutup');
    } catch (error) {
      toast.error(extractErrorDetail(error) || 'Gagal menutup percakapan. Coba lagi.');
    }
  }, [pairing]);

  const handleCloseCounselorThread = useCallback(async () => {
    if (counselorThreadId === null) return;
    try {
      await closeCounselingThread(counselorThreadId);
      setCounselorThreadId(null);
      setCounselorMessages([]);
      toast('Thread ditutup');
    } catch (error) {
      toast.error(extractErrorDetail(error) || 'Gagal menutup thread. Coba lagi.');
    }
  }, [counselorThreadId]);

  return {
    loading,
    consent,
    pairing,
    circles,
    unread,
    requesting,
    tab,
    setTab,
    peerChatMessages,
    counselorThreadId,
    counselorChatMessages,
    sending,
    crisisFlagged,
    handleToggleConsent,
    handleRequestSupport,
    handleStartCounselorChat,
    handleJoinCircle,
    sendPeerMessage,
    sendToCounselor,
    handleClosePairing,
    handleCloseCounselorThread,
  };
}
