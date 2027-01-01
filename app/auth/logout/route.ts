import { NextResponse } from 'next/server';
import { authConfig, cookieOptions, sameOrigin, SESSION_COOKIE } from '@/lib/kick-auth';

export async function POST(request: Request) {
  const config = authConfig();
  if (!config || !sameOrigin(request)) return new Response(null, { status: 403 });
  const response = NextResponse.redirect(config.origin + '/', 303);
  response.cookies.set(SESSION_COOKIE, '', cookieOptions(config.secure, 0));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
