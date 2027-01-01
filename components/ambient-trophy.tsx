'use client';

import { useEffect, useRef, useState } from 'react';

export function AmbientTrophy({ image, model, alt, className = '' }: {
  image: string; model: string | null; alt: string; className?: string;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!model || !host.current || !canvas.current) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!('IntersectionObserver' in window)) return;
    let visible = false;
    let generation = 0;
    let unmount: (() => void) | undefined;
    const update = () => {
      const current = ++generation;
      unmount?.(); unmount = undefined;
      setReady(false);
      if (!visible || media.matches) return;
      import('@/lib/ambient-trophies').then(({ mountTrophy }) => {
        if (current !== generation || !canvas.current) return;
        unmount = mountTrophy(canvas.current, model, () => setReady(true));
      }).catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting; update();
    }, { rootMargin: '80px' });
    observer.observe(host.current);
    media.addEventListener('change', update);
    return () => { generation++; observer.disconnect(); media.removeEventListener('change', update); unmount?.(); };
  }, [model]);
  return <span ref={host} className={`ambient-trophy ${className} ${ready ? 'is-ready' : ''}`}>
    <img src={image} alt={alt} />
    {model && <canvas ref={canvas} width={512} height={512} aria-hidden="true" />}
  </span>;
}
