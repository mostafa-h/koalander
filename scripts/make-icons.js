// Renders the logo and every app icon from assets/koala.json. Run after editing it: node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const koala = require('../assets/koala.json');

const assets = path.join(__dirname, '..', 'assets');
const INK = '#1A1A1A';
const CREAM = '#F3F1ED';
const ORANGE = '#F4653B';

const ellipse = ([x, y, rx, ry, turn], fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''} fill="${fill}"/>`;
/** `small` thickens the lines and leaves out the bark, which would turn to noise. */
const draw = ({ line, fill = 'none', nose = line, small = false }) => `
  <g fill="none" stroke="${line}" stroke-width="${small ? 17 : 11}" stroke-linecap="round" stroke-linejoin="round">
    ${[...koala.trunk, ...(small ? [] : koala.bark)].map((d) => `<path d="${d}"/>`).join('\n    ')}
    <path d="${koala.body}" fill="${fill}" stroke="none"/>
    ${[...koala.lines, ...(small ? [] : koala.fur)].map((d) => `<path d="${d}"/>`).join('\n    ')}
  </g>
  ${koala.eyes.map((eye) => ellipse(small ? eye.map((v, i) => (i === 2 || i === 3 ? v * 1.35 : v)) : eye, line)).join('\n  ')}
  ${ellipse(koala.nose, nose)}`;

const logo = (style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${koala.viewBox}">${draw(style)}\n</svg>\n`;
/** Centered on a 1000-unit square; `size` is the drawing's height. */
const square = (style, size, background, corner = 0) => {
  const scale = size / 450;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${background ? `<rect width="1000" height="1000" rx="${corner}" fill="${background}"/>` : ''}
  <g transform="translate(500 500) scale(${scale}) translate(-398 -418)">${draw(style)}</g>\n</svg>\n`;
};

const onOrange = { line: INK, fill: CREAM };
const vectors = {
  'logo.svg': logo({ line: INK }),
  'logo-white.svg': logo({ line: CREAM }),
  'logo-color.svg': logo({ line: INK, fill: CREAM, nose: ORANGE }),
  'logo-icon.svg': square(onOrange, 720, ORANGE, 220),
};
const images = [
  ['icon.png', square(onOrange, 720, ORANGE), 1024],
  ['icon-foreground.png', square(onOrange, 520), 1024],
  ['icon-monochrome.png', square({ line: '#FFFFFF' }, 520), 1024],
  ['splash.png', square({ line: INK, fill: CREAM }, 900), 480],
  ['splash-dark.png', square({ line: CREAM }, 900), 480],
  ['favicon.png', square({ ...onOrange, small: true }, 800, ORANGE, 220), 64],
  ['desktop-icon.png', square(onOrange, 720, ORANGE, 220), 1024],
  ['../public/icon-192.png', square(onOrange, 720, ORANGE), 192],
  ['../public/icon-512.png', square(onOrange, 720, ORANGE), 512],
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
