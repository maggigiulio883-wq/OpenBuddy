# OpenBuddy – Anleitung

OpenBuddy ist ein kleiner Waschbär mit lila Headset, der auf deinem Bildschirm wohnt. Du redest mit ihm, er antwortet mit Stimme, roastet dich, hilft dir beim Zocken und kann deinen PC steuern.

Läuft auf **Windows 10 und 11**.

---

## 1. Installieren

### Variante A: fertige exe (am einfachsten)

1. Lade `Buddy.exe` unter **Releases** herunter.
2. Leg sie in einen eigenen Ordner, z. B. `Dokumente\OpenBuddy`. Dort speichert Buddy später auch seine Einstellungen.
3. Doppelklick auf `Buddy.exe`.
   - Windows warnt beim ersten Start vielleicht („Der Computer wurde geschützt“), weil die exe nicht signiert ist. Klick dann auf **Weitere Informationen → Trotzdem ausführen**.
4. Buddy erscheint unten rechts, und das Einstellungsfenster öffnet sich automatisch mit einer **Begrüßung**: Gib dort deinen **Namen** ein (Pflicht) und am besten gleich einen Key (siehe nächster Abschnitt). Nach dem Speichern begrüßt Buddy dich mit Namen.

### Variante B: aus dem Quellcode

