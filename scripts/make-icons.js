// Renders the logo and every app icon from assets/koala.json. Run after editing it: node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const icons = require('../assets/icons.json');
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

/** The other icons to choose from, as Android's own kind of vector. */
const androidOval = ([x, y, rx, ry = rx], look) => `<path ${look} android:pathData="M${x - rx},${y}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0z"/>`;
const androidIcon = ({ ring, nose, now }) => {
  const scale = 560 / 616;
  const stroke = (color, width = 11) => `android:strokeColor="${color}" android:strokeWidth="${width}" android:strokeLineCap="round" android:strokeLineJoin="round"`;
  const fill = (color) => `android:fillColor="${color}"`;
  const [x, y, rx, ry, turn] = koala.nose;
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="1000" android:viewportHeight="1000">
  <group android:scaleX="${scale}" android:scaleY="${scale}" android:translateX="${500 - 540 * scale}" android:translateY="${500 - 374 * scale}">
    ${androidOval(koala.ring, stroke(ring, 14))}
    ${androidOval(koala.now, `${fill(now)} ${stroke(INK)}`)}
    <path ${fill(CREAM)} ${stroke(INK)} android:pathData="${koala.ear}"/>
    <path ${fill(CREAM)} android:pathData="${koala.body}"/>
    <path ${stroke(INK)} android:pathData="${[...koala.lines, ...koala.fur].join(' ')}"/>
    ${koala.eyes.map((eye) => androidOval(eye.slice(0, 4), fill(INK))).join('\n    ')}
    <group android:pivotX="${x}" android:pivotY="${y}" android:rotation="${turn}">${androidOval([x, y, rx, ry], fill(nose))}</group>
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
  ['../modules/app-icon/android/src/main/res/drawable-xxxhdpi/icon_monochrome.png', square({ line: '#FFFFFF', now: '#FFFFFF' }, 560), 432],
  ['../public/icon-192.png', square(onMoss, 780, MOSS), 192],
  ['../public/icon-512.png', square(onMoss, 780, MOSS), 512],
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
