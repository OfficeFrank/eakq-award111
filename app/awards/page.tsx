import { AwardGrid } from '@/components/award-grid';
import { EmptyState, PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'الجوائز' };
export default async function Awards() {
  const { categories, nominees, unavailable } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="الجوائز" breadcrumb="الجوائز" description="ثماني فئات تحتفي بمجتمع eakq. اختر فئة لاستكشاف درعها ومرشحيها." />
    {unavailable && <p className="notice">تعذر تحميل البيانات المحدثة.</p>}
    {categories.length ? <AwardGrid categories={categories} nominees={nominees} />
      : <EmptyState title="لا توجد فئات حاليًا" description="ستظهر الفئات هنا عند إضافتها." />}
  </div>;
}
