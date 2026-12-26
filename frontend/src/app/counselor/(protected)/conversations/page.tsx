'use client';

import { useRouter } from 'next/navigation';
import { ConversationsByUserView } from '@/components/conversations/ConversationsByUserView';
import { useI18n } from '@/i18n/I18nProvider';

export default function CounselorConversationsPage() {
  const { t } = useI18n();
  const router = useRouter();

  return (
    <ConversationsByUserView
      portal="counselor"
      title={t('counselor.conversations.title')}
      subtitle={t('counselor.conversations.subtitle')}
      onOpenSession={(sessionId) => router.push(`/counselor/conversations/session/${sessionId}`)}
      allowFlagging={false}
    />
  );
}
