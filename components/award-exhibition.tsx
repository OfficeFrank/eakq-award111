'use client';

import Link from 'next/link';
import { Fragment, useState } from 'react';
import { ArrowLeft, Box } from 'lucide-react';
import SpotlightCard from './react-bits/SpotlightCard';
import { shieldArt, statusLabels } from '@/lib/presentation';
import type { Category } from '@/lib/types';

function Preview({ category, index, count }: { category: Category; index: number; count: number }) {
  return <SpotlightCard className="exhibit-stage" spotlightColor="#ffffff" intensity={0.08} borderGlow={0} flare={false}>
    <div className="exhibit-topline"><span>درع الجائزة</span><span dir="ltr">{String(index + 1).padStart(2,'0')} / {String(count).padStart(2,'0')}</span></div>
    <div className="exhibit-image" key={category.slug}>
      <img src={shieldArt(category)} alt={`درع ${category.name}`} />
    </div>
    <div className="exhibit-bottom">
      <div><h3>{category.name}</h3><p>{category.description}</p></div>
      <div className="exhibit-actions">
        <Link href={`/awards/${category.slug}`} className="exhibit-link">تفاصيل الجائزة <ArrowLeft size={17} /></Link>
        <Link href={`/awards/${category.slug}/shield`} className="exhibit-model" aria-label="عرض الدرع ثلاثي الأبعاد"><Box size={19} /></Link>
      </div>
    </div>
  </SpotlightCard>;
}

export function AwardExhibition({ categories }: { categories: Category[] }) {
  const [selected, setSelected] = useState(categories[0]?.slug);
  const current = categories.find(c => c.slug === selected) ?? categories[0];
  if (!current) return <p className="notice">لا توجد فئات متاحة حاليًا.</p>;
  return <div className="exhibition">
    <div className="exhibit-desktop">
      <Preview category={current} index={categories.indexOf(current)} count={categories.length} />
    </div>
    <div className="exhibit-index" aria-label="فئات الجوائز">
      {categories.map((category, i) => <Fragment key={category.slug}>
        <button type="button" className={current.slug === category.slug ? 'index-row selected' : 'index-row'}
          aria-pressed={current.slug === category.slug} onClick={() => setSelected(category.slug)}>
          <span className="index-number" dir="ltr">{String(i + 1).padStart(2,'0')}</span>
          <span className="index-name">{category.name}<small>{category.nomineeCount.toLocaleString('ar')} مرشح · {statusLabels[category.status]}</small></span>
          <ArrowLeft size={19} className="index-arrow" />
        </button>
        {current.slug === category.slug && <div className="exhibit-mobile">
          <Preview category={category} index={i} count={categories.length} />
        </div>}
      </Fragment>)}
    </div>
  </div>;
}
