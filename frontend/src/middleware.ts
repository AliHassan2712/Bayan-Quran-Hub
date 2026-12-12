import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'bayan_token';

// مسارات المصادقة العامة التي لا ينبغي للمستخدمين المسجلين الوصول إليها
const AUTH_ROUTES = ['/login', '/student-login', '/forgot-password', '/reset-password'];

// المسارات الأساسية المحمية التي تتطلب جلسة نشطة
const PROTECTED_PREFIXES = ['/dashboard'];

interface JwtSessionPayload {
  role?: string;
  exp?: number;
}

function parseJwtSession(token: string): JwtSessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = atob(base64);
    const parsed = JSON.parse(jsonStr);
    
    // التحقق مما إذا كانت صلاحية الرمز المميز (token) قد انتهت
    if (parsed.exp && Date.now() >= parsed.exp * 1000) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = rawToken ? parseJwtSession(rawToken) : null;
  const isAuthenticated = !!session;

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route);
  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  // 1. عند الوصول إلى مسار محمي بدون رمز مميز صالح/غير منتهي الصلاحية -> التوجيه إلى تسجيل الدخول
  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    const response = NextResponse.redirect(loginUrl);
    // إذا كان الرمز المميز موجودًا ولكنه منتهي الصلاحية أو غير صالح، يتم مسح ملف تعريف الارتباط المنتهي
    if (rawToken && !session) {
      response.cookies.delete(AUTH_COOKIE_NAME);
    }
    return response;
  }

  // 2. إذا حاول مستخدم مصادق الوصول إلى مسارات المصادقة -> التوجيه إلى لوحة التحكم المناسبة
  if (isAuthRoute && isAuthenticated && session) {
    const role = session.role;
    if (role === 'STUDENT') {
      return NextResponse.redirect(new URL('/dashboard/student-portal', request.url));
    }
    if (role === 'PARENT') {
      return NextResponse.redirect(new URL('/dashboard/family', request.url));
    }
    if (role === 'ACCOUNTANT') {
      return NextResponse.redirect(new URL('/dashboard/finance', request.url));
    }
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 3. حماية صارمة للمسارات القائمة على الأدوار
  if (isProtectedRoute && isAuthenticated && session) {
    const role = session.role;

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
      // إصلاح H4: السماح صراحةً بمسارات home و finance و leaderboard فقط، ومنع users و settings و halaqat وغيرها
      const isAccountantAllowed =
        pathname === '/dashboard' ||
        pathname.startsWith('/dashboard/finance') ||
        pathname.startsWith('/dashboard/leaderboard');

      if (!isAccountantAllowed) {
        return NextResponse.redirect(new URL('/dashboard/finance', request.url));
      }
    } else if (role === 'TEACHER') {
      const forbiddenTeacherPrefixes = ['/dashboard/users', '/dashboard/settings', '/dashboard/finance'];
      if (forbiddenTeacherPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    } else if (role === 'REGISTRAR') {
      const forbiddenRegistrarPrefixes = ['/dashboard/finance', '/dashboard/settings'];
      if (forbiddenRegistrarPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.redirect(new URL('/dashboard/students', request.url));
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
