import { NextResponse } from 'next/server';
import { authConfig, challenge, cookieOptions, OAUTH_AGE, OAUTH_COOKIE, randomToken, safeReturnTo, signValue } from '@/lib/kick-auth';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  const config = authConfig();
  if (!config) return Response.json({ error: 'لم يُضبط تسجيل الدخول بعد.' }, { status: 503 });
  const params = new URL(request.url).searchParams;
  const username = params.get('username')?.trim().replace(/^@/, '') || '';
  if (!/^[a-zA-Z0-9_-]{1,25}$/.test(username)) {
    return NextResponse.redirect(config.origin + '/login?error=username', 303);
  }
  const state = randomToken();
  const verifier = randomToken();
  const url = new URL('https://id.kick.com/oauth/authorize');
  url.search = new URLSearchParams({ response_type: 'code', client_id: config.clientId,
    redirect_uri: config.redirectUri, scope: 'user:read channel:read', state,
    code_challenge: challenge(verifier), code_challenge_method: 'S256' }).toString();
  const response = NextResponse.redirect(url, 303);
  response.cookies.set(OAUTH_COOKIE, signValue({ state, verifier, username, returnTo: safeReturnTo(params.get('returnTo')) }, 'oauth', config.sessionSecret, OAUTH_AGE),
    cookieOptions(config.secure, OAUTH_AGE));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
