import { describe, expect, it } from 'vitest';
import { evaluateRouteAccess } from '@/proxy';

describe('evaluateRouteAccess', () => {
  describe('public routes', () => {
    it.each([
      '/',
      '/resources',
      '/about',
      '/about/privacy',
      '/terms',
      '/privacy',
      '/carequest',
      '/admin',
      '/counselor',
    ])('allows unauthenticated access to %s', (pathname) => {
      expect(evaluateRouteAccess(pathname, null)).toEqual({ action: 'next' });
    });
  });

  describe('admin routes', () => {
    it('redirects unauthenticated requests for /admin/* to /admin', () => {
      expect(evaluateRouteAccess('/admin/dashboard', null)).toEqual({
        action: 'redirect',
        destination: '/admin',
      });
    });

    it('redirects non-admin roles away from /admin/*', () => {
      for (const role of ['user', 'counselor', 'peer_supporter', 'admin_viewer']) {
        expect(evaluateRouteAccess('/admin/database', { role })).toEqual({
          action: 'redirect',
          destination: '/admin',
        });
      }
    });

    it('allows admin role on /admin/*', () => {
      expect(evaluateRouteAccess('/admin/dashboard', { role: 'admin' })).toEqual({
        action: 'next',
      });
    });
  });

  describe('counselor routes', () => {
    it('redirects unauthenticated requests for /counselor/* to /counselor', () => {
      expect(evaluateRouteAccess('/counselor/dashboard', null)).toEqual({
        action: 'redirect',
        destination: '/counselor',
      });
      expect(evaluateRouteAccess('/counselor/cases', null)).toEqual({
        action: 'redirect',
        destination: '/counselor',
      });
    });

    it('redirects student role away from /counselor/* to /access-denied', () => {
      expect(evaluateRouteAccess('/counselor/dashboard', { role: 'user' })).toEqual({
        action: 'redirect',
        destination: '/access-denied',
      });
    });

    it.each(['counselor', 'admin', 'peer_supporter'])(
      'allows %s role on /counselor/*',
      (role) => {
        expect(evaluateRouteAccess('/counselor/cases', { role })).toEqual({
          action: 'next',
        });
      },
    );
  });

  describe('student protected routes', () => {
    it.each([
      '/aika',
      '/dashboard',
      '/journaling',
      '/profile',
      '/profile/simaster-import',
      '/appointments',
      '/peer-support',
      '/counselors/123',
      '/quests',
      '/proof',
      '/insights',
      '/activities',
      '/onboarding',
    ])('redirects unauthenticated requests for %s to /signin', (pathname) => {
      expect(evaluateRouteAccess(pathname, null)).toEqual({
        action: 'redirect',
        destination: '/signin',
      });
    });

    it('allows authenticated students to access protected routes', () => {
      expect(evaluateRouteAccess('/aika', { role: 'user' })).toEqual({ action: 'next' });
      expect(evaluateRouteAccess('/profile', { role: 'user' })).toEqual({ action: 'next' });
    });
  });

  describe('auth routes', () => {
    it.each(['/signin', '/signin-ugm'])(
      'redirects authenticated users away from %s to /aika',
      (pathname) => {
        expect(evaluateRouteAccess(pathname, { role: 'user' })).toEqual({
          action: 'redirect',
          destination: '/aika',
        });
      },
    );

    it.each(['/signin', '/signin-ugm'])(
      'allows unauthenticated users on %s',
      (pathname) => {
        expect(evaluateRouteAccess(pathname, null)).toEqual({ action: 'next' });
      },
    );
  });
});
