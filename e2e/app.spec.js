// S12 home (chat), S11 connections, S16 activity, S13 stub in the main window. Temporary config: name, no keys.
const { test, expect, _electron: electron } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const path = require('path'), fs = require('fs'), os = require('os');

let app, page, dir;
const errors = [];
const shots = path.join(__dirname, '..', '..', '..', 'replica', 'clone-screens');

test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zapp-'));
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ name: 'Alex', wakeWord: false, walk: false, proactive: false, deathRoasts: false }));
  app = await electron.launch({ args: [path.join(__dirname, '..')], env: { ...process.env, BUDDY_TEST: '1', BUDDY_CONFIG_DIR: dir, BUDDY_USER_DATA: path.join(dir, 'ud') } });
  await app.firstWindow();
  const opened = app.waitForEvent('window', w => w.url().includes('app.html'));
  await app.evaluate(() => global.__openApp());
  page = await opened;
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1168, height: 796 });
  await page.waitForLoadState('domcontentloaded');
});
test.afterAll(async () => { await app?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('S12-H1 empty state, no-brain notice, chips show what is set up', async () => {
  await expect(page.getByText('Hi, I’m Zentex.')).toBeVisible();
  await expect(page.getByText(/Zentex has no brain yet/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Groq\W+Not set up$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('textbox', { name: 'Message to Zentex' })).toBeFocused();
  await page.screenshot({ path: path.join(shots, 'S12-empty.png') });
});

test('S12-H2 vertical slice: type, Enter, see your message and Zentex’s reply', async () => {
  await page.getByRole('textbox', { name: 'Message to Zentex' }).fill('Hello Zentex, who are you?');
  await page.keyboard.press('Enter');
  const log = page.getByRole('log', { name: 'Conversation with Zentex' });
  await expect(log.getByText('Hello Zentex, who are you?')).toBeVisible();
  await expect(log.getByText(/no brain yet/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('textbox', { name: 'Message to Zentex' })).toHaveValue('');
  await expect(page.getByText('Hi, I’m Zentex.')).toBeHidden();
  await page.screenshot({ path: path.join(shots, 'S12.png') });
});

test('S12-E1 long content wraps, nothing scrolls sideways', async () => {
  const long = 'Supercalifragilisticexpialidocious-' + 'x'.repeat(60) + ' and a very long sentence that keeps going and going so the bubble has to wrap.';
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled({ timeout: 20000 });
  // Zentex refuses new input while still speaking the last reply, so keep trying like a user would
  await expect(async () => {
    await page.getByRole('textbox', { name: 'Message to Zentex' }).fill(long);
    await page.keyboard.press('Enter');
    await expect(page.locator('.msg.user', { hasText: long })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30000 });
  const overflow = await page.evaluate(() => [...document.querySelectorAll('.scroll')].some(s => s.scrollWidth > s.clientWidth + 1));
  expect(overflow).toBe(false);
});

test('S12-E2 Shift+Enter makes a new line instead of sending', async () => {
  const box = page.getByRole('textbox', { name: 'Message to Zentex' });
  await box.fill('line one');
  await box.press('Shift+Enter');
  await box.type('line two');
  await expect(box).toHaveValue('line one\nline two');
  await box.fill('');
});

test('S11 connections list, reachable by keyboard', async () => {
  await page.getByRole('button', { name: 'Connections' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Connections', level: 1 })).toBeVisible();
  for (const name of ['Groq', 'Gemini', 'Ollama', 'Fish Audio', 'Claude']) await expect(page.locator('.conn', { hasText: name })).toContainText('Not set up');
  await page.screenshot({ path: path.join(shots, 'S11.png') });
});

test('S16 activity shows Zentex’s replies, newest first; S13 is a clear stub', async () => {
  await page.getByRole('button', { name: 'Activity' }).click();
  await expect(page.locator('#activityList .card', { hasText: /no brain yet/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /Stream panel/ }).click();
  await expect(page.getByText(/Live stats, a big Go Live button/)).toBeVisible();
  await page.getByRole('button', { name: 'Home' }).click();
});

test('S12-M1 390px wide: sidebar becomes a slide-in menu, Escape closes it', async () => {
  await page.setViewportSize({ width: 390, height: 796 });
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  await expect.poll(() => nav.evaluate(n => n.getBoundingClientRect().right <= 0)).toBe(true);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(shots, 'S12-390-menu.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  await page.screenshot({ path: path.join(shots, 'S12-390.png') });
  await page.setViewportSize({ width: 1168, height: 796 });
});

test('S12-A1 accessibility scan and no console errors', async () => {
  const result = await new AxeBuilder({ page }).setLegacyMode(true).analyze();
  expect(result.violations.flatMap(v => v.nodes.map(n => `${v.id} @ ${n.target.join(' ')}`))).toEqual([]);
  expect(errors).toEqual([]);
});
