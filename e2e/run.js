// Drives the built app like a person would. Usage: node e2e/run.js <web|windows>
const assert = require('assert');
const { Buffer } = require('buffer');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { createTarget } = require('./targets');

const pad = (n) => String(n).padStart(2, '0');
const today = new Date();
const next = new Date(today.getFullYear(), today.getMonth() + 1, 15);
const DAY = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-15`;

(async () => {
  const name = process.argv[2] ?? 'web';
  const target = await createTarget(name);
  let app;
  let step = 'start';
  const pass = (text) => console.log(`PASS ${text}`);
  const button = (label, options) => app.page.getByRole('button', { name: label, ...options });
  const row = (label) => app.page.getByRole('button', { name: label });
  const cell = (date) => app.page.getByTestId(`day-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`);
  const closed = () => app.page.getByRole('dialog').waitFor({ state: 'detached' });
  // Other screens open on top of the settings.
  const back = async (from) => {
    await app.page.keyboard.press('Escape');
    await app.page.getByRole('dialog', { name: from, exact: true }).waitFor({ state: 'detached' });
  };
  const closeSettings = async (name = 'Settings', close = 'Close') => {
    await app.page.getByRole('dialog', { name, exact: true }).getByRole('button', { name: close }).click();
    await closed();
  };
  const openDay = async () => {
    await button('Next month').click();
    await app.page.getByTestId(`day-${DAY}`).click();
  };
  const waitUntil = async (isTrue) => {
    for (let i = 0; !(await isTrue()); i++) {
      assert.ok(i < 100, 'waited too long');
      await app.page.waitForTimeout(100);
    }
  };
  const launch = async () => {
    app = await target.start();
    app.page.setDefaultTimeout(10000);
    app.page.on('pageerror', (error) => console.log('page error:', error.message));
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
  };

  try {
    await launch();
    console.log('address', app.page.url());
    // Nothing is shown until a date is chosen, and the same date hides it again.
    assert.equal(await app.page.getByText('Nothing planned').count(), 0);
    await cell(today).click();
    await app.page.getByText('Nothing planned').waitFor();
    assert.equal(await cell(today).getAttribute('aria-selected'), 'true');
    await cell(today).click();
    await app.page.getByText('Nothing planned').waitFor({ state: 'detached' });
    assert.equal(await cell(today).getAttribute('aria-selected'), 'false');

    step = 'create';
    await openDay();
    await button('New event').click();
    await app.page.getByLabel('Title', { exact: true }).fill('Dentist');
    await app.page.getByLabel(/^Starts time/).click();
    await app.page.getByLabel('Type a time').fill('14:30');
    await app.page.getByLabel('Type a time').press('Enter');
    await app.page.getByRole('radio', { name: 'Health' }).click();
    await button('Save').click();
    await closed();
    await row(/^Dentist, (14:30 to 15:30|2:30 PM to 3:30 PM), Health/).waitFor();
    await app.page.getByTestId(`day-${DAY}`).and(app.page.getByLabel(/, 1 event$/)).waitFor();
    pass('create an event on a chosen day, with a typed time and a category');

    step = 'restart';
    await app.stop();
    await launch();
    await openDay();
    await row(/^Dentist/).waitFor();
    pass('events survive a full restart');

    step = 'edit';
    await row(/^Dentist/).click();
    await button('Edit event').click();
    await app.page.getByLabel('Title', { exact: true }).fill('Dentist check-up');
    await app.page.getByRole('switch', { name: 'All day' }).click();
    await button('Save').click();
    await closed();
    await row(/^Dentist check-up, All day/).waitFor();
    pass('edit an event and make it all-day');

    step = 'discard';
    await button('New event').click();
    await app.page.getByLabel('Title', { exact: true }).fill('Half-written');
    await app.page.keyboard.press('Escape');
    await app.page.getByText('Discard your changes?').waitFor();
    await button('Keep editing').click();
    assert.equal(await app.page.getByLabel('Title', { exact: true }).inputValue(), 'Half-written');
    await app.page.getByLabel(/^Ends date/).click();
    await button('Earlier month').click();
    await app.page.getByRole('dialog').getByRole('button', { name: /^\w+, 10 / }).click();
    await button('Save').click();
    await app.page.getByText('The end is before the start').waitFor();
    await button('Close').last().click();
    await button('Discard').click();
    await closed();
    assert.equal(await row(/^Half-written/).count(), 0);
    pass('warn before losing changes, and refuse an end before the start');

    step = 'search';
    await button('Search events').click();
    await app.page.getByRole('textbox', { name: 'Search events' }).fill('CHECK dent');
    await app.page.getByRole('dialog').getByRole('button', { name: /^Dentist check-up/ }).click();
    await app.page.getByRole('dialog', { name: 'Event' }).waitFor();
    await app.page.keyboard.press('Escape');
    await app.page.getByRole('dialog', { name: 'Event' }).waitFor({ state: 'detached' });
    await app.page.getByRole('textbox', { name: 'Search events' }).fill('zebra');
    await app.page.getByText('No matching events').waitFor();
    await app.page.keyboard.press('Escape');
    await closed();
    pass('search by any words');

    step = 'delete and undo';
    await row(/^Dentist check-up/).click();
    await button('Delete event').click();
    await closed();
    await app.page.getByText('Nothing planned').waitFor();
    await button('Undo').click();
    await row(/^Dentist check-up/).waitFor();
    pass('delete and undo');

    step = 'keyboard';
    await app.page.keyboard.press('t');
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
    await app.page.keyboard.press('ArrowRight');
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor({ state: 'detached' });
    await app.page.keyboard.press('t');
    pass('keyboard shortcuts');

    step = 'categories';
    await button('Settings').click();
    await app.page.getByLabel('Edit categories').click();
    await button('New category').click();
    await app.page.getByLabel('Name', { exact: true }).fill('Travel');
    await button('Save').click();
    await button('Edit Travel').waitFor();
    await button('Delete Health').click();
    await app.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await button('Edit Health').waitFor({ state: 'detached' });
    await back('Categories');
    pass('add and delete categories');

    step = 'export';
    const file = path.join(os.tmpdir(), `koalander-e2e-${process.pid}.json`);
    const [download] = await Promise.all([app.page.waitForEvent('download'), button('Export').click()]);
    await download.saveAs(file);
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(saved.events.map((e) => [e.title, e.categoryId]), [['Dentist check-up', null]]);
    assert.ok(saved.categories.some((c) => c.name === 'Travel'));
    await closeSettings();
    await openDay();
    await row(/^Dentist check-up/).click();
    await button('Delete event').click();
    await app.page.getByText('Nothing planned').waitFor();
    await button('Settings').click();
    step = 'import';
    const [chooser] = await Promise.all([app.page.waitForEvent('filechooser'), button('Import').click()]);
    await chooser.setFiles(file);
    await app.page.getByText('Added 1 item').waitFor();
    fs.rmSync(file);
    pass('export a backup and restore a deleted event from it');

    step = 'theme';
    await app.page.getByRole('radio', { name: 'Dark' }).click();
    // Closing within the same instant as the click would beat the write to disk.
    await app.page.waitForFunction(() => document.documentElement.style.colorScheme === 'dark');
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    await app.page.waitForFunction(() => document.documentElement.style.colorScheme === 'dark');
    await openDay();
    await row(/^Dentist check-up/).waitFor();
    pass('theme and restored event survive a restart');

    step = 'shamsi';
    const persian = new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric' });
    const inShamsi = (date) => {
      const part = Object.fromEntries(persian.formatToParts(date).map((p) => [p.type, p.value]));
      return `${part.day} ${part.month} ${part.year}`;
    };
    await button('Settings').click();
    await app.page.getByRole('radio', { name: 'Shamsi' }).click();
    await closeSettings();
    await app.page.getByRole('heading', { name: inShamsi(next) }).waitFor();
    await row(/^Dentist check-up/).click();
    await app.page.getByRole('dialog').getByText(inShamsi(next)).waitFor();
    await button('Edit event').click();
    await app.page.getByLabel(/^Starts date/).click();
    await app.page.getByRole('dialog').getByText(inShamsi(next).replace(/^\d+ /, ''), { exact: true }).waitFor();
    await app.page.keyboard.press('Escape');
    await closed();
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    await app.page.getByRole('heading', { name: inShamsi(today) }).waitFor();
    await button('Next month').click();
    await button('Previous month').click();
    await app.page.getByRole('heading', { name: inShamsi(today) }).waitFor();
    pass('show the same events in the Shamsi calendar, remembered after a restart');

    step = 'persian';
    const tehran = (options, date) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', options).format(date);
    const inPersian = (date) => `${tehran({ day: 'numeric' }, date)} ${tehran({ month: 'long' }, date)}`;
    await button('Settings').click();
    await app.page.getByRole('radio', { name: 'فارسی' }).click();
    await app.page.waitForFunction(() => document.documentElement.dir === 'rtl' && document.documentElement.lang === 'fa');
    await closeSettings('تنظیمات', 'بستن');
    await app.page.getByRole('heading', { name: `امروز، ${tehran({ weekday: 'long' }, today)} ${inPersian(today)}` }).waitFor();
    // The week runs from right to left, and so do the arrow keys.
    const dayOne = new Date(today);
    while (dayOne.getDay() !== 6) dayOne.setDate(dayOne.getDate() + 1);
    const dayTwo = new Date(dayOne.getFullYear(), dayOne.getMonth(), dayOne.getDate() + 1);
    if ((await cell(dayOne).count()) && (await cell(dayTwo).count())) {
      assert.ok((await cell(dayOne).boundingBox()).x > (await cell(dayTwo).boundingBox()).x, 'Saturday is right of Sunday');
    }
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    await app.page.keyboard.press('ArrowLeft');
    await app.page.getByRole('heading', { name: inPersian(tomorrow) }).waitFor();
    await button('رویداد جدید').click();
    await app.page.getByLabel('عنوان', { exact: true }).fill('می‌روم کتابخانه');
    await app.page.getByLabel(/^ساعت شروع/).click();
    await app.page.getByLabel('ساعت را بنویسید').fill('۱۸:۴۵');
    await app.page.getByLabel('ساعت را بنویسید').press('Enter');
    await app.page.getByRole('radio', { name: 'شخصی' }).click();
    await button('ذخیره').click();
    await closed();
    await row(/^می‌روم کتابخانه، (۱۸:۴۵ تا ۱۹:۴۵|۶:۴۵ ب\.ظ تا ۷:۴۵ ب\.ظ)، شخصی/).waitFor();
    await app.page.waitForTimeout(500);
    await app.stop();
    app = await target.start();
    app.page.setDefaultTimeout(10000);
    await app.page.getByRole('heading', { name: /^امروز،/ }).waitFor();
    await button('جستجوی رویدادها').click();
    await app.page.getByRole('textbox', { name: 'جستجوی رویدادها' }).fill('كتاب');
    await app.page.getByRole('dialog').getByRole('button', { name: /کتابخانه/ }).waitFor();
    await app.page.keyboard.press('Escape');
    await closed();
    await button('تنظیمات').click();
    await app.page.getByRole('radio', { name: 'English' }).click();
    await closeSettings();
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
    pass('use the app in Persian, right to left, remembered after a restart');

    step = 'occasions';
    await button('Settings').click();
    await app.page.getByLabel('Edit occasions').click();
    await app.page.getByRole('switch', { name: 'International occasions' }).click();
    await button('New occasion').click();
    await app.page.getByLabel('Name', { exact: true }).fill('Koala day');
    await button('Save').click();
    await app.page.getByRole('dialog').last().getByText('Koala day', { exact: true }).waitFor();
    await back('Occasions');
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    await app.page.getByLabel(/Koala day/).first().waitFor();
    const koalaDay = app.page.getByText('Koala day', { exact: true });
    assert.equal(await koalaDay.count(), 0);
    await cell(today).click();
    await koalaDay.waitFor();
    pass('add a yearly occasion, still there after a restart');

    step = 'occasions from a file and a service';
    const list = (title, occasion) => JSON.stringify({ format: 'koalander-occasions', version: 1, name: title, updateEveryHours: 1, occasions: [{ name: occasion, date: `${pad(today.getMonth() + 1)}-${pad(today.getDate())}` }] });
    let answer = list('Office', 'Team lunch');
    const service = http.createServer((_, res) => res.writeHead(answer ? 200 : 500, { 'access-control-allow-origin': '*' }).end(answer));
    await new Promise((resolve) => service.listen(0, '127.0.0.1', resolve));
    await button('Settings').click();
    await app.page.getByLabel('Edit occasions').click();
    let dialog = app.page.getByRole('dialog').last();
    await button('How to make a file').click();
    const guide = app.page.getByRole('dialog', { name: 'Occasions file' });
    const sample = JSON.parse(await guide.getByText(/^\{\s+"format"/).textContent());
    assert.equal(sample.format, 'koalander-occasions');
    await guide.getByRole('button', { name: 'Close' }).click();
    await guide.waitFor({ state: 'detached' });
    const choosing = app.page.waitForEvent('filechooser');
    await button('Import file').click();
    await (await choosing).setFiles({ name: 'days.json', mimeType: 'application/json', buffer: Buffer.from(list('Club', 'Club meeting')) });
    await dialog.getByText('Club', { exact: true }).waitFor();
    await button('Connect service').click();
    await app.page.getByLabel('Service address').fill('http://example.org');
    await button('Connect', { exact: true }).last().click();
    await dialog.getByText(/starts with https/).waitFor();
    await app.page.getByLabel('Service address').fill(`http://localhost:${service.address().port}/days`);
    await button('Connect', { exact: true }).last().click();
    await dialog.getByText('Office', { exact: true }).waitFor();
    answer = list('Office', 'Team dinner');
    await button('Update Office').click();
    await app.page.getByText('Up to date', { exact: true }).waitFor();
    answer = '';
    await button('Update Office').click();
    await dialog.getByText(/^Could not update/).waitFor();
    await back('Occasions');
    await closeSettings();
    await app.page.getByText('Club meeting', { exact: true }).waitFor();
    await app.page.getByText('Team dinner', { exact: true }).waitFor();
    assert.equal(await app.page.getByText('Team lunch', { exact: true }).count(), 0);
    service.close();
    pass('a guide to the file, occasions from a file and a service, updated, and kept when the service fails');

    step = 'how a day opens';
    const opensAs = async (place) => {
      await button('Settings').click();
      await app.page.getByRole('radiogroup', { name: 'How a day opens' }).getByRole('radio', { name: place }).click();
    };
    const koala = () => app.page.getByText('Koala day', { exact: true });
    if (await koala().count()) await app.page.keyboard.press('Escape');
    await koala().waitFor({ state: 'detached' });
    await opensAs('Layer');
    assert.equal(await app.page.getByRole('switch', { name: 'Always show the day' }).count(), 0);
    await closeSettings();
    if (name === 'web') {
      // Only a narrow window needs a layer; a wide one has room beside the calendar.
      const wide = app.page.viewportSize();
      await app.page.setViewportSize({ width: 390, height: 844 });
      await cell(today).click();
      await app.page.getByRole('dialog').getByText('Koala day', { exact: true }).waitFor();
      await app.page.keyboard.press('Escape');
      await closed();
      await cell(today).click();
      await app.page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
      await closed();
      await cell(today).click();
      await app.page.getByRole('dialog').waitFor();
      await app.page.waitForTimeout(400);
      const top = (await app.page.getByRole('dialog').boundingBox()).y + 10;
      await app.page.mouse.move(195, top);
      await app.page.mouse.down();
      for (let y = 0; y <= 160; y += 20) await app.page.mouse.move(195, top + y);
      await app.page.mouse.up();
      await closed();
      await app.page.setViewportSize(wide);
    }
    await opensAs('In place');
    await closeSettings();
    await cell(today).click();
    await koala().waitFor();
    // Another month lets go of the day.
    await button('Next month').click();
    await koala().waitFor({ state: 'detached' });
    assert.equal(await app.page.getByText('Nothing planned').count(), 0);
    await button('Today').click();
    await button('Settings').click();
    await app.page.getByRole('switch', { name: 'Always show the day' }).click();
    await closeSettings();
    await koala().waitFor();
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    dialog = app.page.getByRole('dialog').last();
    await koala().waitFor();
    await opensAs('Bubble');
    await app.page.getByRole('switch', { name: 'Always show the day' }).click();
    await closeSettings();
    await koala().waitFor({ state: 'detached' });
    if (name === 'web') {
      // The arrow that folds the month is there only while the day has something to make room for.
      const wide = app.page.viewportSize();
      await app.page.setViewportSize({ width: 390, height: 844 });
      const fold = button('Show one week');
      await cell(today).waitFor();
      assert.equal(await fold.count(), 0);
      await cell(today).click();
      await koala().waitFor();
      await fold.click();
      await cell(today).click();
      await koala().waitFor({ state: 'detached' });
      // The way back stays.
      await button('Show whole month').click();
      await fold.waitFor({ state: 'detached' });
      await app.page.setViewportSize(wide);
    }
    pass('open a day as a bubble, a layer or in place, only when chosen or always');

    step = 'shape of the days';
    /** Waits until the corners of today are this part of its height. */
    const corner = async (part) => {
      for (let tries = 0; ; tries++) {
        const [radius, height] = await cell(today).evaluate((day) => {
          const mark = day.firstElementChild?.firstElementChild;
          return mark?.isConnected ? [parseFloat(getComputedStyle(mark).borderTopLeftRadius), mark.offsetHeight] : [NaN, 1];
        });
        if (Math.abs(radius / height - part) < 0.01) return;
        assert.ok(tries < 50, `the corners are ${radius} of ${height}, not ${part}`);
        await app.page.waitForTimeout(100);
      }
    };
    const shape = async (name) => {
      await button('Settings').click();
      await app.page.getByRole('radiogroup', { name: 'Shape of the days' }).getByRole('radio', { name, exact: true }).click();
      await closeSettings();
    };
    await corner(0.5);
    await shape('Round corners');
    await corner(0.24);
    await shape('Square');
    await corner(0);
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    dialog = app.page.getByRole('dialog').last();
    await corner(0);
    await shape('Circle');
    await corner(0.5);
    pass('change the days from circles to squares, remembered after a restart');

    step = 'gradient of the days';
    /** The colors of the shown month, day by day. */
    const shades = () => app.page.getByTestId(/^day-/).evaluateAll((days) => Object.fromEntries(days.map((day) => [day.dataset.testid.slice(4), getComputedStyle(day.firstElementChild.firstElementChild).backgroundColor])));
    /** How many colors the days of next month have, which is all to come. */
    const nextColors = async () => {
      const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      const month = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
      const found = Object.entries(await shades()).filter(([day]) => day.startsWith(month)).map(([, color]) => color);
      return [new Set(found).size, found[0]];
    };
    const kind = (name) => app.page.getByRole('radio', { name, exact: true });
    const chooseFill = async (name) => {
      await button('Settings').click();
      await kind(name).click();
    };
    await waitUntil(async () => (await nextColors())[0] === 1);
    await chooseFill('Gradient');
    assert.equal(await kind('Gentle').getAttribute('aria-checked'), 'true');
    assert.equal(await app.page.getByRole('radiogroup', { name: 'Kind of gradient' }).getByRole('radio').count(), 6);
    await closeSettings();
    await waitUntil(async () => (await nextColors())[0] > 10);
    const gentle = (await nextColors())[1];
    await chooseFill('Two colors');
    // Choosing the gradient again keeps its kind.
    await kind('Gradient').click();
    assert.equal(await kind('Two colors').getAttribute('aria-checked'), 'true');
    await closeSettings();
    await waitUntil(async () => (await nextColors())[1] !== gentle);
    const two = (await nextColors())[1];
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    dialog = app.page.getByRole('dialog').last();
    await waitUntil(async () => (await nextColors())[1] === two);
    await chooseFill('Solid');
    assert.equal(await kind('Gentle').count(), 0);
    await closeSettings();
    await waitUntil(async () => (await nextColors())[0] === 1);
    pass('color the days as a gradient, gentle at first, remembered after a restart');

    step = 'space between the days';
    /** Today's circle and the one beside it. */
    const circles = () =>
      app.page.getByTestId(/^day-/).evaluateAll((days) => {
        const [a, b] = days.slice(0, 40).filter((day, i, all) => i > 0 && all[i - 1].getBoundingClientRect().y === day.getBoundingClientRect().y || all[i + 1]?.getBoundingClientRect().y === day.getBoundingClientRect().y).slice(0, 2).map((day) => day.firstElementChild.firstElementChild).map((mark) => ({ x: mark.getBoundingClientRect().x, size: mark.offsetWidth }));
        return { size: a.size, gap: Math.round(Math.abs(b.x - a.x) - a.size) };
      });
    const slider = () => app.page.getByRole('slider', { name: 'Space between the days' });
    const slide = async (keys) => {
      await button('Settings').click();
      await slider().focus();
      for (const key of keys) await app.page.keyboard.press(key);
      await closeSettings();
    };
    const before = await circles();
    await slide(['Home']);
    await waitUntil(async () => (await circles()).gap === 0);
    const together = await circles();
    assert.ok(together.size > before.size, 'closer days leave room for larger circles');
    await slide(['End', 'ArrowLeft']);
    await waitUntil(async () => (await circles()).gap === 39);
    assert.ok((await circles()).size < before.size, 'far apart they get smaller');
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    dialog = app.page.getByRole('dialog').last();
    await waitUntil(async () => (await circles()).gap === 39);
    await button('Settings').click();
    await slider().scrollIntoViewIfNeeded();
    const track = await slider().boundingBox();
    await app.page.mouse.click(track.x + track.width / 2, track.y + track.height / 2);
    await app.page.waitForFunction(() => document.querySelector('[role=slider]').getAttribute('aria-valuenow') === '20');
    await button('Spread them evenly').click();
    await closeSettings();
    await waitUntil(async () => (await circles()).gap === before.gap);
    pass('choose the space between the days, remembered after a restart');

    // Only Android has the widgets and leads to their page; it is the same page everywhere.
    step = 'widgets';
    const openWidgets = async (tab) => {
      await app.page.goto(new URL(`/clock?tab=${tab}`, app.page.url()).href);
      await dialog.getByRole('tab', { name: tab === 'day' ? 'Date' : 'Clock', selected: true }).waitFor();
    };
    const style = (name) => dialog.getByRole('radiogroup', { name: 'Style' }).getByRole('radio', { name, exact: true });
    const group = (name) => dialog.getByRole('radiogroup', { name, exact: true });
    const choose = async (choices) => {
      for (const [name, choice] of choices) await group(name).getByRole('radio', { name: choice, exact: true }).click();
    };
    const chosen = async (choices) => {
      for (const [name, choice] of choices) assert.equal(await group(name).getByRole('radio', { name: choice, exact: true }).getAttribute('aria-checked'), 'true', `${name}: ${choice}`);
    };
    await button('Settings').click();
    await app.page.getByRole('dialog').getByText('Backup', { exact: true }).waitFor();
    assert.equal(await app.page.getByLabel('Open clock and date').count(), name === 'windows' ? 1 : 0);
    await closeSettings();
    await openWidgets('clock');
    await chosen([['Font', 'Aladin'], ['Style', 'Staggered']]);
    assert.equal(await group('Calendar system').count(), 0);
    assert.equal(await group('Background color').count(), 0);
    for (const name of ['Orbit', 'With the week', 'Hands', 'One line']) {
      await style(name).click();
      await group('Calendar system').waitFor();
      assert.equal(await group('Font').count(), name === 'Hands' ? 0 : 1);
    }
    await dialog.getByLabel('Color code').nth(1).fill('#08f');
    const clockLook = [['Font', 'Bitcount'], ['Digits', 'Pink'], ['Size', 'Medium'], ['Background', 'Frost'], ['Background color', 'Black'], ['Calendar system', 'Gregorian'], ['Language', 'English']];
    await choose(clockLook);

    // Each widget has a calendar of its own, and the app keeps the one it has.
    await dialog.getByRole('tab', { name: 'Date' }).click();
    const dayIn = (calendar) => new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { day: '2-digit' }).format(new Date());
    const drawn = () => style('Big number').innerText();
    await choose([['Calendar system', 'Shamsi']]);
    await waitUntil(async () => (await drawn()).startsWith(dayIn('persian').padStart(2, '0')));
    await choose([['Calendar system', 'Gregorian']]);
    await waitUntil(async () => (await drawn()).startsWith(dayIn('gregory').padStart(2, '0')));
    // And a language of its own.
    await choose([['Language', 'فارسی']]);
    await waitUntil(async () => /^[۰-۹]{2}/.test(await drawn()));
    await dialog.getByRole('radio', { name: 'Persian digits' }).waitFor();
    await choose([['Language', 'As in the app']]);
    await waitUntil(async () => /^\d{2}/.test(await drawn()));
    for (const name of ['Big number', 'Month', 'Two calendars']) {
      await style(name).click();
      assert.equal(await dialog.getByRole('switch', { name: 'Show events and occasions' }).count(), 1);
    }
    await style('Agenda').click();
    assert.equal(await dialog.getByRole('switch', { name: 'Show events and occasions' }).count(), 0);
    const dayLook = [['Style', 'Ring'], ['Font', 'Koalander'], ['Size', 'Large'], ['Background', 'Glass'], ['Ring color', 'Orange'], ['Text color', 'Yellow'], ['Calendar system', 'Shamsi'], ['Language', 'فارسی']];
    await choose(dayLook);
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    dialog = app.page.getByRole('dialog').last();
    await openWidgets('clock');
    await chosen([...clockLook, ['Style', 'One line']]);
    assert.equal(await dialog.getByLabel('Color code').nth(1).inputValue(), '#0088FF');
    await openWidgets('day');
    await chosen([...dayLook, ['Background color', 'Automatic']]);
    // Closed, the calendar is behind it.
    await back('Clock and date');
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
    pass('choose the look and calendar of each widget on its own page, remembered after a restart');

    step = 'colors';
    await button('Settings').click();
    await app.page.getByRole('radio', { name: 'Light', exact: true }).click();
    await app.page.getByLabel('Choose colors').click();
    const paint = () => app.page.getByRole('dialog', { name: 'Colors' });
    const backdrop = () => app.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const palette = () => paint().getByRole('radiogroup', { name: 'Palette' });
    await palette().getByRole('radio', { name: 'Concrete & cobalt' }).click();
    await waitUntil(async () => (await backdrop()) === 'rgb(217, 220, 222)');
    await paint().getByRole('button', { name: 'Make my own' }).click();
    await paint().getByLabel('Color code').first().fill('#FFD800');
    await paint().getByLabel('Color code').last().fill('#777777');
    await paint().getByText(/hardly stand out/).waitFor();
    await paint().getByRole('radiogroup', { name: 'Accent' }).getByRole('radio', { name: 'Violet' }).click();
    await paint().getByText(/hardly stand out/).waitFor({ state: 'detached' });
    // Only a browser's tab can show another icon.
    const isWeb = name === 'web';
    const icons = paint().getByRole('radiogroup', { name: 'App icon' });
    if (isWeb) await icons.getByRole('radio', { name: 'Cobalt' }).click();
    else assert.equal(await icons.count(), 0);
    const isCobalt = () => app.page.evaluate(() => decodeURIComponent(document.querySelector('link[rel="icon"]').href).includes('fill="#2450FF"'));
    await waitUntil(async () => !isWeb || (await isCobalt()));
    await app.page.waitForTimeout(500);
    await app.stop();
    await launch();
    await waitUntil(async () => (await backdrop()) === 'rgb(255, 216, 0)' && (!isWeb || (await isCobalt())));
    await button('Settings').click();
    await app.page.getByLabel('Choose colors').click();
    await paint().getByRole('button', { name: 'Delete these colors' }).click();
    await waitUntil(async () => (await backdrop()) === 'rgb(220, 217, 212)');
    await button('Undo').click();
    await palette().getByRole('radio', { name: 'My colors', checked: true }).waitFor();
    await palette().getByRole('radio', { name: 'Stone & orange' }).click();
    pass('choose a palette, make one, and change the icon, all kept after a restart');
    await back('Colors');
    await closeSettings();

    step = 'sounds';
    // The app asks the system about animations when it starts. On Windows this tool attaches later and answers in its
    // place from then on, so only a page loaded again gives the app and this check the same answer.
    await app.page.reload();
    await app.page.getByRole('heading', { name: /^Today,/ }).waitFor();
    await button('Settings').click();
    await app.page.getByLabel('Choose a sound').click();
    const sounds = app.page.getByRole('dialog', { name: 'Sound', exact: true });
    // What is really played: from where in the file, and whether there is anything to hear.
    await app.page.evaluate(() => {
      window.heard = [];
      const start = window.AudioBufferSourceNode.prototype.start;
      window.AudioBufferSourceNode.prototype.start = function (when, from, length) {
        const { sampleRate } = this.buffer;
        const part = this.buffer.getChannelData(0).subarray(from * sampleRate, (from + length) * sampleRate);
        window.heard.push({ from, loudest: part.reduce((most, value) => Math.max(most, Math.abs(value)), 0) });
        return start.call(this, when, from, length);
      };
    });
    const heard = () => app.page.evaluate(() => window.heard);
    const plays = sounds.getByRole('button', { name: /^Play / });
    await plays.last().waitFor();
    assert.equal(await plays.count(), 48);
    for (const [i, play] of (await plays.all()).entries()) {
      await play.click();
      await waitUntil(async () => (await heard()).length === i + 1);
    }
    assert.equal(new Set((await heard()).map(({ from }) => from)).size, 48);
    assert.ok((await heard()).every(({ loudest }) => loudest > 0.15), 'every sound can be heard');
    await sounds.getByRole('radio', { name: 'Silent' }).click();
    assert.equal(await sounds.getByRole('radio', { name: 'Silent' }).getAttribute('aria-checked'), 'true');
    await sounds.getByRole('radio', { name: 'Classic bubble' }).click();
    await waitUntil(async () => (await heard()).length === 49);
    await back('Sound');
    await app.page.getByLabel('Choose a sound').getByText('Classic bubble').waitFor();
    await closeSettings();
    await button('Next month').click();
    // Without animations the days do not pop up, so there is nothing to hear either.
    if (await app.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      await app.page.waitForTimeout(1000);
      assert.equal((await heard()).length, 49);
    } else {
      await waitUntil(async () => (await heard()).length === 50);
      assert.equal((await heard())[49].from, (await heard())[48].from);
    }
    await app.page.keyboard.press('t');
    pass('hear every sound, silence them, and choose one for the calendar');

    if (name === 'windows') {
      step = 'title bar';
      const sizes = () => app.page.evaluate(() => ({ window: [innerWidth, innerHeight], screen: [screen.availWidth, screen.availHeight] }));
      const usual = await sizes();
      console.log('at first', JSON.stringify(usual));
      assert.ok(usual.window.every((length, i) => length < usual.screen[i]), 'the window opens smaller than the screen');
      await button('Maximize').click();
      await button('Restore size').waitFor();
      await app.page.waitForTimeout(500);
      const full = await sizes();
      console.log('maximized', JSON.stringify(full));
      assert.ok(full.window.every((length, i) => Math.abs(length - full.screen[i]) <= 4), 'the window fills the screen');
      await button('Restore size').click();
      await button('Maximize').waitFor();
      await waitUntil(async () => String((await sizes()).window) === String(usual.window));
      pass('fill the screen and return from the title bar');
    }

    step = 'phone layout';
    if (name === 'web') {
      const wide = app.page.viewportSize();
      await app.page.setViewportSize({ width: 390, height: 844 });
      await app.page.waitForTimeout(500);
      const place = async (locator) => {
        await locator.waitFor();
        return locator.boundingBox();
      };
      const bar = await place(app.page.getByRole('toolbar'));
      const heading = await place(app.page.getByRole('heading', { name: /^Today,/ }));
      const days = await app.page.getByTestId(/^day-/).evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().bottom));
      assert.ok(bar.y < 10 && heading.y > bar.y + bar.height, 'the buttons are along the top edge');
      assert.ok(heading.y + heading.height < Math.min(...days), 'the date is on top of the calendar');
      assert.ok(Math.max(...days) > 844 - 70, 'the calendar is along the bottom edge');
      await button('Settings').click();
      await app.page.getByRole('radio', { name: 'Hours as circles' }).click();
      const sound = app.page.getByRole('switch', { name: 'Play when the days appear' });
      assert.equal(await sound.isChecked(), true);
      await sound.click();
      await app.page.waitForFunction(() => document.querySelector('[role=switch]').checked === false);
      await closeSettings();
      // Tomorrow has the event made in Persian.
      await app.page.keyboard.press('t');
      await app.page.keyboard.press('ArrowRight');
      await row(/^می‌روم کتابخانه, (18:45 to 19:45|6:45 PM to 7:45 PM)/).waitFor();
      await app.page.getByTestId('hours').waitFor();
      await button('Settings').click();
      await app.page.getByRole('radio', { name: 'Big times' }).click();
      await closeSettings();
      await app.page.getByTestId('hours').waitFor({ state: 'detached' });
      await row(/^می‌روم کتابخانه/).getByText('45', { exact: true }).waitFor();
      await app.page.keyboard.press('t');
      await app.page.setViewportSize(wide);
      pass('buttons on top and the calendar below on a phone, both designs for events, and the pop sound turned off');
    }

    if (name === 'web') {
      step = 'desktop clock';
      // The page of the small window on the Windows desktop, which must work while the calendar holds the database.
      const small = await app.context.newPage();
      await small.setViewportSize({ width: 230, height: 310 });
      const share = (settings) => app.page.evaluate((text) => localStorage.setItem('koalander-desktop-settings', text), JSON.stringify(settings));
      await share({ clockFont: 'latin' });
      await small.goto(`${target.url}/desktop-clock`);
      await small.getByTestId('desktop-clock').getByText(/^\d{4}$/).waitFor();
      await share({ clockStyle: 'ring', language: 'fa' });
      await small.getByTestId('desktop-clock').getByText(/^Q\d{4}$/).waitFor();
      await small.waitForFunction(() => document.documentElement.dir === 'rtl');
      assert.equal(await small.getByText('Already open in another tab').count(), 0);
      /** What the mouse looks like over everything in the widget. */
      const cursors = (widget) => widget.evaluate((card) => [...new Set([card, ...card.querySelectorAll('*')].map((part) => `${getComputedStyle(part).cursor} ${getComputedStyle(part).userSelect}`))]);
      assert.deepEqual(await cursors(small.getByTestId('desktop-clock')), ['grab none']);
      await small.goto(`${target.url}/desktop-date`);
      const date = small.getByTestId('desktop-date');
      const plan = (title, ends) => ({ title, isOccasion: false, time: '9:30', hour: '9', minute: '30', half: '', ends });
      const day = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
      await app.page.evaluate((text) => localStorage.setItem('koalander-desktop-plans', text), JSON.stringify({ [day]: [plan('Long over', 1), plan('Still to come', Date.now() + 9e6)] }));
      for (const dayStyle of ['dial', 'number', 'duo', 'agenda']) {
        await share({ dayStyle, clockLanguage: 'en', dayLanguage: 'fa', dayCalendar: 'shamsi' });
        const number = new Intl.DateTimeFormat('fa-u-ca-persian', { day: '2-digit' }).format(new Date());
        await date.getByText(number, { exact: true }).first().waitFor();
        await date.getByText('Still to come').waitFor();
        assert.equal(await date.getByText('Long over').count(), 0);
      }
      for (const dayStyle of ['month', 'year']) {
        await share({ dayStyle });
        await date.getByText(String(today.getFullYear()), { exact: true }).waitFor();
      }
      assert.deepEqual(await cursors(date), ['grab none']);
      // Clear glass has white text, so the numbers on the days gone by have to be dark.
      await app.page.evaluate(() => {
        const key = 'koalander-desktop-settings';
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), dayStyle: 'year', daySurface: 'clear', dayBackground: null, dayText: null }));
      });
      await date.locator('path').first().waitFor({ state: 'attached' });
      await app.page.evaluate(() => {
        const key = 'koalander-desktop-settings';
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), dayStyle: 'month' }));
      });
      await date.locator('circle').nth(27).waitFor({ state: 'attached' });
      const inks = await date.evaluate((card) => [...new Set([...card.querySelectorAll('svg text')].map((part) => getComputedStyle(part).fill))]);
      // On the first day of a month none has gone by.
      const dark = 'rgb(26, 26, 26)';
      assert.ok(inks.includes('rgb(255, 255, 255)') && (new Date().getDate() === 1 || inks.includes(dark)), inks.join(' '));
      await small.close();
      pass('the clock and the date for the Windows desktop draw beside an open calendar, each in its own language');

      step = 'title bar';
      // A window that is not there yet, to see what would be asked of it.
      const framed = await app.context.newPage();
      await framed.addInitScript(() => {
        window.asked = [];
        window.__TAURI_INTERNALS__ = { invoke: async (command) => (window.asked.push(command), command.endsWith('is_maximized') && window.isLarge) };
      });
      await framed.goto(target.url);
      await framed.getByText('Already open in another tab').waitFor();
      for (const name of ['Minimize', 'Maximize', 'Close window']) await framed.getByRole('button', { name }).click();
      await framed.evaluate(() => {
        window.isLarge = true;
        window.dispatchEvent(new Event('resize'));
      });
      await framed.getByRole('button', { name: 'Restore size' }).waitFor();
      const asked = await framed.evaluate(() => window.asked);
      for (const action of ['minimize', 'toggle_maximize', 'close']) assert.ok(asked.includes(`plugin:window|${action}`), action);
      assert.equal(await framed.getByTestId('title-bar').getAttribute('data-tauri-drag-region'), 'deep');
      assert.deepEqual(await framed.getByTestId('title-bar').evaluate((bar) => [...new Set([bar, ...bar.querySelectorAll('*')].map((part) => getComputedStyle(part).cursor))]), ['default']);
      await framed.close();
      assert.equal(await app.page.getByTestId('title-bar').count(), 0);
      pass('a title bar in the colors of the app, only in a window of its own');

      step = 'second tab';
      const second = await app.context.newPage();
      await second.goto(target.url);
      await second.getByText('Already open in another tab').waitFor();
      await app.page.close();
      await second.getByRole('heading', { name: /^Today,/ }).waitFor();
      pass('a second tab waits, then takes over');

      step = 'offline';
      await second.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
      await second.reload();
      await second.getByRole('heading', { name: /^Today,/ }).waitFor();
      await app.context.setOffline(true);
      await second.reload();
      await second.getByRole('heading', { name: /^Today,/ }).waitFor();
      await second.getByRole('button', { name: 'New event' }).click();
      await second.getByLabel('Title', { exact: true }).waitFor();
      pass('works offline after the first visit');

      step = 'closing the window';
      await app.context.setOffline(false);
      await second.addInitScript(() => {
        window.asked = [];
        window.__TAURI_INTERNALS__ = { invoke: async (command, args) => void window.asked.push([command, args]) };
      });
      await second.goto(target.url);
      await second.getByRole('heading', { name: /^Today,/ }).waitFor();
      const calls = (command) => second.evaluate((wanted) => window.asked.filter(([name]) => name === wanted).map(([, args]) => args), command);
      const last = async (command) => (await calls(command)).at(-1);
      assert.deepEqual(await last('set_on_close'), { choice: 'ask', open: 'Open Koalander', quit: 'Quit Koalander' });
      const question = second.getByRole('alertdialog');
      const closing = async () => {
        // What the Windows side does.
        await second.evaluate(() => dispatchEvent(new Event('koalander-close')));
        await question.waitFor();
      };
      await second.getByRole('button', { name: 'Settings' }).click();
      const settings = second.getByRole('dialog', { name: 'Settings', exact: true });
      await settings.waitFor();
      await closing();
      // Only the question goes, not the page behind it.
      await second.keyboard.press('Escape');
      await question.waitFor({ state: 'detached' });
      assert.equal(await settings.count(), 1);
      assert.equal((await calls('leave')).length, 0);
      await closing();
      await question.getByRole('button', { name: 'Keep running' }).click();
      await question.waitFor({ state: 'detached' });
      assert.deepEqual(await calls('leave'), [{ quit: false }]);
      assert.equal((await last('set_on_close')).choice, 'ask');
      await closing();
      await question.getByRole('switch', { name: 'Do this every time' }).click();
      await question.getByRole('button', { name: 'Close completely' }).click();
      await second.waitForFunction(() => window.asked.filter(([name]) => name === 'leave').length === 2);
      assert.deepEqual(await last('leave'), { quit: true });
      await second.reload();
      await second.getByRole('heading', { name: /^Today,/ }).waitFor();
      assert.equal((await last('set_on_close')).choice, 'quit');
      // The settings are still open.
      const choices = second.getByRole('radiogroup', { name: 'When you close the window' });
      assert.equal(await choices.getByRole('radio', { name: 'Close completely' }).getAttribute('aria-checked'), 'true');
      await choices.getByRole('radio', { name: 'Ask' }).click();
      await second.waitForFunction(() => window.asked.at(-1)[1]?.choice === 'ask');
      pass('ask whether closing the window ends the app, and remember the answer');
    }
    await app.stop();
  } catch (error) {
    console.error(`FAILED at: ${step}`);
    console.error(await app?.page.locator('body').ariaSnapshot().catch(String));
    fs.mkdirSync('test-results', { recursive: true });
    await app?.page.screenshot({ path: `test-results/${name}.png` }).catch(() => undefined);
    throw error;
  } finally {
    target.dispose();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
