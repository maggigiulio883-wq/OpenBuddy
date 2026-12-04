// Real mouse and keyboard on this PC: Zentex finds a field with Gemini, clicks it, types, presses a button.
// Needs a Gemini key: BUDDY_CONFIG="<path>/config.json" npx playwright test e2e/hands.spec.js
// The keys go into a temporary config folder (BUDDY_CONFIG_DIR), never into the project's config.json.
const { test, expect, _electron: electron } = require('@playwright/test');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');

const cfg = (() => { try { return JSON.parse(fs.readFileSync(process.env.BUDDY_CONFIG, 'utf8')); } catch { return {}; } })();
test.skip(!cfg.geminiKey, 'needs BUDDY_CONFIG with a geminiKey');

test('F29-H1 click into a field, type, click a button', async () => {
  test.setTimeout(120000);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bhands-'));
  try {
    fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ name: 'Alex', geminiKey: cfg.geminiKey, groqKey: cfg.groqKey, wakeWord: false, walk: false, proactive: false, deathRoasts: false }));
    const app = await electron.launch({ args: [path.join(__dirname, '..')], env: { ...process.env, BUDDY_TEST: '1', BUDDY_CONFIG_DIR: dir, BUDDY_USER_DATA: path.join(dir, 'ud') } });
    try {
      // Zentex opens the test form in a normal window in the middle of the screen
      const formUrl = pathToFileURL(path.join(__dirname, 'fixtures', 'form.html')).href;
      await app.evaluate(async ({ BrowserWindow }, url) => {
        const w = new BrowserWindow({ x: 120, y: 80, width: 900, height: 760, title: 'Testformular' });
        global.__form = w;
        await w.loadURL(url); w.focus();
      }, formUrl);
      await new Promise(r => setTimeout(r, 1000));
      const tool = (n, i) => app.evaluate((_, [n, i]) => global.__buddyRunTool(n, i), [n, i]);
      const form = js => app.evaluate((_, js) => global.__form.webContents.executeJavaScript(js), js);
      expect(await tool('click_on', { target: 'das Eingabefeld unter "Name" im Kontaktformular' })).toMatch(/Erledigt/);
      expect(await tool('type_text', { text: 'Alex' })).toBe('OK');
      await expect.poll(() => form("document.getElementById('name').value")).toBe('Alex');
      // "Absenden" sends something: the first click is held back until a yes
      expect(await tool('click_on', { target: 'den lila Absenden-Button' })).toMatch(/NOCH NICHT/);
      expect(await form("document.getElementById('done').textContent")).toBe('');
      expect(await tool('confirm_click', {})).toMatch(/Erledigt/);
      await expect.poll(() => form("document.getElementById('done').textContent")).toBe('Gesendet: Alex');
      expect(await tool('press_key', { key: 'nonsense' })).toMatch(/Unbekannte Taste/);
    } finally { await app.close(); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
