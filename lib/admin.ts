import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getPool } from './db';
import { signValue, verifyValue, cookieOptions, votingIp, sameOrigin } from './kick-auth';
import { normalizeCountdown } from './countdown.mjs';
import { orderNominees, saveNomineeOrder } from './nominee-order.mjs';

export const ADMIN_COOKIE = 'eakq_admin';
const AGE = 60 * 60 * 8;
export class AdminError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
function config() {
  const { ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  if (!ADMIN_PASSWORD || !SESSION_SECRET || SESSION_SECRET.length < 32 || !getPool())
    throw new AdminError('إدارة الموقع غير مهيأة بعد.', 503);
  return { password: ADMIN_PASSWORD, key: createHmac('sha256', SESSION_SECRET).update('admin-key-v1:' + ADMIN_PASSWORD).digest('hex') };
}
export function adminOrigin(request: Request) {
  if (!sameOrigin(request)) throw new AdminError('الطلب غير مسموح.', 403);
}
export async function isAdmin() {
  const { key } = config();
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return verifyValue<{ role: string }>(token, 'admin', key)?.role === 'admin';
}
export async function requireAdmin() {
  if (!await isAdmin()) throw new AdminError('سجّل الدخول إلى لوحة الإدارة.', 401);
}
export async function loginToken(request: Request, supplied: unknown) {
  const { password, key } = config();
  const pool = getPool()!;
  const ip = votingIp(request);
  if (!ip) throw new AdminError('تعذر التحقق من الاتصال.', 503);
  const bucket = Math.floor(Date.now() / 900000);
  const ipKey = createHmac('sha256', key).update('admin-ip:' + ip).digest('hex');
  // Count attempts in PostgreSQL so the limit applies across server instances.
  for (const [suffix, limit] of [[ipKey, 8], ['global', 100]] as const) {
    const result = await pool.query(`INSERT INTO website_settings (key,value) VALUES ($1,'1'::jsonb)
      ON CONFLICT (key) DO UPDATE SET value=to_jsonb((website_settings.value::text)::int+1)
      RETURNING value`, [`adminLogin:v1:${bucket}:${suffix}`]);
    if (Number(result.rows[0].value) > limit) throw new AdminError('محاولات كثيرة. حاول بعد 15 دقيقة.', 429);
  }
  await pool.query('DELETE FROM website_settings WHERE key >= $1 AND key < $2',
    ['adminLogin:v1:', `adminLogin:v1:${bucket - 1}:`]);
  const digest = (s: string) => createHmac('sha256', key).update(s).digest();
  if (typeof supplied !== 'string' || supplied.length > 256 || !timingSafeEqual(digest(password), digest(supplied)))
    throw new AdminError('كلمة المرور غير صحيحة.', 401);
  return signValue({ role: 'admin' }, 'admin', key, AGE);
}
export function adminCookieOptions() { return cookieOptions(process.env.NODE_ENV === 'production', AGE); }

export async function adminData() {
  const pool = getPool()!;
  const [categories, accounts, countdown, nominees, orders] = await Promise.all([
    pool.query('SELECT slug,name,status,description FROM categories WHERE active ORDER BY sort_order,id'),
    pool.query(`SELECT k.kick_id,k.username,k.display_name,k.avatar_url,
      (SELECT value FROM website_settings WHERE key='nomineeDiscord:' || k.kick_id) AS discord,
      array_agg(c.slug ORDER BY c.sort_order) FILTER (WHERE n.active AND c.active) AS categories
      FROM kick_accounts k JOIN nominees n ON n.kick_id=k.kick_id JOIN categories c ON c.id=n.category_id
      GROUP BY k.kick_id HAVING bool_or(n.active AND c.active) ORDER BY k.username`),
    pool.query("SELECT value FROM website_settings WHERE key='resultsAnnouncementAt'"),
    pool.query(`SELECT n.id::text AS id,c.slug AS "categorySlug",k.username,k.display_name AS name
      FROM nominees n JOIN categories c ON c.id=n.category_id JOIN kick_accounts k ON k.kick_id=n.kick_id
      WHERE n.active AND c.active ORDER BY n.created_at,n.id`),
    pool.query("SELECT key,value FROM website_settings WHERE key LIKE 'nomineeOrder:%'")
  ]);
  const ordering = Object.fromEntries(orders.rows.map(r => [r.key.slice('nomineeOrder:'.length), r.value]));
  const rosters = Object.fromEntries(categories.rows.map(c => [c.slug, [] as { id: string; name: string; username: string }[]]));
  for (const n of orderNominees(nominees.rows as { id: string; categorySlug: string; name: string; username: string }[], ordering))
    rosters[n.categorySlug].push({ id: n.id, name: n.name, username: n.username });
  return { categories: categories.rows.map(r => r.slug === 'personality' ? { ...r, name: 'أكثر شخص ياخذ كليبات',
    description: r.description === 'فئة مرحة للحضور ذي الطابع الفكاهي الخاص.' ? 'للمشارك الذي يحصل على أكثر الكليبات من لحظات مجتمع eakq.' : r.description } : r), accounts: accounts.rows.map(r => ({
    kickId: r.kick_id, username: r.username, displayName: r.display_name, avatar: r.avatar_url,
    discord: r.discord?.username || '', discordId: r.discord?.id || '', categories: r.categories
  })), rosters, target: countdown.rows[0]?.value || null };
}
export async function lookupKick(username: string) {
  if (!/^[a-zA-Z0-9_-]{1,25}$/.test(username)) throw new AdminError('أدخل اسم مستخدم Kick صالحًا.');
  const { KICK_CLIENT_ID, KICK_CLIENT_SECRET } = process.env;
  if (!KICK_CLIENT_ID || !KICK_CLIENT_SECRET) throw new AdminError('ربط Kick غير مهيأ.', 503);
  const tokenResponse = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST', body: new URLSearchParams({ grant_type: 'client_credentials', client_id: KICK_CLIENT_ID, client_secret: KICK_CLIENT_SECRET }),
    cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
  if (!tokenResponse.ok) throw new AdminError('تعذر الاتصال بـ Kick.', 502);
  const token = await tokenResponse.json();
  const exact = username.toLowerCase();
  const alternate = exact.replace(/[_-]/g, c => c === '_' ? '-' : '_');
  const query = new URLSearchParams({ slug: exact });
  if (alternate !== exact) query.append('slug', alternate);
  const response = await fetch('https://api.kick.com/public/v1/channels?' + query, {
    headers: { Authorization: 'Bearer ' + token.access_token }, cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new AdminError('تعذر البحث في Kick. تحقق من اسم الحساب وصلاحية قراءة القناة.', 502);
  const body = await response.json();
  const channels = Array.isArray(body.data) ? body.data : [];
  const channel = channels.find((c: { slug?: string }) => c.slug?.toLowerCase() === exact) ||
    channels.find((c: { slug?: string }) => c.slug?.toLowerCase() === alternate);
  if (!channel || !/^[0-9]{1,19}$/.test(String(channel.broadcaster_user_id))) return null;
  const id = String(channel.broadcaster_user_id);
  const userResponse = await fetch('https://api.kick.com/public/v1/users?id=' + encodeURIComponent(id), {
    headers: { Authorization: 'Bearer ' + token.access_token }, cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
  const users = userResponse.ok ? await userResponse.json() : null;
  const user = Array.isArray(users?.data) ? users.data.find((u: { user_id?: number }) => String(u.user_id) === id) : null;
  return { id, username: String(channel.slug), displayName: typeof user?.name === 'string' ? user.name : String(channel.slug),
    avatar: typeof user?.profile_picture === 'string' && user.profile_picture.startsWith('https://') ? user.profile_picture : null };
}
export async function saveAdminAccount(input: Record<string, unknown>) {
  const pool = getPool()!;
  let username = String(input.username || '').trim().replace(/^@/, '');
  const displayName = String(input.displayName || '').trim().slice(0, 100) || username;
  let avatar = String(input.avatar || '').trim();
  const discord = String(input.discord || '').trim().replace(/^@/, '');
  const discordId = String(input.discordId || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,25}$/.test(username)) throw new AdminError('أدخل اسم مستخدم Kick صالحًا.');
  if (avatar && (avatar.length > 2000 || !/^https:\/\//i.test(avatar))) throw new AdminError('أدخل رابط صورة يبدأ بـ HTTPS.');
  if (discord && !/^[a-zA-Z0-9_.-]{2,32}$/.test(discord)) throw new AdminError('اسم Discord غير صالح.');
  if (discordId && !/^[0-9]{17,20}$/.test(discordId)) throw new AdminError('معرّف Discord غير صالح.');
  if (!Array.isArray(input.categories) || !input.categories.length || input.categories.some(s => typeof s !== 'string'))
    throw new AdminError('اختر فئة واحدة على الأقل.');
  const slugs = [...new Set(input.categories as string[])];
  const allowed = await pool.query('SELECT slug FROM categories WHERE active AND slug=ANY($1::text[])', [slugs]);
  if (allowed.rows.length !== slugs.length) throw new AdminError('إحدى الفئات غير صالحة.');
  const existing = await pool.query(`SELECT kick_id,avatar_url FROM kick_accounts WHERE lower(username)=lower($1)
    AND ($2::text IS NULL OR kick_id=$2)
    ORDER BY CASE WHEN kick_id ~ '^[0-9]+$' THEN 0 ELSE 1 END LIMIT 1`, [username, input.kickId || null]);
  let kickId: string = existing.rows[0]?.kick_id || '';
  if (input.kickId && input.kickId !== kickId) throw new AdminError('لتغيير اسم Kick أضف الحساب من جديد.');
  if (!avatar) avatar = existing.rows[0]?.avatar_url || '';
  if (!kickId) {
    const profile = await lookupKick(username);
    kickId = profile?.id || 'manual:' + randomUUID();
    if (profile) username = profile.username;
    if (!avatar && profile?.avatar) avatar = profile.avatar;
  } else if (!avatar && !kickId.startsWith('manual:')) {
    const profile = await lookupKick(username);
    if (profile?.id === kickId && profile.avatar) avatar = profile.avatar;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO kick_accounts (kick_id,username,display_name,avatar_url,profile_url)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (kick_id) DO UPDATE SET username=EXCLUDED.username,
      display_name=EXCLUDED.display_name,avatar_url=COALESCE(EXCLUDED.avatar_url,kick_accounts.avatar_url),
      profile_url=EXCLUDED.profile_url,updated_at=now()`,
      [kickId, username, displayName, avatar || null, 'https://kick.com/' + username]);
    await client.query('UPDATE nominees SET active=false WHERE kick_id=$1', [kickId]);
    for (const slug of slugs) await client.query(`INSERT INTO nominees (category_id,kick_id,active)
      SELECT id,$1,true FROM categories WHERE slug=$2 AND active
      ON CONFLICT (category_id,kick_id) DO UPDATE SET active=true`, [kickId, slug]);
    await client.query(`INSERT INTO website_settings (key,value) VALUES ($1,$2::jsonb)
      ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`,
      ['nomineeDiscord:' + kickId, JSON.stringify({ username: discord, id: discordId })]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
  return { manual: kickId.startsWith('manual:'), avatar };
}
export async function adminAction(input: Record<string, unknown>) {
  const pool = getPool()!;
  if (input.action === 'order') {
    try { await saveNomineeOrder(pool, input.slug, input.ids); }
    catch (error) {
      if (error instanceof Error && /^(الترتيب|الفئة|تغيرت)/.test(error.message)) throw new AdminError(error.message);
      throw error;
    }
  } else if (input.action === 'lookup') {
    return { profile: await lookupKick(String(input.username || '').trim().replace(/^@/, '')) };
  } else if (input.action === 'countdown') {
    const target = normalizeCountdown(input.target);
    await pool.query(`INSERT INTO website_settings (key,value) VALUES ('resultsAnnouncementAt',$1::jsonb)
      ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`, [JSON.stringify(target)]);
  } else if (input.action === 'status') {
    if (typeof input.slug !== 'string' || !['not_started','open','closed','announced'].includes(String(input.status)))
      throw new AdminError('حالة الفئة غير صالحة.');
    const result = await pool.query('UPDATE categories SET status=$1 WHERE slug=$2 AND active', [input.status,input.slug]);
    if (!result.rowCount) throw new AdminError('الفئة غير موجودة.');
  } else if (input.action === 'description') {
    if (typeof input.slug !== 'string' || typeof input.description !== 'string' || input.description.trim().length > 500)
      throw new AdminError('الوصف يجب ألا يتجاوز 500 حرف.');
    const result = await pool.query('UPDATE categories SET description=$1 WHERE slug=$2 AND active', [input.description.trim(), input.slug]);
    if (!result.rowCount) throw new AdminError('الفئة غير موجودة.');
  } else if (input.action === 'save') {
    return await saveAdminAccount(input);
  } else if (input.action === 'remove') {
    if (typeof input.kickId !== 'string' || !/^(?:[0-9]{1,19}|manual:[0-9a-f-]{36})$/.test(input.kickId)) throw new AdminError('الحساب غير صالح.');
    await pool.query('UPDATE nominees SET active=false WHERE kick_id=$1', [input.kickId]);
  } else throw new AdminError('الطلب غير صالح.');
}
