'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AmbientTrophy } from './ambient-trophy';
import { CardCorners } from './card-corners';
import { VoteChoicePanel } from './vote-choice-panel';
import { shieldArt, shieldModel, statusLabels } from '@/lib/presentation';
import type { Category, Nominee } from '@/lib/types';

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
    {categories.map((category, index) => <article key={category.slug} className="award-tile playing-card">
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
      allNominees={nominees}
      onClose={close} onNavigate={setSelected} />}
  </>;
}
