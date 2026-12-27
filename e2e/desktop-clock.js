// Tries the clock and the date on a real Windows desktop: dragging it, covering it, "Show desktop", and closing the calendar.
const { execFileSync } = require('child_process');
const fs = require('fs');

const { createTarget } = require('./targets');

const CLOCK = 'Koalander clock';
const DATE = 'Koalander date';
/** Where they should be seen, and where the calendar covers them. Windows need not bring the calendar back by itself. */
const EXPECTED = { desktop: true, dragged: true, covered: false, 'show-desktop': true, back: false, 'opened-again': false, 'show-desktop-button': true, 'desktop-clicked': true };

const seen = () => execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'e2e/desktop-clock.ps1', '-OnlyList'], { encoding: 'utf8', timeout: 60000 }).trim().split(' | ').filter((name) => name.startsWith('Koalander'));
const until = async (isTrue, problem) => {
  for (let i = 0; !isTrue(); i++) {
    if (i === 10) throw new Error(`${problem}: ${seen().join(', ')}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
};

/** The calendar goes and comes back while its widgets stay, until the app is really closed. */
async function tryClosing(app) {
  const question = app.page.getByRole('alertdialog');
  const isListed = (name) => seen().some((title) => title.replace(' (minimized)', '') === name);
  const close = () => app.page.getByTestId('title-bar').locator('..').getByRole('button', { name: 'Close window' }).click();
  await close();
  await question.getByRole('button', { name: 'Keep running' }).click();
  await until(() => !isListed('Koalander'), 'the calendar is still there');
  if (!isListed(CLOCK) || !isListed(DATE)) throw new Error('The widgets went along with the calendar');
  app.openAgain();
  await until(() => isListed('Koalander'), 'the calendar did not come back');
  await close();
  await question.getByRole('button', { name: 'Close completely' }).click();
  await until(() => app.hasEnded(), 'the app did not end');
  if (seen().length > 0) throw new Error('Something of the app is still there');
  console.log('PASS close the calendar and keep the widgets, open it again, and close everything');
}

async function tryClock(start, isFirst) {
  const target = await createTarget('windows');
  const app = await target.start();
  try {
    app.page.setDefaultTimeout(15000);
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
    if (isFirst) {
      await app.page.getByRole('button', { name: 'Settings' }).click();
      await app.page.getByLabel('Open clock and date').click();
      await app.page.getByRole('switch', { name: 'Clock on the desktop' }).click();
      await app.page.getByRole('tab', { name: 'Date' }).click();
      await app.page.getByRole('switch', { name: 'Date on the desktop' }).click();
    }
    // Later starts bring them back by themselves.
    for (const name of ['desktop-clock', 'desktop-date']) {
      let widget;
      for (let i = 0; !widget && i < 100; i++) {
        widget = app.context.pages().find((page) => page.url().includes(name));
        await app.page.waitForTimeout(150);
      }
      if (!widget) throw new Error(`${name} never opened`);
      await widget.getByTestId(name).waitFor({ timeout: 15000 });
    }
    await app.page.waitForTimeout(1500);
    const answer = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'e2e/desktop-clock.ps1', '-Name', start], { encoding: 'utf8', timeout: 90000 });
    if (!isFirst) await tryClosing(app);
    return JSON.parse(answer.trim().split('\n').at(-1));
  } catch (error) {
    // Whether the app hangs or the wrong window was watched.
    console.error('watched:', app.page.url(), 'windows:', seen().join(', '));
    for (const page of app.context.pages()) {
      const text = await Promise.race([page.evaluate(() => `${document.readyState}: ${document.body.innerText.slice(0, 300)}`).catch(String), new Promise((resolve) => setTimeout(resolve, 3000, 'no answer'))]);
      console.error('page', page.url(), JSON.stringify(text));
    }
    throw error;
  } finally {
    await app.stop();
  }
}

(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  // Switched on by hand, and then there by itself at the next start, where it was left.
  let left;
  for (const start of ['first', 'second']) {
    const result = await tryClock(start, start === 'first');
    console.log(`${start}: ${JSON.stringify(result, null, 2)}`);
    const problems = Object.entries(EXPECTED).filter(([step, isSeen]) => ((result[step].seen === CLOCK) !== isSeen || (result[step].dateSeen === DATE) !== isSeen) && !(step === 'back' && result.back.calendarMinimized)).map(([step]) => step);
    if (!(Math.abs(result.moved[0]) > 50)) problems.push('dragging');
    if (left && String(result.start) !== String(left)) problems.push(`places, ${result.start} instead of ${left}`);
    if (left === undefined && String(result.start) === String(result.end)) problems.push('moving');
    left = result.end;
    if (problems.length > 0) throw new Error(`The widgets are wrong at: ${problems.join(', ')}`);
    console.log(`PASS the clock and the date on the desktop, ${start} start`);
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
