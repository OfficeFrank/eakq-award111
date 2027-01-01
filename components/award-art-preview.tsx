'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';

const ShieldPreview = dynamic(() => import('./shield-viewer').then(m => m.ShieldViewer), { ssr: false });

export function AwardArtPreview({ href, image, name, symbol, modelUrl }: {
  href: string; image: string; name: string; symbol: string; modelUrl: string | null;
}) {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setActive(false);
    setReady(false);
  }, []);
  const start = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(true), 160);
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const card = link.current?.closest('.award-tile');
    const enter = (event: Event) => { if ((event as PointerEvent).pointerType === 'mouse') start(); };
    const focus = (event: Event) => { if ((event.target as Element).matches(':focus-visible')) start(); };
    const blur = (event: Event) => { if (!card?.contains((event as FocusEvent).relatedTarget as Node | null)) stop(); };
    const change = () => { if (media.matches) stop(); };
    card?.addEventListener('pointerenter', enter);
    card?.addEventListener('pointerleave', stop);
    card?.addEventListener('pointercancel', stop);
    card?.addEventListener('focusin', focus);
    card?.addEventListener('focusout', blur);
    media.addEventListener('change', change);
    return () => {
      card?.removeEventListener('pointerenter', enter);
      card?.removeEventListener('pointerleave', stop);
      card?.removeEventListener('pointercancel', stop);
      card?.removeEventListener('focusin', focus);
      card?.removeEventListener('focusout', blur);
      media.removeEventListener('change', change);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [start, stop]);
  return <Link ref={link} href={href} className={`tile-art${ready ? ' preview-ready' : ''}`} aria-label={`تفاصيل ${name}`}>
    <img src={image} alt={`درع ${name}`} />
    {active && <ShieldPreview symbol={symbol} modelUrl={modelUrl} preview onPreviewReady={onReady} />}
  </Link>;
}
