import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const names = ['mod','art','active-mod','discord','luck','personality','viewer','rival','champion','signature'];
const size = 360, label = 34, columns = 4;
const layers = [];
for (const [i, name] of names.entries()) {
  const left = (i % columns) * size, top = Math.floor(i / columns) * (size + label);
  const art = await sharp(path.join('public/art/awards', name + '.png')).resize(size, size).toBuffer();
  const caption = Buffer.from('<svg width="' + size + '" height="' + label + '"><text x="180" y="22" text-anchor="middle" fill="#c6c6cc" font-family="Arial" font-size="15">' + name + '</text></svg>');
  layers.push({ input: art, left, top }, { input: caption, left, top: top + size });
}
await mkdir('outputs', { recursive: true });
await sharp({ create: { width: size * columns, height: (size + label) * Math.ceil(names.length / columns), channels: 4, background: '#151518' } })
  .composite(layers).png().toFile('outputs/eakq-awards-preview.png');
