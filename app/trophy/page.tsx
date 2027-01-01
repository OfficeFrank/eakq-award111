import { PageHeading } from '@/components/page-parts';
import { ShieldViewer } from '@/components/shield-viewer';

export const metadata = { title: 'مجسم eakq' };
export default function TrophyPage() {
  return <div className="wrap inner-page">
    <PageHeading title="مجسم eakq" breadcrumb="مجسم الجائزة" description="استكشف درع eakq Awards ثلاثي الأبعاد." />
    <ShieldViewer hero modelUrl="/art/awards/signature.glb" />
  </div>;
}
