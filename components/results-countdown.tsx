'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock3 } from 'lucide-react';
import { countdownParts } from '@/lib/countdown.mjs';
import { CardCorners } from './card-corners';

export function ResultsCountdown({ target, initialNow }: { target: string | null; initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  const [localDate, setLocalDate] = useState<string | null>(null);
  const parts = countdownParts(target, now);
  useEffect(() => {
    if (!target || !Number.isFinite(Date.parse(target))) { setLocalDate(null); return; }
    const update = () => setNow(Date.now());
    update();
    setLocalDate(new Intl.DateTimeFormat('ar', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(target)));
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [target]);
  const units = [
    ['أيام', parts?.days], ['ساعات', parts?.hours], ['دقائق', parts?.minutes], ['ثوانٍ', parts?.seconds]
  ] as const;
  return <section className="countdown-panel playing-card" aria-labelledby="countdown-title">
    <CardCorners />
    <div className="countdown-copy">
      <span className="countdown-icon"><Clock3 size={21} /></span>
      <div>
        <h2 id="countdown-title">إعلان النتائج</h2>
        <p role="status">{!parts ? 'لم يُحدد موعد الإعلان بعد' : parts.finished ? 'حان موعد إعلان النتائج' :
          localDate ? `الموعد المحلي · ${localDate}` : `الموعد · ${target?.replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}`}</p>
      </div>
    </div>
    <div className="countdown-right">
      <div className="countdown-units" role="timer" aria-label="الوقت المتبقي لإعلان النتائج" aria-live="off">
        {units.map(([label, value]) => <div className="countdown-unit" key={label}>
          <strong key={value ?? 'empty'} className={value === undefined ? '' : 'countdown-tick'} dir="ltr">{value === undefined ? '––' : String(value).padStart(2, '0')}</strong><span>{label}</span>
        </div>)}
      </div>
      <Link href="/results" className="countdown-link" aria-label="صفحة النتائج"><ArrowLeft size={18} /></Link>
    </div>
  </section>;
}
