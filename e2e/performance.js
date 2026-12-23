// Fills the calendar with 5,000 events, then times everyday actions.
const { Buffer } = require('buffer');

const { createTarget } = require('./targets');

const later = new Date(new Date().getFullYear(), new Date().getMonth() + 4, 15);
const DAY = `day-${later.getFullYear()}-${String(later.getMonth() + 1).padStart(2, '0')}-15`;
const LIMIT_MS = 1000;
const COUNT = 5000;

(async () => {
  const target = await createTarget('web', { port: 8791 });
  const start = Date.now() - 365 * 864e5;
  const events = Array.from({ length: COUNT }, (_, i) => {
    const startAt = Math.round(start + (i * 730 * 864e5) / COUNT);
    return { id: `p${i}`, title: `Event ${i}`, description: 'Some words to search through', categoryId: 'starter-work', timeZone: 'UTC', createdAt: 1, updatedAt: 1, isAllDay: false, startAt, endAt: startAt + 36e5 };
  });
  const backup = { format: 'koalander-backup', version: 1, exportedAt: '', categories: [], events };
  let slow = 0;
  const watchdog = setTimeout(() => { console.error('Timed out'); process.exit(1); }, 60000);
  try {
    let { page, stop } = await target.start();
    const time = async (label, act, done, limit = LIMIT_MS) => {
      const began = Date.now();
      await act();
      await done();
      const ms = Date.now() - began;
      if (ms > limit) slow++;
      console.log(`${ms > limit ? 'SLOW' : 'ok  '} ${label}: ${ms} ms`);
    };
    const today = () => page.getByRole('heading', { name: /^Today,/ }).waitFor();
    await today();
    await page.getByRole('button', { name: 'Settings' }).click();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Import' }).click()]);
    await time(`import ${COUNT} events`, () => chooser.setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) }), () => page.getByText(`Added ${COUNT} items`).waitFor(), 15000);
    await stop();
    await time('launch', async () => { ({ page, stop } = await target.start()); }, () => page.getByRole('button', { name: /^Event \d+/ }).first().waitFor(), 5000);
    await time('move four months', async () => { for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next month' }).click(); }, () => page.getByTestId(DAY).and(page.getByLabel(/\d events$/)).waitFor());
    await time('choose a day', () => page.getByTestId(DAY).click(), () => page.getByRole('button', { name: /^Event \d+/ }).first().waitFor());
    await page.getByRole('button', { name: 'Search events' }).click();
    await time('search', () => page.getByRole('textbox', { name: 'Search events' }).fill('words 4321'), () => page.getByRole('dialog').getByRole('button', { name: /^Event 4321/ }).waitFor());
    await stop();
    clearTimeout(watchdog);
  } finally {
    target.dispose();
  }
  process.exit(slow ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
