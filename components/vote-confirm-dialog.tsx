'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, UsersRound, X } from 'lucide-react';
import type { Category, Nominee } from '@/lib/types';
import { shieldArt } from '@/lib/presentation';
import { useVoteDrafts } from './vote-drafts-provider';
import { useKickSession } from './kick-session-provider';
import { ShareVote } from './share-vote';

export function VoteConfirmDialog({ categories, nominees, initialSlug, onClose }: {
  categories: Category[]; nominees: Nominee[]; initialSlug: string; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState(initialSlug);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState<{ category: string; nominee: string; nextSlug: string | null } | null>(null);
  const { drafts, choose } = useVoteDrafts();
  const { user, configured, loading, refresh } = useKickSession();
  const category = categories.find(c => c.slug === slug) || categories[0];
  const choice = drafts[category.slug];
  const nominee = nominees.find(n => n.id === choice?.id && n.categorySlug === category.slug);
  const voted = !!user?.voted.includes(category.slug);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  async function confirm() {
    if (!user || !choice || voted || category.status !== 'open') return;
    setSending(true); setError('');
    try {
      const response = await fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choices: [{ slug: category.slug, nomineeId: choice.id }] }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || 'تعذر إرسال الصوت.'); await refresh(); return; }
      const next = categories.find(c => c.slug !== slug && drafts[c.slug] && !user.voted.includes(c.slug));
      choose(category.slug, null);
      await refresh();
      setCompleted({ category: category.name, nominee: choice.name, nextSlug: next?.slug || null });
    } catch { setError('تعذر تأكيد الإرسال. تحقق من تصويتك قبل المحاولة مجددًا.'); await refresh(); }
    finally { setSending(false); }
  }
  return <dialog ref={dialog} className="vote-confirm-dialog" dir="rtl" aria-labelledby="vote-confirm-title"
    onCancel={event => { event.preventDefault(); if (!sending) onClose(); }}
    onClick={event => { if (!sending && event.target === event.currentTarget) onClose(); }}>
    <div className="vote-confirm-layout">
      <button type="button" className="vote-confirm-close" onClick={onClose} disabled={sending} aria-label="إغلاق"><X size={17} /></button>
      <div className="vote-confirm-art" aria-hidden="true">
        <img src={shieldArt(category)} alt="" /><span>EAKQ AWARDS · 2026</span>
      </div>
      <div className="vote-confirm-content">
        <p className="vote-confirm-brand" dir="ltr">EAKQ AWARDS / 2026</p>
        {completed ? <>
          <h2 id="vote-confirm-title">تم تأكيد صوتك</h2>
          <ShareVote category={completed.category} nominee={completed.nominee} initiallyOpen />
          <div className="vote-confirm-actions">{completed.nextSlug ?
            <button className="button button-primary" onClick={() => { setSlug(completed.nextSlug!); setCompleted(null); }}>مراجعة الفئة التالية</button> :
            <button className="button button-primary" onClick={onClose}>إغلاق</button>}
            <Link className="text-link" href="/vote/review" onClick={onClose}>مراجعة أصواتي</Link></div>
        </> : <>
        <p className="nominee-step">الفئة <b dir="ltr">{String(categories.indexOf(category) + 1).padStart(2, '0')} / {String(categories.length).padStart(2, '0')}</b></p>
        <h2 id="vote-confirm-title">{category.name}</h2>
        <div className="vote-confirm-nominee">
          {nominee?.avatar ? <img src={nominee.avatar} alt="" /> : <span><UsersRound size={26} /></span>}
          <strong dir="auto">{voted ? user?.choices?.find(c => c.slug === slug)?.name || 'تم التصويت' : choice?.name || 'لم تختر مرشحًا'}</strong>
        </div>
        <p className="vote-confirm-note">بعد التأكيد لا يمكنك تغيير صوتك في هذه الفئة. يستطيع مشرفو الجوائز رؤية حسابك واختيارك.</p>
        {!loading && !configured && <p className="notice">إرسال التصويت غير مهيأ على الخادم بعد.</p>}
        {error && <p role="status" className="notice">{error}</p>}
        <div className="vote-confirm-actions">
          {!loading && configured && !user ? <Link className="button button-primary" href="/login?returnTo=/vote/review">الدخول عبر Kick للتأكيد</Link> :
            <button className="button button-primary" disabled={sending || loading || !user || !choice || voted || category.status !== 'open'} onClick={confirm}>
              <Check size={17} />{sending ? 'جارٍ التأكيد…' : voted ? 'تم التصويت' : 'تأكيد صوتي'}</button>}
          <Link className="text-link" href={`/vote/${category.slug}`} onClick={onClose}>تغيير الاختيار</Link>
        </div>
        <nav className="vote-confirm-steps" aria-label="فئات المراجعة">{categories.map((c, index) =>
          <button type="button" key={c.slug} aria-label={c.name} aria-current={slug === c.slug ? 'step' : undefined}
            onClick={() => { setSlug(c.slug); setError(''); }}>{String(index + 1).padStart(2, '0')}</button>)}</nav>
        </>}
      </div>
    </div>
  </dialog>;
}
