/**
 * Sanitizes a user-supplied callbackUrl so redirects only target
 * safe, same-origin relative paths.
 */

const BASE_ORIGIN = 'https://ugm-aicare.local';
const CONTROL_OR_BACKSLASH_RE = /[\u0000-\u001F\u007F\\]/;

export function sanitizeCallbackUrl(
  raw: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (typeof raw !== 'string') {
    return fallback;
  }

  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_BACKSLASH_RE.test(trimmed)) {
    return fallback;
  }

  // Must start with a single leading slash (blocks protocol URLs and //evil.com).
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }

  // Reject encoded slash/backslash tricks such as /%2f/evil.com or /%5cevil.com.
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded.startsWith('//') || CONTROL_OR_BACKSLASH_RE.test(decoded)) {
      return fallback;
    }
  } catch {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, BASE_ORIGIN);
    if (parsed.origin !== BASE_ORIGIN) {
      return fallback;
    }
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
