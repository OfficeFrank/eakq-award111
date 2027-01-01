import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getPool } from '@/lib/db';
import { saveVerifiedAccount } from '@/lib/voting-store.mjs';
import { exchangeKickCode, KickAuthError } from '@/lib/kick-oauth.mjs';
import { authConfig, cookieOptions, OAUTH_COOKIE, SESSION_COOKIE, SESSION_AGE, safeReturnTo, signValue, verifyValue } from '@/lib/kick-auth';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  const config = authConfig();
  const pool = getPool();
  if (!config || !pool) return Response.json({ error: 'تسجيل الدخول غير مهيأ.' }, { status: 503 });
  let destination = '/vote';
  const redirect = (error?: string) => {
    const response = NextResponse.redirect(config.origin + (error ? '/login?error=' + error : destination), 303);
    response.cookies.set(OAUTH_COOKIE, '', cookieOptions(config.secure, 0));
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const pending = verifyValue<{ state: string; verifier: string; username: string; returnTo: string }>(
    jar.get(OAUTH_COOKIE)?.value, 'oauth', config.sessionSecret);
  if (!pending || !params.get('state') || params.get('state') !== pending.state) return redirect('expired');
  destination = safeReturnTo(pending.returnTo);
  if (params.has('error') || !params.get('code')) return redirect('denied');
  try {
    const profile = await exchangeKickCode(config, pending, params.get('code')!);
    const userId = await saveVerifiedAccount(pool, profile);
    const response = redirect();
    response.cookies.set(SESSION_COOKIE, signValue({ userId }, 'session', config.sessionSecret, SESSION_AGE),
      cookieOptions(config.secure, SESSION_AGE));
    return response;
  } catch (error) { return redirect(error instanceof KickAuthError && error.code === 'mismatch' ? 'mismatch' : 'failed'); }
}
