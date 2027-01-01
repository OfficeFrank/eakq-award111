import Link from 'next/link';
import { AmbientTrophy } from './ambient-trophy';

export function AwardArtPreview({ href, image, name, modelUrl }: {
  href: string; image: string; name: string; modelUrl: string | null;
}) {
  return <Link href={href} className="tile-art" aria-label={`تفاصيل ${name}`}>
    <AmbientTrophy image={image} model={modelUrl} alt={`درع ${name}`} />
  </Link>;
}
