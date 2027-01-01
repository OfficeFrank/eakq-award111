import Link from 'next/link';
import { PageHeading } from '@/components/page-parts';
import { VoteReview } from '@/components/vote-review';
import { getSiteData } from '@/lib/data';
import { getKickSession } from '@/lib/auth';

export const metadata = { title: 'مراجعة الاختيارات' };
export const dynamic = 'force-dynamic';
export default async function Review() {
  const [{ categories }, session] = await Promise.all([getSiteData(), getKickSession()]);
  return <div className="wrap inner-page">
    <PageHeading title="مراجعة الاختيارات" breadcrumb="تصويتاتي" description="راجع اختياراتك ثم وثّق حساب Kick لإرسالها." />
    <p className="notice">الاختيارات الحالية مسودات محفوظة على هذا الجهاز فقط، ولا تُحتسب أصواتًا حتى تضغط إرسال التصويت.</p>
    <VoteReview categories={categories} account={session ? { username: session.username } : null} />
    <Link className="button button-secondary" href="/vote">العودة للفئات</Link>
  </div>;
}
