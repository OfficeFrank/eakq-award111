'use client';

import { useEffect, useRef, useState } from 'react';

type Entry = { id: string; at: string; category: string; voter: string; nominee: string };
type Stats = {
  totalVotes: number; totalVoters: number; nextBefore: string | null; entries: Entry[];
  categories: { slug: string; name: string; votes: number; nominees: { id: string; name: string; votes: number; lastVoter: string | null }[] }[];
};

async function fetchStats(before?: string, signal?: AbortSignal): Promise<Stats> {
  const response = await fetch('/api/admin/stats' + (before ? `?before=${encodeURIComponent(before)}` : ''), { cache: 'no-store', signal });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'تعذر تحميل الإحصاءات.');
  return body;
}

export function AdminLiveStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [older, setOlder] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [paging, setPaging] = useState(false);
  const paged = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      if (!document.hidden) {
        try {
          const result = await fetchStats(undefined, controller.signal);
          if (controller.signal.aborted) return;
          setStats(result); setError('');
          if (!paged.current) setCursor(result.nextBefore);
        } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'تعذر التحديث.'); }
      }
      if (!controller.signal.aborted) timer = setTimeout(update, 5000);
    }
    void update();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);
  async function more() {
    if (!cursor || paging) return;
    setPaging(true);
    try {
      const result = await fetchStats(cursor);
      paged.current = true;
      setOlder(previous => [...previous, ...result.entries]); setCursor(result.nextBefore); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذر تحميل السجل.'); }
    finally { setPaging(false); }
  }
  const entries = [...(stats?.entries || []), ...older].filter((entry, index, all) => all.findIndex(e => e.id === entry.id) === index);
  return <div className="admin-live">
    <section className="admin-surface">
      <h2>إحصاءات التصويت المباشرة</h2>
      <p>يتحدّث العرض كل 5 ثوانٍ أثناء فتح هذه الصفحة.</p>
      {error && <p role="status" className="admin-message">{error}</p>}
      {!stats ? <p>جارٍ تحميل الإحصاءات…</p> : <>
        <div className="admin-totals"><strong>{stats.totalVoters} <small>مصوّت</small></strong><strong>{stats.totalVotes} <small>صوت</small></strong></div>
        <div className="admin-stats-grid">{stats.categories.map(category => <article key={category.slug} className="admin-stat-card">
          <h3>{category.name} <small>· {category.votes} صوت</small></h3>
          {!category.nominees.length && <p>لا يوجد مرشحون.</p>}
          {category.nominees.map(n => <div className="admin-stat-row" key={n.id}>
            <div><strong>{n.name}</strong><small>{n.lastVoter ? `آخر مصوّت: @${n.lastVoter}` : 'لا توجد أصوات بعد'}</small></div>
            <b>{n.votes}</b>
          </div>)}
        </article>)}</div>
      </>}
    </section>
    <section className="admin-surface">
      <h2>سجل التصويت</h2><p>السجل خاص بالإدارة ويعرض حساب المصوّت واختياره.</p>
      {stats && !entries.length && <p>لم تُسجّل أصوات بعد.</p>}
      {entries.map(entry => <article className="admin-log-row" key={entry.id}>
        <strong dir="ltr">@{entry.voter}</strong><span>صوّت لـ {entry.nominee} · {entry.category}</span>
        <time dateTime={entry.at}>{new Date(entry.at).toLocaleString('ar')}</time>
      </article>)}
      {cursor && <button type="button" disabled={paging} onClick={more}>{paging ? 'جارٍ التحميل…' : 'عرض سجلات أقدم'}</button>}
    </section>
  </div>;
}
