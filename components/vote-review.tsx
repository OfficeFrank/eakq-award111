'use client';

import Link from 'next/link';
import { ArrowLeft, Check, Minus } from 'lucide-react';
import type { Category } from '@/lib/types';
import { shieldArt } from '@/lib/presentation';
import { useVoteDrafts } from './vote-drafts-provider';
import { useKickSession } from './kick-session-provider';
import { useState } from 'react';
import { ShareVote } from './share-vote';

export function VoteReview({ categories }: { categories: Category[] }) {
  const { drafts, choose } = useVoteDrafts();
  const { user, configured, loading, refresh } = useKickSession();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const pending = categories.filter(c => drafts[c.slug] && !user?.voted.includes(c.slug));
  async function submit() {
    if (!user || !pending.length || !window.confirm('تأكيد إرسال الأصوات؟ لا يمكن تغييرها بعد الإرسال.')) return;
    setSending(true); setMessage('');
    try {
      const response = await fetch('/api/votes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choices: pending.map(c => ({ slug: c.slug, nomineeId: drafts[c.slug].id })) })
      });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || 'تعذر إرسال الأصوات.'); await refresh(); return; }
      for (const category of pending) choose(category.slug, null);
      setMessage('تم إرسال الأصوات بنجاح.');
      await refresh();
    } catch { setMessage('تعذر تأكيد الإرسال. حدّث الصفحة للتحقق قبل المحاولة مجددًا.'); await refresh(); }
    finally { setSending(false); }
  }
  return <>
  <section className="vote-review" aria-label="مراجعة الاختيارات">
    {categories.map(category => {
      const voted = !!user?.voted.includes(category.slug);
      const choice = voted ? null : drafts[category.slug];
        const saved = user?.choices?.find(c => c.slug === category.slug);
      return <article className="vote-review-row" key={category.slug}>
        <img src={shieldArt(category)} alt="" />
        <div className="vote-review-name"><h2>{category.name}</h2>
          <p>{voted ? <><Check size={15} /> تم التصويت</> : choice ? <><Check size={15} /> {choice.name}</> : 'لم تختر بعد'}</p>
          {voted && saved && <ShareVote category={category.name} nominee={saved.name} />}
        </div>
        {!voted && <Link className="button button-secondary" href={`/vote/${category.slug}`}> 
          {choice ? 'تغيير' : 'اختيار'} <ArrowLeft size={15} />
        </Link>}
        {choice && <button className="nominee-clear" onClick={() => choose(category.slug, null)}>
          <Minus size={15} /> إزالة
        </button>}
      </article>;
    })}
  </section>
  <div className="vote-submit">
    {message && <p className="notice" role="status">{message}</p>}
    {!loading && !configured && <p className="notice">إرسال الأصوات غير مهيأ على الخادم بعد.</p>}
    {configured && !user && <Link className="button button-primary" href="/login?returnTo=/vote/review">الدخول عبر Kick لإرسال الأصوات</Link>}
    {user && <button className="button button-primary" disabled={sending || !pending.length} onClick={submit}>
      {sending ? 'جارٍ الإرسال…' : 'تأكيد وإرسال الأصوات'}
    </button>}
  </div>
  </>;
}
