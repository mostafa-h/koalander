// Draws the pictures Android shows in its widget list, from the built web app: node scripts/make-widget-previews.js
const path = require('path');
const { createTarget } = require('../e2e/targets');

const out = path.join(__dirname, '../modules/home-widgets/android/src/main/res/drawable-nodpi');
// Nothing lies behind the pictures, so their colors have to show on light and on dark lists.
const ORANGE = '#F4653B';
const GRAY = '#7D7D7D';

async function pick(page, first, second) {
  await page.getByLabel('Color code').nth(0).fill(first);
  await page.getByLabel('Color code').nth(1).fill(second);
  await page.waitForTimeout(300);
}

/** Only the widget: the wallpaper and all backgrounds around it are taken away. */
async function shoot(page, widget, name) {
  await widget.evaluate((node) => {
    for (let at = node; at; at = at.parentElement) {
      if (at !== node) for (const other of at.children) if (!other.contains(node) && other.tagName !== 'HEAD') other.style.visibility = 'hidden';
      at.style.background = 'transparent';
    }
  });
  await widget.screenshot({ path: path.join(out, name), omitBackground: true });
  // The hidden parts are needed again.
  await page.evaluate(() => document.querySelectorAll('[style*="visibility: hidden"]').forEach((node) => (node.style.visibility = '')));
}

(async () => {
  const target = await createTarget('web', { context: { deviceScaleFactor: 1.5, viewport: { width: 390, height: 1400 }, locale: 'en-GB' } });
  const app = await target.start();
  await app.page.clock.setFixedTime(new Date(2027, 2, 3, 8, 49));
  await app.page.goto(`${target.url}/clock`);
  const clock = app.page.getByRole('img', { name: '08:49' });
  await clock.waitFor();
  await app.page.waitForTimeout(500);
  await app.page.getByRole('radio', { name: 'Transparent' }).click();
  await pick(app.page, ORANGE, GRAY);
  await shoot(app.page, clock, 'preview_clock.png');
  await app.page.getByRole('tab', { name: 'Date' }).click();
  await app.page.getByRole('radio', { name: 'Transparent' }).click();
  await pick(app.page, GRAY, ORANGE);
  await shoot(app.page, app.page.getByRole('slider').locator('../..'), 'preview_day.png');
  await app.stop();
  target.dispose();
})();
