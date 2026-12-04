// Run: node --test   (no Electron needed)
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseWake, parseMood, isWebUrl, exeName, findApp, isGameHelp, pickBrain, pickVision, bestGeminiModel, isRiskyClick } = require('./logic');

test('F30-N1 buying, paying, deleting, installing, sending clicks need a yes first', () => {
  for (const t of ['den Jetzt-kaufen-Button', 'In den Warenkorb', 'Zur Kasse', 'Bestellung abschicken', 'den Absenden-Button', 'Datei löschen',
    'Deinstallieren', 'Install now', 'Buy', 'Bezahlen mit PayPal', 'Post veröffentlichen', 'Abonnieren', 'Bestätigen', 'Pay now', 'Add to cart', 'Submit order']) assert.equal(isRiskyClick(t), true, t);
});
test('F30-H1 normal clicks go straight through', () => {
  for (const t of ['das Suchfeld von YouTube', 'den Play-Button', 'den Tab Einstellungen', 'das Eingabefeld Name', 'Weiter', 'das Video Minecraft Tutorial', 'the Play button', 'the YouTube search box', 'Display settings']) assert.equal(isRiskyClick(t), false, t);
});

test('F27-H1 brain choice: picked one if its key exists, else Groq > Gemini > Claude', () => {
  assert.equal(pickBrain({}), null);
  assert.equal(pickBrain({ groqKey: 'g' }), 'groq');
  assert.equal(pickBrain({ groqKey: 'g', geminiKey: 'm' }), 'groq');
  assert.equal(pickBrain({ geminiKey: 'm' }), 'gemini');
  assert.equal(pickBrain({ groqKey: 'g', geminiKey: 'm', brain: 'gemini' }), 'gemini');
  assert.equal(pickBrain({ groqKey: 'g', brain: 'gemini' }), 'groq'); // picked one has no key -> fall back
  assert.equal(pickBrain({ apiKey: 'c' }), 'claude');
  assert.equal(pickBrain({ brain: 'ollama' }), 'ollama'); // no key needed
  assert.equal(pickBrain({ groqKey: 'g', brain: 'ollama' }), 'ollama');
  assert.equal(pickBrain({ groqKey: 'g' }), 'groq'); // never picked automatically
  assert.equal(pickVision({ groqKey: 'g', geminiKey: 'm' }), 'gemini');
  assert.equal(pickVision({ groqKey: 'g' }), 'groq');
  assert.equal(pickVision({ apiKey: 'c' }), null);
});
test('F27-H2 newest stable flash-lite (else flash) model is chosen from the list', () => {
  const ids = ['models/gemini-2.5-flash', 'models/gemini-2.5-pro', 'models/gemini-3.0-flash', 'models/gemini-3.0-flash-lite',
    'models/gemini-3.5-flash-preview-09', 'models/gemini-2.0-flash-exp', 'models/embedding-001', 'models/gemini-3.0-flash-image'];
  assert.equal(bestGeminiModel(ids), 'gemini-3.0-flash-lite');
  assert.equal(bestGeminiModel(['models/gemini-2.5-flash', 'models/gemini-3.0-flash']), 'gemini-3.0-flash'); // no lite -> newest flash
  assert.equal(bestGeminiModel(['models/gemini-3.5-flash-lite', 'models/gemini-3.8-flash', 'models/gemini-3.1-flash-lite-preview']), 'gemini-3.5-flash-lite');
  assert.equal(bestGeminiModel(['models/gemini-2.5-pro']), null);
  assert.equal(bestGeminiModel(), null);
});

test('F26-H1 game-help questions are recognised', () => {
  for (const t of ['Wie komm ich an diesem Boss vorbei?', 'Wo finde ich den Schlüssel?', 'Hilf mir mal bei der Quest', 'Gib mir Tipps für Malenia',
    'Ich komm nicht weiter', 'Was ist der beste Build für Magier?', 'Wie besiege ich den?',
    'How do I beat this boss?', 'Where can I find the key?', 'Give me tips for Malenia', "I'm stuck"]) assert.equal(isGameHelp(t), true, t);
});
test('F26-N1 normal chat is not treated as game help', () => {
  for (const t of ['Roaste mich', 'Öffne Discord', 'Wie geht es dir?', 'Mach Musik an', 'Was siehst du?', '', 'Roast me', 'Open Discord', 'How are you?']) assert.equal(isGameHelp(t), false, t);
});

