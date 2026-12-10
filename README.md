# FX Bro

Editor für Game-Boy-Soundeffekte für Windows – auf Deutsch, umschaltbar auf Englisch.
Der Klang entsteht in einem Nachbau des Game-Boy-Soundchips; fertige Effekte lassen sich als WAV
in jeder Engine, in Videos usw. verwenden.

> Stand: **Phase 2** – Klang-Engine, Editor, Projekte mit mehreren Effekten, Generator.
> Windows-Installer, automatische Updates und GB-Studio-Export folgen.

## Funktionen

- **Alle 4 Kanäle:** K1 Puls mit Sweep (Tonhöhe gleiten), K2 Puls, K3 Wave (eigene Wellenform zeichnen), K4 Rauschen
- **Schritte:** bis zu 64 Schritte, jeder dauert 1–255 Game-Boy-Frames (≈ 16,7 ms)
- **Aktionen pro Kanal und Schritt:** Weiter · Anschlagen · Ändern (ohne Neuanschlag) · Aus
- **Einstellungen:** Tonhöhe + Feinstimmung, Pulsbreite, Lautstärke, Hüllkurve, Panorama, Sweep, Rauschart
- **GB-Studio-kompatibel:** Schalter, der nur K2 und K4 benutzt (K1 und K3 werden stummgeschaltet)
- **Anzeige:** Übersicht des ganzen Effekts mit Abspielposition und ein Oszilloskop pro Kanal
- **Abspielen** (Leertaste), Schleife, Lautstärke · **WAV-Export** (16 Bit, Stereo, normalisiert)
- **Projekte:** bis zu 100 Effekte pro Projekt in einer Liste (neu, duplizieren, löschen, sortieren),
  gespeichert als `.fxbro`-Datei (JSON); ungespeicherte Änderungen werden beim Schließen abgefragt
- **Rückgängig / Wiederholen** für alle Änderungen
- **Generator:** Münze, Sprung, Laser, Explosion, Treffer, Power-up, Blip, Zufall – plus „Variieren“
  für kleine zufällige Abwandlungen; im GB-Studio-Modus nur mit Kanal 2 und 4
- **Beispiele:** Münze, Sprung, Laser, Explosion, Treffer, Power-up, Blubb
- Automatische Sicherung des aktuellen Effekts, helles/dunkles Design, Deutsch/Englisch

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

## Entwickeln

```bash
npm install
npm start        # startet das Programm
npm test         # prüft Klang-Engine, Projektdateien und Generator
```

`src/index.html` läuft auch direkt im Browser (ohne Electron).
