import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { cookies } from 'next/headers';
import { getPool } from './db';
import { readVerifiedSession } from './voting-store.mjs';

export const SESSION_COOKIE = 'eakq_session';
export const OAUTH_COOKIE = 'eakq_kick_oauth';
export const DEVICE_COOKIE = 'eakq_device_v2';
export const DEVICE_AGE = 60 * 60 * 24 * 365;
export const SESSION_AGE = 60 * 60 * 24 * 7;
export const OAUTH_AGE = 600;

export function authConfig() {
  const { KICK_CLIENT_ID, KICK_CLIENT_SECRET, SESSION_SECRET, VOTE_IP_SECRET, DATABASE_URL } = process.env;
  const appUrl = process.env.APP_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '');
  if (!KICK_CLIENT_ID || !KICK_CLIENT_SECRET || !DATABASE_URL ||
      !SESSION_SECRET || SESSION_SECRET.length < 32 || !VOTE_IP_SECRET || VOTE_IP_SECRET.length < 32 || !appUrl) return null;
  try {
    const base = new URL(appUrl);
    if (base.username || base.password || base.search || base.hash || base.pathname !== '/' ||
        (base.protocol !== 'https:' && !(base.protocol === 'http:' && base.hostname === 'localhost'))) return null;
    return { clientId: KICK_CLIENT_ID, clientSecret: KICK_CLIENT_SECRET, sessionSecret: SESSION_SECRET,
      ipSecret: VOTE_IP_SECRET, origin: base.origin, redirectUri: base.origin + '/auth/kick/callback',
      secure: base.protocol === 'https:' };
  } catch { return null; }
}

export function randomToken() { return randomBytes(32).toString('base64url'); }
export function safeReturnTo(value: string | null | undefined) {
  return value && /^\/vote(?:\/review|\/[a-z0-9-]{1,80})?$/.test(value) ? value : '/vote';
}
export function challenge(verifier: string) { return createHash('sha256').update(verifier).digest('base64url'); }
export function signValue(value: object, purpose: string, secret: string, age: number) {
  const payload = Buffer.from(JSON.stringify({ ...value, exp: Math.floor(Date.now() / 1000) + age })).toString('base64url');
  const signature = createHmac('sha256', secret).update(purpose + '.' + payload).digest('base64url');
  return payload + '.' + signature;
}
export function verifyValue<T>(token: string | undefined, purpose: string, secret: string): T | null {
  if (!token || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = createHmac('sha256', secret).update(purpose + '.' + parts[0]).digest();
  const given = Buffer.from(parts[1], 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!Number.isSafeInteger(value.exp) || value.exp <= Math.floor(Date.now() / 1000)) return null;
    return value as T;
  } catch { return null; }
}
export function cookieOptions(secure: boolean, maxAge: number) {
  return { httpOnly: true, secure, sameSite: 'lax' as const, path: '/', maxAge };
}
export async function sessionUser() {
  const config = authConfig();
  const pool = getPool();
  if (!config || !pool) return null;
  const jar = await cookies();
  const session = verifyValue<{ userId: string }>(jar.get(SESSION_COOKIE)?.value, 'session', config.sessionSecret);
  if (!session || typeof session.userId !== 'string' || !/^[0-9]{1,19}$/.test(session.userId)) return null;
  return readVerifiedSession(pool, session.userId);
}
export function sameOrigin(request: Request) {
  const config = authConfig();
  return !!config && request.headers.get('origin') === config.origin;
}
export function votingIp(request: Request): string | null {
  // Only trust forwarding headers when running behind Vercel's edge.
  if (process.env.VERCEL !== '1') return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' ? '127.0.0.1' : null;
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (!ip || !isIP(ip)) return null;
  if (isIP(ip) === 6) {
    try { return new URL('http://[' + ip + ']').hostname.toLowerCase(); } catch { return null; }
  }
  return ip;
}
export function hashVotingIp(ip: string, slug: string, secret: string) {
  return createHmac('sha256', secret).update('vote-ip-v1:' + slug + ':' + ip).digest('hex');
}
export function guardHash(value: string, secret: string) {
  // Keep compatibility with the existing vote_guards records.
  return createHmac('sha256', secret).update(value).digest('hex');
}
