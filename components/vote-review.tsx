'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Minus } from 'lucide-react';
import type { Category, Nominee } from '@/lib/types';
import { shieldArt } from '@/lib/presentation';
import { useVoteDrafts } from './vote-drafts-provider';
import { useKickSession } from './kick-session-provider';
import { ShareVote } from './share-vote';
import { VoteConfirmDialog } from './vote-confirm-dialog';

export function VoteReview({ categories, nominees }: { categories: Category[]; nominees: Nominee[] }) {
  const { drafts, choose } = useVoteDrafts();
  const { user, configured, loading } = useKickSession();
  const [reviewSlug, setReviewSlug] = useState<string | null>(null);
  const pending = categories.filter(c => drafts[c.slug] && !user?.voted.includes(c.slug));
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
          {choice && <button className="button button-secondary" onClick={() => setReviewSlug(category.slug)}>مراجعة صوتي <ArrowLeft size={15} /></button>}
          {!voted && <Link className="button button-secondary" href={`/vote/${category.slug}`}>{choice ? 'تغيير' : 'اختيار'} <ArrowLeft size={15} /></Link>}
          {choice && <button className="nominee-clear" onClick={() => choose(category.slug, null)}><Minus size={15} /> إزالة</button>}
        </article>;
      })}
    </section>
    <div className="vote-submit">
      {!loading && !configured && <p className="notice">إرسال التصويت غير مهيأ على الخادم بعد.</p>}
      {pending.length > 0 && <button className="button button-primary" onClick={() => setReviewSlug(pending[0].slug)}>مراجعة صوتي</button>}
    </div>
    {reviewSlug && <VoteConfirmDialog categories={categories} nominees={nominees} initialSlug={reviewSlug} onClose={() => setReviewSlug(null)} />}
  </>;
}
