import { EmptyState, NomineeCard, PageHeading } from '@/components/page-parts';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'المرشحون' };
export default async function Nominees() {
  const { nominees, categories, unavailable } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="المرشحون" breadcrumb="المرشحون" description="تعرّف على المرشحين في فئات جوائز المجتمع." />
    {unavailable ? <EmptyState kind="users" title="تعذر تحميل المرشحين" description="حاول زيارة الصفحة لاحقًا." /> :
      !nominees.length ? <EmptyState kind="users" title="لا يوجد مرشحون بعد" description="ستظهر حسابات المرشحين هنا عند إضافتها." href="/awards" action="استكشف الجوائز" /> :
        categories.filter(c => nominees.some(n => n.categorySlug === c.slug)).map(c => <section key={c.slug} className="group-section">
          <h2>{c.name}</h2><div className="nominee-grid">{nominees.filter(n => n.categorySlug === c.slug).map(n => <NomineeCard key={n.id} nominee={n} />)}</div>
        </section>)}
  </div>;
}
