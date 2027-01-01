export function YearMark() {
  return <span className="hero-year" dir="ltr">
    <span className="visually-hidden">2026</span>
    <svg viewBox="0 0 394 70" aria-hidden="true" focusable="false">
      <defs>
        <g id="year-glyphs" transform="translate(16 5) skewX(-14)" fillRule="evenodd" clipRule="evenodd">
          <path d="M9 2H78L88 11V24L77 34 28 43 27 47H83V59H0V39L12 29 63 19 65 14H7Z" />
          <path transform="translate(94)" d="M12 2H78L87 11V48L76 59H8L0 51V14ZM24 15 20 46H62L66 15Z" />
          <path transform="translate(188)" d="M9 2H78L88 11V24L77 34 28 43 27 47H83V59H0V39L12 29 63 19 65 14H7Z" />
          <path transform="translate(282)" d="M15 2H81V14H31L27 25H71L81 34V48L70 59H8L0 51V19ZM25 37 23 47H58L60 37Z" />
        </g>
        <linearGradient id="year-silver" x1="0" y1="0" x2=".15" y2="1">
          <stop stopColor="#858995" /><stop offset=".23" stopColor="#f1f2f5" />
          <stop offset=".48" stopColor="#aeb1bb" /><stop offset=".59" stopColor="#858995" />
          <stop offset=".83" stopColor="#e0e2e8" /><stop offset="1" stopColor="#aeb1bb" />
        </linearGradient>
        <linearGradient id="year-glint">
          <stop stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".72" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="year-clip"><use href="#year-glyphs" /></clipPath>
      </defs>
      <use href="#year-glyphs" fill="url(#year-silver)" />
      <g clipPath="url(#year-clip)"><path className="year-glint" d="M-100 0H-30L-65 70H-135Z" fill="url(#year-glint)" /></g>
    </svg>
  </span>;
}
