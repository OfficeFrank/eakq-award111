import Link from 'next/link';
import { Box } from 'lucide-react';
import { notFound } from 'next/navigation';
import { shieldArt } from '@/lib/presentation';
import { EmptyState, NomineeCard, PageHeading, StatusBadge } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export default async function AwardDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getSiteData();
  const category = data.categories.find(c => c.slug === slug);
  if (!category) notFound();
  const nominees = data.nominees.filter(n => n.categorySlug === slug);
  const winner = data.winners.find(w => w.categorySlug === slug);
  const winningNominee = nominees.find(n => n.id === winner?.nomineeId);
  return <div className="wrap inner-page">
    <PageHeading title={category.name} breadcrumb="تفاصيل الجائزة" description={category.description} />
    <div className="detail-stage">
      <div className="detail-art"><img src={shieldArt(category)} alt={`درع ${category.name}`} /></div>
      <div className="detail-copy"><StatusBadge category={category} />
        <h2>درع {category.name}</h2>
        <p>استكشف تصميم الدرع وتفاصيل الجائزة في عرض ثلاثي الأبعاد.</p>
        <Link className="button button-secondary" href={`/awards/${slug}/shield`}><Box size={18} /> عرض المجسم</Link>
      </div>
    </div>
    {winningNominee && <div className="notice">الفائز المعلن · {winningNominee.displayName}</div>}
    <div className="section-heading sub-heading"><div><h2>المرشحون</h2><p>{nominees.length.toLocaleString('ar')} مرشح في هذه الفئة</p></div></div>
    {nominees.length ? <div className="nominee-grid">{nominees.map(n => <NomineeCard key={n.id} nominee={n} />)}</div>
      : <EmptyState kind="users" title="لا يوجد مرشحون بعد" description="سيظهر المرشحون هنا عند إضافتهم إلى هذه الفئة." />}
  </div>;
}
