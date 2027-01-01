export function WaveBackground() {
  return <div className="wave-background" aria-hidden="true">
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wave-stroke" x1="0" x2="1" y1="0" y2=".5">
          <stop stopColor="var(--silver-mid)" stopOpacity=".08" />
          <stop offset=".42" stopColor="var(--silver-bright)" stopOpacity=".55" />
          <stop offset=".76" stopColor="var(--silver-dark)" stopOpacity=".32" />
          <stop offset="1" stopColor="var(--silver-mid)" stopOpacity=".06" />
        </linearGradient>
      </defs>
      <g className="wave-group wave-group-one" fill="none" stroke="url(#wave-stroke)" strokeWidth="1">
        {Array.from({ length: 15 }, (_, i) => <path key={i} transform={`translate(0 ${i * 13 - 95})`}
          d="M-280 260 C 10 80 205 480 490 320 S 880 100 1090 255 S 1390 445 1710 200" />)}
      </g>
      <g className="wave-group wave-group-two" fill="none" stroke="url(#wave-stroke)" strokeWidth="1">
        {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`translate(0 ${i * 15 - 75})`}
          d="M-260 720 C 40 930 245 510 510 665 S 850 900 1090 675 S 1430 480 1710 650" />)}
      </g>
    </svg>
  </div>;
}