Du brauchst [Node.js](https://nodejs.org) (Version 20 oder neuer).

```powershell
git clone https://github.com/maggigiulio883-wq/OpenBuddy.git
cd OpenBuddy
npm install
npm start
```

Eigene exe bauen: `npm run dist` → die Datei liegt danach in `dist\Buddy.exe`.

---

## 2. Gehirn einrichten (kostenlos)

Buddy braucht mindestens **einen** Key. Alles wird im Einstellungsfenster eingetragen (Rechtsklick auf Buddy → **Einstellungen …**) und nur auf deinem PC gespeichert.

| Key | wofür | wo bekommst du ihn |
|---|---|---|
| **Groq** (empfohlen) | Denken, Zuhören, „Hey Buddy“, Websuche | [console.groq.com](https://console.groq.com) → API Keys |
| **Gemini** | Bildschirm sehen, genau klicken | [aistudio.google.com](https://aistudio.google.com) → Get API key |
| **Fish Audio** (optional) | schönere Stimme | [fish.audio](https://fish.audio) → API Keys |
| **Claude** (optional, kostet) | Denken | [console.anthropic.com](https://console.anthropic.com) |

**Empfehlung:** Groq + Gemini eintragen und bei „Wer denkt?“ **Automatisch** lassen. Dann denkt Groq und Gemini sieht.

> Gib deine Keys niemals weiter und lade deine `config.json` nirgends hoch.

### Ohne Limit: Ollama (läuft auf deinem PC)

1. [Ollama](https://ollama.com/download) installieren.
2. In PowerShell: `ollama pull qwen3:8b` (etwa 5 GB).
3. In Buddys Einstellungen bei „Wer denkt?“ **Ollama** wählen.

Ollama braucht keinen Key und hat kein Limit, ist aber langsamer (etwa 10 Sekunden pro Antwort) und braucht eine Grafikkarte mit etwa 8 GB. Läuft Ollama nicht, antwortet automatisch Groq.

---

## 3. Mit Buddy reden

- **„Hey Buddy“** sagen, kurz warten, dann deinen Satz. Oder in einem Rutsch: „Hey Buddy, öffne Discord“.
- **F8** drücken oder **Buddy anklicken**, dann sprechen. Wenn du eine kurze Pause machst, weiß er, dass du fertig bist.
- Während er denkt, zeigt seine Sprechblase, was er verstanden hat.

**Beispiele:**

| du sagst | Buddy macht |
|---|---|
| „Roaste mich“ | macht dich (liebevoll) fertig |
| „Öffne OBS“ | startet OBS |
| „Mach lauter“ / „Nächstes Lied“ | Lautstärke und Musik |
| „Was siehst du?“ | beschreibt deinen Bildschirm |
| „Wie komm ich an dem Boss vorbei?“ | guckt aufs Spiel und sucht im Web |
| „Klick ins Suchfeld und such nach Minecraft“ | bewegt die Maus, klickt, tippt |
| „Schreib Max auf Discord, dass ich später komme“ | liest die Nachricht vor und schickt sie **erst nach deinem „Ja“** |
| „Merk dir, ich spiele am liebsten Valorant“ | merkt es sich dauerhaft |
| „Zieh dir eine Krone an“ | wechselt sein Outfit |
| „Lass Whack-a-Buddy spielen“ | startet das Minispiel |

---

## 4. Bedienung mit der Maus

Für einen Bosskampf sag **„Buddy, das ist der letzte Versuch“** oder wähle per Rechtsklick **Bosskampf → Starten**. Buddy holt Popcorn und zeigt die Versuchszahl. Sag **„Wieder tot“**, um hochzuzählen, oder **„Geschafft“** für Konfetti und die Anzahl deiner Versuche. Mit **„Bosskampf beenden“** kannst du jederzeit aufhören. Du findest diese Aktionen auch im Rechtsklickmenü.

- **Ziehen:** Buddy verschieben
- **Klick:** mit ihm reden
- **Doppelklick:** er tanzt
- **Rechtsklick:** Menü (Zuhören, „Was siehst du?“, Modus, Whack-a-Buddy, Tanzen, Schlafen, Einstellungen, Beenden)

---

## 5. Einstellungen

- **Du:** dein Name und „Über dich“. Je mehr Buddy über dich weiß, desto besser die Roasts.
- **Buddy:** Persönlichkeit (**Frech**, **Chill**, **Süß**) und Outfit (Hüte, Brillen, Hoodie, Fliege).
- **Stimme:** Fish-Audio-Key und Stimme wählen, „Stimme testen“.
- **Gehirn:** Keys und „Wer denkt?“.
- **Funktionen** (jede einzeln an/aus):
  - Auf „Hey Buddy“ hören
  - Maus & Tastatur steuern
  - Tod-Roasts (beim Zocken)
  - Von sich aus reden
  - Rumlaufen
  - Mit Windows starten
- **Gedächtnis:** alles, was Buddy sich gemerkt hat. Hier kannst du Einträge löschen oder neue hinzufügen.

---

## 6. Sicherheit

- Buddy klickt **nie** ohne dein „Ja“ auf Kaufen, Bezahlen, Warenkorb, Bestellen, Löschen, Installieren, Senden oder Absenden. Das ist fest im Code eingebaut, egal welche KI gerade denkt.
- Discord-Nachrichten schickt er nur nach deinem „Ja“.
- Passwörter und Kartendaten tippt er nicht.
- Maus- und Tastatursteuerung lässt sich in den Einstellungen komplett ausschalten.
- Deine Keys, Einstellungen und Erinnerungen liegen nur auf deinem PC (`config.json` und `memory.json` neben der exe).

**Was an Dienste geht:** Sprachschnipsel gehen an Groq (Whisper), Screenshots beim „Gucken“ an Gemini bzw. Groq, und deine Fragen an das gewählte Gehirn. Mit Ollama bleibt das Denken komplett auf deinem PC.

---

## 7. Probleme

| Problem | Lösung |
|---|---|
| „Mir fehlt mein Gehirn“ | In den Einstellungen einen Groq-, Gemini- oder Claude-Key eintragen. |
| „Limit aufgebraucht“ / „zu viel auf einmal“ | Groq-Gratislimit erreicht. Kurz warten, oder Ollama einrichten. |
| „Gemini ist gerade überlastet“ | Passiert bei Google manchmal. Buddy nimmt dann automatisch Groq. |
| Er reagiert nicht auf „Hey Buddy“ | Prüfen, ob ein Groq-Key eingetragen ist und der Schalter an ist. Deutlich „Hey Buddy“ sagen, dann kurz Pause. |
| F8 geht nicht | Ein anderes Programm benutzt F8. Klick Buddy stattdessen an. |
| Er spricht mit der falschen Stimme | In den Einstellungen bei „Stimme“ eine feste Stimme wählen. |
| Fish-Fehler 402 | Kein Fish-Guthaben. In der `config.json` `"fishModel": "s2.1-pro-free"` eintragen. |
| Er findet beim Klicken nichts | Für Maus-Steuerung braucht er einen **Gemini**-Key. Beschreib das Ziel genauer („der blaue Anmelden-Button oben rechts“). |

---

## 8. Für Entwickler

```powershell
node --test           # Logik-Tests, ohne Internet
npx playwright test   # Fenster, Einstellungen, Spiel, App-Start
```

Tests mit echten Keys (`brain.live.js`, `e2e/hands.spec.js`) lesen die Keys aus einer Datei, die du mit `BUDDY_CONFIG` angibst. Sie schreiben nie in die `config.json` im Projekt.

Viel Spaß mit Buddy! 🦝
