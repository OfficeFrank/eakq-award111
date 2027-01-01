import Link from 'next/link';
import { ArrowDown, ArrowLeft, Trophy } from 'lucide-react';
import { AmbientTrophy } from '@/components/ambient-trophy';
import { CardCorners } from '@/components/card-corners';
import { AwardGrid } from '@/components/award-grid';
import { ResultsCountdown } from '@/components/results-countdown';
import { AutoRefresh } from '@/components/auto-refresh';
import { getSiteData } from '@/lib/data';

export default async function Home() {
  const { categories, nominees, settings, unavailable } = await getSiteData();
  const open = categories.some(c => c.status === 'open');
  const status = open ? 'التصويت مفتوح' : categories.every(c => c.status === 'not_started') ? 'التصويت لم يبدأ' : 'تابع حالة الجوائز';
  const heading = settings.heading === 'eakq Awards' ? 'eakq Aawards' : settings.heading;
  return <>
    <AutoRefresh />
    <section className="hero-section">
      <div className="wrap">
        <div className="hero-panel playing-card">
          <CardCorners />
          <div className="hero-copy">
            <span className="hero-status"><i />{status}</span>
            <h1 dir="auto" aria-label={`${heading} 2026`}><span className="hero-title">{heading}</span>
              <span className="hero-year" dir="ltr"><span className="hero-year-shine" aria-hidden="true">2026</span>2026</span>
            </h1>
            <h2>{settings.subtitle}</h2>
            <p>{settings.description}</p>
            {settings.awardDate && <p className="hero-date">{settings.awardDate}</p>}
            <div className="hero-actions">
              <Link href="/vote" className="button button-primary"><Trophy size={18} /> ابدأ التصويت <ArrowLeft size={17} /></Link>
              <Link href="#categories" className="button button-secondary">استكشف الجوائز <ArrowDown size={17} /></Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-halo" aria-hidden="true" />
            <AmbientTrophy image="/art/awards/signature.png" model="/art/awards/signature.glb" alt="مجسم شعار نسر eakq الفضي على قاعدة معدنية" />
          </div>
        </div>
        <ResultsCountdown target={settings.resultsAnnouncementAt} initialNow={Date.now()} />
      </div>
    </section>
    <section id="categories" className="gallery-section wrap">
      <div className="section-heading">
        <div><h2>فئات الجوائز</h2><p>استكشف الفئات الثماني وتعرّف على دروعها ومرشحيها.</p></div>
        <Link href="/awards" className="text-link">جميع الجوائز <ArrowLeft size={17} /></Link>
      </div>
      {unavailable && <p className="notice">تعذر تحميل البيانات المحدثة. المعروض حاليًا هو قائمة الفئات الأساسية.</p>}
      <AwardGrid categories={categories} nominees={nominees} />
    </section>
  </>;
}
