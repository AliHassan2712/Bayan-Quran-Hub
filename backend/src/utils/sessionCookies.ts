import { Request, Response } from 'express';

/**
 * Central session-cookie mechanism — the single way any route starts, rotates,
 * or tears down a session. Policy: any path that issues a session MUST go
 * through these helpers so cookie options never drift between paths.
 */
export const SESSION_COOKIE_NAME = 'bayan_token';
export const RETURN_COOKIE_NAME = 'bayan_return_token';
export const SESSION_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const RETURN_COOKIE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

const cookieOptions = (maxAgeMs: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: maxAgeMs,
  path: '/',
});

export const issueSessionCookie = (
  res: Response,
  token: string,
  maxAgeMs: number = SESSION_COOKIE_MAX_AGE_MS
): void => {
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(maxAgeMs));
};

export const clearSessionCookie = (res: Response): void => {
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(0));
};

export const clearReturnCookie = (res: Response): void => {
  res.clearCookie(RETURN_COOKIE_NAME, cookieOptions(0));
};

export const issueReturnCookie = (res: Response, token: string): void => {
  res.cookie(RETURN_COOKIE_NAME, token, cookieOptions(RETURN_COOKIE_MAX_AGE_MS));
};

export const readCookie = (req: Request, cookieName: string): string | undefined => {
  const escaped = cookieName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : undefined;
};
