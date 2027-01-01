import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, AdminError, adminOrigin, isAdmin, requireAdmin, loginToken, adminCookieOptions, adminData, adminAction } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
function failure(error: unknown) {
  if (error instanceof AdminError) return json({ error: error.message }, error.status);
  console.error('Admin request failed', error instanceof Error ? error.message : 'unknown');
  return json({ error: 'تعذر حفظ البيانات أو تحميلها. حاول مجددًا.' }, 500);
}
export async function GET() {
  try {
    if (!await isAdmin()) return json({ authenticated: false });
    return json({ authenticated: true, data: await adminData() });
  } catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  try {
    adminOrigin(request);
    if (Number(request.headers.get('content-length') || 0) > 20000) return json({ error: 'الطلب كبير جدًا.' }, 413);
    const body = await request.text();
    if (body.length > 20000) return json({ error: 'الطلب كبير جدًا.' }, 413);
    let input: Record<string, unknown>;
    try { input = JSON.parse(body); } catch { return json({ error: 'الطلب غير صالح.' }, 400); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ error: 'الطلب غير صالح.' }, 400);
    if (input.action === 'login') {
      const token = await loginToken(request, input.password);
      const response = json({ ok: true });
      response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
      return response;
    }
    if (input.action === 'logout') {
      const response = json({ ok: true });
      response.cookies.set(ADMIN_COOKIE, '', { ...adminCookieOptions(), maxAge: 0 });
      return response;
    }
    await requireAdmin();
    const result = await adminAction(input);
    return json({ ok: true, ...result });
  } catch (error) { return failure(error); }
}
