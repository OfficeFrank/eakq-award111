import { readFile } from 'node:fs/promises';
import { readLocalRoster, saveLocalAccount, removeLocalAccount, saveLocalStatus, normalizeAccount, votingStatuses } from '../lib/nominee-roster.mjs';

const catalog = JSON.parse(await readFile(new URL('../lib/catalog-data.json', import.meta.url), 'utf8'));

export async function getNomineeAdmin(pool) {
  if (!pool) {
    const roster = await readLocalRoster();
    return {
      database: false,
      categories: catalog.map(c => ({ slug: c.slug, name: c.name, status: roster.statuses[c.slug] || 'not_started' })),
      accounts: roster.accounts.map(({ assignments, ...account }) => ({ ...account, categories: Object.keys(assignments) }))
    };
  }
  const [categories, accounts] = await Promise.all([
    pool.query('SELECT slug,name,status FROM categories WHERE active ORDER BY sort_order,id'),
    pool.query(`SELECT k.kick_id,k.username,k.display_name,k.avatar_url,k.profile_url,
      array_agg(c.slug ORDER BY c.sort_order) FILTER (WHERE n.active AND c.active) AS categories
      FROM kick_accounts k JOIN nominees n ON n.kick_id=k.kick_id
      JOIN categories c ON c.id=n.category_id
      GROUP BY k.kick_id HAVING bool_or(n.active AND c.active) ORDER BY k.username`)
  ]);
  return { database: true, categories: categories.rows, accounts: accounts.rows.map(a => ({
    id: a.kick_id, kickId: a.kick_id, username: a.username, displayName: a.display_name,
    avatar: a.avatar_url, profileUrl: a.profile_url, categories: a.categories || []
  })) };
}

export async function saveNomineeAdmin(pool, input) {
  const { categories } = await getNomineeAdmin(pool);
  const allowed = categories.map(c => c.slug);
  const account = normalizeAccount(input, allowed);
  if (!pool) return saveLocalAccount(account, allowed);
  if (account.id && account.kickId && account.id !== account.kickId) throw Error('لا يمكن تغيير معرّف الحساب أثناء التعديل.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT kick_id FROM kick_accounts WHERE lower(username)=lower($1) LIMIT 1', [account.username]);
    const kickId = account.kickId || account.id || existing.rows[0]?.kick_id;
    if (!kickId) throw Error('أدخل معرّف Kick الحقيقي للحساب عند استخدام قاعدة البيانات.');
    await client.query(`INSERT INTO kick_accounts (kick_id,username,display_name,avatar_url,profile_url)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (kick_id) DO UPDATE SET
      username=EXCLUDED.username,display_name=EXCLUDED.display_name,avatar_url=EXCLUDED.avatar_url,
      profile_url=EXCLUDED.profile_url,updated_at=now()`,
      [kickId,account.username,account.displayName,account.avatar,account.profileUrl]);
    await client.query('UPDATE nominees SET active=false WHERE kick_id=$1', [kickId]);
    for (const slug of account.categories) {
      await client.query(`INSERT INTO nominees (category_id,kick_id,active)
        SELECT id,$1,true FROM categories WHERE slug=$2 AND active
        ON CONFLICT (category_id,kick_id) DO UPDATE SET active=true`, [kickId,slug]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export async function removeNomineeAdmin(pool, id) {
  if (!id) throw Error('الحساب غير محدد.');
  if (!pool) return removeLocalAccount(id);
  await pool.query('UPDATE nominees SET active=false WHERE kick_id=$1', [id]);
}
export async function setNomineeCategoryStatus(pool, slug, status) {
  const { categories } = await getNomineeAdmin(pool);
  const allowed = categories.map(c => c.slug);
  if (!allowed.includes(slug) || !votingStatuses.includes(status)) throw Error('الفئة أو الحالة غير صالحة.');
  if (!pool) return saveLocalStatus(slug,status,allowed);
  await pool.query('UPDATE categories SET status=$1 WHERE slug=$2', [status,slug]);
}
