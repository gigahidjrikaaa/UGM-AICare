import { API_BASE, getAuthHeaders, handleResponse } from './client';
import type {
  Appointment,
  AppointmentStats,
  AppointmentType,
  Counselor,
  CreateAppointmentData,
  GetMyAppointmentsParams,
  UpdateAppointmentData,
} from './types';

/** Get all counselors */
export async function getCounselorOptions(availableOnly: boolean = false): Promise<Counselor[]> {
  const url = `${API_BASE}/api/v1/appointments/counselors${
    availableOnly ? '?available_only=true' : ''
  }`;
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse<Counselor[]>(response);
}

/** Get a single counselor's public profile by ID. */
export async function getCounselorById(id: number): Promise<Counselor> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/counselors/${id}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse<Counselor>(response);
}

/** Get single counselor by ID (Public - basic info only) */
export async function getPublicCounselor(id: number): Promise<Counselor> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/counselors/${id}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse<Counselor>(response);
}

/** Get all appointment types */
export async function getAppointmentTypes(): Promise<AppointmentType[]> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/appointment-types`, {
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse<AppointmentType[]>(response);
}

/** Get single appointment type by ID */
export async function getAppointmentType(id: number): Promise<AppointmentType> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/appointment-types/${id}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  return handleResponse<AppointmentType>(response);
}

/** Get current user's appointments with filters */
export async function getMyAppointments(
  params?: GetMyAppointmentsParams
): Promise<Appointment[]> {
  const queryParams = new URLSearchParams();
  if (params?.status_filter) queryParams.set('status_filter', params.status_filter);
  if (params?.upcoming_only) queryParams.set('upcoming_only', 'true');
  if (params?.past_only) queryParams.set('past_only', 'true');
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.offset) queryParams.set('offset', params.offset.toString());

  const url = `${API_BASE}/api/v1/appointments/my-appointments${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;
  const response = await fetch(url, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<Appointment[]>(response);
}

/** Get appointment statistics for current user */
export async function getMyAppointmentStats(): Promise<AppointmentStats> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/my-appointments/stats`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<AppointmentStats>(response);
}

/** Get single appointment by ID */
export async function getAppointment(id: number): Promise<Appointment> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/${id}`, {
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<Appointment>(response);
}

/** Create a new appointment */
export async function createAppointment(data: CreateAppointmentData): Promise<Appointment> {
  const response = await fetch(`${API_BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<Appointment>(response);
}

/** Update an appointment (reschedule, change status, update notes) */
export async function updateAppointment(
  id: number,
  data: UpdateAppointmentData
): Promise<Appointment> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<Appointment>(response);
}

/** Update only appointment notes (pre-appointment information) */
export async function updateAppointmentNotes(id: number, notes: string): Promise<Appointment> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/${id}/notes`, {
    method: 'PUT',
    headers: await getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({ notes }),
  });
  return handleResponse<Appointment>(response);
}

/** Cancel an appointment */
export async function cancelAppointment(id: number): Promise<void> {
  const response = await fetch(`${API_BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
    credentials: 'include',
  });
  return handleResponse<void>(response);
}
