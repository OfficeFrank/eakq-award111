import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const catalog = JSON.parse(await readFile('lib/catalog-data.json', 'utf8'));

test('the requested categories have individual artwork', async () => {
  assert.equal(catalog.length, 9);
  assert.equal(new Set(catalog.map(c => c.slug)).size, catalog.length);
  assert.equal(new Set(catalog.map(c => c.symbol)).size, catalog.length);
  for (const category of catalog) {
    const svg = await readFile(`public/art/${category.symbol}.svg`, 'utf8');
    assert.match(svg, /<svg/);
    assert.match(svg, /<\/svg>/);
  }
  await access('public/art/hero-trophy.svg');
});

test('production category migration is repeatable and preserves admin edits', async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile('db/migrations/001_award_content.sql', 'utf8'));
    const migration = await readFile('db/migrations/004_discord_engagement.sql', 'utf8');
    await db.exec(migration);
    await db.query("UPDATE categories SET description='وصف محدث' WHERE slug='discord-engagement'");
    await db.exec(migration);
    const rows = (await db.query("SELECT description FROM categories WHERE slug='discord-engagement'")).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].description, 'وصف محدث');
  } finally { await db.close(); }
});

test('the content migration supports a fresh database and preserves edits on reseeding', async () => {
  const db = new PGlite();
  try {
    const migration = await readFile('db/migrations/001_award_content.sql', 'utf8');
    await db.exec(migration);
    for (const [index, category] of catalog.entries()) {
      await db.query(`INSERT INTO categories (slug,name,symbol,description,sort_order)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING`,
        [category.slug, category.name, category.symbol, category.description, index]);
    }
    await db.query('UPDATE categories SET description = $1 WHERE slug = $2', ['وصف محدث', catalog[0].slug]);
    await db.exec(migration);
    for (const [index, category] of catalog.entries()) {
      await db.query(`INSERT INTO categories (slug,name,symbol,description,sort_order)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING`,
        [category.slug, category.name, category.symbol, category.description, index]);
    }
    assert.equal((await db.query('SELECT count(*)::int AS count FROM categories')).rows[0].count, catalog.length);
    assert.equal((await db.query('SELECT description FROM categories WHERE slug = $1', [catalog[0].slug])).rows[0].description, 'وصف محدث');
    assert.equal((await db.query('SELECT count(*)::int AS count FROM kick_accounts')).rows[0].count, 0);
  } finally {
    await db.close();
  }
});
