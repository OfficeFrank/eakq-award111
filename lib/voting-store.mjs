import { MAX_VOTE_CHOICES } from './vote-drafts.mjs';

export class VoteError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export async function saveVerifiedAccount(pool, profile) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO kick_accounts (kick_id,username,display_name,avatar_url,profile_url)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (kick_id) DO UPDATE SET
      username=EXCLUDED.username,display_name=EXCLUDED.display_name,avatar_url=EXCLUDED.avatar_url,
      profile_url=EXCLUDED.profile_url,updated_at=now()`,
      [profile.id, profile.username, profile.displayName || profile.username, profile.avatar, 'https://kick.com/' + encodeURIComponent(profile.username)]);
    const result = await client.query(`INSERT INTO users (kick_id) VALUES ($1)
      ON CONFLICT (kick_id) DO UPDATE SET kick_id=EXCLUDED.kick_id RETURNING id`, [profile.id]);
    await client.query('COMMIT');
    return String(result.rows[0].id);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export async function readVerifiedSession(pool, userId) {
  const result = await pool.query(`SELECT u.id,k.kick_id,k.username,k.display_name,k.avatar_url
    FROM users u JOIN kick_accounts k ON k.kick_id=u.kick_id WHERE u.id=$1`, [userId]);
  if (!result.rows.length) return null;
  const row = result.rows[0];
  const votes = await pool.query(`SELECT c.slug,k.display_name AS nominee_name FROM votes v JOIN categories c ON c.id=v.category_id
    JOIN nominees n ON n.id=v.nominee_id JOIN kick_accounts k ON k.kick_id=n.kick_id
    WHERE v.user_id=$1 ORDER BY c.sort_order,c.id`, [userId]);
  return { username: row.username, displayName: row.display_name, avatar: row.avatar_url,
    voted: votes.rows.map(r => r.slug), choices: votes.rows.map(r => ({ slug: r.slug, name: r.nominee_name })) };
}

export async function castVerifiedVotes(pool, userId, choices, hashIp, guard) {
  if (!Array.isArray(choices) || !choices.length || choices.length > MAX_VOTE_CHOICES ||
      choices.some(c => !c || typeof c.slug !== 'string' || !/^[a-z0-9-]{1,80}$/.test(c.slug) ||
        typeof c.nomineeId !== 'string' || !/^[0-9]{1,19}$/.test(c.nomineeId)) ||
      new Set(choices.map(c => c.slug)).size !== choices.length || !guard?.ipHash || !guard?.deviceHash) {
    throw new VoteError('الاختيارات غير صالحة.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize submissions for this account, including requests sent from different devices.
    const account = await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [userId]);
    if (!account.rows.length) throw new VoteError('سجّل الدخول عبر Kick أولًا.', 401);
    const count = await client.query('SELECT count(*)::int AS total FROM votes WHERE user_id=$1', [userId]);
    if (count.rows[0].total + choices.length > MAX_VOTE_CHOICES)
      throw new VoteError('وصل حسابك إلى الحد الأقصى للتصويت.', 409);
    for (const choice of [...choices].sort((a,b) => a.slug.localeCompare(b.slug))) {
      const match = await client.query(`SELECT c.id FROM categories c JOIN nominees n ON n.category_id=c.id
        WHERE c.slug=$1 AND c.active AND c.status='open' AND n.id=$2 AND n.active FOR SHARE OF c,n`,
        [choice.slug,choice.nomineeId]);
      if (!match.rows.length) throw new VoteError('الفئة مغلقة أو المرشح غير متاح. حدّث الصفحة.', 409);
      const categoryId = match.rows[0].id;
      const guarded = await client.query(`INSERT INTO vote_guards (category_id,ip_hash,device_hash)
        VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id`, [categoryId,guard.ipHash,guard.deviceHash]);
      if (!guarded.rows.length) throw new VoteError('سبق التصويت لهذه الفئة من هذا المتصفح أو عنوان اتصالك.', 409);
      const inserted = await client.query(`INSERT INTO votes (user_id,category_id,nominee_id,voter_ip_hash)
        VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id`,
        [userId,categoryId,choice.nomineeId,hashIp(choice.slug)]);
      if (!inserted.rows.length) throw new VoteError('سبق التصويت لهذه الفئة من حسابك أو عنوان اتصالك.', 409);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
