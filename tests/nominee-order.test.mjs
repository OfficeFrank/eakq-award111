import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { orderNominees, saveNomineeOrder } from '../lib/nominee-order.mjs';

test('orders each category independently and appends new nominees', () => {
  const nominees = [
    { id: '1', categorySlug: 'a' }, { id: '2', categorySlug: 'b' },
    { id: '3', categorySlug: 'a' }, { id: '4', categorySlug: 'a' }, { id: '5', categorySlug: 'b' }
  ];
  const result = orderNominees(nominees, { a: ['3', '99', '1'], b: ['5', '2'] });
  assert.deepEqual(result.filter(n => n.categorySlug === 'a').map(n => n.id), ['3', '1', '4']);
  assert.deepEqual(result.filter(n => n.categorySlug === 'b').map(n => n.id), ['5', '2']);
  assert.deepEqual(orderNominees(nominees, {}).filter(n => n.categorySlug === 'a').map(n => n.id), ['1', '3', '4']);
});

test('saves only a complete valid roster for the selected category', async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile('db/migrations/001_award_content.sql', 'utf8'));
    await db.exec(`INSERT INTO categories (slug,name,symbol) VALUES ('a','A','a'),('b','B','b');
      INSERT INTO kick_accounts (kick_id,username,display_name,profile_url) VALUES ('1','one','One','https://kick.com/one'),('2','two','Two','https://kick.com/two');
      INSERT INTO nominees (category_id,kick_id) SELECT id,'1' FROM categories WHERE slug='a';
      INSERT INTO nominees (category_id,kick_id) SELECT id,'2' FROM categories WHERE slug='a';`);
    const pool = { query: (...args) => db.query(...args) };
    const ids = (await db.query('SELECT id::text AS id FROM nominees ORDER BY id DESC')).rows.map(r => r.id);
    await assert.rejects(saveNomineeOrder(pool, 'a', [ids[0]]));
    await assert.rejects(saveNomineeOrder(pool, 'a', [ids[0], ids[0]]));
    await assert.rejects(saveNomineeOrder(pool, 'b', ids));
    await saveNomineeOrder(pool, 'a', ids);
    assert.deepEqual((await db.query("SELECT value FROM website_settings WHERE key='nomineeOrder:a'")).rows[0].value, ids);
  } finally { await db.close(); }
});
