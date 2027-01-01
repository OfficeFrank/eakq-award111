import Link from 'next/link';
import { Brand } from './brand';
import type { SiteSettings } from '@/lib/types';

export function Footer({ settings }: { settings: SiteSettings }) {
  return <footer className="site-footer">
    <div className="wrap footer-inner">
      <Link href="/" aria-label="eakq Awards — الرئيسية"><Brand logoUrl={settings.logoUrl} /></Link>
      <p>{settings.slogan}</p>
      <nav className="footer-links" aria-label="روابط الموقع">
        <Link href="/awards">الجوائز</Link><Link href="/nominees">المرشحون</Link>
        <Link href="/leaderboard">المتصدرون</Link><Link href="/results">النتائج</Link>
      </nav>
      <span className="copyright" dir="ltr">{settings.footer}</span>
    </div>
  </footer>;
}
