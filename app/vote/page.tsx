import { AwardGrid } from '@/components/award-grid';
import { PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'التصويت' };
export default async function Vote() {
  const { categories, nominees } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="التصويت" breadcrumb="التصويت" description="اختر حتى ثماني فئات من فئات الجوائز وصوّت لمرشح واحد في كل فئة تختارها." />
    <p className="notice">اختر مرشحًا لكل فئة، ثم سجّل الدخول عبر Kick وأرسل اختياراتك من صفحة المراجعة.</p>
    <AwardGrid categories={categories} nominees={nominees} />
  </div>;
}
