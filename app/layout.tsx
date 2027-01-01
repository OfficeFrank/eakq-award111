import type { Metadata } from 'next';
import localFont from 'next/font/local';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/changa/700.css';
import '@fontsource/changa/800.css';
import './globals.css';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { VoteDraftsProvider } from '@/components/vote-drafts-provider';
import { KickSessionProvider } from '@/components/kick-session-provider';
import { WaveBackground } from '@/components/wave-background';
import { SiteLoader } from '@/components/site-loader';
import { getSiteData } from '@/lib/data';

const thmanyah = localFont({
  src: './fonts/thmanyah-sans-Regular.otf',
  variable: '--font-thmanyah',
  weight: '400',
  style: 'normal',
  display: 'swap',
  adjustFontFallback: false
});

export const metadata: Metadata = {
  title: { default: 'Eakq Awards', template: '%s | Eakq Awards' },
  description: 'جوائز مجتمع eakq. استكشف فئات الجوائز والمرشحين والنتائج.',
  icons: { icon: '/brand/eakq-icon.png' }
};
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { settings, categories } = await getSiteData();
  return <html lang="ar" dir="rtl" className={thmanyah.variable}><body>
    <noscript><style>{'.site-loader{display:none!important}'}</style></noscript>
    <SiteLoader logoUrl={settings.logoUrl} />
    <WaveBackground />
    <KickSessionProvider><VoteDraftsProvider categorySlugs={categories.map(c => c.slug)}>
    <a className="skip-link" href="#main-content">انتقل إلى المحتوى</a>
    <Header logoUrl={settings.logoUrl} categories={categories} />
    <main id="main-content">{children}</main>
    <Footer settings={settings} />
    </VoteDraftsProvider></KickSessionProvider>
  </body></html>;
}
