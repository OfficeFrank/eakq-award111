import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { normalizeCountdown } from '../lib/countdown.mjs';
import { readLocalCountdown, writeLocalCountdown } from '../lib/countdown-store.mjs';
import { getNomineeAdmin, saveNomineeAdmin, removeNomineeAdmin, setNomineeCategoryStatus } from './nominee-admin.mjs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : null;
const page = await readFile(new URL('./countdown-panel.html', import.meta.url), 'utf8');
const nomineePage = await readFile(new URL('./nominee-panel.html', import.meta.url), 'utf8');

async function readSetting() {
  if (!pool) return readLocalCountdown();
  const result = await pool.query('SELECT value FROM website_settings WHERE key = $1', ['resultsAnnouncementAt']);
  return normalizeCountdown(result.rows[0]?.value ?? null);
}
async function saveSetting(value) {
  const normalized = normalizeCountdown(value);
  if (!pool) return writeLocalCountdown(normalized);
  await pool.query(
    'INSERT INTO website_settings (key,value) VALUES ($1,$2::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
    ['resultsAnnouncementAt', JSON.stringify(normalized)]
  );
  return normalized;
}

const server = createServer(async (request, response) => {
  const send = (status, body, type = 'application/json; charset=utf-8') => {
    response.writeHead(status, { 'Content-Type': type });
    response.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
  };
  try {
    if (request.method === 'GET' && request.url === '/') return send(200, page, 'text/html; charset=utf-8');
    if (request.method === 'GET' && request.url === '/nominees-panel') return send(200, nomineePage, 'text/html; charset=utf-8');
    if (request.method === 'GET' && request.url === '/nominees') return send(200, await getNomineeAdmin(pool));
    if (request.method === 'POST' && ['/nominees','/nominees/remove','/category-status'].includes(request.url)) {
      let body = '';
      for await (const chunk of request) body += chunk;
      try {
        const data = JSON.parse(body);
        if (request.url === '/nominees') await saveNomineeAdmin(pool,data);
        else if (request.url === '/nominees/remove') await removeNomineeAdmin(pool,data.id);
        else await setNomineeCategoryStatus(pool,data.slug,data.status);
        return send(200, { ok: true });
      } catch (error) { return send(400, { error: error.message || 'تعذر حفظ البيانات.' }); }
    }
    if (request.method === 'GET' && request.url === '/countdown') return send(200, { target: await readSetting() });
    if (request.method === 'POST' && request.url === '/countdown') {
      let body = '';
      for await (const chunk of request) body += chunk;
      let data;
      try { data = JSON.parse(body); normalizeCountdown(data.target); }
      catch { return send(400, { error: 'أدخل موعدًا صالحًا.' }); }
      return send(200, { target: await saveSetting(data.target) });
    }
    return send(404, { error: 'الصفحة غير موجودة.' });
  } catch (error) {
    console.error('تعذر حفظ أو قراءة موعد النتائج:', error.message);
    return send(500, { error: 'تعذر قراءة الإعداد أو حفظه. تحقق من إعداد قاعدة البيانات إن كانت مستخدمة.' });
  }
});
server.on('error', error => {
  console.error('تعذر تشغيل لوحة التحكم:', error.message);
  pool?.end();
  process.exitCode = 1;
});
server.listen(Number(process.env.COUNTDOWN_PANEL_PORT ?? 3001), '127.0.0.1', () => {
  console.log(`لوحة عداد النتائج متاحة على http://localhost:${server.address().port}`);
});
async function close() {
  server.close();
  if (pool) await pool.end();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
