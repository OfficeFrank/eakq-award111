import { mkdir, writeFile } from 'node:fs/promises';

const out = new URL('../public/art/', import.meta.url);
await mkdir(out, { recursive: true });

const metal = `
  <linearGradient id="chrome" x1="0" y1="0" x2="0.86" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#525252"/><stop offset=".075" stop-color="#fff"/>
    <stop offset=".15" stop-color="#c8c8c8"/><stop offset=".23" stop-color="#454545"/>
    <stop offset=".32" stop-color="#161616"/><stop offset=".41" stop-color="#f9f9f9"/>
    <stop offset=".49" stop-color="#a1a1a1"/><stop offset=".56" stop-color="#373737"/>
    <stop offset=".63" stop-color="#eee"/><stop offset=".71" stop-color="#fff"/>
    <stop offset=".81" stop-color="#676767"/><stop offset=".91" stop-color="#202020"/>
    <stop offset="1" stop-color="#bdbdbd"/>
  </linearGradient>
  <linearGradient id="edge" x1="0" y1="0" x2="1" y2=".35">
    <stop stop-color="#151515"/><stop offset=".16" stop-color="#808080"/>
    <stop offset=".25" stop-color="#fff"/><stop offset=".31" stop-color="#555"/>
    <stop offset=".64" stop-color="#161616"/><stop offset=".83" stop-color="#aaa"/>
    <stop offset="1" stop-color="#333"/>
  </linearGradient>
  <linearGradient id="face" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#343434"/><stop offset=".24" stop-color="#181818"/>
    <stop offset=".47" stop-color="#080808"/><stop offset=".7" stop-color="#191919"/>
    <stop offset="1" stop-color="#030303"/>
  </linearGradient>
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="0">
    <stop stop-color="#101010"/><stop offset=".12" stop-color="#555"/>
    <stop offset=".23" stop-color="#d3d3d3"/><stop offset=".29" stop-color="#555"/>
    <stop offset=".45" stop-color="#151515"/><stop offset=".62" stop-color="#343434"/>
    <stop offset=".78" stop-color="#8a8a8a"/><stop offset=".85" stop-color="#303030"/>
    <stop offset="1" stop-color="#101010"/>
  </linearGradient>
  <linearGradient id="line" x1="0" y1="0" x2="1" y2=".3">
    <stop stop-color="#323232"/><stop offset=".27" stop-color="#fff"/>
    <stop offset=".62" stop-color="#a3a3a3"/><stop offset="1" stop-color="#333"/>
  </linearGradient>
`;

const crown = 'M8 22 L19 31 L32 10 L45 31 L56 22 L51 47 L13 47 Z M15 52 H49';
const symbols = [
  'M32 5 L54 14 L51 38 Q47 51 32 59 Q17 51 13 38 L10 14 Z M22 31 L29 38 L43 22',
  'M32 8 C17 8 7 20 8 34 C9 48 21 55 34 54 C40 53 42 49 39 45 C36 41 40 37 46 38 C54 39 58 32 54 23 C51 14 42 8 32 8 Z M20 24 a3 3 0 1 0 0 .1 M29 17 a3 3 0 1 0 0 .1 M41 19 a3 3 0 1 0 0 .1 M17 35 a3 3 0 1 0 0 .1 M39 44 L57 26 L60 29 L43 47',
  'M32 12 a8 8 0 1 0 0 .1 M16 19 a6 6 0 1 0 0 .1 M48 19 a6 6 0 1 0 0 .1 M18 47 V41 Q18 29 32 29 Q46 29 46 41 V47 Z M7 41 V35 Q7 27 17 27 M57 41 V35 Q57 27 47 27',
  'M11 13 H53 Q57 13 57 18 V40 Q57 45 52 45 H33 L21 54 V45 H12 Q7 45 7 40 V18 Q7 13 11 13 Z M20 27 H44 M20 34 H37',
  'M32 5 L40 22 L58 25 L45 38 L48 57 L32 48 L16 57 L19 38 L6 25 L24 22 Z M35 10 L28 27 L36 31 L28 45',
  'M16 38 Q8 33 10 23 Q13 7 32 7 Q51 7 54 23 Q56 33 48 38 L46 48 L39 48 L37 55 H27 L25 48 H18 Z M20 28 a5 5 0 1 0 0 .1 M44 28 a5 5 0 1 0 0 .1 M28 39 L32 35 L36 39 M26 48 H38',
  'M25 12 a9 9 0 1 0 0 .1 M9 52 V45 Q9 29 25 29 Q33 29 39 35 M49 26 L52 32 L59 33 L54 38 L55 45 L49 42 L43 45 L44 38 L39 33 L46 32 Z',
  'M8 19 Q20 20 32 11 Q44 20 56 19 L51 38 Q43 52 32 55 Q21 52 13 38 Z M15 28 Q23 24 28 30 Q22 37 15 28 Z M49 28 Q41 24 36 30 Q42 37 49 28 Z M27 43 Q32 46 37 43'
];

