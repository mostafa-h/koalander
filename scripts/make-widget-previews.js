// Draws the pictures Android shows in its widget list, from the built web app: node scripts/make-widget-previews.js
const path = require('path');
const { createTarget } = require('../e2e/targets');

const out = path.join(__dirname, '../modules/home-widgets/android/src/main/res/drawable-nodpi');
(async () => {
  const target = await createTarget('web', { context: { deviceScaleFactor: 1.5, viewport: { width: 390, height: 1400 }, locale: 'en-GB' } });
  const app = await target.start();
  await app.page.clock.setFixedTime(new Date(2027, 2, 3, 8, 49));
  await app.page.goto(`${target.url}/clock`);
  const clock = app.page.getByRole('img', { name: '08:49' });
  await clock.waitFor();
  await app.page.waitForTimeout(500);
  await clock.locator('..').screenshot({ path: path.join(out, 'preview_clock.png'), omitBackground: true });
  await app.page.getByRole('tab', { name: 'Date' }).click();
  await app.page.waitForTimeout(300);
  await app.page.getByRole('slider').locator('../..').screenshot({ path: path.join(out, 'preview_day.png') });
  await app.stop();
  target.dispose();
})();
