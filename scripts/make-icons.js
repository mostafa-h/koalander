// Renders every app icon from one drawing. Run after editing it: node scripts/make-icons.js
const path = require('path');
const { chromium } = require('playwright');

const koala = (head, detail, nose = detail) => `
  <circle cx="27" cy="38" r="15" fill="${head}"/><circle cx="73" cy="38" r="15" fill="${head}"/>
  <circle cx="27" cy="38" r="7.5" fill="${detail}" opacity=".45"/><circle cx="73" cy="38" r="7.5" fill="${detail}" opacity=".45"/>
  <rect x="25" y="28" width="50" height="50" rx="23" fill="${head}"/>
  <circle cx="39.5" cy="50" r="3" fill="${detail}"/><circle cx="60.5" cy="50" r="3" fill="${detail}"/>
  <rect x="44.5" y="49" width="11" height="16" rx="5.5" fill="${nose}"/>`;
const svg = (body, scale = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(50 50) scale(${scale}) translate(-50 -51)">${body}</g></svg>`;
const onInk = svg(koala('#EAE7E1', '#1A1A1A', '#F4653B'), 0.86).replace('<g', '<rect width="100" height="100" fill="#1A1A1A"/><g');
const rounded = onInk.replace('height="100" fill', 'height="100" rx="22" fill');

const targets = [
  ['icon.png', onInk, 1024],
  ['icon-foreground.png', svg(koala('#EAE7E1', '#1A1A1A', '#F4653B'), 0.6), 1024],
  ['splash.png', svg(koala('#8C867B', '#1A1A1A', '#F4653B'), 1), 480],
  ['favicon.png', rounded, 64],
  ['desktop-icon.png', rounded, 1024],
  ['../public/icon-192.png', onInk, 192],
  ['../public/icon-512.png', onInk, 512],
];

(async () => {
  const browser = await chromium.launch();
  for (const [name, markup, size] of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${markup}`);
    await page.screenshot({ path: path.join(__dirname, '..', 'assets', name), omitBackground: true });
    await page.close();
  }
  await browser.close();
})();
