import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const rosterPath = () => path.join(process.cwd(), 'local-data', 'nominee-roster.json');
export const votingStatuses = ['not_started', 'open', 'closed', 'announced'];

export async function readLocalRoster() {
  try {
    return JSON.parse(await readFile(/* turbopackIgnore: true */ rosterPath(), 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') return { accounts: [], statuses: {} };
    throw error;
  }
}
async function writeLocalRoster(roster) {
  const file = rosterPath();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(roster, null, 2) + '\n', 'utf8');
}
export function normalizeAccount(input, allowed) {
  const username = String(input.username || '').trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) throw Error('أدخل اسم مستخدم Kick صالحًا.');
  const displayName = String(input.displayName || '').trim().slice(0, 100) || username;
  const avatar = String(input.avatar || '').trim();
  if (avatar && !/^https:\/\//i.test(avatar) && !/^data:image\/(png|jpeg|webp);base64,/i.test(avatar)) {
    throw Error('استخدم رابط صورة HTTPS أو ارفع صورة.');
  }
  if (avatar.length > 1500000) throw Error('صورة الحساب كبيرة. اختر صورة أصغر من 1 ميجابايت.');
  const categories = [...new Set(Array.isArray(input.categories) ? input.categories : [])];
  if (!categories.length || categories.some(slug => !allowed.includes(slug))) throw Error('اختر فئة واحدة على الأقل.');
  return {
    id: String(input.id || ''), kickId: String(input.kickId || '').trim(), username, displayName,
    avatar: avatar || null, profileUrl: 'https://kick.com/' + encodeURIComponent(username), categories
  };
}

export async function saveLocalAccount(input, allowed) {
  const account = normalizeAccount(input, allowed);
  const roster = await readLocalRoster();
  const byName = roster.accounts.find(a => a.username.toLowerCase() === account.username.toLowerCase());
  if (account.id && byName && byName.id !== account.id) throw Error('اسم المستخدم مضاف لحساب آخر.');
  const existing = roster.accounts.find(a => a.id === account.id) || byName;
  const assignments = {};
  for (const slug of account.categories) assignments[slug] = existing?.assignments?.[slug] || randomUUID();
  const saved = { id: existing?.id || randomUUID(), kickId: account.kickId, username: account.username,
    displayName: account.displayName, avatar: account.avatar, profileUrl: account.profileUrl, assignments };
  roster.accounts = [...roster.accounts.filter(a => a.id !== saved.id), saved];
  await writeLocalRoster(roster);
  return saved;
}
export async function removeLocalAccount(id) {
  const roster = await readLocalRoster();
  roster.accounts = roster.accounts.filter(a => a.id !== id);
  await writeLocalRoster(roster);
}
export async function saveLocalStatus(slug, status, allowed) {
  if (!allowed.includes(slug) || !votingStatuses.includes(status)) throw Error('الفئة أو الحالة غير صالحة.');
  const roster = await readLocalRoster();
  roster.statuses[slug] = status;
  await writeLocalRoster(roster);
}
export function localRosterNominees(roster) {
  return roster.accounts.flatMap(a => Object.entries(a.assignments).map(([categorySlug, id]) => ({
    id, categorySlug, kickId: a.kickId || '', username: a.username, displayName: a.displayName,
    avatar: a.avatar, profileUrl: a.profileUrl, description: '', votes: null
  })));
}
