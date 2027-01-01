import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { normalizeCountdown, countdownParts } from '../lib/countdown.mjs';
import { readLocalCountdown, writeLocalCountdown } from '../lib/countdown-store.mjs';

test('countdown preserves the chosen instant and handles elapsed dates', () => {
  const target = normalizeCountdown('2027-02-01T12:00:00+03:00');
  assert.equal(target, '2027-02-01T09:00:00.000Z');
  const now = Date.parse(target) - ((86400 + 3600 + 120 + 3) * 1000);
  assert.deepEqual(countdownParts(target, now), { days: 1, hours: 1, minutes: 2, seconds: 3, finished: false });
  assert.equal(countdownParts(target, Date.parse(target) + 1000).finished, true);
  assert.equal(countdownParts(null, now), null);
  assert.throws(() => normalizeCountdown('2027-02-01T12:00'));
});

test('local countdown can be saved and cleared', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'eakq-countdown-'));
  const file = path.join(dir, 'settings.json');
  try {
    assert.equal(await readLocalCountdown(file), null);
    await writeLocalCountdown('2027-02-01T12:00:00Z', file);
    assert.equal(await readLocalCountdown(file), '2027-02-01T12:00:00.000Z');
    await writeLocalCountdown(null, file);
    assert.equal(await readLocalCountdown(file), null);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('local control panel saves and clears the announcement time', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'eakq-panel-'));
  const script = fileURLToPath(new URL('../scripts/countdown-panel.mjs', import.meta.url));
  const child = spawn(process.execPath, [script], {
    cwd: dir, env: { ...process.env, DATABASE_URL: '', COUNTDOWN_PANEL_PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const exited = once(child, 'exit');
  try {
    const port = await new Promise((resolve, reject) => {
      let output = '';
      const timeout = setTimeout(() => reject(new Error('Panel did not start')), 10000);
      child.stdout.on('data', chunk => {
        output += chunk.toString();
        const match = output.match(/localhost:(\d+)/);
        if (match) { clearTimeout(timeout); resolve(Number(match[1])); }
      });
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', () => { clearTimeout(timeout); reject(new Error('Panel exited')); });
    });
    const base = `http://127.0.0.1:${port}`;
    assert.match(await (await fetch(base)).text(), /لوحة عداد النتائج/);
    const save = target => fetch(base + '/countdown', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target })
    });
    assert.equal((await save('2027-02-01T12:00:00Z')).status, 200);
    assert.equal((await (await fetch(base + '/countdown')).json()).target, '2027-02-01T12:00:00.000Z');
    assert.equal((await save(null)).status, 200);
    assert.equal((await (await fetch(base + '/countdown')).json()).target, null);
  } finally {
    child.kill();
    await exited;
    await rm(dir, { recursive: true, force: true });
  }
});
