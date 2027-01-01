import { AdminPanel } from '@/components/admin-panel';

export const metadata = { title: 'إدارة الجوائز', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default function Control() {
  return <div className="wrap admin-page"><AdminPanel /></div>;
}
