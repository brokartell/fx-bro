# FX Bro

Editor für 8-Bit-Soundeffekte im Game-Boy-Klang – für GB Studio und jede andere Engine. Für Windows und im Browser, auf Deutsch, umschaltbar auf Englisch.
Der Klang entsteht in einem Nachbau des Game-Boy-Soundchips; fertige Effekte lassen sich als WAV
in jeder Engine, in Videos usw. verwenden.

> Stand: **Phase 4** – Windows-Programm mit automatischen Updates und Export für GB Studio.

## Download

Die neueste Version liegt unter [Releases](https://github.com/brokartell/fx-bro/releases/latest):

| Datei | Wofür |
|---|---|
| **FX-Bro-Setup.exe** | Installer mit Startmenü- und Desktop-Verknüpfung, aktualisiert sich selbst (empfohlen) |
| **FX-Bro-Portable.exe** | Eine einzelne EXE ohne Installation |
| **FX-Bro-Windows.zip** | Zum Entpacken, dann *FX Bro.exe* starten |

FX Bro ist nicht digital signiert: Beim ersten Start zeigt Windows evtl. die SmartScreen-Warnung –
*„Weitere Informationen“* → *„Trotzdem ausführen“*.

## Funktionen

- **Alle 4 Kanäle:** K1 Puls mit Sweep (Tonhöhe gleiten), K2 Puls, K3 Wave (eigene Wellenform zeichnen), K4 Rauschen
- **Schritte:** bis zu 64 Schritte, jeder dauert 1–255 Game-Boy-Frames (≈ 16,7 ms)
- **Aktionen pro Kanal und Schritt:** Weiter · Anschlagen · Ändern (ohne Neuanschlag) · Aus
- **Einstellungen:** Tonhöhe + Feinstimmung, Pulsbreite, Lautstärke, Hüllkurve, Panorama, Sweep, Rauschart
- **GB-Studio-kompatibel** (Menü Sound): nur K2 und K4 benutzen (K1 und K3 werden stummgeschaltet)
- **Anzeige:** Übersicht des ganzen Effekts mit Abspielposition und ein Oszilloskop pro Kanal
- **Abspielen** (Leertaste), Schleife, Lautstärke · **WAV-Export** (16 Bit, Stereo, normalisiert)
- **VGM-Export für GB Studio**, einzeln oder alle Effekte auf einmal
- **Projekte:** bis zu 100 Effekte pro Projekt in einer Liste (neu, duplizieren, löschen, sortieren),
  gespeichert als `.fxbro`-Datei (JSON); ungespeicherte Änderungen werden beim Schließen abgefragt
- **Rückgängig / Wiederholen** für alle Änderungen
- **Generator:** Münze, Sprung, Laser, Explosion, Treffer, Power-up, Blip, Zufall – plus „Variieren“
  für kleine zufällige Abwandlungen; im GB-Studio-Modus nur mit Kanal 2 und 4
- **Beispiele:** Münze, Sprung, Laser, Explosion, Treffer, Power-up, Blubb
- Automatische Sicherung des aktuellen Effekts, helles/dunkles Design, Deutsch/Englisch

## Effekte in GB Studio benutzen

1. In FX Bro **Exportieren → VGM für GB Studio** (oder *Alle Effekte als VGM …*).
2. Die `.vgm`-Datei in den Ordner `assets/sounds` des GB-Studio-Projekts legen (GB Studio 3.1 oder neuer).
3. In GB Studio mit dem Ereignis **„Play Sound Effect“** abspielen.

Hinweise:
- VGM-Effekte dürfen alle 4 Kanäle benutzen. GB Studio schaltet während des Effekts nur die Musik
  auf den Kanälen ab, die der Effekt wirklich benutzt – FX Bro zeigt beim Export an, welche das sind.
- Panorama (links/rechts) wird nicht übernommen, weil es in GB Studio die Musik mit verändern würde.
- **Sound → GB-Studio-kompatibel** beschränkt auf Kanal 2 und 4 (wie FX-Hammer-Effekte). So bleiben
  Kanal 1 und 3 für die Musik frei. Für den VGM-Export ist er nicht nötig.

## Tastenkürzel

| Taste | Wirkung |
| --- | --- |
| Strg+N / Strg+O / Strg+S | Neues Projekt / Öffnen / Speichern |
| Strg+Umschalt+S | Speichern unter |
| Strg+Z / Strg+Y | Rückgängig / Wiederholen |
| Bild↑ / Bild↓ | Voriger / nächster Effekt |
| Leertaste | Abspielen / Stoppen |
| Pfeiltasten | Feld wählen |
| Enter / Doppelklick | Feld anschlagen ↔ weiter |
| Entf | Feld auf „weiter“ setzen |
| Einfg | Schritt einfügen |
| Strg+D | Schritt duplizieren |
| Strg+Entf | Schritt löschen |

## Neue Version veröffentlichen

1. In `package.json` die `version` erhöhen und in `CHANGELOG.md` einen Abschnitt `## x.y.z` anlegen.
2. Nach `main` bringen (Pull Request mergen).
3. Der Workflow *Release veröffentlichen* baut Installer, portable EXE und ZIP und legt das Release an.
   Installierte Versionen finden das Update danach automatisch.

Jeder Push auf einen Branch baut außerdem einen Test-Build (*Actions* → Lauf → *Artifacts*).

## Entwickeln

```bash
npm install
npm start        # startet das Programm
npm test         # prüft Klang-Engine, Projektdateien, Generator und VGM-Export
npm run dist     # baut Installer, portable EXE und ZIP (auf Windows)
npm run icon     # erzeugt das Programm-Symbol neu (scripts/make-icon.js)
```

`src/index.html` läuft auch direkt im Browser (ohne Electron).
