import { describe, expect, it } from 'vitest';
import { sanitizeCallbackUrl } from './safeCallbackUrl';

describe('sanitizeCallbackUrl', () => {
  it('allows valid relative same-origin paths', () => {
    expect(sanitizeCallbackUrl('/dashboard')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('/aika')).toBe('/aika');
    expect(sanitizeCallbackUrl('/profile/simaster-import')).toBe('/profile/simaster-import');
    expect(sanitizeCallbackUrl('/appointments/book?counselor=12#confirm')).toBe(
      '/appointments/book?counselor=12#confirm',
    );
    expect(sanitizeCallbackUrl('/survey?step=2')).toBe('/survey?step=2');
    expect(sanitizeCallbackUrl('  /insights  ')).toBe('/insights');
  });

  it('returns fallback for null, undefined, or blank values', () => {
    expect(sanitizeCallbackUrl(null)).toBe('/dashboard');
    expect(sanitizeCallbackUrl(undefined)).toBe('/dashboard');
    expect(sanitizeCallbackUrl('')).toBe('/dashboard');
    expect(sanitizeCallbackUrl('   ')).toBe('/dashboard');
  });

  it('respects a custom fallback path', () => {
    expect(sanitizeCallbackUrl('https://evil.example', '/aika')).toBe('/aika');
    expect(sanitizeCallbackUrl(null, '/admin/conversations')).toBe('/admin/conversations');
  });

  it.each([
    '//evil.com',
    '///evil.com/path',
    '//evil.com/dashboard',
    '/\\evil.com',
    '\\evil.com',
    'https://evil.com',
    'http://evil.com/dashboard',
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'dashboard',
    '/%2f/evil.com',
    '/%5cevil.com',
    '%2f%2fevil.com',
    '/dashboard\r\nSet-Cookie:evil=1',
    '/\t/evil.com',
    '%E0%A4%A',
  ])('blocks unsafe redirect vector: %s', (vector) => {
    expect(sanitizeCallbackUrl(vector)).toBe('/dashboard');
  });
});