const shapes = [
  [[150,22],[242,52],[231,159],[207,207],[150,247],[93,207],[69,159],[58,52]],
  [[150,19],[225,41],[246,73],[225,171],[194,213],[150,245],[106,213],[75,171],[54,73],[75,41]],
  [[150,24],[237,49],[237,125],[217,183],[187,217],[150,245],[113,217],[83,183],[63,125],[63,49]],
  [[150,20],[213,40],[246,64],[234,159],[204,207],[150,244],[96,207],[66,159],[54,64],[87,40]],
  [[150,26],[240,48],[229,94],[237,121],[211,190],[150,245],[89,190],[63,121],[71,94],[60,48]],
  [[150,18],[230,45],[242,101],[225,171],[194,215],[150,246],[106,215],[75,171],[58,101],[70,45]],
  [[150,20],[238,52],[233,147],[210,193],[176,222],[150,245],[124,222],[90,193],[67,147],[62,52]],
  [[150,20],[218,43],[243,66],[229,160],[199,207],[150,246],[101,207],[71,160],[57,66],[82,43]]
];
const names = ['mod','art','active-mod','discord','luck','personality','viewer','rival'];
const polygon = (points, scale = 1, dx = 0, dy = 0) =>
  points.map(([x,y]) => `${(150 + (x-150)*scale + dx).toFixed(1)},${(128 + (y-128)*scale + dy).toFixed(1)}`).join(' ');

