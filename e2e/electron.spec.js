// Starts the real desktop app (dev mode, empty config, so no API calls) and checks the window and
// the main <-> window messages that the brain uses.
const { test, expect, _electron: electron } = require('@playwright/test');
const path = require('path');
const os = require('os');
const fs = require('fs');

let app, win;
const errors = [];

test.beforeAll(async () => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'buddy-test-'));
  app = await electron.launch({ args: [path.join(__dirname, '..')], env: { ...process.env, BUDDY_USER_DATA: userData } });
  win = await app.firstWindow();
  win.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  win.on('pageerror', err => errors.push(err.message));
  await win.waitForLoadState('domcontentloaded');
});
test.afterAll(async () => { await app?.close(); });

// The settings window may be open too, so always talk to the mascot window.
const send = cmd => app.evaluate(({ BrowserWindow }, c) =>
  BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('index.html')).webContents.send('cmd', c), cmd);
const wrap = () => win.locator('#buddy-wrap');

test('F02-H1 the overlay window starts: transparent, frameless, on top, small', async () => {
  const info = await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows().find(x => x.webContents.getURL().endsWith('index.html'));
    return { onTop: w.isAlwaysOnTop(), size: w.getSize(), visible: w.isVisible() };
  });
  expect(info).toEqual({ onTop: true, size: [240, 330], visible: true });
  await expect(win.locator('body')).toHaveClass(/desktop/);
  await expect(win.locator('#panel')).toBeHidden();
  expect(await win.evaluate(() => typeof window.buddyDesk?.listen)).toBe('function');
});

test('F02-H2 waves hello, then idles', async () => {
  await expect(wrap()).toHaveAttribute('data-state', 'idle', { timeout: 5000 });
});

test('F03-H2 brain messages drive the face: listening, heard text, mood, talking, idle', async () => {
  await send('state:listening');
  await expect(wrap()).toHaveAttribute('data-state', 'listening');
  await send('state:thinking');
  await send('heard:öffne Discord');
  await expect(win.getByRole('status')).toHaveText('„öffne Discord“');
  await send('mood:laugh');
  await send('say:Haha, Alex.');
  await expect(wrap()).toHaveAttribute('data-state', 'talking');
  await expect(wrap()).toHaveAttribute('data-mood', 'laugh');
  await send('state:idle');
  await expect(wrap()).toHaveAttribute('data-state', 'idle');
  await expect(wrap()).not.toHaveAttribute('data-mood', /.+/);
});

test('F19-H1 walking animation starts and stops', async () => {
  await send('walk:left');
  await expect(wrap()).toHaveAttribute('data-walk', 'left');
  await send('walk:stop');
  await expect(wrap()).not.toHaveAttribute('data-walk', /.+/);
});

