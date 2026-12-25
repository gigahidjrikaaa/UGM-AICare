import { formatDistanceToNow } from 'date-fns';

export interface ConversationSession {
  session_id: string;
  user_id_hash: string;
  message_count: number;
  first_time: string;
  last_time: string;
  last_preview: string;
  last_role?: 'assistant' | 'user' | string;
  last_text?: string;
  open_flag_count?: number;
}

export interface ConversationStats {
  total_conversations: number;
  total_sessions: number;
  total_users_with_conversations: number;
  avg_messages_per_session: number;
  conversations_today: number;
  conversations_this_week: number;
}

export interface SessionsResponse {
  sessions: ConversationSession[];
  total_count: number;
}

export interface ConversationsResponse {
  conversations: ConversationSession[];
  total_count: number;
  stats: ConversationStats;
}

export interface UserConversationGroup {
  userHash: string;
  sessions: ConversationSession[];
  totalMessages: number;
  lastActivityIso: string;
  openFlagCount: number;
}

export interface ConversationsByUserViewProps {
  portal: 'admin' | 'counselor';
  title: string;
  subtitle: string;
  onOpenSession?: (sessionId: string) => void;
  allowFlagging?: boolean;
}

export interface FetchSessionsParams {
  page: number;
  limit: number;
  session_search?: string;
  date_from?: string;
  date_to?: string;
  user_id_hash?: string;
}

export const OVERVIEW_PAGE_SIZE = 100;
export const USER_SESSIONS_PAGE_SIZE = 20;

export function buildSessionsQuery(params: FetchSessionsParams): string {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.session_search) query.append('session_search', params.session_search);
  if (params.date_from) query.append('date_from', params.date_from);
  if (params.date_to) query.append('date_to', params.date_to);
  if (params.user_id_hash) query.append('user_id_hash', params.user_id_hash);

  return query.toString();
}

export function formatAgo(timestamp: string): string {
  try {
    return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
  } catch {
    return 'Recently';
  }
}

export function buildUserGroups(sessions: ConversationSession[]): UserConversationGroup[] {
  const groups = new Map<string, UserConversationGroup>();

  for (const session of sessions) {
    const existing = groups.get(session.user_id_hash);
    if (!existing) {
      groups.set(session.user_id_hash, {
        userHash: session.user_id_hash,
        sessions: [session],
        totalMessages: session.message_count,
        lastActivityIso: session.last_time,
        openFlagCount: session.open_flag_count || 0,
      });
      continue;
    }

    existing.sessions.push(session);
    existing.totalMessages += session.message_count;
    existing.openFlagCount += session.open_flag_count || 0;

    if (new Date(session.last_time).getTime() > new Date(existing.lastActivityIso).getTime()) {
      existing.lastActivityIso = session.last_time;
    }
  }

  return Array.from(groups.values()).sort(
    (a, b) => new Date(b.lastActivityIso).getTime() - new Date(a.lastActivityIso).getTime(),
  );
}
