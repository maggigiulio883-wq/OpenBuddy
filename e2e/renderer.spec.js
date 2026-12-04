// The mascot page in a normal browser (demo mode): states, modes, moods, dragging, accessibility.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const path = require('node:path');

test.beforeEach(async ({ page }) => {
  page.on('console', msg => { if (msg.type() === 'error') throw new Error('console error: ' + msg.text()); });
  page.on('pageerror', err => { throw err; });
  await page.goto('/index.html');
});

const wrap = page => page.locator('#buddy-wrap');

test('boss fight shows popcorn, counts retries, celebrates and starts over', async ({ page }) => {
  await page.getByText('Bosskampf ausprobieren').click();
  const start = page.getByRole('button', { name: 'Starten', exact: true });
  const hud = page.locator('#boss-hud');
  await start.click();
  await expect(page.locator('#popcorn')).toBeVisible();
  await expect(hud).toHaveText('Bosskampf · Versuch 1');
  await page.getByRole('button', { name: 'Nächster Versuch' }).click();
  await expect(hud).toHaveText('Bosskampf · Versuch 2');
  await page.getByRole('button', { name: 'Geschafft!' }).click();
  await expect(hud).toHaveText('Geschafft! · 2 Versuche');
  await expect(page.locator('#confetti')).toBeVisible();
  await expect(page.locator('#popcorn')).toBeHidden();
  await start.click();
  await expect(hud).toHaveText('Bosskampf · Versuch 1');
  await page.getByRole('button', { name: 'Beenden', exact: true }).click();
  await expect(hud).toBeEmpty();
});

test('desktop commands update the boss HUD without showing the browser controls', async ({ page }) => {
  await page.addInitScript(() => {
    window.buddyDesk = {
      setMode() {},
      onCmd(handler) { window.sendBuddyCommand = handler; },
      onAudio() {},
    };
  });
  await page.reload();
  await expect(page.locator('#panel')).toBeHidden();
  await page.evaluate(() => window.sendBuddyCommand('boss:active:3'));
  await expect(page.locator('#boss-hud')).toHaveText('Bosskampf · Versuch 3');
  await page.evaluate(() => window.sendBuddyCommand('boss:won:3'));
  await expect(page.locator('#boss-hud')).toHaveText('Geschafft! · 3 Versuche');
});

test('cancelling a drag releases Buddy without triggering a reply', async ({ page }) => {
  const buddy = page.locator('#buddy');
  await buddy.hover({ position: { x: 100, y: 120 } });
  await page.mouse.down();
  const box = await buddy.boundingBox();
  await page.mouse.move(box.x + 70, box.y + 120);
  await expect(wrap(page)).toHaveAttribute('data-dragging', '');
  await buddy.dispatchEvent('pointercancel', { pointerId: 1 });
  await expect(wrap(page)).not.toHaveAttribute('data-dragging');
  await page.mouse.up();
  await expect(wrap(page)).toHaveAttribute('data-state', 'idle');
});

test('losing focus cancels the F8 demo and ignores the remaining key release', async ({ page }) => {
  await page.keyboard.down('F8');
  await expect(wrap(page)).toHaveAttribute('data-state', 'listening');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(wrap(page)).toHaveAttribute('data-state', 'idle');
  await page.keyboard.up('F8');
  await expect(wrap(page)).toHaveAttribute('data-state', 'idle');
});

test('voice preview waits for a successful save of the latest settings', async ({ page }) => {
  await page.route('**/settings.html', route => route.fulfill({ path: path.join(__dirname, '..', 'settings.html') }));
  await page.addInitScript(() => {
    window.previews = 0;
    window.settingsApi = {
      get: async () => ({ config: {}, memory: [], outfits: { hat: [], glasses: [], body: [] }, voices: [], mode: 'frech' }),
      save: () => new Promise((resolve, reject) => {
        window.finishSave = resolve;
        window.failSave = () => reject(new Error('Datei ist schreibgeschützt'));
      }),
      testVoice: async () => { window.previews++; },
    };
  });
  await page.goto('/settings.html');
  const name = page.getByLabel('Dein Name');
  const preview = page.getByRole('button', { name: 'Stimme testen' });
  await name.fill('Alex');
  await preview.click();
  await page.evaluate(() => window.failSave());
  await expect(page.getByRole('status')).toContainText('Speichern ging nicht');
  expect(await page.evaluate(() => window.previews)).toBe(0);

  await preview.click();
  await name.fill('Sam');
  await page.evaluate(() => window.finishSave());
  await expect(page.getByRole('status')).toHaveText('Nicht gespeichert');
  expect(await page.evaluate(() => window.previews)).toBe(0);

  await preview.click();
  await page.evaluate(() => window.finishSave());
  await expect(page.getByRole('status')).toContainText('Gespeichert');
  await expect.poll(() => page.evaluate(() => window.previews)).toBe(1);
});

