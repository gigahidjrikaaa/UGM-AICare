import { API_BASE, getAuthHeaders, handleResponse } from './client';
import type {
  CounselorCreate,
  CounselorListResponse,
  CounselorResponse,
  CounselorStats,
  CounselorUpdate,
  CounselorUser,
} from './types';

/** List all counselors (Admin) */
export async function listCounselors(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  is_available?: boolean;
  specialization?: string;
}): Promise<CounselorListResponse> {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
  if (params?.search) queryParams.append('search', params.search);
  if (params?.is_available !== undefined) {
    queryParams.append('is_available', params.is_available.toString());
  }
  if (params?.specialization) queryParams.append('specialization', params.specialization);

  const response = await fetch(
    `${API_BASE}/api/v1/admin/counselors?${queryParams.toString()}`,
    {
      headers: await getAuthHeaders(),
      credentials: 'include',
    }
  );
  return handleResponse<CounselorListResponse>(response);
}

/** Get single counselor with full details (Admin only) */
export async function getAdminCounselor(id: number): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors/${id}`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<CounselorResponse>(response);
}

/** Create counselor profile (Admin) */
export async function createCounselor(data: CounselorCreate): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<CounselorResponse>(response);
}

/** Update counselor profile (Admin) */
export async function updateCounselor(
  id: number,
  data: CounselorUpdate
): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors/${id}`, {
    method: 'PUT',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<CounselorResponse>(response);
}

/** Toggle counselor availability (Admin) */
export async function toggleCounselorAvailabilityAdmin(
  id: number,
  is_available: boolean
): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors/${id}/availability`, {
    method: 'PATCH',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({ is_available }),
  });
  return handleResponse<CounselorResponse>(response);
}

/** Get counselor users (Admin) - filtered from user directory. */
export async function getCounselorUsers(): Promise<CounselorUser[]> {
  const params = new URLSearchParams({ page: '1', limit: '100' });
  const response = await fetch(`${API_BASE}/api/v1/admin/users?${params.toString()}`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });

  const data = await handleResponse<{
    users: Array<{ id: number; email?: string; name?: string | null; role?: string; created_at?: string }>;
  }>(response);

  return data.users
    .filter((user) => user.role === 'counselor')
    .map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name ?? user.email ?? `Counselor ${user.id}`,
      created_at: user.created_at ?? new Date().toISOString(),
    }));
}

/** Delete counselor profile (Admin) */
export async function deleteCounselor(id: number): Promise<void> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors/${id}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<void>(response);
}

/** Get counselor statistics (Admin) */
export async function getCounselorStatsAdmin(id: number): Promise<CounselorStats> {
  const response = await fetch(`${API_BASE}/api/v1/admin/counselors/${id}/stats`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<CounselorStats>(response);
}
