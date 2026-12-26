// Renders the logo and every app icon from assets/koala.json. Run after editing it: node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const icons = require('../assets/icons.json');
const koala = require('../assets/koala.json');

const assets = path.join(__dirname, '..', 'assets');
const INK = '#1A1A1A';
const CREAM = '#F3F1ED';
const ORANGE = icons[0].back;
const [MIDDLE_X, MIDDLE_Y] = [398, 418];

const ellipse = ([x, y, rx, ry, turn], fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''} fill="${fill}"/>`;
const paths = (all) => all.map((d) => `<path d="${d}"/>`).join('\n    ');
/** `small` thickens the lines and leaves out the bark and the folds of the ears, which would turn to noise. */
const draw = ({ line = INK, fill = 'none', small = false }) => `
  <g fill="none" stroke="${line}" stroke-width="${small ? 19 : 11}" stroke-linecap="round" stroke-linejoin="round">
    ${paths(small ? koala.tree.slice(0, 1) : koala.tree)}
    ${fill === 'none' ? '' : `<path d="${koala.body}" fill="${fill}" stroke="none"/>`}
    ${paths([...koala.lines, ...(small ? [] : koala.fur)])}
  </g>
  ${koala.eyes.map((eye) => ellipse(small ? eye.map((v, i) => (i === 2 || i === 3 ? v * 1.35 : v)) : eye, line)).join('\n  ')}
  ${ellipse(koala.nose, line)}`;

const logo = (style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${koala.viewBox}">${draw(style)}\n</svg>\n`;
/** Centered on a 1000-unit square. */
const square = (style, scale, background, corner = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${background ? `<rect width="1000" height="1000" rx="${corner}" fill="${background}"/>` : ''}
  <g transform="translate(500 500) scale(${scale}) translate(${-MIDDLE_X} ${-MIDDLE_Y})">${draw(style)}</g>\n</svg>\n`;

const filled = { fill: CREAM };
const FULL = 1.6;
/** Android may cut its icons to a circle of two thirds, and shows about as much of them. */
const CUT = 1.02;

/** The other icons to choose from, as Android's own kind of vector. */
const androidOval = ([x, y, rx, ry = rx], look) => `<path ${look} android:pathData="M${x - rx},${y}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0z"/>`;
const androidIcon = ({ tree = INK }) => {
  const stroke = (color) => `android:strokeColor="${color}" android:strokeWidth="11" android:strokeLineCap="round" android:strokeLineJoin="round"`;
  const fill = (color) => `android:fillColor="${color}"`;
  const [x, y, rx, ry, turn] = koala.nose;
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="1000" android:viewportHeight="1000">
  <group android:scaleX="${CUT}" android:scaleY="${CUT}" android:translateX="${500 - MIDDLE_X * CUT}" android:translateY="${500 - MIDDLE_Y * CUT}">
    <path ${stroke(tree)} android:pathData="${koala.tree.join(' ')}"/>
    <path ${fill(CREAM)} android:pathData="${koala.body}"/>
    <path ${stroke(INK)} android:pathData="${[...koala.lines, ...koala.fur].join(' ')}"/>
    ${koala.eyes.map((eye) => androidOval(eye.slice(0, 4), fill(INK))).join('\n    ')}
    <group android:pivotX="${x}" android:pivotY="${y}" android:rotation="${turn}">${androidOval([x, y, rx, ry], fill(INK))}</group>
  </group>
</vector>
`;
};
const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n';
const ANDROID = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const writeAndroidIcons = () => {
  const res = path.join(__dirname, '..', 'modules/app-icon/android/src/main/res');
  const write = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(res, name)), { recursive: true });
    fs.writeFileSync(path.join(res, name), text);
  };
  // The first is the app's own icon, which Expo makes from the pictures below.
  for (const icon of icons.slice(1)) {
    write(`drawable/icon_${icon.id}_koala.xml`, HEAD + androidIcon(icon));
    write(`drawable/icon_${icon.id}_back.xml`, `${HEAD}<shape ${ANDROID} android:shape="rectangle"><solid android:color="${icon.back}"/></shape>\n`);
    write(`mipmap-anydpi-v26/icon_${icon.id}.xml`, `${HEAD}<adaptive-icon ${ANDROID}>
  <background android:drawable="@drawable/icon_${icon.id}_back"/>
  <foreground android:drawable="@drawable/icon_${icon.id}_koala"/>
  <monochrome android:drawable="@drawable/icon_monochrome"/>
</adaptive-icon>\n`);
    // Android 7 has no adaptive icons.
    write(`mipmap-anydpi/icon_${icon.id}.xml`, `${HEAD}<layer-list ${ANDROID}>
  <item><shape android:shape="oval"><solid android:color="${icon.back}"/><size android:width="108dp" android:height="108dp"/></shape></item>
  <item android:drawable="@drawable/icon_${icon.id}_koala"/>
</layer-list>\n`);
  }
  fs.mkdirSync(path.join(res, 'drawable-xxxhdpi'), { recursive: true });
};

const vectors = {
  'logo.svg': logo({}),
  'logo-white.svg': logo({ line: CREAM }),
  'logo-color.svg': logo(filled),
  'logo-icon.svg': square(filled, FULL, ORANGE, 220),
};
const onlyLines = square({ line: '#FFFFFF' }, CUT);
const images = [
  ['icon.png', square(filled, FULL, ORANGE), 1024],
  ['icon-foreground.png', square(filled, CUT), 1024],
  ['icon-monochrome.png', onlyLines, 1024],
  ['splash.png', square(filled, 1.9), 480],
  ['splash-dark.png', square({ line: CREAM }, 1.9), 480],
  ['favicon.png', square({ ...filled, small: true }, 1.85, ORANGE, 220), 64],
  ['desktop-icon.png', square(filled, FULL, ORANGE, 220), 1024],
  ['../modules/app-icon/android/src/main/res/drawable-xxxhdpi/icon_monochrome.png', onlyLines, 432],
  ['../public/icon-192.png', square(filled, FULL, ORANGE), 192],
  ['../public/icon-512.png', square(filled, FULL, ORANGE), 512],
];

(async () => {
  writeAndroidIcons();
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
