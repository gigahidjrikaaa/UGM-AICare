import { getSession } from 'next-auth/react';

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');

/**
 * Get authentication headers with JWT token
 */
export async function getAuthHeaders(): Promise<HeadersInit> {
  const session = await getSession();
  return {
    'Content-Type': 'application/json',
    ...(session?.accessToken && {
      Authorization: `Bearer ${session.accessToken}`,
    }),
  };
}

/**
 * Handle API response errors
 */
export async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    throw new Error('Unauthorized. Please log in again.');
  }

  if (response.status === 404) {
    throw new Error('Resource not found.');
  }

  if (response.status === 409) {
    const error = await response.json();
    throw new Error(error.detail || 'Conflict error occurred.');
  }

  if (response.status === 422) {
    const error = await response.json();
    const messages =
      error.detail?.map((e: { msg: string }) => e.msg).join(', ') || 'Validation error';
    throw new Error(messages);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json();
}
