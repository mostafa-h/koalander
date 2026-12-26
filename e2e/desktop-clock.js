// The trial of the clock on the Windows desktop: tries every way of keeping it there and says how each behaves.
const { execFileSync } = require('child_process');
const fs = require('fs');

const { createTarget } = require('./targets');

const CLOCK = 'Koalander clock';
/** Where the clock should be seen, and where the calendar covers it. */
const EXPECTED = { desktop: true, dragged: true, covered: false, 'show-desktop': true, back: false, 'show-desktop-button': true, 'desktop-clicked': true };

async function tryLayer(layer, isFirst) {
  const target = await createTarget('windows', { env: { KOALANDER_CLOCK_LAYER: layer } });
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
    const answer = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'e2e/desktop-clock.ps1', '-Name', layer], { encoding: 'utf8', timeout: 90000 });
    return JSON.parse(answer.trim().split('\n').at(-1));
  } finally {
    await app.stop();
  }
}

(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  const problems = {};
  // The first is what the installer does; the others are only compared.
  const layers = ['owned', 'bottom', 'both'];
  for (const [i, layer] of layers.entries()) {
    try {
      const result = await tryLayer(layer, i === 0);
      console.log(`${layer}: ${JSON.stringify(result, null, 2)}`);
      problems[layer] = Object.entries(EXPECTED).filter(([step, isSeen]) => (result[step].seen === CLOCK) !== isSeen).map(([step]) => step);
      if (!(Math.abs(result.moved[0]) > 50)) problems[layer].push('dragging');
    } catch (error) {
      console.error(`${layer}:`, error);
      problems[layer] = ['did not run'];
    }
  }
  for (const layer of layers) console.log(`${problems[layer].length === 0 ? 'PASS' : 'PROBLEM'} ${layer} ${problems[layer].join(', ')}`);
  fs.writeFileSync('test-results/clock.json', JSON.stringify(problems));
  process.exit(problems.owned.length === 0 ? 0 : 1);
})();
