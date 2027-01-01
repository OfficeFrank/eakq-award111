'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Minus, ShieldCheck } from 'lucide-react';
import type { Category } from '@/lib/types';
import { shieldArt } from '@/lib/presentation';
import { useVoteDrafts } from './vote-drafts-provider';

export function VoteReview({ categories, account }: { categories: Category[]; account: { username: string } | null }) {
  const { drafts, choose } = useVoteDrafts();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const selected = categories.filter(c => drafts[c.slug]);
  async function submit() {
    setBusy(true); setMessage('');
    try {
      const votes = Object.fromEntries(selected.map(c => [c.slug, drafts[c.slug]!.id]));
      const response = await fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ votes }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'تعذر تسجيل الأصوات.');
      setMessage(`تم تسجيل ${result.count} تصويت بنجاح.`);
      for (const category of selected) choose(category.slug, null);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'حدث خطأ غير متوقع.'); }
    finally { setBusy(false); }
  }
  return <>
    {account ? <p className="notice"><ShieldCheck size={17} /> الحساب الموثق: <b dir="ltr">@{account.username}</b></p> :
      <p className="notice">يجب توثيق حساب Kick قبل إرسال الأصوات. <Link href="/auth/kick">توثيق الحساب الآن</Link></p>}
    <section className="vote-review" aria-label="مراجعة الاختيارات">
      {categories.map(category => {
        const choice = drafts[category.slug];
        return <article className="vote-review-row" key={category.slug}>
          <img src={shieldArt(category)} alt="" />
          <div className="vote-review-name"><h2>{category.name}</h2>
            <p>{choice ? <><Check size={15} /> {choice.name}</> : 'لم تختر بعد'}</p>
          </div>
          <Link className="button button-secondary" href={`/vote/${category.slug}`}>{choice ? 'تغيير' : 'اختيار'} <ArrowLeft size={15} /></Link>
          {choice && <button className="nominee-clear" onClick={() => choose(category.slug, null)}><Minus size={15} /> إزالة</button>}
        </article>;
      })}
    </section>
    {message && <p className="notice" role="status">{message}</p>}
    <button className="button" disabled={!account || !selected.length || busy} onClick={submit}>
      {busy ? 'جارٍ تسجيل الأصوات…' : `إرسال التصويت (${selected.length})`}
    </button>
    <p className="muted" style={{ marginTop: 12 }}>بعد الإرسال لا يمكن تغيير التصويت. يسمح النظام بتصويت واحد لكل فئة من الحساب والجهاز وعنوان الشبكة.</p>
  </>;
}
