'use client';

import { useEffect, useState } from 'react';

export function SiteLoader({ logoUrl }: { logoUrl: string | null }) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [logo, setLogo] = useState(logoUrl || '/brand/eakq-eagle.png');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const start = performance.now();
    let frame = 0;
    let finishAt = 0;
    let finishFrom = 0;
    let current = 0;
    let timer = 0;
    let loaded = document.readyState === 'complete';
    const onLoad = () => { loaded = true; };
    window.addEventListener('load', onLoad, { once: true });
    const tick = (now: number) => {
      const elapsed = now - start;
      if (!finishAt && elapsed >= 1450 && (loaded || elapsed >= 1850)) {
        finishAt = now;
        finishFrom = current;
      }
      if (finishAt) {
        const part = Math.min(1, (now - finishAt) / 260);
        current = Math.round(finishFrom + (100 - finishFrom) * (1 - Math.pow(1 - part, 3)));
      } else {
        current = Math.min(92, Math.round(92 * (1 - Math.pow(1 - Math.min(elapsed / 1700, 1), 1.35))));
      }
      setProgress(current);
      if (current >= 100) {
        setLeaving(true);
        document.body.style.overflow = previousOverflow;
        timer = window.setTimeout(() => setVisible(false), 180);
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener('load', onLoad);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!visible) return null;
  return <div className={`site-loader${leaving ? ' is-leaving' : ''}`} role="status" aria-label="جارٍ تحميل الموقع">
    <div className="loader-landscape" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="loader-line-fade" x1="0" x2="1" y1="0" y2=".15">
            <stop stopColor="#bfc3ce" stopOpacity="0" />
            <stop offset=".28" stopColor="#bfc3ce" stopOpacity=".34" />
            <stop offset=".58" stopColor="#e0e2e9" stopOpacity=".55" />
            <stop offset="1" stopColor="#bfc3ce" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="loader-lines loader-lines-top" fill="none" stroke="url(#loader-line-fade)" strokeWidth="1">
          {Array.from({ length: 17 }, (_, i) => <path key={i} transform={`translate(0 ${i * 12 - 90})`}
            d="M-260 330 C 40 90 230 520 520 320 S 920 120 1150 290 S 1470 430 1710 210" />)}
        </g>
        <g className="loader-lines loader-lines-bottom" fill="none" stroke="url(#loader-line-fade)" strokeWidth="1">
          {Array.from({ length: 15 }, (_, i) => <path key={i} transform={`translate(0 ${i * 12 - 70})`}
            d="M-260 700 C 40 930 240 510 520 660 S 880 870 1120 670 S 1450 490 1710 650" />)}
        </g>
      </svg>
    </div>
    <div className="loader-center" aria-hidden="true">
      <div className="loader-mark">
        <div className="loader-emblem">
          {Array.from({ length: 12 }, (_, i) => <img key={i} className="loader-extrusion" src={logo} alt="" style={{ '--depth': 12 - i } as React.CSSProperties} />)}
          <img className="loader-face" src={logo} alt="" fetchPriority="high" onError={() => { if (logo !== '/brand/eakq-eagle.png') setLogo('/brand/eakq-eagle.png'); }} />
        </div>
      </div>
      <div className="loader-progress">
        <div className="loader-track"><span style={{ width: `${progress}%` }} /></div>
        <span className="loader-percent" dir="ltr">{progress}%</span>
      </div>
    </div>
  </div>;
}
