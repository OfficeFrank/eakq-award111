import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { getKickSession, hashVoteKey, randomToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';
const globalPool = globalThis as typeof globalThis & { eakqVotePool?: Pool };
function pool() { return globalPool.eakqVotePool ??= new Pool({ connectionString: process.env.DATABASE_URL }); }
function clientIp(request: Request) {
  // Trust only the first address supplied by the hosting proxy. Configure the proxy to overwrite this header.
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip');
  return ip ? ip.slice(0, 100) : null;
}
export async function POST(request: Request) {
  const session = await getKickSession();
  if (!session) return NextResponse.json({ error: 'يجب توثيق حساب Kick أولاً.' }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'قاعدة البيانات غير متصلة.' }, { status: 503 });
  let body: { votes?: Record<string, string> };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'بيانات التصويت غير صحيحة.' }, { status: 400 }); }
  const votes = Object.entries(body.votes || {});
  if (!votes.length || votes.length > 30 || votes.some(([slug, id]) => typeof slug !== 'string' || typeof id !== 'string'))
    return NextResponse.json({ error: 'لا توجد اختيارات صالحة للإرسال.' }, { status: 400 });
  const jar = await cookies();
  let device = jar.get('eakq_device')?.value;
  if (!device || !/^[A-Za-z0-9_-]{30,100}$/.test(device)) device = randomToken(32);
  const deviceHash = hashVoteKey(`device:${device}`);
  const ip = clientIp(request);
  if (!ip) return NextResponse.json({ error: 'تعذر التحقق من عنوان الشبكة. تأكد من إعداد X-Forwarded-For في الاستضافة.' }, { status: 503 });
  const ipHash = hashVoteKey(`ip:${ip}`);
  const db = await pool().connect();
  try {
    await db.query('BEGIN');
    const userResult = await db.query('SELECT id FROM users WHERE kick_id=$1', [session.kickId]);
    if (!userResult.rowCount) throw new Error('KICK_ACCOUNT_MISSING');
    const userId = userResult.rows[0].id;
    for (const [slug, nomineeId] of votes) {
      const category = await db.query("SELECT id FROM categories WHERE slug=$1 AND active AND status='open'", [slug]);
      if (!category.rowCount) throw new Error(`CATEGORY_NOT_OPEN:${slug}`);
      const categoryId = category.rows[0].id;
      const nominee = await db.query('SELECT id FROM nominees WHERE id=$1 AND category_id=$2 AND active', [nomineeId, categoryId]);
      if (!nominee.rowCount) throw new Error(`INVALID_NOMINEE:${slug}`);
      await db.query('INSERT INTO vote_guards (category_id, ip_hash, device_hash) VALUES ($1,$2,$3)', [categoryId, ipHash, deviceHash]);
      await db.query('INSERT INTO votes (user_id, category_id, nominee_id) VALUES ($1,$2,$3)', [userId, categoryId, nomineeId]);
    }
    await db.query('COMMIT');
    const response = NextResponse.json({ ok: true, count: votes.length });
    response.cookies.set('eakq_device', device, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    await db.query('ROLLBACK');
    const message = error instanceof Error ? error.message : '';
    if (message.includes('vote_guards_category_id_ip_hash_key') || message.includes('vote_guards_category_id_device_hash_key') || message.includes('votes_user_id_category_id_key') || (error as { code?: string }).code === '23505')
      return NextResponse.json({ error: 'تم تسجيل تصويت لهذه الفئة من هذا الحساب أو الجهاز أو عنوان الشبكة مسبقًا.' }, { status: 409 });
    if (message.startsWith('CATEGORY_NOT_OPEN:')) return NextResponse.json({ error: 'إحدى الفئات لم يعد التصويت فيها مفتوحًا. حدّث الصفحة وحاول مجددًا.' }, { status: 409 });
    if (message.startsWith('INVALID_NOMINEE:')) return NextResponse.json({ error: 'أحد المرشحين غير صالح لهذه الفئة.' }, { status: 400 });
    console.error('Vote submission failed', error);
    return NextResponse.json({ error: 'تعذر تسجيل التصويت حاليًا.' }, { status: 500 });
  } finally { db.release(); }
}
