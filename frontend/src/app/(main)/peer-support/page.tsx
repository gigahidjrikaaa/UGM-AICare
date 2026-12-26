'use client';

/**
 * Peer Support — student-facing hub for interpersonal chat.
 *
 * Tabs:
 * - "Peer Supporter": supervised peer-support program (1-on-1 pairing + circles).
 * - "Counselor": direct 1-on-1 messaging with a professional counselor.
 */

import Link from 'next/link';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiMessageSquare, FiUsers } from 'react-icons/fi';
import { useSession } from 'next-auth/react';
import { PageSpinner } from '@/components/ui/admin/kit';
import { usePeerSupportHub } from './hooks/usePeerSupportHub';
import { PeerConsentGate } from './components/PeerConsentGate';
import { PeerSupporterTab } from './components/PeerSupporterTab';
import { CounselorChatTab } from './components/CounselorChatTab';

export default function PeerSupportPage() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id != null ? Number(session.user.id) : undefined;

  const {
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
  } = usePeerSupportHub();

  if (loading) {
    return (
      <div className="min-h-screen">
        <PageSpinner label="Memuat pesan…" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-white/70 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-white"
          >
            <FiArrowLeft /> Dashboard
          </Link>
          <h1 className="mt-3 text-3xl font-bold text-white">Pesan</h1>
          <p className="mt-2 text-sm text-white/65">
            Chat dengan peer supporter terlatih atau langsung dengan konselor.
          </p>
        </motion.header>

        {!consent ? (
          <PeerConsentGate onEnable={handleToggleConsent} />
        ) : (
          <>
            <div className="flex gap-2" role="tablist" aria-label="Jenis pesan">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'peer'}
                onClick={() => setTab('peer')}
                className={`relative inline-flex items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  tab === 'peer'
                    ? 'border-[#FFCA40] bg-[#FFCA40] text-[#001D58]'
                    : 'border-white/15 bg-white/5 text-white/75 hover:border-[#FFCA40]/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FiUsers className="h-4 w-4" /> Peer Supporter
                {unread.pairing > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unread.pairing}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'counselor'}
                onClick={() => setTab('counselor')}
                className={`relative inline-flex items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  tab === 'counselor'
                    ? 'border-[#FFCA40] bg-[#FFCA40] text-[#001D58]'
                    : 'border-white/15 bg-white/5 text-white/75 hover:border-[#FFCA40]/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FiMessageSquare className="h-4 w-4" /> Konselor
                {unread.counseling > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unread.counseling}
                  </span>
                )}
              </button>
            </div>

            {tab === 'peer' && (
              <PeerSupporterTab
                pairing={pairing}
                circles={circles}
                peerChatMessages={peerChatMessages}
                currentUserId={currentUserId}
                crisisFlagged={crisisFlagged}
                requesting={requesting}
                onRequestSupport={handleRequestSupport}
                onClosePairing={handleClosePairing}
                onSendMessage={sendPeerMessage}
                onToggleCircle={handleJoinCircle}
              />
            )}

            {tab === 'counselor' && (
              <CounselorChatTab
                counselorThreadId={counselorThreadId}
                counselorChatMessages={counselorChatMessages}
                currentUserId={currentUserId}
                crisisFlagged={crisisFlagged}
                sending={sending}
                onStartChat={handleStartCounselorChat}
                onCloseThread={handleCloseCounselorThread}
                onSendMessage={sendToCounselor}
              />
            )}

            <p className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-white/65 backdrop-blur-md">
              Keadaan darurat: SEJIWA 119 tekan 8 (gratis, 24 jam) atau Crisis Centre UGM
              0851-0111-0800. Semua pesan disaring otomatis untuk bahasa krisis dan percakapan
              peer support diawasi konselor.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
