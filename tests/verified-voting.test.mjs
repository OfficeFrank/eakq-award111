import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { saveVerifiedAccount, readVerifiedSession, castVerifiedVotes, VoteError } from '../lib/voting-store.mjs';

test('verified votes enforce account and IP limits per category atomically', async () => {
  const db = new PGlite();
  const pool = { query: (...args) => db.query(...args), connect: async () => ({
    query: (...args) => db.query(...args), release() {}
  }) };
  const hash = ip => slug => createHmac('sha256', 'test-only').update(slug + ':' + ip).digest('hex');
  const cast = (user, choices, ip, device = ip) => castVerifiedVotes(pool, user, choices, hash(ip), {
    ipHash: hash('ip:' + ip)('legacy'), deviceHash: hash('device:' + device)('legacy')
  });
  try {
    await db.exec(await readFile('db/migrations/001_award_content.sql', 'utf8'));
    await db.exec(await readFile('db/migrations/002_verified_voting.sql', 'utf8'));
    await db.exec(await readFile('db/migrations/003_vote_ip_hash.sql', 'utf8'));
    await db.exec("INSERT INTO categories (slug,name,symbol,status) VALUES ('first','First','mod','open'),('second','Second','art','open'),('closed','Closed','mod','closed')");
    await db.exec("INSERT INTO kick_accounts (kick_id,username,display_name,profile_url) VALUES ('99','nominee','Nominee','https://kick.com/nominee')");
    await db.exec("INSERT INTO nominees (category_id,kick_id) SELECT id,'99' FROM categories");
    const nominees = (await db.query('SELECT n.id,c.slug FROM nominees n JOIN categories c ON c.id=n.category_id')).rows;
    const choice = slug => ({ slug, nomineeId: String(nominees.find(n => n.slug === slug).id) });
    const first = await saveVerifiedAccount(pool, { id: '1', username: 'one', avatar: null });
    const second = await saveVerifiedAccount(pool, { id: '2', username: 'two', avatar: null });
    assert.equal(await saveVerifiedAccount(pool, { id: '1', username: 'one', avatar: null }), first);
    await cast(first, [choice('first')], 'network-a');
    await assert.rejects(cast(first, [choice('first')], 'network-b'), VoteError);
    await assert.rejects(cast(second, [choice('first')], 'network-a'), VoteError);
    await assert.rejects(cast(second, [choice('first')], 'network-b', 'network-a'), VoteError);
    await cast(second, [choice('second')], 'network-a');
    await assert.rejects(cast(first, [choice('second'), choice('closed')], 'network-b'), VoteError);
    assert.deepEqual((await readVerifiedSession(pool, first)).voted, ['first']);
    await assert.rejects(cast(first, [{ slug: 'second', nomineeId: choice('first').nomineeId }], 'network-b'), VoteError);
    await assert.rejects(cast(first, [choice('second'), choice('second')], 'network-b'), VoteError);
    await db.exec(`INSERT INTO categories (slug,name,symbol,status)
      SELECT 'extra-' || i,'Extra ' || i,'mod','open' FROM generate_series(1,8) AS i`);
    await db.exec("INSERT INTO nominees (category_id,kick_id) SELECT id,'99' FROM categories WHERE slug LIKE 'extra-%'");
    const extra = (await db.query("SELECT n.id,c.slug FROM nominees n JOIN categories c ON c.id=n.category_id WHERE c.slug LIKE 'extra-%' ORDER BY c.slug")).rows;
    const choices = extra.map(n => ({ slug: n.slug, nomineeId: String(n.id) }));
    await cast(first, choices.slice(0, 7), 'network-b');
    await assert.rejects(cast(first, choices.slice(7), 'network-b'), VoteError);
    assert.equal((await readVerifiedSession(pool, first)).voted.length, 8);
  } finally { await db.close(); }
});