test('the mobile demo plays a greeting in the selected personality', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Chill', exact: true }).click();
  await page.getByRole('button', { name: 'Sag Buddy Hallo' }).press('Enter');
  await expect(wrap(page)).toHaveAttribute('data-state', 'listening');
  await expect(wrap(page)).toHaveAttribute('data-state', 'thinking');
  await expect(page.getByRole('status')).toHaveText('Hey, ich bin Buddy. Schön, dass du da bist.');
  await expect(page.getByRole('status')).toBeInViewport();
});

test('F16-H1 every state button switches the state and is marked pressed', async ({ page }) => {
  for (const [label, state] of [['Zuhören', 'listening'], ['Denken', 'thinking'], ['Tanzen', 'dancing'], ['Schlafen', 'sleeping'], ['Ruhe', 'idle']]) {
    const btn = page.getByRole('button', { name: label, exact: true });
    await btn.click();
    await expect(wrap(page)).toHaveAttribute('data-state', state);
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
  }
});

test('F16-H2 talking shows a bubble and goes back to idle', async ({ page }) => {
  await page.getByRole('button', { name: 'Sprechen', exact: true }).click();
  await expect(wrap(page)).toHaveAttribute('data-state', 'talking');
  await expect(page.getByRole('status')).not.toBeEmpty();
  await expect(wrap(page)).toHaveAttribute('data-state', 'idle', { timeout: 10000 });
});

test('F17-H1 the three modes switch and survive a reload', async ({ page }) => {
  for (const [label, m] of [['Chill', 'chill'], ['Süß', 'suess'], ['Frech', 'frech']]) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect(wrap(page)).toHaveAttribute('data-mode', m);
  }
  await page.getByRole('button', { name: 'Süß', exact: true }).click();
  await page.reload();
  await expect(wrap(page)).toHaveAttribute('data-mode', 'suess');
});

test('F18-H1 drag moves Buddy and he stays on screen', async ({ page }) => {
  const box = await page.locator('#buddy').boundingBox();
  await page.mouse.move(box.x + 100, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x - 300, box.y - 200, { steps: 10 });
  await page.mouse.up();
  const after = await page.locator('#buddy').boundingBox();
  expect(after.x).toBeLessThan(box.x - 100);
  // F18-E1: dragging far off screen is clamped
  await page.mouse.move(after.x + 100, after.y + 120);
  await page.mouse.down();
  await page.mouse.move(-2000, -2000, { steps: 10 });
  await page.mouse.up();
  const clamped = await page.locator('#buddy-wrap').boundingBox();
  expect(clamped.x).toBeGreaterThanOrEqual(0);
  expect(clamped.y).toBeGreaterThanOrEqual(0);
});

test('F18-H2 double click makes him dance, single click pokes him', async ({ page }) => {
  await page.locator('#buddy').dblclick({ position: { x: 100, y: 150 } });
  await expect(wrap(page)).toHaveAttribute('data-state', 'dancing');
  await page.getByRole('button', { name: 'Ruhe', exact: true }).click();
  await page.locator('#buddy').click({ position: { x: 100, y: 150 } });
  await expect(wrap(page)).toHaveAttribute('data-state', 'talking');
});

test('F15-H2 every mood shows its own face parts', async ({ page }) => {
  const visible = sel => page.locator(sel).first().evaluate(el => getComputedStyle(el).opacity !== '0');
  const cases = { laugh: '.happy', angry: '.angry', love: '.heart', sad: '.sad' };
  for (const [mood, sel] of Object.entries(cases)) {
    await page.evaluate(m => { document.getElementById('buddy-wrap').dataset.mood = m; }, mood);
    await expect.poll(() => visible(sel), { message: mood }).toBe(true);
  }
});

test('F16-E1 F8 push-to-talk demo in the browser', async ({ page }) => {
  await page.keyboard.down('F8');
  await expect(wrap(page)).toHaveAttribute('data-state', 'listening');
  await page.keyboard.up('F8');
  await expect(wrap(page)).toHaveAttribute('data-state', /thinking|talking/);
});

test('F16-A1 accessibility scan has no violations', async ({ page }) => {
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.flatMap(v => v.nodes.map(n => `${v.id} @ ${n.target.join(' ')}: ${(n.any[0] || n.all[0] || {}).message || v.help}`))).toEqual([]);
});
