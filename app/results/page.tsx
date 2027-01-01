import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { shieldArt } from '@/lib/presentation';
import { EmptyState, PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'النتائج' };
export default async function Results() {
  const { categories, nominees, winners } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="النتائج" breadcrumb="النتائج" description="الفائزون المعلنون في جوائز مجتمع eakq." />
    {!winners.length ? <EmptyState title="لم تُعلن النتائج بعد" description="ستظهر أسماء الفائزين هنا بعد إعلانها." href="/awards" action="استكشف الجوائز" /> :
      <div className="nominee-grid">{winners.map(w => {
        const c = categories.find(x => x.slug === w.categorySlug);
        const n = nominees.find(x => x.id === w.nomineeId);
        if (!c || !n) return null;
        return <article className="nominee-card winner-card" key={w.categorySlug}>
          <img className="winner-shield" src={shieldArt(c)} alt="" />
          <span className="meta-pill">{c.name}</span><h2>{n.displayName}</h2><p dir="ltr">@{n.username}</p>
          <Link href={`/awards/${c.slug}`} className="text-link">تفاصيل الجائزة <ArrowLeft size={16} /></Link>
        </article>;
      })}</div>}
  </div>;
}
