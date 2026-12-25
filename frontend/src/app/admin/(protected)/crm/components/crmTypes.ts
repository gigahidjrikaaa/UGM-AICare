export interface CrmUser {
  id: number;
  email: string | null;
  name?: string;
  phone?: string;
  wallet_address: string | null;
  avatar_url?: string | null;
  role?: string;
  is_active?: boolean;
  telegram_username?: string;
  last_activity_date?: string | null;
}

export interface CrmUserStats {
  total_users: number;
  active_users_30d: number;
}

export interface CrmUsersResponse {
  users: CrmUser[];
  total_count: number;
  stats: CrmUserStats;
}

export const CRM_ITEMS_PER_PAGE = 20;
