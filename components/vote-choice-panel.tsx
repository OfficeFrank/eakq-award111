'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check, Search, UsersRound, X } from 'lucide-react';
import type { Category, Nominee } from '@/lib/types';
import { shieldArt } from '@/lib/presentation';
import { MAX_VOTE_CHOICES } from '@/lib/vote-drafts.mjs';
import { useVoteDrafts } from './vote-drafts-provider';
import { useKickSession } from './kick-session-provider';
import { VoteConfirmDialog } from './vote-confirm-dialog';

export function VoteChoicePanel({ category, categories, nominees, allNominees, onClose, onNavigate }: {
  category: Category; categories: Category[]; nominees: Nominee[]; allNominees: Nominee[];
  onClose?: () => void; onNavigate?: (slug: string) => void;
}) {
  const { drafts, choose } = useVoteDrafts();
  const { user } = useKickSession();
  const alreadyVoted = !!user?.voted.includes(category.slug);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const selected = drafts[category.slug];
  const index = categories.findIndex(c => c.slug === category.slug);
  const term = query.trim().replace(/^@/, '').toLocaleLowerCase();
  const visible = nominees.filter(n => !term || `${n.displayName} ${n.username}`.toLocaleLowerCase().includes(term));

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  useEffect(() => { setQuery(''); setMessage(''); }, [category.slug]);

  function close() { if (onClose) onClose(); else router.push('/vote'); }
  function select(nominee: Nominee) {
    const used = new Set([...Object.keys(drafts), ...(user?.voted || [])]);
    if (!used.has(category.slug) && used.size >= MAX_VOTE_CHOICES) {
      setMessage(`وصلت إلى ${MAX_VOTE_CHOICES} اختيارات. أزل اختيارًا محفوظًا إن لم تكن قد أرسلته.`);
      return;
    }
    const saved = choose(category.slug, { id: nominee.id, name: nominee.displayName });
    setMessage(saved ? 'حُفظ اختيارك على هذا الجهاز.' : `وصلت إلى ${MAX_VOTE_CHOICES} اختيارات. أزل اختيارًا سابقًا أولًا.`);
  }

  return <><dialog ref={dialog} className="nominee-dialog" aria-labelledby="nominee-dialog-title"
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="nominee-dialog-layout">
      <header className="nominee-dialog-header">
        <div className="nominee-dialog-title">
          <img src={shieldArt(category)} alt="" />
          <div>
            <p className="nominee-step">الفئة <b dir="ltr">{String(index + 1).padStart(2, '0')} / {String(categories.length).padStart(2, '0')}</b></p>
            <h2 id="nominee-dialog-title">{category.name}</h2>
            <p>{category.description}</p>
          </div>
        </div>
        <button className="nominee-close" onClick={close} aria-label="إغلاق"><X size={19} /></button>
      </header>
      <div className="nominee-dialog-body">
        <div className="nominee-toolbar">
          <label className="nominee-search">
            <Search size={17} aria-hidden="true" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث باسم المرشح" aria-label="ابحث باسم المرشح" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="مسح البحث"><X size={15} /></button>}
          </label>
          <span>{term ? visible.length + ' من ' : ''}{nominees.length} مرشح</span>
        </div>
        {alreadyVoted && <p className="notice">سبق أن أرسلت صوتك لهذه الفئة.</p>}
        {category.status !== 'open' && <p className="notice">الاختيار متاح عند فتح التصويت لهذه الفئة.</p>}
        {message && <p className="nominee-feedback" role="status">{message}</p>}
        {!visible.length ? <div className="nominee-dialog-empty">
          <UsersRound size={27} />
          <h3>{term ? 'لا توجد نتائج مطابقة' : 'لا يوجد مرشحون بعد'}</h3>
          <p>{term ? 'جرّب اسمًا آخر.' : 'ستظهر الحسابات هنا بعد إضافتها من لوحة التحكم.'}</p>
        </div> : <div className="nominee-picker-grid" aria-label="حسابات المرشحين">
          {visible.map(n => {
            const isSelected = selected?.id === n.id;
            return <button key={n.id} className={`nominee-pick ${isSelected ? 'is-selected' : ''}`}
              disabled={category.status !== 'open' || alreadyVoted} aria-pressed={isSelected} onClick={() => select(n)}>
              <span className="nominee-number" aria-hidden="true">{String(nominees.indexOf(n) + 1).padStart(2, '0')}</span>
              <span className="nominee-radio" aria-hidden="true">{isSelected && <Check size={12} />}</span>
              {n.avatar ? <img className="nominee-pick-avatar" src={n.avatar} alt="" /> :
                <span className="nominee-pick-avatar nominee-pick-placeholder"><UsersRound size={25} /></span>}
              <strong dir="auto">{n.displayName}</strong>
              {n.displayName !== n.username && <small dir="ltr">@{n.username}</small>}
              {n.discord && <small dir="ltr">Discord · {n.discord}</small>}
            </button>;
          })}
        </div>}
        {selected && <button className="nominee-clear" onClick={() => {
          choose(category.slug, null); setMessage('أُزيل الاختيار المحفوظ.');
        }}>إزالة الاختيار المحفوظ</button>}
      </div>
      <footer className="nominee-dialog-footer">
        <span>اختر مرشحًا واحدًا</span>
        <nav className="nominee-steps" aria-label="فئات التصويت">
          {categories.map((c, i) => onNavigate ? <button key={c.slug} type="button"
            aria-label={c.name} aria-current={c.slug === category.slug ? 'page' : undefined}
            className={c.slug === category.slug ? 'active' : ''} onClick={() => onNavigate(c.slug)}>
            {String(i + 1).padStart(2, '0')}</button> : <Link key={c.slug} href={`/vote/${c.slug}`}
            aria-label={c.name} aria-current={c.slug === category.slug ? 'page' : undefined}
            className={c.slug === category.slug ? 'active' : ''}>{String(i + 1).padStart(2, '0')}</Link>)}
        </nav>
        <button type="button" className="nominee-review" onClick={() => setReviewOpen(true)}>مراجعة صوتي <ArrowLeft size={16} /></button>
      </footer>
    </div>
  </dialog>
    {reviewOpen && <VoteConfirmDialog categories={categories} nominees={allNominees}
      initialSlug={selected ? category.slug : categories.find(c => drafts[c.slug])?.slug || category.slug}
      onClose={() => setReviewOpen(false)} />}
  </>;
}
