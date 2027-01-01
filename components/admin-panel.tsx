'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CalendarClock, LogOut, ShieldCheck, UsersRound, ListChecks } from 'lucide-react';

type Category = { slug: string; name: string; status: string };
type Account = { kickId: string; username: string; displayName: string; avatar: string | null; discord: string; discordId: string; categories: string[] };
type Data = { categories: Category[]; accounts: Account[]; target: string | null };
type Form = Omit<Account, 'kickId' | 'avatar'> & { kickId?: string; avatar: string };
const emptyForm = (): Form => ({ username: '', displayName: '', avatar: '', discord: '', discordId: '', categories: [] });
const statuses: Record<string, string> = { not_started: 'لم يبدأ', open: 'مفتوح', closed: 'مغلق', announced: 'أُعلنت النتائج' };
async function api(body?: object) {
  const response = await fetch('/api/admin', body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : { cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'تعذر تنفيذ الطلب.');
  return result;
}
function localDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export function AdminPanel() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<'nominees' | 'countdown' | 'statuses'>('nominees');
  const [form, setForm] = useState<Form>(emptyForm);
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');
  async function refresh(syncDate = false) {
    const result = await api();
    if (!result.authenticated) { setData(null); return; }
    setData(result.data);
    if (syncDate) setDate(localDate(result.data.target));
  }
  useEffect(() => {
    refresh(true).catch(e => setMessage(e.message)).finally(() => setLoading(false));
  }, []);
  async function run(action: object, success: string, syncDate = false) {
    setBusy(true); setMessage('');
    try { await api(action); await refresh(syncDate); setMessage(success); return true; }
    catch (e) { setMessage(e instanceof Error ? e.message : 'تعذر تنفيذ الطلب.'); return false; }
    finally { setBusy(false); }
  }
  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await api({ action: 'login', password }); setPassword(''); await refresh(true); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'تعذر تسجيل الدخول.'); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true);
    try { await api({ action: 'logout' }); setData(null); setForm(emptyForm()); setMessage('تم تسجيل الخروج.'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'تعذر تسجيل الخروج.'); }
    finally { setBusy(false); }
  }
  async function saveAccount(event: FormEvent) {
    event.preventDefault();
    if (await run({ action: 'save', ...form }, 'تم حفظ المرشح.')) setForm(emptyForm());
  }
  async function saveDate(event: FormEvent) {
    event.preventDefault();
    const parsed = date ? new Date(date) : null;
    if (parsed && !Number.isFinite(parsed.getTime())) { setMessage('أدخل موعدًا صالحًا.'); return; }
    await run({ action: 'countdown', target: parsed?.toISOString() || null }, 'تم تحديث العداد.', true);
  }
  const update = (key: keyof Form, value: string) => setForm(f => ({ ...f, [key]: value }));
  if (loading) return <p role="status">جارٍ تحميل لوحة الإدارة…</p>;
  if (!data) return <section className="admin-login admin-surface">
    <ShieldCheck size={30} aria-hidden="true" />
    <h1>دخول الإدارة</h1>
    <p>أدخل كلمة المرور للوصول إلى إدارة الجوائز.</p>
    <form onSubmit={login}>
      <label>كلمة المرور<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="admin-primary" disabled={busy}>دخول</button>
    </form>
    {message && <p className="admin-message" role="status">{message}</p>}
    <Link href="/">العودة للرئيسية</Link>
  </section>;
  const filtered = data.accounts.filter(a => (a.username + ' ' + a.displayName + ' ' + a.discord).toLowerCase().includes(search.toLowerCase()));
  return <div className="admin-shell">
    <header className="admin-heading">
      <div><h1>إدارة الجوائز</h1><p>إدارة المرشحين وموعد إعلان النتائج</p></div>
      <button onClick={logout} disabled={busy}><LogOut size={16} /> تسجيل الخروج</button>
    </header>
    <nav className="admin-tabs" aria-label="أقسام الإدارة">
      {([['nominees','المرشحون',UsersRound],['countdown','العداد',CalendarClock],['statuses','حالة الفئات',ListChecks]] as const).map(([id,label,Icon]) =>
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setMessage(''); }}><Icon size={17} />{label}</button>)}
    </nav>
    {message && <p className="admin-message" role="status">{message}</p>}
    {tab === 'nominees' && <div className="admin-columns">
      <section className="admin-surface">
        <h2>{form.kickId ? 'تعديل المرشح' : 'إضافة مرشح'}</h2>
        <form onSubmit={saveAccount}>
          <label>اسم مستخدم Kick<input dir="ltr" required value={form.username} readOnly={!!form.kickId} onChange={e => update('username',e.target.value)} placeholder="username" /></label>
          <label>الاسم المعروض<input value={form.displayName} onChange={e => update('displayName',e.target.value)} placeholder="اختياري" maxLength={100} /></label>
          <label>رابط الصورة<input type="url" dir="ltr" value={form.avatar} onChange={e => update('avatar',e.target.value)} placeholder="https://" /></label>
          <label>اسم Discord<input dir="ltr" value={form.discord} onChange={e => update('discord',e.target.value)} placeholder="اختياري" /></label>
          <label>معرّف Discord<input dir="ltr" inputMode="numeric" value={form.discordId} onChange={e => update('discordId',e.target.value)} placeholder="اختياري، لفتح الحساب" /></label>
          <fieldset><legend>فئات الترشيح</legend><div className="admin-checks">
            {data.categories.map(c => <label key={c.slug}><input type="checkbox" checked={form.categories.includes(c.slug)} onChange={e => setForm(f => ({ ...f, categories: e.target.checked ? [...f.categories,c.slug] : f.categories.filter(s => s !== c.slug) }))} />{c.name}</label>)}
          </div></fieldset>
          <div className="admin-actions"><button className="admin-primary" disabled={busy}>حفظ المرشح</button>
            {form.kickId && <button type="button" onClick={() => setForm(emptyForm())}>إلغاء التعديل</button>}</div>
        </form>
      </section>
      <section className="admin-surface">
        <h2>المرشحون المضافون <small>({data.accounts.length})</small></h2>
        <label>بحث<input value={search} onChange={e => setSearch(e.target.value)} placeholder="اسم الحساب" /></label>
        {!filtered.length && <p>لا توجد حسابات مطابقة.</p>}
        <div className="admin-account-list">{filtered.map(a => <article key={a.kickId}>
          <div><strong>{a.displayName}</strong><small dir="ltr">@{a.username}</small>
            {a.discord && <small dir="ltr">Discord · {a.discord}</small>}
            <small>{a.categories.map(s => data.categories.find(c => c.slug === s)?.name || s).join('، ')}</small></div>
          <div className="admin-actions"><button disabled={busy} onClick={() => { setForm({ ...a, avatar: a.avatar || '' }); setMessage(''); }}>تعديل</button>
            <button disabled={busy} onClick={async () => {
              if (window.confirm('إزالة المرشح من الفئات؟ ستبقى الأصوات السابقة محفوظة.')) {
                if (await run({ action: 'remove', kickId: a.kickId }, 'تمت إزالة المرشح.')) setForm(emptyForm());
              }
            }}>إزالة</button></div>
        </article>)}</div>
      </section>
    </div>}
    {tab === 'countdown' && <section className="admin-surface admin-narrow">
      <h2>عداد إعلان النتائج</h2>
      <p>اختر موعد الإعلان حسب توقيت جهازك. يظهر العداد تحت الإعلان الرئيسي.</p>
      <form onSubmit={saveDate}>
        <label>تاريخ ووقت الإعلان<input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} required /></label>
        <div className="admin-actions"><button className="admin-primary" disabled={busy}>حفظ الموعد</button>
          <button type="button" disabled={busy} onClick={async () => { await run({ action: 'countdown', target: null }, 'تم إخفاء العداد.', true); }}>إخفاء العداد</button></div>
      </form>
    </section>}
    {tab === 'statuses' && <section className="admin-surface">
      <h2>حالة الفئات</h2><p>افتح الفئة للسماح بالتصويت فيها.</p>
      <div className="admin-checks">{data.categories.map(c => <label key={c.slug} className="admin-status">{c.name}
        <select disabled={busy} value={c.status} onChange={e => run({ action: 'status', slug: c.slug, status: e.target.value }, 'تم تحديث حالة الفئة.')}>
          {Object.entries(statuses).map(([v,label]) => <option key={v} value={v}>{label}</option>)}
        </select></label>)}</div>
    </section>}
    <Link className="admin-back" href="/">العودة للرئيسية</Link>
  </div>;
}
