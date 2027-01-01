import { readFile, readdir, copyFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import path from 'node:path';
import pg from 'pg';
import { normalizeCountdown } from '../lib/countdown.mjs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}
if (!process.env.DATABASE_URL) {
  console.error('أضف DATABASE_URL إلى ملف .env.local أولاً.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const [command = 'overview', ...args] = process.argv.slice(2);
const catalog = JSON.parse(await readFile('lib/catalog-data.json', 'utf8'));
const statuses = ['not_started', 'open', 'closed', 'announced'];
const symbols = catalog.map(c => c.symbol);

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
    const applied = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map(r => r.name));
    for (const file of (await readdir('db/migrations')).filter(f => f.endsWith('.sql')).sort()) {
      if (applied.has(file)) continue;
      await client.query(await readFile(path.join('db/migrations', file), 'utf8'));
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      console.log('تم تطبيق', file);
    }
    for (const [index, c] of catalog.entries()) {
      await client.query(`INSERT INTO categories (slug, name, symbol, description, sort_order)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING`,
        [c.slug, c.name, c.symbol, c.description, index]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function overview() {
  const counts = await pool.query(`SELECT
    (SELECT count(*) FROM users) AS users,
    (SELECT count(*) FROM nominees WHERE active) AS nominees,
    (SELECT count(*) FROM categories WHERE active) AS categories,
    (SELECT count(*) FROM votes) AS votes,
    (SELECT count(*) FROM categories WHERE active AND status = 'open') AS open_categories`);
  console.table(counts.rows);
  console.table((await pool.query('SELECT slug, name, status, active FROM categories ORDER BY sort_order, id')).rows);
  console.table((await pool.query('SELECT id, category_id, nominee_id, created_at FROM votes ORDER BY created_at DESC LIMIT 10')).rows);
}

async function run(action, values) {
  if (action === 'migrate') return migrate();
  if (action === 'overview') return overview();
  if (action === 'category-add') {
    const [slug, name, symbol, description = ''] = values;
    if (!slug || !name || !symbols.includes(symbol)) throw Error('category-add <slug> <name> <symbol> <description>');
    await pool.query('INSERT INTO categories (slug, name, symbol, description, sort_order) VALUES ($1,$2,$3,$4, (SELECT coalesce(max(sort_order),0)+1 FROM categories))',
      [slug, name, symbol, description]);
  } else if (action === 'category-edit') {
    const [slug, field, ...parts] = values;
    const fields = { name: 'name', description: 'description', symbol: 'symbol', status: 'status', image: 'shield_image', model: 'shield_model', active: 'active' };
    const value = parts.join(' ');
    if (!fields[field] || !slug || !value) throw Error('category-edit <slug> <name|description|symbol|status|image|model|active> <value>');
    if (field === 'status' && !statuses.includes(value)) throw Error('حالة التصويت غير معروفة.');
    if (field === 'symbol' && !symbols.includes(value)) throw Error('رمز الفئة غير معروف.');
    if (field === 'active' && !['true','false'].includes(value)) throw Error('استخدم true أو false.');
    const result = await pool.query(`UPDATE categories SET ${fields[field]} = $1 WHERE slug = $2`,
      [field === 'active' ? value === 'true' : value, slug]);
    if (!result.rowCount) throw Error('الفئة غير موجودة.');
  } else if (action === 'setting') {
    const [key, ...parts] = values;
    const keys = ['heading','subtitle','description','footer','slogan','publicStatistics','awardDate','logoUrl','resultsAnnouncementAt'];
    if (!keys.includes(key)) throw Error('مفتاح الإعداد غير معروف.');
    const raw = parts.join(' ');
    if (key === 'publicStatistics' && !['true','false'].includes(raw)) throw Error('استخدم true أو false.');
    const value = key === 'publicStatistics' ? raw === 'true' :
      key === 'resultsAnnouncementAt' ? normalizeCountdown(raw || null) : raw || null;
    await pool.query('INSERT INTO website_settings (key,value) VALUES ($1,$2::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
      [key, JSON.stringify(value)]);
  } else if (action === 'nominee-edit') {
    const [id, field, ...parts] = values;
    const fields = { description: 'description', active: 'active' };
    if (!id || !fields[field] || !parts.length) throw Error('nominee-edit <id> <description|active> <value>');
    const value = parts.join(' ');
    if (field === 'active' && !['true','false'].includes(value)) throw Error('استخدم true أو false.');
    await pool.query(`UPDATE nominees SET ${fields[field]} = $1 WHERE id = $2`, [field === 'active' ? value === 'true' : value, id]);
  } else if (action === 'publish') {
    const [slug, nomineeId] = values;
    const result = await pool.query(`INSERT INTO winners (category_id, nominee_id)
      SELECT c.id, n.id FROM categories c JOIN nominees n ON n.category_id = c.id
      WHERE c.slug = $1 AND n.id = $2 AND n.active
      ON CONFLICT (category_id) DO UPDATE SET nominee_id = EXCLUDED.nominee_id, published_at = now()
      RETURNING category_id`, [slug, nomineeId]);
    if (!result.rowCount) throw Error('المرشح غير موجود في هذه الفئة.');
    await pool.query("UPDATE categories SET status = 'announced' WHERE slug = $1", [slug]);
  } else if (action === 'asset') {
    const [source] = values;
    const ext = path.extname(source || '').toLowerCase();
    if (!['.png','.jpg','.jpeg','.webp','.glb'].includes(ext)) throw Error('اختر صورة أو ملف GLB.');
    const dir = 'public/award-assets';
    await mkdir(dir, { recursive: true });
    const name = randomUUID() + ext;
    await copyFile(source, path.join(dir, name));
    console.log('/award-assets/' + name);
    return;
  } else {
    throw Error('الأوامر المتاحة: migrate, overview, category-add, category-edit, setting, nominee-edit, publish, asset, menu');
  }
  console.log('تم الحفظ.');
}

try {
  if (command === 'menu') {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      console.log('إدارة eakq Awards. اكتب الأمر ثم أدخل قيمه عند الطلب. للخروج اكتب exit.');
      console.log('overview / category-add / category-edit / setting / nominee-edit / publish / asset');
      while (true) {
        const action = (await rl.question('> ')).trim();
        if (action === 'exit') break;
        const values = [];
        if (action !== 'overview') {
          const line = await rl.question('القيم مفصولة بعلامة | : ');
          values.push(...line.split('|').map(v => v.trim()));
        }
        try { await run(action, values); } catch (error) { console.error(error.message); }
      }
    } finally { rl.close(); }
  } else await run(command, args);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