for (let i = 0; i < shapes.length; i++) {
  const s = shapes[i];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" fill="none">
  <defs>${metal}
    <radialGradient id="halo"><stop stop-color="#888" stop-opacity=".28"/><stop offset="1" stop-color="#333" stop-opacity="0"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  <ellipse cx="150" cy="143" rx="139" ry="135" fill="url(#halo)"/>
  <ellipse cx="150" cy="277" rx="81" ry="9" fill="#000" opacity=".8" filter="url(#blur)"/>
  <path d="M87 259 Q150 246 213 259 V270 Q150 288 87 270 Z" fill="url(#base)" stroke="#505050"/>
  <ellipse cx="150" cy="259" rx="63" ry="10" fill="url(#edge)" stroke="url(#line)"/>
  <ellipse cx="150" cy="258" rx="49" ry="6" fill="#141414" stroke="#777"/>
  <polygon points="${polygon(s,1,7,7)}" fill="url(#edge)" stroke="#4b4b4b" stroke-width="2"/>
  <polygon points="${polygon(s)}" fill="url(#chrome)" stroke="#c5c5c5" stroke-width="1.2"/>
  <polygon points="${polygon(s,.94)}" fill="url(#edge)" stroke="#222" stroke-width="1.5"/>
  <polygon points="${polygon(s,.87)}" fill="url(#chrome)"/>
  <polygon points="${polygon(s,.82)}" fill="url(#face)" stroke="#0b0b0b" stroke-width="1.5"/>
  <path d="M150 42 L150 213 L80 155 L78 67 Z" fill="#fff" opacity=".035"/>
  <polygon points="${polygon(s,.74)}" fill="none" stroke="#a3a3a3" stroke-opacity=".34" stroke-width=".8"/>
  <g transform="translate(119 81) scale(.97)" stroke-linecap="round" stroke-linejoin="round">
    <path d="${symbols[i]}" stroke="#000" stroke-width="6" transform="translate(1.5 2)"/>
    <path d="${symbols[i]}" stroke="url(#chrome)" stroke-width="3.2"/>
  </g>
  <path d="M132 163 H168" stroke="url(#line)" stroke-width="1"/>
  <text x="150" y="184" text-anchor="middle" fill="url(#chrome)" font-family="Arial,sans-serif" font-size="20" font-style="italic" font-weight="900" letter-spacing="-1.4">eakq</text>
  <path d="M137 195 H163" stroke="#888" stroke-opacity=".5"/>
  </svg>`;
  await writeFile(new URL(`${names[i]}.svg`, out), svg);
}

const shield = 'M380 28 L559 88 L546 273 Q539 332 501 371 L380 437 L259 371 Q221 332 214 273 L201 88 Z';
const inner = 'M380 60 L531 111 L520 269 Q513 316 484 345 L380 403 L276 345 Q247 316 240 269 L229 111 Z';
const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" fill="none">
<defs>${metal}
  <radialGradient id="stage"><stop stop-color="#8c8c8c" stop-opacity=".25"/><stop offset=".42" stop-color="#666" stop-opacity=".13"/><stop offset="1" stop-color="#111" stop-opacity="0"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="shadow"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<ellipse cx="380" cy="235" rx="350" ry="245" fill="url(#stage)"/>
<g filter="url(#soft)" opacity=".6">
  <path d="M110 -10 L218 -10 L330 405 L224 405 Z" fill="url(#beam)"/>
  <path d="M527 -10 L602 -10 L544 406 L438 406 Z" fill="url(#beam)"/>
</g>
<g stroke="#a9a9a9" stroke-opacity=".12">
  <ellipse cx="380" cy="245" rx="258" ry="191"/>
  <ellipse cx="380" cy="245" rx="271" ry="201" stroke-opacity=".06"/>
</g>
<ellipse cx="380" cy="493" rx="220" ry="15" fill="#000" opacity=".8" filter="url(#shadow)"/>
<g fill="none" stroke="#aaa">
  <ellipse cx="380" cy="490" rx="245" ry="24" stroke-opacity=".12"/>
  <ellipse cx="380" cy="488" rx="198" ry="17" stroke-opacity=".17"/>
</g>
<path d="M223 454 Q380 424 537 454 L537 478 Q380 513 223 478 Z" fill="url(#base)" stroke="#565656" stroke-width="1.5"/>
<path d="M223 474 Q380 505 537 474 L537 480 Q380 515 223 480 Z" fill="url(#edge)"/>
<ellipse cx="380" cy="453" rx="157" ry="24" fill="url(#chrome)" stroke="#b9b9b9" stroke-width="1.3"/>
<ellipse cx="380" cy="452" rx="148" ry="19" fill="url(#face)" stroke="#474747"/>
<path d="M263 431 Q380 411 497 431 L497 449 Q380 472 263 449 Z" fill="url(#base)" stroke="#777"/>
<ellipse cx="380" cy="431" rx="117" ry="17" fill="url(#edge)" stroke="url(#line)" stroke-width="1.4"/>
<ellipse cx="380" cy="429" rx="104" ry="13" fill="#1b1b1b" stroke="#999" stroke-opacity=".5"/>
<path d="M211 91 L391 31 L570 92 L557 278 Q550 338 510 377 L391 443 L270 377 Q232 338 225 278 Z" fill="url(#edge)" stroke="#5c5c5c" stroke-width="2"/>
<path d="${shield}" fill="url(#chrome)" stroke="#d0d0d0" stroke-width="1.6"/>
<path d="M201 88 L380 28 L380 42 L214 99 Z" fill="#eee"/>
<path d="M380 28 L559 88 L546 99 L380 42 Z" fill="url(#edge)"/>
<path d="M201 88 L214 99 L227 272 Q235 330 270 361 L259 371 Q221 332 214 273 Z" fill="url(#line)"/>
<path d="M559 88 L546 99 L533 272 Q525 330 490 361 L501 371 Q539 332 546 273 Z" fill="url(#edge)"/>
<path d="M259 371 L271 360 L380 422 L490 360 L501 371 L380 437 Z" fill="url(#chrome)"/>
<path d="${inner}" fill="#090909" stroke="#343434" stroke-width="6"/>
<path d="M380 48 L543 102 L531 271 Q525 322 492 354 L380 416 L268 354 Q235 322 229 271 L217 102 Z" fill="none" stroke="url(#line)" stroke-width="3"/>
<path d="${inner}" fill="url(#face)" stroke="#666" stroke-width="1.4"/>
<path d="M380 60 L380 403 L276 345 L240 269 L229 111 Z" fill="#fff" opacity=".035"/>
<path d="M380 60 L531 111 L520 269 L380 403 Z" fill="#000" opacity=".19"/>
<path d="M380 73 L517 119 L507 266 Q503 305 475 333 L380 388 L285 333 Q257 305 253 266 L243 119 Z" stroke="url(#line)" stroke-opacity=".46" stroke-width="1.2"/>
<path d="M259 136 L272 265 Q278 300 299 320 M501 136 L488 265 Q482 300 461 320" stroke="#a9a9a9" stroke-opacity=".25" stroke-width="1.3"/>
<g transform="translate(329 109) scale(1.6)" stroke-linejoin="round" stroke-linecap="round">
  <path d="${crown}" stroke="#030303" stroke-width="4" transform="translate(1 2)"/>
  <path d="${crown}" fill="url(#chrome)" stroke="url(#line)" stroke-width="1.6"/>
</g>
<path d="M304 233 H456" stroke="url(#line)" stroke-opacity=".55"/>
<text x="380" y="299" text-anchor="middle" fill="#000" opacity=".8" transform="translate(1 3)" font-family="Arial,sans-serif" font-size="72" font-style="italic" font-weight="900" letter-spacing="-6">eakq</text>
<text x="380" y="299" text-anchor="middle" fill="url(#chrome)" font-family="Arial,sans-serif" font-size="72" font-style="italic" font-weight="900" letter-spacing="-6">eakq</text>
<path d="M345 321 H415" stroke="url(#line)" stroke-opacity=".6"/>
<g fill="#fff" opacity=".6">
  <circle cx="157" cy="156" r="1.2"/><circle cx="609" cy="112" r="1"/>
  <circle cx="111" cy="260" r="1.4"/><circle cx="644" cy="241" r="1.3"/>
  <circle cx="176" cy="342" r=".8"/><circle cx="589" cy="321" r="1"/>
  <circle cx="91" cy="193" r=".8"/><circle cx="670" cy="178" r=".8"/>
</g>
</svg>`;
await writeFile(new URL('hero-trophy.svg', out), hero);
