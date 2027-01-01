import { AwardGrid } from '@/components/award-grid';
import { PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'التصويت' };
export default async function Vote() {
  const { categories } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="التصويت" breadcrumb="التصويت" description="اختر مرشحًا لكل فئة، حتى ثمانية اختيارات." />
    <p className="notice">تُحفظ الاختيارات على هذا الجهاز مؤقتًا. إرسال الأصوات غير متاح حاليًا.</p>
    <AwardGrid categories={categories} voting />
  </div>;
}
