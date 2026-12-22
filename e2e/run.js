// Usage: node e2e/run.js <web|windows>
const { createTarget } = require('./targets');

(async () => {
  const name = process.argv[2] ?? 'web';
  const target = await createTarget(name);
  const status = (page, text) => page.getByText(text, { exact: true }).waitFor({ timeout: 20000 });
  try {
    let app = await target.start();
    console.log('address', app.page.url(), await app.page.evaluate(() => navigator.userAgent));
    await status(app.page, 'saved events: 0');
    await app.page.getByTestId('add').click();
    await app.page.getByTestId('add').click();
    await status(app.page, 'saved events: 2');
    if (name === 'web') {
      const second = await app.context.newPage();
      await second.goto(target.url);
      await status(second, 'open in another tab');
      await app.page.close();
      await status(second, 'saved events: 2');
      console.log('PASS second tab waits, then takes over');
    }
    await app.stop();
    app = await target.start();
    await status(app.page, 'saved events: 2');
    await app.stop();
    console.log(`PASS ${name}: events survive a full restart`);
  } finally {
    target.dispose();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
