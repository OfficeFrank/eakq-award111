import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { authConfig, cookieOptions, DEVICE_AGE, DEVICE_COOKIE, randomToken, sessionUser, signValue, verifyValue } from '@/lib/kick-auth';

export const runtime = 'nodejs';
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  const config = authConfig();
  const configured = !!config;
  try {
    const response = NextResponse.json({ configured, user: await sessionUser() }, { headers });
    if (config) {
      const jar = await cookies();
      if (!verifyValue<{ token: string }>(jar.get(DEVICE_COOKIE)?.value, 'device', config.sessionSecret)) {
        const legacy = jar.get('eakq_device')?.value;
        const token = legacy && /^[A-Za-z0-9_-]{30,100}$/.test(legacy) ? legacy : randomToken();
        response.cookies.set(DEVICE_COOKIE, signValue({ token }, 'device', config.sessionSecret, DEVICE_AGE),
          cookieOptions(config.secure, DEVICE_AGE));
      }
    }
    return response;
  }
  catch { return Response.json({ configured, user: null, error: 'تعذر قراءة الحساب.' }, { status: 503, headers }); }
}
