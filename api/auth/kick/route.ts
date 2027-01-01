import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { setOAuthState } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const clientId = process.env.KICK_CLIENT_ID;
  const base = process.env.APP_URL || new URL(request.url).origin;
  if (!clientId || !process.env.KICK_CLIENT_SECRET || !process.env.SESSION_SECRET) {
    return NextResponse.redirect(new URL('/auth/kick?error=not_configured', base));
  }
  const redirectUri = `${base}/api/auth/kick/callback`;
  const requestedUsername = new URL(request.url).searchParams.get('username')?.trim().replace(/^@/, '').toLowerCase() || '';
  if (!/^[a-z0-9_]{1,25}$/.test(requestedUsername)) return NextResponse.redirect(new URL('/auth/kick?error=invalid_username', base));
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(32).toString('base64url');
  await setOAuthState({ state, verifier, expectedUsername: requestedUsername, exp: Date.now() + 10 * 60 * 1000 });
  const url = new URL('https://id.kick.com/oauth/authorize');
  url.search = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: redirectUri,
    scope: 'user:read', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString();
  return NextResponse.redirect(url);
}
