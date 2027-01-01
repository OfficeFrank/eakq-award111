// Saved IDs come first. Newly added nominees retain their original order at the end.
export function orderNominees(nominees, orders) {
  const groups = new Map();
  for (const nominee of nominees) {
    if (!groups.has(nominee.categorySlug)) groups.set(nominee.categorySlug, []);
    groups.get(nominee.categorySlug).push(nominee);
  }
  return [...groups].flatMap(([slug, group]) => {
    const ids = Array.isArray(orders[slug]) ? orders[slug] : [];
    const rank = new Map();
    ids.forEach((id, index) => { if (typeof id === 'string' && !rank.has(id)) rank.set(id, index); });
    return group.sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || 0);
  });
}

export async function saveNomineeOrder(pool, slug, ids) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{1,100}$/.test(slug) || !Array.isArray(ids) ||
      ids.length > 1000 || ids.some(id => typeof id !== 'string' || !/^[0-9]{1,19}$/.test(id)) ||
      new Set(ids).size !== ids.length) throw Error('الترتيب غير صالح.');
  const category = await pool.query('SELECT id FROM categories WHERE slug=$1 AND active', [slug]);
  if (!category.rows.length) throw Error('الفئة غير موجودة.');
  const current = await pool.query('SELECT id::text AS id FROM nominees WHERE category_id=$1 AND active', [category.rows[0].id]);
  const expected = new Set(current.rows.map(row => row.id));
  if (expected.size !== ids.length || ids.some(id => !expected.has(id)))
    throw Error('تغيرت قائمة المرشحين. حدّث الصفحة وحاول مجددًا.');
  await pool.query(`INSERT INTO website_settings (key,value) VALUES ($1,$2::jsonb)
    ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`, ['nomineeOrder:' + slug, JSON.stringify(ids)]);
}
