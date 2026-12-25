import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export type RouteAccessResult =
  | { action: 'next' }
  | { action: 'redirect'; destination: string };

const COUNSELOR_ALLOWED_ROLES = ['counselor', 'admin', 'peer_supporter'] as const;

const STUDENT_ROUTE_PREFIXES = [
  '/aika',
  '/dashboard',
  '/journaling',
  '/profile',
  '/appointments',
  '/peer-support',
  '/counselors',
  '/quests',
  '/proof',
  '/insights',
  '/activities',
  '/onboarding',
] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Pure route-access evaluator shared by the Next.js edge proxy and unit tests.
 */
export function evaluateRouteAccess(
  pathname: string,
  session: { role?: string | null } | null,
): RouteAccessResult {
  // Admin sub-pages require the admin role. `/admin` itself is the login page.
  if (pathname.startsWith('/admin/')) {
    if (session?.role !== 'admin') {
      return { action: 'redirect', destination: '/admin' };
    }
  }

  // Counselor sub-pages require an authenticated staff role matching useCounselorSessionGuard.
  // `/counselor` itself is the login page.
  if (pathname.startsWith('/counselor/')) {
    if (!session) {
      return { action: 'redirect', destination: '/counselor' };
    }
    const role = session.role ?? '';
    if (!COUNSELOR_ALLOWED_ROLES.includes(role as (typeof COUNSELOR_ALLOWED_ROLES)[number])) {
      return { action: 'redirect', destination: '/access-denied' };
    }
  }

  // Redirect authenticated users away from login pages
  if ((matchesPrefix(pathname, '/signin') || matchesPrefix(pathname, '/signin-ugm')) && session) {
    return { action: 'redirect', destination: '/aika' };
  }

  // Student app routes require an authenticated session. Public surfaces
  // (landing, /resources, /about, legal pages, /carequest) stay open.
  const isStudentRoute = STUDENT_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
  if (isStudentRoute && !session) {
    return { action: 'redirect', destination: '/signin' };
  }

  return { action: 'next' };
}

export async function proxy(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const session = token
    ? { role: typeof token.role === 'string' ? token.role : null }
    : null;

  const access = evaluateRouteAccess(request.nextUrl.pathname, session);
  if (access.action === 'redirect') {
    return NextResponse.redirect(new URL(access.destination, request.url));
  }

  return NextResponse.next();
}

// See: https://nextjs.org/docs/app/building-your-application/routing/middleware#matcher
export const config = {
  matcher: [
    '/admin', '/admin/:path*',
    '/counselor', '/counselor/:path*',
    '/signin', '/signin-ugm',
    '/aika/:path*',
    '/dashboard/:path*',
    '/journaling/:path*',
    '/profile/:path*',
    '/appointments/:path*',
    '/peer-support/:path*',
    '/counselors/:path*',
    '/quests/:path*',
    '/proof/:path*',
    '/insights/:path*',
    '/activities/:path*',
    '/onboarding/:path*',
  ],
};
