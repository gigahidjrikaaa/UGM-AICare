'use client';

import { useRouter } from 'next/navigation';
import { ConversationsByUserView } from '@/components/conversations/ConversationsByUserView';
import { useI18n } from '@/i18n/I18nProvider';

export default function ConversationsPage() {
  const { t } = useI18n();
  const router = useRouter();

  return (
    <ConversationsByUserView
      portal="admin"
      title={t('admin.conversations.title')}
      subtitle={t('admin.conversations.subtitle')}
      allowFlagging
      onOpenSession={(sessionId) => router.push(`/admin/conversations/session/${sessionId}`)}
    />
  );
}
