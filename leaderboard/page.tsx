import Link from 'next/link';
import { ArrowLeft, Trophy } from 'lucide-react';
import { EmptyState, PageHeading } from '@/components/page-parts';
import { AutoRefresh } from '@/components/auto-refresh';
import { getSiteData } from '@/lib/data';

export const metadata = { title: 'المتصدرون' };
export default async function Leaderboard() {
  const { categories, nominees, winners, settings } = await getSiteData();
  const visible = categories.filter(c => (settings.publicStatistics && c.status !== 'not_started') || winners.some(w => w.categorySlug === c.slug));
  return <div className="wrap inner-page">
    {settings.publicStatistics && <AutoRefresh />}
    <PageHeading title="المتصدرون" breadcrumb="المتصدرون" description="تابع ترتيب المرشحين عندما تصبح النتائج متاحة." />
    {!visible.length ? <EmptyState title="الترتيب غير متاح حاليًا" description="سيظهر الترتيب عند إتاحة الإحصاءات أو إعلان النتائج." href="/awards" action="استكشف الجوائز" /> :
      visible.map(c => {
        const list = nominees.filter(n => n.categorySlug === c.slug && (settings.publicStatistics || winners.some(w => w.categorySlug === c.slug && w.nomineeId === n.id)))
          .sort((a,b) => (b.votes ?? 0) - (a.votes ?? 0));
        return <section className="group-section" key={c.slug}>
          <div className="section-heading"><h2>{c.name}</h2><Link className="text-link" href={`/awards/${c.slug}`}>تفاصيل الفئة <ArrowLeft size={16} /></Link></div>
          {!list.length ? <p className="notice">لا توجد نتائج متاحة لهذه الفئة.</p> : <div className="ranking-list">
            {list.map((n,i) => <div className="ranking-row" key={n.id}>
              <span className="rank">{i < 3 && <Trophy size={17} />}{(i+1).toLocaleString('ar')}</span>
              {n.avatar && <img className="avatar small" src={n.avatar} alt="" />}
              <div className="ranking-name"><strong>{n.displayName}</strong><span dir="ltr">@{n.username}</span></div>
              <span>{n.votes === null ? 'الفائز المعلن' : `${n.votes.toLocaleString('ar')} صوت`}</span>
            </div>)}
          </div>}
        </section>;
      })}
  </div>;
}
