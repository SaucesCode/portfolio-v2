// Renders the J mark at the sizes browsers and phones use, in the site's ink and three project
// palettes, plus one sheet that shows them side by side with the 16 px icon in a mock browser tab.
// With --write-app-icons it instead writes the site's own icons, in the site's ink, into src/app.
// Usage: node scripts/icon-previews.mjs <output-dir>
//        node scripts/icon-previews.mjs --write-app-icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { iconSvg } from '../src/lib/icon.ts';

const siteInk = { bg: '#141619', ink: '#e3e4df' };

if (process.argv[2] === '--write-app-icons') {
  const app = fileURLToPath(new URL('../src/app/', import.meta.url));
  writeFileSync(join(app, 'icon.svg'), `${iconSvg(siteInk.bg, siteInk.ink)}\n`);
  // iOS rounds the corners itself and shows transparency as black, so the touch icon is full-bleed.
  await sharp(Buffer.from(iconSvg(siteInk.bg, siteInk.ink)), { density: (72 * 180) / 32 })
    .resize(180, 180)
    .flatten({ background: siteInk.bg })
    .png()
    .toFile(join(app, 'apple-icon.png'));
  console.log('wrote src/app/icon.svg and src/app/apple-icon.png');
  process.exit(0);
}

const out = process.argv[2];
if (!out) throw new Error('Usage: node scripts/icon-previews.mjs <output-dir> | --write-app-icons');
mkdirSync(out, { recursive: true });

const palettes = [
  { name: 'site-ink', ...siteInk },
  { name: 'rowszein', bg: '#f3d9de', ink: '#3a1420' },
  { name: 'kinetix', bg: '#e4f06a', ink: '#141414' },
  { name: 'nexus', bg: '#1c1e2e', ink: '#e6e7ff' },
];
const sizes = [16, 32, 180, 512];

const render = (palette, size) =>
  sharp(Buffer.from(iconSvg(palette.bg, palette.ink)), { density: (72 * size) / 32 })
    .resize(size, size)
    .png()
    .toBuffer();

const rowHeight = 300;
const columns = [40, 120, 300, 380, 600];
const width = 900;
const tabsHeight = 140;
const layers = [];

for (const [i, palette] of palettes.entries()) {
  const top = tabsHeight + i * rowHeight;
  const icons = Object.fromEntries(await Promise.all(sizes.map(async (size) => [size, await render(palette, size)])));
  for (const size of sizes) await sharp(icons[size]).toFile(join(out, `${palette.name}-${size}.png`));
  const magnified = await sharp(icons[16]).resize(128, 128, { kernel: 'nearest' }).png().toBuffer();
  const large = await sharp(icons[512]).resize(256, 256).png().toBuffer();
  layers.push(
    { input: icons[16], left: columns[0], top: top + 120 },
    { input: magnified, left: columns[1] - 30, top: top + 64 },
    { input: icons[32], left: columns[2] - 60, top: top + 112 },
    { input: await sharp(icons[180]).png().toBuffer(), left: columns[3] - 90, top: top + 38 },
    { input: large, left: columns[4] - 20, top: top + 0 },
  );
}

// Two tab strips, light and dark, each with the 16 px icon at its real size beside the page title.
const tab = async (left, top, palette, strip, text) => {
  layers.push({ input: await render(palette, 16), left: left + 14, top: top + 14 });
  return `<rect x="${left}" y="${top}" width="300" height="44" rx="8" fill="${strip}"/><text x="${left + 40}" y="${top + 27}" font-family="Segoe UI, sans-serif" font-size="13" fill="${text}">James Patrick De Mesa, full-stack…</text>`;
};
const tabs = [
  await tab(40, 30, palettes[0], '#f1f3f4', '#202124'),
  await tab(360, 30, palettes[1], '#f1f3f4', '#202124'),
  await tab(40, 82, palettes[2], '#35363a', '#e8eaed'),
  await tab(360, 82, palettes[3], '#35363a', '#e8eaed'),
].join('');

const labels = palettes
  .map((p, i) => `<text x="40" y="${tabsHeight + i * rowHeight + 24}" font-family="Consolas, monospace" font-size="13" fill="#444">${p.name} · 16 · 16 at 8x · 32 · 180 · 512</text>`)
  .join('');
const height = tabsHeight + palettes.length * rowHeight;
const backdrop = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fafaf7"/>${tabs}${labels}</svg>`,
);

await sharp(backdrop).composite(layers).png().toFile(join(out, 'sheet.png'));
console.log(`wrote ${join(out, 'sheet.png')}`);
