import Link from 'next/link';
import { PageHeading } from '@/components/page-parts';
import { VoteReview } from '@/components/vote-review';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'مراجعة الاختيارات' };
export default async function Review() {
  const { categories, nominees } = await getSiteData();
  return <div className="wrap inner-page">
    <PageHeading title="مراجعة الاختيارات" breadcrumb="تصويتاتي" description="راجع اختياراتك المحفوظة لكل فئة." />
    <p className="notice">راجع اختياراتك قبل الإرسال. لا يمكن تغيير الصوت بعد تأكيده.</p>
    <VoteReview categories={categories} nominees={nominees} />
    <Link className="button button-secondary" href="/vote">العودة للفئات</Link>
  </div>;
}