test('F13-H1 wake word alone', () => {
  for (const t of ['Hey Buddy!', 'Hey, buddy!', 'hallo buddy', 'Buddy?', 'Okay Buddy.']) assert.deepEqual(parseWake(t), { rest: '' }, t);
});
test('F13-H2 wake word plus command in one sentence', () => {
  assert.deepEqual(parseWake('Hey Buddy, öffne Discord.'), { rest: 'öffne Discord' });
  assert.deepEqual(parseWake('Hey, Buddy, EFnet Discord'), { rest: 'EFnet Discord' });
});
test('F13-N1 normal sentences do not wake him', () => {
  for (const t of ['Ich spiele heute Fortnite mit meinen Freunden.', 'Das war ein guter Stream.', 'Mein Kumpel heißt Bud.', '']) assert.equal(parseWake(t), null, t);
});
test('F13-E1 accents and emoji around the wake word', () => {
  assert.deepEqual(parseWake('😂 Hey Buddy, spiel Musik für Jürgen'), { rest: 'spiel Musik für Jürgen' });
});

test('F15-H1 mood tag drives the face and is not spoken', () => {
  assert.deepEqual(parseMood('[lachen] Haha, du Noob.'), { mood: 'laugh', text: 'Haha, du Noob.' });
  assert.deepEqual(parseMood('[überrascht] Echt jetzt?'), { mood: 'surprised', text: 'Echt jetzt?' });
  assert.deepEqual(parseMood('[Sauer] Lass das.'), { mood: 'angry', text: 'Lass das.' });
});
test('F15-H2 English mood tags work too', () => {
  assert.deepEqual(parseMood('[laugh] Ha.'), { mood: 'laugh', text: 'Ha.' });
});
test('F15-E1 unknown, missing or stray tags', () => {
  assert.deepEqual(parseMood('[normal] Okay.'), { mood: null, text: 'Okay.' });
  assert.deepEqual(parseMood('Ohne Tag.'), { mood: null, text: 'Ohne Tag.' });
  assert.deepEqual(parseMood('Mitten [lachen] im Satz.'), { mood: null, text: 'Mitten im Satz.' });
  assert.deepEqual(parseMood('[lachen]'), { mood: 'laugh', text: 'Hm.' });
  assert.deepEqual(parseMood(''), { mood: null, text: 'Hm.' });
});

test('F03-N1 only web links can be opened', () => {
  assert.equal(isWebUrl('https://www.youtube.com/results?search_query=lofi'), true);
  for (const u of ['file:///C:/Windows/System32/cmd.exe', 'javascript:alert(1)', 'ms-settings:', 'C:\\evil.exe', 'https://a b', '']) assert.equal(isWebUrl(u), false, u);
});
test('F03-N2 process names cannot smuggle extra arguments', () => {
  assert.equal(exeName('obs64'), 'obs64.exe');
  assert.equal(exeName('Discord.exe'), 'Discord.exe');
  for (const p of ['obs64 /F /T', 'a & del *', '../x', '', 'x'.repeat(61)]) {
    const r = exeName(p);
    assert.ok(r === null || /^[\w .-]+\.exe$/.test(r), p);
  }
  assert.equal(exeName('a & del *'), null);
});
test('F03-H1 app search prefers exact, then shortest match', () => {
  const s = [{ name: 'OBS Studio' }, { name: 'OBS Studio (32bit)' }, { name: 'Discord' }, { name: 'Discord PTB' }];
  assert.equal(findApp(s, 'discord').name, 'Discord');
  assert.equal(findApp(s, 'obs').name, 'OBS Studio');
  assert.equal(findApp(s, 'Spotify'), null);
  assert.equal(findApp(s, '  '), null);
});

const { t, langOf } = require('./i18n');
test('I18N-H1 English by default, German when picked, unknown falls back to English', () => {
  assert.equal(langOf(undefined), 'en');
  assert.equal(langOf('xx'), 'en');
  assert.equal(t(undefined, 'save'), 'Save');
  assert.equal(t('de', 'save'), 'Speichern');
  assert.equal(t('de', 'game.hud', { score: 3, left: 10 }), 'Treffer: 3 · noch 10 s');
});
test('I18N-H2 every German text exists in English and the other way round', () => {
  const { STRINGS } = require('./i18n');
  assert.deepEqual(Object.keys(STRINGS.de).sort(), Object.keys(STRINGS.en).sort());
});
