'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AmbientTrophy } from './ambient-trophy';
import { VoteChoicePanel } from './vote-choice-panel';
import { shieldArt, shieldModel, statusLabels } from '@/lib/presentation';
import type { Category, Nominee } from '@/lib/types';

function CardCorners() {
  return <div className="card-corners" aria-hidden="true">
    {['top-right', 'top-left', 'bottom-right', 'bottom-left'].map(corner =>
      <svg key={corner} className={`card-corner ${corner}`} viewBox="0 0 30 30" fill="none">
        <path d="M1 19 7 14 7 7 14 7 19 1 M2 25 11 17 11 11 17 11 25 2" stroke="currentColor" strokeWidth="1" />
        <path d="M14 14c-2 3-1 5 2 5 1 0 2-1 2-2 0 2-1 3-2 4h5c-1-1-2-2-2-4 0 1 1 2 2 2 3 0 4-2 2-5l-4-5z" fill="currentColor" />
      </svg>)}
  </div>;
}

export function AwardGrid({ categories, nominees }: { categories: Category[]; nominees: Nominee[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const category = categories.find(c => c.slug === selected);
  function close() {
    setSelected(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  if (!categories.length) return <p className="notice">لا توجد فئات متاحة حاليًا.</p>;
  return <><div className="award-grid">
    {categories.map((category, index) => <article key={category.slug} className="award-tile">
      <CardCorners />
      <div className="tile-top">
        <span className="tile-number" dir="ltr">{String(index + 1).padStart(2, '0')}</span>
        <span className="status"><i className={category.status === 'open' ? 'open' : ''} />{statusLabels[category.status]}</span>
      </div>
      <div className="tile-art"><AmbientTrophy image={shieldArt(category)} model={shieldModel(category)} alt={`درع ${category.name}`} /></div>
      <div className="tile-copy">
        <h3>{category.name}</h3>
        <p>{category.description}</p>
        <div className="tile-actions">
          <Link className="tile-detail" href={`/vote/${category.slug}`} aria-haspopup="dialog"
            aria-label={`اختيار مرشح لفئة ${category.name}`} onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); trigger.current = event.currentTarget; setSelected(category.slug);
            }}>اختيار مرشح <ArrowLeft size={16} /></Link>
        </div>
      </div>
    </article>)}
  </div>
    {category && <VoteChoicePanel category={category} categories={categories}
      nominees={nominees.filter(n => n.categorySlug === category.slug)}
      onClose={close} onNavigate={setSelected} />}
  </>;
}
