import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'bayan_token';

// Public Auth routes that logged-in users shouldn't access
const AUTH_ROUTES = ['/login', '/student-login', '/forgot-password', '/reset-password'];

// Protected base paths that require an active session
const PROTECTED_PREFIXES = ['/dashboard'];

function parseJwtRole(token: string): string | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = atob(base64);
    const parsed = JSON.parse(jsonStr);
    return parsed.role || null;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route);
  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  // 1. If accessing a protected route without a token -> Redirect to login with callbackUrl
  if (isProtectedRoute && !token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. If authenticated user tries to access auth routes -> Redirect to appropriate dashboard
  if (isAuthRoute && token) {
    const role = parseJwtRole(token);
    if (role === 'STUDENT') {
      return NextResponse.redirect(new URL('/dashboard/student-portal', request.url));
    }
    if (role === 'PARENT') {
      return NextResponse.redirect(new URL('/dashboard/family', request.url));
    }
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 3. Role-based Route Protection
  if (isProtectedRoute && token) {
    const role = parseJwtRole(token);

    if (role === 'STUDENT') {
      const allowedStudentPrefixes = ['/dashboard/student-portal', '/dashboard/leaderboard'];
      if (!allowedStudentPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.redirect(new URL('/dashboard/student-portal', request.url));
      }
    } else if (role === 'PARENT') {
      const allowedParentPrefixes = ['/dashboard/family', '/dashboard/student-portal', '/dashboard/leaderboard'];
      if (!allowedParentPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.redirect(new URL('/dashboard/family', request.url));
      }
    } else if (role === 'ACCOUNTANT') {
      const allowedAccountantPrefixes = ['/dashboard', '/dashboard/finance', '/dashboard/leaderboard'];
      if (!allowedAccountantPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
        return NextResponse.redirect(new URL('/dashboard/finance', request.url));
      }
    } else if (role === 'TEACHER') {
      const forbiddenTeacherPrefixes = ['/dashboard/users', '/dashboard/settings', '/dashboard/finance'];
      if (forbiddenTeacherPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/login',
    '/student-login',
    '/forgot-password',
    '/reset-password',
  ],
};
