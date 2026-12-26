// Tries the clock on a real Windows desktop: dragging it, covering it, and "Show desktop".
const { execFileSync } = require('child_process');
const fs = require('fs');

const { createTarget } = require('./targets');

const CLOCK = 'Koalander clock';
/** Where the clock should be seen, and where the calendar covers it. Windows need not bring the calendar back by itself. */
const EXPECTED = { desktop: true, dragged: true, covered: false, 'show-desktop': true, back: false, 'opened-again': false, 'show-desktop-button': true, 'desktop-clicked': true };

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
    }
    // Later starts bring the clock back by themselves.
    let clock;
    for (let i = 0; !clock && i < 100; i++) {
      clock = app.context.pages().find((page) => page.url().includes('desktop-clock'));
      await app.page.waitForTimeout(150);
    }
    if (!clock) throw new Error('The clock never opened');
    await clock.getByTestId('desktop-clock').waitFor({ timeout: 15000 });
    await app.page.waitForTimeout(1500);
    const answer = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'e2e/desktop-clock.ps1', '-Name', start], { encoding: 'utf8', timeout: 90000 });
    return JSON.parse(answer.trim().split('\n').at(-1));
  } finally {
    await app.stop();
  }
}

(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  // Switched on by hand, and then there by itself at the next start.
  for (const start of ['first', 'second']) {
    const result = await tryClock(start, start === 'first');
    console.log(`${start}: ${JSON.stringify(result, null, 2)}`);
    const problems = Object.entries(EXPECTED).filter(([step, isSeen]) => (result[step].seen === CLOCK) !== isSeen && !(step === 'back' && result.back.calendarMinimized)).map(([step]) => step);
    if (!(Math.abs(result.moved[0]) > 50)) problems.push('dragging');
    if (problems.length > 0) throw new Error(`The clock is wrong at: ${problems.join(', ')}`);
    console.log(`PASS the clock on the desktop, ${start} start`);
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
