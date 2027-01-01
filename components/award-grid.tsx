import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AwardArtPreview } from './award-art-preview';
import { shieldArt, shieldModel, statusLabels } from '@/lib/presentation';
import type { Category } from '@/lib/types';

export function AwardGrid({ categories, voting = false }: { categories: Category[]; voting?: boolean }) {
  if (!categories.length) return <p className="notice">لا توجد فئات متاحة حاليًا.</p>;
  return <div className="award-grid">
    {categories.map((category, index) => <article key={category.slug} className="award-tile">
      <div className="tile-top">
        <span className="tile-number" dir="ltr">{String(index + 1).padStart(2, '0')}</span>
        <span className="status"><i className={category.status === 'open' ? 'open' : ''} />{statusLabels[category.status]}</span>
      </div>
      <AwardArtPreview href={`/${voting ? 'vote' : 'awards'}/${category.slug}`} image={shieldArt(category)} name={category.name}
        modelUrl={shieldModel(category)} />
      <div className="tile-copy">
        <h3><Link href={`/${voting ? 'vote' : 'awards'}/${category.slug}`}>{category.name}</Link></h3>
        <p>{category.description}</p>
        <div className="tile-actions">
          <Link className="tile-detail" href={`/${voting ? 'vote' : 'awards'}/${category.slug}`}>{voting ? 'اختيار مرشح' : 'تفاصيل الجائزة'} <ArrowLeft size={16} /></Link>
        </div>
      </div>
    </article>)}
  </div>;
}
