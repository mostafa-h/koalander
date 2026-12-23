// Renders the logo and every app icon from assets/koala.json. Run after editing it: node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const koala = require('../assets/koala.json');

const assets = path.join(__dirname, '..', 'assets');
const INK = '#1A1A1A';
const CREAM = '#F3F1ED';
const ORANGE = '#F4653B';
const MOSS = '#53634A';
const SAGE = '#A9BC9A';

const ellipse = ([x, y, rx, ry, turn], fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''} fill="${fill}"/>`;
const circle = ([x, y, r], look) => `<circle cx="${x}" cy="${y}" r="${r}" ${look}/>`;
/** `small` thickens the lines and leaves out the folds of the ears, which would turn to noise. */
const draw = ({ line, fill = 'none', nose = line, ring = line, now = ORANGE, small = false }) => {
  // Without a fill, what is behind the koala must be cut away instead of covered. With one, cutting would leave a seam.
  const cut = fill === 'none';
  const hide = (id, shapes) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/>${shapes.map((d) => `<path d="${d}" fill="#000" stroke="none"/>`).join('')}</mask>`;
  return `
  <g fill="none" stroke="${line}" stroke-width="${small ? 17 : 11}" stroke-linecap="round" stroke-linejoin="round">
    ${cut ? hide('behind', [koala.ear, koala.body]) + hide('head', [koala.body]) : ''}
    <g${cut ? ' mask="url(#behind)"' : ''}>${circle(koala.ring, `stroke="${ring}" stroke-width="${small ? 22 : 14}"`)}</g>
    ${circle(small ? [...koala.now.slice(0, 2), koala.now[2] * 1.3] : koala.now, `fill="${now}"${now === line ? '' : ` stroke="${ring === line ? 'none' : line}"`}`)}
    <path d="${koala.ear}" fill="${fill}"${cut ? ' mask="url(#head)"' : ''}/>
    <path d="${koala.body}" fill="${fill}" stroke="none"/>
    ${[...koala.lines, ...(small ? [] : koala.fur)].map((d) => `<path d="${d}"/>`).join('\n    ')}
  </g>
  ${koala.eyes.map((eye) => ellipse(small ? eye.map((v, i) => (i === 2 || i === 3 ? v * 1.35 : v)) : eye, line)).join('\n  ')}
  ${ellipse(koala.nose, nose)}`;
};

const logo = (style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${koala.viewBox}">${draw(style)}\n</svg>\n`;
/** Centered on a 1000-unit square; `size` is the drawing's height. */
const square = (style, size, background, corner = 0) => {
  const scale = size / 616;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${background ? `<rect width="1000" height="1000" rx="${corner}" fill="${background}"/>` : ''}
  <g transform="translate(500 500) scale(${scale}) translate(-540 -374)">${draw(style)}</g>\n</svg>\n`;
};

const onMoss = { line: INK, fill: CREAM, nose: ORANGE, ring: SAGE };
const vectors = {
  'logo.svg': logo({ line: INK }),
  'logo-white.svg': logo({ line: CREAM }),
  'logo-color.svg': logo({ line: INK, fill: CREAM, nose: ORANGE, ring: SAGE }),
  'logo-icon.svg': square(onMoss, 780, MOSS, 220),
};
const images = [
  ['icon.png', square(onMoss, 780, MOSS), 1024],
  ['icon-foreground.png', square(onMoss, 560), 1024],
  ['icon-monochrome.png', square({ line: '#FFFFFF', now: '#FFFFFF' }, 560), 1024],
  ['splash.png', square({ line: INK, fill: CREAM, nose: ORANGE }, 900), 480],
  ['splash-dark.png', square({ line: CREAM, nose: ORANGE }, 900), 480],
  ['favicon.png', square({ ...onMoss, small: true }, 860, MOSS, 220), 64],
  ['desktop-icon.png', square(onMoss, 780, MOSS, 220), 1024],
  ['../public/icon-192.png', square(onMoss, 780, MOSS), 192],
  ['../public/icon-512.png', square(onMoss, 780, MOSS), 512],
];

(async () => {
  for (const [name, markup] of Object.entries(vectors)) fs.writeFileSync(path.join(assets, name), markup);
  const browser = await chromium.launch();
  for (const [name, markup, size] of images) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${markup}`);
    await page.screenshot({ path: path.join(assets, name), omitBackground: true });
    await page.close();
  }
  await browser.close();
})();
