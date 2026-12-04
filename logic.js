// Pure helpers used by main.js, kept here so they can be tested without Electron (see logic.test.js).

// "Hey Buddy, öffne Discord" -> { rest: "öffne Discord" }; no wake word -> null.
const WAKE = /\b(?:(?:hey|hi|hallo|ok(?:ay)?|ey|he)[\s,!.]*)?(?:buddy|baddy|baddi|buddi|budi|bady|body)\b[\s,!.]*/i;
function parseWake(text) {
  const m = String(text || '').match(WAKE);
  if (!m) return null;
  return { rest: text.slice(m.index + m[0].length).replace(/^[\s,.!?]+|[\s.]+$/g, '') };
}

// "[lachen] Haha, du Noob." -> { mood: 'laugh', text: 'Haha, du Noob.' }. Any [tags] are never spoken.
const MOODS = { lachen: 'laugh', sauer: 'angry', 'überrascht': 'surprised', verliebt: 'love', traurig: 'sad' };
function parseMood(reply) {
  const tag = String(reply || '').match(/^\s*\[([^\]]+)\]/);
  const mood = tag ? MOODS[tag[1].trim().toLowerCase()] || null : null;
  const text = String(reply || '').replace(/\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim() || 'Hm.';
  return { mood, text };
}

// Only plain web links may be opened (no file:, javascript:, ms-settings: ...).
const isWebUrl = url => /^https?:\/\/[^\s]+$/i.test(String(url || ''));

// Process names for taskkill: letters, digits, space, dot, dash, underscore only.
function exeName(name) {
  const p = String(name || '').trim();
  if (!/^[\w .-]{1,60}$/.test(p)) return null;
  return /\.exe$/i.test(p) ? p : p + '.exe';
}

// Best shortcut for an app name: exact match first, then the shortest name containing it.
function findApp(shortcuts, name) {
  const q = String(name || '').toLowerCase().trim();
  if (!q) return null;
  return shortcuts.find(s => s.name.toLowerCase() === q)
    || shortcuts.filter(s => s.name.toLowerCase().includes(q)).sort((a, b) => a.name.length - b.name.length)[0]
    || null;
}

// "Wie komm ich an dem Boss vorbei?" -> true. Such questions always get a web search, so tips are never made up.
const HELP = /\b(wie (komm|schaff|besieg|bekomm|krieg|find|mach|lös|loes|überleb|craft|bau)\w*|wo (find|bekomm|krieg|ist)\w*|hilf\w*|tipps?|guide|walkthrough|lösung|loesung|build|skillung|boss\w*|quest\w*|rätsel|raetsel|komm (ich )?nicht (weiter|vorbei))\b/i;
const isGameHelp = text => HELP.test(String(text || ''));

// Which AI thinks: the one picked in the settings if its key is there, otherwise Groq, Gemini, Claude in that order.
// Groq first: in tests it called the tools reliably; Gemini Lite sometimes said "done" without doing it.
// Gemini still does the seeing and aiming (pickVision), where it was pixel-exact.
function pickBrain(cfg = {}) {
  // Ollama needs no key; it is used only when picked in the settings (we can't know it is installed).
  const has = { gemini: !!cfg.geminiKey, groq: !!cfg.groqKey, claude: !!cfg.apiKey, ollama: cfg.brain === 'ollama' };
  if (has[cfg.brain]) return cfg.brain;
  return ['groq', 'gemini', 'claude'].find(b => has[b]) || null;
}
// Which AI looks at the screen (needs images): Gemini if there, else Groq's vision model.
const pickVision = (cfg = {}) => (cfg.geminiKey ? 'gemini' : cfg.groqKey ? 'groq' : null);

// From Gemini's model list: the newest stable "flash-lite" chat model, else the newest "flash".
// Lite answered in ~1 s and passed every brain test; the big flash models were overloaded (503, 15 s+).
function bestGeminiModel(ids = []) {
  const clean = ids.map(id => String(id).replace(/^models\//, ''));
  const ver = id => parseFloat(id.match(/^gemini-(\d+(?:\.\d+)?)/)[1]);
  const newest = re => clean.filter(id => re.test(id)).sort((a, b) => ver(b) - ver(a))[0];
  return newest(/^gemini-\d+(\.\d+)?-flash-lite$/) || newest(/^gemini-\d+(\.\d+)?-flash$/) || null;
}

// Clicks that buy, pay, delete, install or send something always need a spoken "yes" first,
// whatever the AI decides (in a test, one brain clicked "In den Warenkorb" without asking).
const RISKY = /(kauf|bezahl|zahlung|zahlen|checkout|kasse|bestell|order|purchase|buy|warenkorb|cart|abonn|subscribe|lösch|loesch|delete|entfern|remove|deinstall|uninstall|install|send|absend|abschick|post|veröffentlich|publish|teilen|share|überweis|transfer|spende|donat|bestätig|confirm)/i;
const isRiskyClick = target => RISKY.test(String(target || ''));

function bossCommand(text, active) {
  const command = text.toLowerCase().replace(/[^\p{L}\s-]/gu, ' ').trim().replace(/\s+/g, ' ')
    .replace(/^(?:hey )?buddy\s+/, '');
  if (/^(?:das ist der letzte versuch|bosskampf(?:-modus)? starten)$/.test(command)) return 'start';
  if (!active) return null;
  if (/^(?:wieder tot|schon wieder tot|nächster versuch)$/.test(command)) return 'retry';
  if (/^(?:geschafft|boss besiegt|boss ist besiegt)$/.test(command)) return 'win';
  if (/^bosskampf(?:-modus)? beenden$/.test(command)) return 'stop';
  return null;
}

module.exports = { parseWake, parseMood, isWebUrl, exeName, findApp, isGameHelp, pickBrain, pickVision, bestGeminiModel, isRiskyClick, bossCommand, MOODS };
