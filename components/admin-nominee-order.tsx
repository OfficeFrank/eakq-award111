'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

type Entry = { id: string; name: string; username: string };
type Props = {
  categories: { slug: string; name: string }[];
  rosters: Record<string, Entry[]>;
  busy: boolean;
  onSave: (slug: string, ids: string[]) => Promise<boolean>;
};

function OrderEditor({ slug, entries, busy, onSave }: {
  slug: string; entries: Entry[]; busy: boolean; onSave: Props['onSave'];
}) {
  const [ids, setIds] = useState(() => entries.map(e => e.id));
  const [announcement, setAnnouncement] = useState('');
  const rows = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef<string | null>(null);
  const original = entries.map(e => e.id);
  const changed = ids.some((id, index) => id !== original[index]);
  const byId = new Map(entries.map(e => [e.id, e]));
  useEffect(() => {
    if (moved.current) { rows.current.get(moved.current)?.focus(); moved.current = null; }
  }, [ids]);
  function move(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= ids.length) return;
    const next = [...ids];
    [next[index], next[destination]] = [next[destination], next[index]];
    moved.current = ids[index];
    setAnnouncement(`تم نقل ${byId.get(ids[index])?.name} إلى المركز ${destination + 1}.`);
    setIds(next);
  }
  if (!entries.length) return <p>لا يوجد مرشحون في هذه الفئة بعد.</p>;
  return <>
    <p>حرّك المرشحين بالأزرار ثم احفظ ترتيب هذه الفئة.</p>
    <span className="sr-only" role="status">{announcement}</span>
    <ol className="admin-order-list">{ids.map((id, index) => {
      const entry = byId.get(id)!;
      return <li key={id} tabIndex={-1} ref={el => { if (el) rows.current.set(id, el); else rows.current.delete(id); }}>
        <span className="admin-order-number">{index + 1}</span>
        <div className="admin-order-name"><strong>{entry.name}</strong><small dir="ltr">@{entry.username}</small></div>
        <div className="admin-actions">
          <button type="button" disabled={busy || index === 0} aria-label={`نقل ${entry.name} للأعلى`} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
          <button type="button" disabled={busy || index === ids.length - 1} aria-label={`نقل ${entry.name} للأسفل`} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
        </div>
      </li>;
    })}</ol>
    <div className="admin-actions admin-order-actions">
      <button className="admin-primary" disabled={busy || !changed} onClick={() => onSave(slug, ids)}>حفظ الترتيب</button>
      <button disabled={busy || !changed} onClick={() => { setIds(original); setAnnouncement('تمت استعادة الترتيب المحفوظ.'); }}>إلغاء التغييرات</button>
    </div>
  </>;
}

export function AdminNomineeOrder({ categories, rosters, busy, onSave }: Props) {
  const [slug, setSlug] = useState(categories[0]?.slug || '');
  const entries = rosters[slug] || [];
  return <section className="admin-surface admin-order">
    <h2>ترتيب المرشحين</h2>
    <p>اختر فئة لتغيير ترتيب ظهور مرشحيها للزوار. لا يؤثر الترتيب على الأصوات.</p>
    <label>الفئة<select value={slug} onChange={e => setSlug(e.target.value)} disabled={busy}>
      {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
    </select></label>
    <OrderEditor key={`${slug}:${entries.map(e => e.id).join(',')}`} slug={slug} entries={entries} busy={busy} onSave={onSave} />
  </section>;
}
