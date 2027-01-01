import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ShieldViewer } from '@/components/shield-viewer';
import { PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';
import { shieldModel } from '@/lib/presentation';

export default async function ShieldPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = (await getSiteData()).categories.find(c => c.slug === slug);
  if (!category) notFound();
  return <div className="wrap inner-page">
    <PageHeading title={`درع ${category.name}`} breadcrumb="معاينة الدرع" description="استكشف الدرع من جميع الجهات." />
    <ShieldViewer symbol={category.symbol} modelUrl={shieldModel(category)} />
    <Link className="text-link back-link" href={`/awards/${slug}`}>العودة إلى الجائزة <ArrowRight size={17} /></Link>
  </div>;
}