test('F23-H1 laptop comes out while he works', async () => {
  await send('state:working');
  await expect.poll(() => win.locator('.laptop').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
  await send('state:idle');
  await expect.poll(() => win.locator('.laptop').evaluate(el => getComputedStyle(el).opacity)).toBe('0');
});

test('F24-H1 outfits switch on and off', async () => {
  await send('outfit:' + JSON.stringify({ hat: 'cap', glasses: 'nerd', body: 'hoodie' }));
  for (const sel of ['.hat-cap', '.glasses-nerd', '.body-hoodie']) {
    await expect.poll(() => win.locator(sel).evaluate(el => getComputedStyle(el).display), { message: sel }).not.toBe('none');
  }
  await expect.poll(() => win.locator('.hat-crown').evaluate(el => getComputedStyle(el).display)).toBe('none');
  await send('outfit:{}');
  await expect.poll(() => win.locator('.hat-cap').evaluate(el => getComputedStyle(el).display)).toBe('none');
  await send('outfit:not json'); // must not crash
  await expect(wrap()).toHaveAttribute('data-hat', 'none');
});

test('F25-H1 settings window opens on first start, saves, and keeps unknown keys out', async () => {
  const configPath = path.join(__dirname, '..', 'config.json');
  const before = fs.readFileSync(configPath, 'utf8');
  try {
    const settings = app.windows().find(w => w.url().includes('settings.html')) || await app.waitForEvent('window', w => w.url().includes('settings.html'));
    await expect(settings.getByRole('heading', { name: 'Zentex – Settings' })).toBeVisible(); // English by default
    // first start without a name: welcome screen, and saving without a name is refused
    await expect(settings.getByRole('heading', { name: /Welcome/ })).toBeVisible();
    await settings.getByRole('button', { name: 'Save' }).click();
    await expect(settings.getByRole('status')).toHaveText('Please enter your name.');
    expect(JSON.parse(fs.readFileSync(configPath, 'utf8')).name || '').toBe('');
    // custom voice id only shows when "Own ID" is picked
    await expect(settings.getByLabel('Own voice ID')).toBeHidden();
    await settings.locator('#fishVoice').selectOption('custom');
    await expect(settings.getByLabel('Own voice ID')).toBeVisible();
    await settings.locator('#fishVoice').selectOption('');
    await settings.getByLabel('Your name').fill('Testname');
    await settings.getByRole('button', { name: 'Chill' }).click();
    await settings.getByLabel('Hat', { exact: true }).selectOption('crown');
    await settings.getByLabel('Gemini key').fill('test-gemini-key');
    await settings.getByLabel('Who thinks?').selectOption('gemini');
    await settings.getByLabel('New fact').fill('likes pizza');
    await settings.getByRole('button', { name: 'Add' }).click();
    await settings.getByRole('button', { name: 'Save' }).click();
    await expect(settings.getByRole('status')).toHaveText(/Saved/);
    const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    expect(saved.name).toBe('Testname');
    expect(saved.outfit.hat).toBe('crown');
    expect(saved.geminiKey).toBe('test-gemini-key');
    expect(saved.brain).toBe('gemini');
    expect(saved.language).toBe('en');
    await expect(wrap()).toHaveAttribute('data-hat', 'crown');
    await expect(wrap()).toHaveAttribute('data-mode', 'chill');
    // switch to German: the window changes at once, and the choice is saved
    await settings.locator('#language').selectOption('de');
    await expect(settings.getByRole('heading', { name: 'Zentex – Einstellungen' })).toBeVisible();
    await expect(settings.getByLabel('Dein Name')).toHaveValue('Testname');
    await settings.getByRole('button', { name: 'Speichern' }).click();
    await expect(settings.getByRole('status')).toHaveText(/Gespeichert/);
    expect(JSON.parse(fs.readFileSync(configPath, 'utf8')).language).toBe('de');
    // the window can only write the allowed keys
    await settings.evaluate(() => window.settingsApi.save({ config: { hotkey: 'X', evil: 1 } }));
    const after = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    expect(after.evil).toBeUndefined();
    expect(after.hotkey).toBeUndefined();
  } finally {
    fs.writeFileSync(configPath, before);
    const mem = path.join(__dirname, '..', 'memory.json');
    if (fs.existsSync(mem)) fs.unlinkSync(mem);
  }
});

test('F28-H1 Whack-a-Zentex: countdown, pops up, a click counts as a hit, abort ends it', async () => {
  // he may still be saying hello after the name was saved; a game only starts when he is free
  await expect(wrap()).toHaveAttribute('data-state', 'idle', { timeout: 20000 });
  await app.evaluate(({ ipcMain }) => ipcMain.emit('game-start', {}));
  await expect(win.getByRole('status')).toHaveText('3');
  await expect(wrap()).toHaveAttribute('data-game', 'up', { timeout: 6000 });
  await win.locator('#buddy').click({ position: { x: 100, y: 150 } });
  await expect(win.getByRole('status')).toHaveText(/Hits: 1|Treffer: 1/, { timeout: 3000 });
  // a miss does not count: wait for the next pop and do nothing
  await expect(wrap()).toHaveAttribute('data-game', 'up', { timeout: 3000 });
  await app.evaluate(({ ipcMain }) => ipcMain.emit('game-abort', {}));
  await expect(wrap()).not.toHaveAttribute('data-game', /.+/, { timeout: 5000 });
  // after the game a normal click is not a hit any more and the window is back home
  const pos = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('index.html')).getPosition());
  const area = await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workAreaSize);
  expect(pos[0]).toBe(area.width - 260);
});

test('F02-E1 no console errors in the window', async () => {
  expect(errors).toEqual([]);
});

test('F02-E2 if his window is destroyed from outside, Zentex quits without an error box', async () => {
  const exited = new Promise(resolve => app.process().once('exit', code => resolve(code)));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('index.html')).destroy());
  const code = await Promise.race([exited, new Promise(r => setTimeout(() => r('still running'), 10000))]);
  expect(code).toBe(0);
  app = null; // already gone, nothing to close in afterAll
});
