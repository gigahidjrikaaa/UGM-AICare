import { API_BASE, getAuthHeaders, handleResponse } from './client';
import type {
  Appointment,
  CounselorDashboardStats,
  CounselorResponse,
  CounselorUpdate,
} from './types';

/** Get own profile (Counselor) */
export async function getCounselorProfile(): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/profile`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<CounselorResponse>(response);
}

/** Update own profile (Counselor) */
export async function updateCounselorProfile(
  data: CounselorUpdate
): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/profile`, {
    method: 'PUT',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<CounselorResponse>(response);
}

/** Toggle own availability (Counselor) */
export async function toggleCounselorAvailability(
  is_available: boolean
): Promise<CounselorResponse> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/profile/availability`, {
    method: 'PATCH',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({ is_available }),
  });
  return handleResponse<CounselorResponse>(response);
}

/** Get own appointments (Counselor) */
export async function getCounselorAppointments(params?: {
  status?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}): Promise<Appointment[]> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append('status', params.status);
  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.page_size) queryParams.append('page_size', params.page_size.toString());

  const response = await fetch(
    `${API_BASE}/api/v1/counselor/appointments?${queryParams.toString()}`,
    {
      headers: await getAuthHeaders(),
      credentials: 'include',
    }
  );
  return handleResponse<Appointment[]>(response);
}

/** Get single appointment (Counselor) */
export async function getCounselorAppointment(id: number): Promise<Appointment> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/appointments/${id}`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<Appointment>(response);
}

/** Get dashboard statistics (Counselor) */
export async function getCounselorStats(): Promise<CounselorDashboardStats> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/stats`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<CounselorDashboardStats>(response);
}

/** Get today's appointments (Counselor) */
export async function getTodayAppointments(): Promise<Appointment[]> {
  const response = await fetch(`${API_BASE}/api/v1/counselor/upcoming-today`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<Appointment[]>(response);
}
