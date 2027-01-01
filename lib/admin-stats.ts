import { getPool } from './db';
import { AdminError } from './admin';

export async function readAdminStats(before: string | null) {
  if (before && (!/^[0-9]{1,19}$/.test(before) || BigInt(before) > 9223372036854775807n))
    throw new AdminError('معرّف الصفحة غير صالح.');
  const pool = getPool()!;
  const [totals, categories, nominees, log] = await Promise.all([
    pool.query('SELECT count(*) AS votes, count(DISTINCT user_id) AS voters FROM votes'),
    pool.query('SELECT id,slug,name FROM categories WHERE active ORDER BY sort_order,id'),
    pool.query(`WITH counts AS (SELECT nominee_id,count(*) AS votes FROM votes GROUP BY nominee_id),
      latest AS (SELECT DISTINCT ON (v.nominee_id) v.nominee_id,k.username FROM votes v
        JOIN users u ON u.id=v.user_id JOIN kick_accounts k ON k.kick_id=u.kick_id
        ORDER BY v.nominee_id,v.created_at DESC,v.id DESC)
      SELECT n.id,n.category_id,k.display_name,COALESCE(c.votes,0) AS votes,l.username AS last_voter
      FROM nominees n JOIN kick_accounts k ON k.kick_id=n.kick_id
      LEFT JOIN counts c ON c.nominee_id=n.id LEFT JOIN latest l ON l.nominee_id=n.id
      WHERE n.active OR c.votes > 0 ORDER BY n.id`),
    pool.query(`SELECT v.id,v.created_at,c.slug,c.name AS category,k.username AS voter,nk.display_name AS nominee
      FROM votes v JOIN categories c ON c.id=v.category_id JOIN users u ON u.id=v.user_id
      JOIN kick_accounts k ON k.kick_id=u.kick_id JOIN nominees n ON n.id=v.nominee_id
      JOIN kick_accounts nk ON nk.kick_id=n.kick_id
      WHERE ($1::bigint IS NULL OR v.id < $1::bigint) ORDER BY v.id DESC LIMIT 41`, [before])
  ]);
  const entries = log.rows.slice(0, 40).map(r => ({ id: String(r.id), at: r.created_at,
    category: r.slug === 'personality' ? 'أكثر شخص ياخذ كليبات' : r.category, voter: r.voter, nominee: r.nominee }));
  return {
    totalVotes: Number(totals.rows[0].votes), totalVoters: Number(totals.rows[0].voters),
    categories: categories.rows.map(c => {
      const members = nominees.rows.filter(n => String(n.category_id) === String(c.id)).map(n => ({
        id: String(n.id), name: n.display_name, votes: Number(n.votes), lastVoter: n.last_voter || null
      }));
      return { slug: c.slug, name: c.slug === 'personality' ? 'أكثر شخص ياخذ كليبات' : c.name, votes: members.reduce((sum, n) => sum + n.votes, 0), nominees: members };
    }),
    entries, nextBefore: log.rows.length > 40 ? entries[entries.length - 1].id : null
  };
}
