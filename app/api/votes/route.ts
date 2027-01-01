import { getPool } from '@/lib/db';
import { authConfig, DEVICE_COOKIE, guardHash, hashVotingIp, sameOrigin, SESSION_COOKIE, verifyValue, votingIp } from '@/lib/kick-auth';
import { cookies } from 'next/headers';
import { castVerifiedVotes, VoteError } from '@/lib/voting-store.mjs';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  const config = authConfig();
  const pool = getPool();
  const reply = (error: string, status: number) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
  if (!config || !pool) return reply('التصويت غير مهيأ على الخادم.', 503);
  if (!sameOrigin(request) || !request.headers.get('content-type')?.startsWith('application/json')) return reply('الطلب غير مسموح.', 403);
  const jar = await cookies();
  const session = verifyValue<{ userId: string }>(jar.get(SESSION_COOKIE)?.value, 'session', config.sessionSecret);
  if (!session || typeof session.userId !== 'string' || !/^[0-9]{1,19}$/.test(session.userId)) return reply('سجّل الدخول عبر Kick أولًا.', 401);
  const ip = votingIp(request);
  if (!ip) return reply('تعذر التحقق من عنوان الاتصال.', 503);
  const device = verifyValue<{ token: string }>(jar.get(DEVICE_COOKIE)?.value, 'device', config.sessionSecret);
  if (!device || typeof device.token !== 'string' || !/^[A-Za-z0-9_-]{30,100}$/.test(device.token))
    return reply('حدّث الصفحة لتأكيد المتصفح ثم حاول مجددًا.', 409);
  try {
    const raw = await request.text();
    if (raw.length > 8192) return reply('الطلب كبير جدًا.', 413);
    let body;
    try { body = JSON.parse(raw); } catch { return reply('الاختيارات غير صالحة.', 400); }
    await castVerifiedVotes(pool, session.userId, body?.choices, slug => hashVotingIp(ip, slug, config.ipSecret), {
      ipHash: guardHash('ip:' + ip, config.sessionSecret), deviceHash: guardHash('device:' + device.token, config.sessionSecret)
    });
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof VoteError) return reply(error.message, error.status);
    return reply('تعذر حفظ الأصوات. حدّث الصفحة وحاول مجددًا.', 503);
  }
}
