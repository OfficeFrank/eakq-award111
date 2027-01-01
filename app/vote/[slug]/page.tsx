import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeading } from '@/components/page-parts';
import { VoteChoicePanel } from '@/components/vote-choice-panel';
import { getSiteData } from '@/lib/data';
import { shieldArt } from '@/lib/presentation';

export default async function VoteCategory({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { categories, nominees } = await getSiteData();
  const category = categories.find(c => c.slug === slug);
  if (!category) notFound();
  return <div className="wrap inner-page">
    <PageHeading title={category.name} breadcrumb="اختيار المرشح" description={category.description} />
    <div className="choice-heading">
      <img src={shieldArt(category)} alt="" /><h2>اختر مرشحًا</h2>
      <Link className="text-link" href="/vote"><ArrowRight size={16} /> جميع الفئات</Link>
    </div>
    <VoteChoicePanel key={category.slug} category={category} categories={categories}
      nominees={nominees.filter(n => n.categorySlug === slug)} allNominees={nominees} />
  </div>;
}
