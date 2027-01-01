import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'eakq_kick_session';
const STATE_COOKIE = 'eakq_kick_oauth';
function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters');
  return value;
}
function sign(value: string) { return createHmac('sha256', secret()).update(value).digest('base64url'); }
function encode(value: object) { const body = Buffer.from(JSON.stringify(value)).toString('base64url'); return `${body}.${sign(body)}`; }
function decode<T>(value: string | undefined): T | null {
  if (!value) return null;
  const [body, signature] = value.split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body)); const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()) as T; } catch { return null; }
}
export type KickSession = { kickId: string; username: string; displayName: string; avatarUrl: string | null; exp: number };
export type OAuthState = { state: string; verifier: string; expectedUsername?: string; exp: number };
const secure = process.env.NODE_ENV === 'production';
export async function setOAuthState(value: OAuthState) {
  (await cookies()).set(STATE_COOKIE, encode(value), { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 600 });
}
export async function readOAuthState() {
  const jar = await cookies(); const value = decode<OAuthState>(jar.get(STATE_COOKIE)?.value);
  jar.delete(STATE_COOKIE);
  return value && value.exp > Date.now() ? value : null;
}
export async function setKickSession(value: KickSession) {
  (await cookies()).set(COOKIE, encode(value), { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
}
export async function getKickSession(): Promise<KickSession | null> {
  const value = decode<KickSession>((await cookies()).get(COOKIE)?.value);
  return value && value.exp > Date.now() ? value : null;
}
export async function clearKickSession() { (await cookies()).delete(COOKIE); }
export function hashVoteKey(value: string) { return createHmac('sha256', secret()).update(value).digest('hex'); }
export function randomToken(bytes = 32) { return randomBytes(bytes).toString('base64url'); }
