export function CardCorners() {
  return <div className="card-corners" aria-hidden="true">
    {['top-right', 'top-left', 'bottom-right', 'bottom-left'].map(corner =>
      <svg key={corner} className={`card-corner ${corner}`} viewBox="0 0 30 30" fill="none">
        <path d="M1 19 7 14 7 7 14 7 19 1 M2 25 11 17 11 11 17 11 25 2" stroke="currentColor" strokeWidth="1" />
        <path d="M16 13c-1.4 2.4-5 4.3-5 7a2.8 2.8 0 0 0 5 1c0 1.4-.7 2.5-2 3.5h4c-1.3-1-2-2.1-2-3.5a2.8 2.8 0 0 0 5-1c0-2.7-3.6-4.6-5-7z" fill="currentColor" />
      </svg>)}
  </div>;
}
