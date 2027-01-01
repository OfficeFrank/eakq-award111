import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { getNomineeAdmin, saveNomineeAdmin, removeNomineeAdmin, setNomineeCategoryStatus } from '../scripts/nominee-admin.mjs';

test('local panel saves, edits and removes accounts by category', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'eakq-nominees-'));
  const script = fileURLToPath(new URL('../scripts/countdown-panel.mjs', import.meta.url));
  const child = spawn(process.execPath, [script], {
    cwd: dir, env: { ...process.env, DATABASE_URL: '', COUNTDOWN_PANEL_PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const exited = once(child, 'exit');
  try {
    const port = await new Promise((resolve, reject) => {
      let output = '';
      const timeout = setTimeout(() => reject(Error('Panel did not start')), 10000);
      child.stdout.on('data', chunk => {
        output += chunk.toString();
        const match = output.match(/localhost:(\d+)/);
        if (match) { clearTimeout(timeout); resolve(Number(match[1])); }
      });
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', () => { clearTimeout(timeout); reject(Error('Panel exited')); });
    });
    const base = 'http://127.0.0.1:' + port;
    const get = async () => (await fetch(base + '/nominees')).json();
    const post = (route, data) => fetch(base + route, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    assert.match(await (await fetch(base + '/nominees-panel')).text(), /حسابات المرشحين/);
    assert.equal((await get()).categories.length, 9);
    assert.equal((await post('/nominees', { username: 'sample_creator', categories: [] })).status, 400);
    const account = { username: 'sample_creator', displayName: 'Sample', categories: ['best-mod', 'best-art'] };
    assert.equal((await post('/nominees', account)).status, 200);
    const saved = (await get()).accounts[0];
    assert.deepEqual(saved.categories, ['best-mod', 'best-art']);
    const rosterFile = path.join(dir, 'local-data', 'nominee-roster.json');
    const before = JSON.parse(await readFile(rosterFile, 'utf8')).accounts[0].assignments['best-art'];
    assert.equal((await post('/nominees', { ...account, id: saved.id, categories: ['best-art'] })).status, 200);
    const after = JSON.parse(await readFile(rosterFile, 'utf8')).accounts[0].assignments['best-art'];
    assert.equal(after, before);
    assert.equal((await post('/category-status', { slug: 'best-art', status: 'open' })).status, 200);
    assert.equal((await get()).categories.find(c => c.slug === 'best-art').status, 'open');
    assert.equal((await post('/nominees/remove', { id: saved.id })).status, 200);
    assert.equal((await get()).accounts.length, 0);
  } finally {
    child.kill();
    await exited;
    await rm(dir, { recursive: true, force: true });
  }
});

test('database roster edits preserve nominee IDs', async () => {
  const db = new PGlite();
  const pool = { query: (...args) => db.query(...args), connect: async () => ({
    query: (...args) => db.query(...args), release() {}
  }) };
  try {
    await db.exec(await readFile('db/migrations/001_award_content.sql', 'utf8'));
    for (const [index, slug] of ['best-mod', 'best-art'].entries()) {
      await db.query('INSERT INTO categories (slug,name,symbol,sort_order) VALUES ($1,$1,$1,$2)', [slug, index]);
    }
    const account = { kickId: 'sample-id', username: 'sample_creator', categories: ['best-mod', 'best-art'] };
    await saveNomineeAdmin(pool, account);
    const before = (await db.query("SELECT id FROM nominees WHERE category_id=(SELECT id FROM categories WHERE slug='best-art')")).rows[0].id;
    await saveNomineeAdmin(pool, { ...account, id: 'sample-id', categories: ['best-art'] });
    const current = await getNomineeAdmin(pool);
    assert.deepEqual(current.accounts[0].categories, ['best-art']);
    assert.equal((await db.query('SELECT id FROM nominees WHERE id=$1 AND active', [before])).rows.length, 1);
    await setNomineeCategoryStatus(pool, 'best-art', 'open');
    assert.equal((await getNomineeAdmin(pool)).categories[1].status, 'open');
    await removeNomineeAdmin(pool, 'sample-id');
    assert.equal((await getNomineeAdmin(pool)).accounts.length, 0);
    assert.equal((await db.query('SELECT count(*)::int AS count FROM nominees')).rows[0].count, 2);
  } finally { await db.close(); }
});
