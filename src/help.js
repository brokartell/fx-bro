/* FX Bro – Texte für Hilfe → Anleitung, Tastenkürzel und „Was ist neu?“ (Deutsch und Englisch).
   Aufbau wie bei Pixel Bro. Neue Version mit echten Neuerungen: oben in WHATS_NEW einen Eintrag ergänzen (de + en)
   und APP_VERSION in app.js anpassen. Reiner Feinschliff braucht keinen Eintrag. */
(function (root) {
  'use strict';

  const WHATS_NEW = [
    { v: '0.7.0', de: '13 neue Sorten im Generator', en: '13 new kinds in the generator',
      itemsDe: ['Neu: <b>Landung, Schritt, Schlag, Aufheben, Heilen, Truhe, Tür, Teleport, Platsch, Alarm, Bestätigen, Abbrechen</b> und <b>Sprechen</b>',
        'Die Knöpfe sind jetzt in fünf <b>Reiter</b> sortiert: Aktion · Dinge · Welt · Menü · Jingles',
        'Jeder Klick würfelt einen neuen Sound dieser Art – einfach klicken, bis einer passt',
        'Alle neuen Sorten nutzen nur Kanal 2 und 4 und klingen damit auch in GB Studio'],
      itemsEn: ['New: <b>Landing, Footstep, Punch, Pick up, Heal, Chest, Door, Teleport, Splash, Alarm, Confirm, Cancel</b> and <b>Talk</b>',
        'The buttons are now sorted into five <b>tabs</b>: Action · Items · World · Menu · Jingles',
        'Every click rolls a new sound of that kind – just keep clicking until one fits',
        'All new kinds only use channels 2 and 4, so they also sound right in GB Studio'] },
    { v: '0.6.0', de: 'Melodien & Jingles', en: 'Melodies & jingles',
      itemsDe: ['<b>Noten über die Tastatur</b> eingeben wie auf einem Klavier – jede Note springt einen Schritt weiter, am Ende kommt ein neuer Schritt dazu',
        '<b>Klaviatur</b> unter der Tonhöhe: Note einfach anklicken statt am Regler zu suchen',
        '<b>1</b> = Pause, <b>+ / −</b> = Oktave, <b>„Für alle Schritte“</b> gibt der Melodie ein gleichmäßiges Tempo',
        'Neu im Generator: die Jingles <b>Geschafft</b> und <b>Game Over</b>',
        'Bis zu <b>128 Schritte</b> pro Effekt (vorher 64) – mehr dazu unter Hilfe → Anleitung → Melodien & Jingles'],
      itemsEn: ['<b>Enter notes with the keyboard</b> like on a piano – each note moves one step on, at the end a new step is added',
        '<b>Piano</b> under the pitch: just click a note instead of hunting with the slider',
        '<b>1</b> = rest, <b>+ / −</b> = octave, <b>“For all steps”</b> gives the melody an even tempo',
        'New in the generator: the jingles <b>Victory</b> and <b>Game over</b>',
        'Up to <b>128 steps</b> per effect (was 64) – more under Help → Guide → Melodies & jingles'] },
    { v: '0.5.4', de: 'Übersicht in Kanalfarben', en: 'Overview in channel colours',
      itemsDe: ['Die <b>Übersicht</b> unten zeigt jetzt die Lautstärke jedes Kanals in seiner Farbe – man sieht, wann welcher Kanal spielt und wie er ausklingt',
        'K1–K4 stehen neben den kleinen Oszilloskopen statt in der Welle',
        'Namensfeld oben so breit wie die Effekte-Liste, Hilfe-Fenster ohne waagerechten Schieberegler'],
      itemsEn: ['The <b>overview</b> at the bottom now shows each channel\'s volume in its colour – you can see when each channel plays and how it fades',
        'C1–C4 are now next to the small oscilloscopes instead of on the wave',
        'Name field at the top as wide as the effect list, help windows without a horizontal scrollbar'] },
    { v: '0.5.3', de: 'Hilfe mit Anleitung', en: 'Help with a guide',
      itemsDe: ['<b>Hilfe → Anleitung</b> erklärt FX Bro Schritt für Schritt – von den Schritten und Kanälen bis zum Export für GB Studio',
        '<b>Hilfe → Tastenkürzel</b> (F1) zeigt alle Tasten auf einen Blick',
        '<b>Hilfe → Was ist neu?</b> – dieses Fenster erscheint nach jedem Update einmal von selbst'],
      itemsEn: ['<b>Help → Guide</b> explains FX Bro step by step – from steps and channels to exporting for GB Studio',
        '<b>Help → Keyboard shortcuts</b> (F1) shows all keys at a glance',
        '<b>Help → What\'s new?</b> – this window appears once by itself after every update'] },
    { v: '0.5.1', de: 'Neues Gesicht', en: 'A new face',
      itemsDe: ['Neues Programm-Symbol: der Bro aus Pixel Bro mit lila <b>Kopfhörern</b>',
        '„Über FX Bro“ aufgeräumt wie bei Pixel Bro – ein Klick auf den Namen oben in der Mitte öffnet es'],
      itemsEn: ['New app icon: the Bro from Pixel Bro wearing purple <b>headphones</b>',
        '“About FX Bro” tidied up like in Pixel Bro – click the name at the top centre to open it'] },
    { v: '0.5.0', de: 'Menüleiste wie bei Pixel Bro', en: 'Menu bar like Pixel Bro',
      itemsDe: ['Oben links <b>Datei · Bearbeiten · Sound · Ansicht · Hilfe</b>',
        '<b>GB-Studio-kompatibel</b> steht jetzt im Menü <b>Sound</b> (Haken = an), Sprache und Design unter <b>Ansicht</b>'],
      itemsEn: ['Top left: <b>File · Edit · Sound · View · Help</b>',
        '<b>GB Studio compatible</b> is now in the <b>Sound</b> menu (tick = on), language and theme are under <b>View</b>'] },
    { v: '0.4.0', de: 'Export für GB Studio', en: 'Export for GB Studio',
      itemsDe: ['Effekte als <b>VGM</b>, die GB Studio (ab 3.1) direkt als Soundeffekt einliest – mit allen 4 Kanälen',
        'Export-Menü: WAV oder VGM, ein Effekt oder alle auf einmal in einen Ordner'],
      itemsEn: ['Effects as <b>VGM</b> that GB Studio (3.1 and later) reads straight in as a sound effect – with all 4 channels',
        'Export menu: WAV or VGM, one effect or all of them at once into a folder'] },
  ];

  const SHORTCUTS = [
    ['Leertaste', 'Space', 'Abspielen / Stoppen', 'Play / stop'],
    ['Pfeiltasten', 'Arrow keys', 'Feld wählen', 'Select a cell'],
    ['Enter · Doppelklick', 'Enter · double-click', 'Feld anschlagen ↔ weiter', 'Toggle cell between trigger and continue'],
    ['Entf', 'Delete', 'Feld auf „weiter“ setzen', 'Set cell to “continue”'],
    ['Einfg', 'Insert', 'Schritt einfügen', 'Insert step'],
    ['Strg+D', 'Ctrl+D', 'Schritt duplizieren', 'Duplicate step'],
    ['Strg+Entf', 'Ctrl+Delete', 'Schritt löschen', 'Delete step'],
    ['Bild↑ / Bild↓', 'Page Up / Page Down', 'Voriger / nächster Effekt', 'Previous / next effect'],
    ['Doppelklick auf Effekt', 'Double-click an effect', 'Effekt abspielen', 'Play the effect'],
    ['Klick in die Übersicht', 'Click the overview', 'Zu diesem Schritt springen', 'Jump to that step'],
    ['Strg+Z / Strg+Y', 'Ctrl+Z / Ctrl+Y', 'Rückgängig / Wiederholen', 'Undo / redo'],
    ['Strg+N / Strg+O', 'Ctrl+N / Ctrl+O', 'Neues Projekt / Projekt öffnen', 'New project / open project'],
    ['Strg+S / Strg+Umschalt+S', 'Ctrl+S / Ctrl+Shift+S', 'Speichern / Speichern unter', 'Save / save as'],
    ['Esc', 'Esc', 'Eingabefeld oder Menü verlassen', 'Leave an input field or menu'],
    ['Y X C V B N M (S D G H J)', 'Z X C V B N M (S D G H J)', 'Noten eingeben – untere Oktave', 'Enter notes – lower octave'],
    ['Q W E R T Z U I (2 3 5 6 7)', 'Q W E R T Y U I (2 3 5 6 7)', 'Noten eingeben – obere Oktave', 'Enter notes – upper octave'],
    ['1', '1', 'Pause (Kanal aus)', 'Rest (channel off)'],
    ['+ / −', '+ / −', 'Oktave höher / tiefer', 'Octave up / down'],
    ['F1', 'F1', 'Diese Liste', 'This list'],
  ];

  const GUIDE = [
    { id: 'start', de: 'Erste Schritte', en: 'Getting started',
      deBody: `<p class="gd-lead">FX Bro ist ein Editor für 8-Bit-Soundeffekte im Game-Boy-Klang – für GB Studio und jede andere Engine.</p>
        <div class="gd-steps">
          <div><b>1</b><p><b>Effekt bauen:</b> Links im <b>Generator</b> z. B. „Münze“ klicken, ein <b>Beispiel</b> laden oder selbst Schritt für Schritt bauen.</p></div>
          <div><b>2</b><p><b>Anhören</b> mit der <b>Leertaste</b> oder „Abspielen“. „Schleife“ spielt ihn immer wieder, während du Werte änderst.</p></div>
          <div><b>3</b><p><b>Exportieren</b> oben rechts: als <b>VGM</b> für GB Studio oder als <b>WAV</b> für alles andere.</p></div>
        </div>
        <h4>Das Fenster</h4>
        <ul><li><b>Oben:</b> Menüs, Rückgängig/Wiederholen und Exportieren – darunter Name des Effekts, Abspielen, Schleife und Lautstärke der Vorschau</li>
          <li><b>Links:</b> alle Effekte des Projekts, darunter Generator, „Variieren“ und Beispiele</li>
          <li><b>Mitte:</b> die <b>Schritte</b> – eine Zeile pro Schritt, eine Spalte pro Kanal</li>
          <li><b>Rechts:</b> die Einstellungen des gewählten Feldes (Tonhöhe, Lautstärke, Hüllkurve …)</li>
          <li><b>Unten:</b> die Übersicht des ganzen Effekts – die Lautstärke jedes Kanals in seiner Farbe, mit Abspielposition – und daneben ein Oszilloskop pro Kanal</li></ul>
        <h4>Gut zu wissen</h4>
        <ul><li>Alles lässt sich mit <b>Strg+Z</b> rückgängig machen</li>
          <li>Deine Arbeit wird automatisch gesichert – auch ohne Speichern ist sie beim nächsten Start wieder da</li>
          <li>Sprache und helles/dunkles Design stellst du unter <b>Ansicht</b> um</li></ul>`,
      enBody: `<p class="gd-lead">FX Bro is an editor for 8-bit sound effects with the Game Boy sound – for GB Studio and any other engine.</p>
        <div class="gd-steps">
          <div><b>1</b><p><b>Build an effect:</b> click e.g. “Coin” in the <b>generator</b> on the left, load an <b>example</b> or build it step by step yourself.</p></div>
          <div><b>2</b><p><b>Listen</b> with <b>Space</b> or “Play”. “Loop” plays it again and again while you change values.</p></div>
          <div><b>3</b><p><b>Export</b> at the top right: as <b>VGM</b> for GB Studio or as <b>WAV</b> for everything else.</p></div>
        </div>
        <h4>The window</h4>
        <ul><li><b>Top:</b> menus, undo/redo and export – below that the effect name, play, loop and preview volume</li>
          <li><b>Left:</b> all effects of the project, below them the generator, “Mutate” and examples</li>
          <li><b>Centre:</b> the <b>steps</b> – one row per step, one column per channel</li>
          <li><b>Right:</b> the settings of the selected cell (pitch, volume, envelope …)</li>
          <li><b>Bottom:</b> an overview of the whole effect – each channel's volume in its colour, with the play position – and next to it an oscilloscope per channel</li></ul>
        <h4>Good to know</h4>
        <ul><li>Everything can be undone with <b>Ctrl+Z</b></li>
          <li>Your work is backed up automatically – it is back at the next start even without saving</li>
          <li>Switch language and light/dark theme under <b>View</b></li></ul>` },

    { id: 'steps', de: 'Schritte & Aktionen', en: 'Steps & actions',
      deBody: `<p class="gd-lead">Ein Effekt ist eine Liste von <b>Schritten</b>, die nacheinander ablaufen – wie ein kleines Daumenkino für Töne.</p>
        <h4>Dauer</h4>
        <ul><li>Jeder Schritt dauert eine bestimmte Zahl <b>Frames</b>. Ein Frame ist 1/60 Sekunde (rund 17 ms) – genau der Takt des Game Boy</li>
          <li>Die Dauer stellst du rechts unter „Dauer“ ein (z. B. 4 F = 67 ms), in der Tabelle steht sie in der Spalte „Frames“</li>
          <li>Bis zu <b>128 Schritte</b> pro Effekt</li></ul>
        <h4>Was ein Kanal in einem Schritt tut</h4>
        <ul><li><b>Weiter</b> (Punkt ·): der Kanal macht einfach weiter wie im Schritt davor</li>
          <li><b>Anschlagen:</b> der Kanal startet neu mit diesen Einstellungen – wie eine neu gedrückte Taste</li>
          <li><b>Ändern:</b> Tonhöhe, Klangfarbe und Panorama ändern sich, ohne neu anzuschlagen – Lautstärke und Hüllkurve laufen weiter. Gut für Triller und gleitende Töne</li>
          <li><b>Aus:</b> der Kanal verstummt</li></ul>
        <h4>Bearbeiten</h4>
        <ul><li>Klick auf ein Feld wählt es aus, rechts erscheinen seine Einstellungen. <b>Doppelklick</b> oder <b>Enter</b> wechselt zwischen Anschlagen und Weiter</li>
          <li>Über der Tabelle: <b>+ Schritt</b>, <b>Duplizieren</b>, <b>Löschen</b> und ↑ ↓ zum Verschieben</li>
          <li>Klick in die Übersicht unten springt zu diesem Schritt</li></ul>`,
      enBody: `<p class="gd-lead">An effect is a list of <b>steps</b> that play one after another – like a little flip book for sounds.</p>
        <h4>Duration</h4>
        <ul><li>Each step lasts a number of <b>frames</b>. One frame is 1/60 second (about 17 ms) – exactly the Game Boy's beat</li>
          <li>Set it on the right under “Duration” (e.g. 4 F = 67 ms); the table shows it in the “Frames” column</li>
          <li>Up to <b>128 steps</b> per effect</li></ul>
        <h4>What a channel does in a step</h4>
        <ul><li><b>Continue</b> (dot ·): the channel simply carries on as in the step before</li>
          <li><b>Trigger:</b> the channel starts again with these settings – like pressing a key again</li>
          <li><b>Change:</b> pitch, timbre and panning change without retriggering – volume and envelope keep running. Good for trills and sliding notes</li>
          <li><b>Off:</b> the channel goes silent</li></ul>
        <h4>Editing</h4>
        <ul><li>Click a cell to select it; its settings appear on the right. <b>Double-click</b> or <b>Enter</b> toggles between trigger and continue</li>
          <li>Above the table: <b>+ Step</b>, <b>Duplicate</b>, <b>Delete</b> and ↑ ↓ to move</li>
          <li>Click the overview at the bottom to jump to that step</li></ul>` },

    { id: 'melody', de: 'Melodien & Jingles', en: 'Melodies & jingles',
      deBody: `<p class="gd-lead">Kurze Melodien – „Level geschafft“, „Game Over“, eine Fanfare – tippst du einfach wie auf einem Klavier ein.</p>
        <div class="gd-steps">
          <div><b>1</b><p>Ersten Schritt anklicken und den Kanal wählen: <b>K2</b> für die Melodie (K1 und K3 gehen auch).</p></div>
          <div><b>2</b><p>Noten mit den <b>Buchstabentasten</b> tippen. Jede Note springt einen Schritt weiter – am Ende kommt von selbst ein neuer dazu.</p></div>
          <div><b>3</b><p>Tempo einstellen: rechts die <b>Dauer</b> wählen und <b>„Für alle Schritte“</b> klicken. Mit der Leertaste anhören.</p></div>
        </div>
        <h4>Die Tasten</h4>
        <div class="gd-piano">
          <div><span class="gd-k">Q</span><span class="gd-k">W</span><span class="gd-k">E</span><span class="gd-k">R</span><span class="gd-k">T</span><span class="gd-k">Z</span><span class="gd-k">U</span><span class="gd-k">I</span><em>obere Oktave: C D E F G A H C</em></div>
          <div><span class="gd-k">Y</span><span class="gd-k">X</span><span class="gd-k">C</span><span class="gd-k">V</span><span class="gd-k">B</span><span class="gd-k">N</span><span class="gd-k">M</span><span class="gd-k">,</span><em>untere Oktave: C D E F G A H C</em></div>
        </div>
        <ul><li>Halbtöne (die schwarzen Klaviertasten) liegen eine Reihe darüber: <b>S D</b> · <b>G H J</b> unten, <b>2 3</b> · <b>5 6 7</b> oben</li>
          <li><b>1</b> setzt eine <b>Pause</b> (Kanal aus) und geht weiter</li>
          <li><b>+</b> und <b>−</b> stellen die <b>Oktave</b> ein – sie steht über der Tabelle</li>
          <li>Jede Taste spielt die Note kurz an, damit du hörst, was du tippst. <b>Strg+Z</b> nimmt eine falsche Note zurück</li>
          <li>Lieber mit der Maus? Rechts unter <b>Tonhöhe</b> liegt eine kleine <b>Klaviatur</b>: Taste anklicken, ‹ › wechselt die Oktave</li>
          <li>Rauschen (K4) hat keine Noten – dort klickst du wie gewohnt</li></ul>
        <h4>Tipps</h4>
        <ul><li>Eine Note länger halten: einfach den nächsten Schritt leer lassen (Pfeil ↓) – der Kanal klingt weiter</li>
          <li>Zweite Stimme: nach der Melodie zurück nach oben, K1 wählen und eine Begleitung dazutippen</li>
          <li>Schneller Einstieg: im Generator <b>Geschafft</b> oder <b>Game Over</b> klicken und abwandeln</li>
          <li>Bis zu <b>128 Schritte</b> – genug für kurze Jingles, nicht für ganze Lieder. Hintergrundmusik für GB Studio machst du dort im Musik-Editor</li></ul>`,
      enBody: `<p class="gd-lead">Short melodies – “level complete”, “game over”, a fanfare – you simply type in like on a piano.</p>
        <div class="gd-steps">
          <div><b>1</b><p>Click the first step and pick the channel: <b>C2</b> for the melody (C1 and C3 work too).</p></div>
          <div><b>2</b><p>Type notes with the <b>letter keys</b>. Each note moves one step on – at the end a new step is added by itself.</p></div>
          <div><b>3</b><p>Set the tempo: choose the <b>duration</b> on the right and click <b>“For all steps”</b>. Listen with Space.</p></div>
        </div>
        <h4>The keys</h4>
        <div class="gd-piano">
          <div><span class="gd-k">Q</span><span class="gd-k">W</span><span class="gd-k">E</span><span class="gd-k">R</span><span class="gd-k">T</span><span class="gd-k">Y</span><span class="gd-k">U</span><span class="gd-k">I</span><em>upper octave: C D E F G A B C</em></div>
          <div><span class="gd-k">Z</span><span class="gd-k">X</span><span class="gd-k">C</span><span class="gd-k">V</span><span class="gd-k">B</span><span class="gd-k">N</span><span class="gd-k">M</span><span class="gd-k">,</span><em>lower octave: C D E F G A B C</em></div>
        </div>
        <ul><li>Sharps (the black piano keys) are one row above: <b>S D</b> · <b>G H J</b> below, <b>2 3</b> · <b>5 6 7</b> above</li>
          <li><b>1</b> sets a <b>rest</b> (channel off) and moves on</li>
          <li><b>+</b> and <b>−</b> set the <b>octave</b> – it is shown above the table</li>
          <li>Every key plays the note briefly so you hear what you type. <b>Ctrl+Z</b> takes back a wrong note</li>
          <li>Prefer the mouse? On the right under <b>Pitch</b> there is a small <b>piano</b>: click a key, ‹ › changes the octave</li>
          <li>Noise (C4) has no notes – click there as usual</li></ul>
        <h4>Tips</h4>
        <ul><li>Hold a note longer: just leave the next step empty (arrow ↓) – the channel keeps sounding</li>
          <li>Second voice: after the melody go back up, pick C1 and type an accompaniment</li>
          <li>Quick start: click <b>Victory</b> or <b>Game over</b> in the generator and change it</li>
          <li>Up to <b>128 steps</b> – enough for short jingles, not for whole songs. Make background music for GB Studio in its music editor</li></ul>` },

    { id: 'channels', de: 'Die 4 Kanäle', en: 'The 4 channels',
      deBody: `<p class="gd-lead">FX Bro baut den Soundchip des Game Boy nach. Er hat vier Stimmen, die gleichzeitig klingen können.</p>
        <div class="gd-cards">
          <div class="gd-card"><b><span class="dot c1"></span>K1 · Puls + Sweep</b><p>Piepsiger Rechteck-Ton. Der <b>Sweep</b> lässt die Tonhöhe von selbst hoch- oder runtergleiten – ideal für Sprünge, Laser und Power-ups.</p></div>
          <div class="gd-card"><b><span class="dot c2"></span>K2 · Puls</b><p>Derselbe Rechteck-Ton ohne Sweep. Gut für Münzen, Menü-Blips und Melodien.</p></div>
          <div class="gd-card"><b><span class="dot c3"></span>K3 · Wave</b><p>Spielt eine <b>selbst gezeichnete Wellenform</b> – weicher, für Blubbern, Bass oder Orgel. Die Welle gilt für den ganzen Effekt.</p></div>
          <div class="gd-card"><b><span class="dot c4"></span>K4 · Rauschen</b><p>Zischen und Krachen – für Explosionen, Treffer, Schritte und Schüsse. „Metallisch“ klingt heller und klirrender.</p></div>
        </div>
        <h4>Einstellungen</h4>
        <ul><li><b>Tonhöhe</b> per Regler oder Klaviatur, dazu <b>Feinstimmung</b> (Notenname und Hz stehen dabei)</li>
          <li><b>Pulsbreite</b> (K1/K2): 12,5 % klingt dünn, 50 % voll und hohl</li>
          <li><b>Lautstärke</b> und <b>Hüllkurve</b>: der Ton wird von selbst leiser oder lauter, „Tempo“ bestimmt wie schnell</li>
          <li><b>Panorama:</b> links, Mitte oder rechts</li>
          <li><b>Wave</b> (K3): mit der Maus zeichnen oder eine Vorlage nehmen (Sinus, Dreieck, Sägezahn …)</li>
          <li><b>Rauschen</b> (K4): Höhe und Teiler bestimmen zusammen, wie schnell es rauscht</li></ul>`,
      enBody: `<p class="gd-lead">FX Bro recreates the Game Boy's sound chip. It has four voices that can sound at the same time.</p>
        <div class="gd-cards">
          <div class="gd-card"><b><span class="dot c1"></span>C1 · Pulse + sweep</b><p>A beepy square tone. The <b>sweep</b> makes the pitch slide up or down by itself – ideal for jumps, lasers and power-ups.</p></div>
          <div class="gd-card"><b><span class="dot c2"></span>C2 · Pulse</b><p>The same square tone without sweep. Good for coins, menu blips and melodies.</p></div>
          <div class="gd-card"><b><span class="dot c3"></span>C3 · Wave</b><p>Plays a <b>waveform you draw yourself</b> – softer, for bubbles, bass or organ. The wave applies to the whole effect.</p></div>
          <div class="gd-card"><b><span class="dot c4"></span>C4 · Noise</b><p>Hissing and crashing – for explosions, hits, footsteps and shots. “Metallic” sounds brighter and more clanky.</p></div>
        </div>
        <h4>Settings</h4>
        <ul><li><b>Pitch</b> with the slider or the piano, plus <b>fine tune</b> (note name and Hz are shown)</li>
          <li><b>Pulse width</b> (C1/C2): 12.5 % sounds thin, 50 % full and hollow</li>
          <li><b>Volume</b> and <b>envelope</b>: the tone gets quieter or louder by itself, “speed” sets how fast</li>
          <li><b>Panning:</b> left, centre or right</li>
          <li><b>Wave</b> (C3): draw with the mouse or pick a preset (sine, triangle, saw …)</li>
          <li><b>Noise</b> (C4): pitch and divider together set how fast it hisses</li></ul>` },

    { id: 'gen', de: 'Generator & Beispiele', en: 'Generator & examples',
      deBody: `<p class="gd-lead">Kein Plan, wo du anfangen sollst? Lass FX Bro einen Effekt vorschlagen und pass ihn dann an.</p>
        <h4>Generator</h4>
        <ul><li>Links unten, sortiert in fünf Reiter:
            <b>Aktion</b> (Sprung, Landung, Schritt, Schlag, Treffer, Laser, Explosion),
            <b>Dinge</b> (Münze, Aufheben, Power-up, Heilen, Truhe),
            <b>Welt</b> (Tür, Teleport, Platsch, Alarm),
            <b>Menü</b> (Blip, Bestätigen, Abbrechen, Sprechen) und
            <b>Jingles</b> (Geschafft, Game Over, Zufall)</li>
          <li>Jeder Klick baut einen neuen, zufälligen Effekt dieser Art – einfach so lange klicken, bis einer passt</li>
          <li>Der Unterschied zu den Beispielen: Ein Beispiel klingt immer gleich, der Generator würfelt bei jedem Klick neu</li>
          <li>Er ersetzt den aktuellen Effekt. Gefiel der vorige besser: <b>Strg+Z</b></li></ul>
        <h4>Variieren</h4>
        <ul><li><b>Variieren</b> (auch im Menü Sound) wandelt den aktuellen Effekt leicht ab – gut für mehrere ähnliche Sounds, z. B. drei verschiedene Treffer</li></ul>
        <h4>Beispiele</h4>
        <ul><li>Unter „Beispiel laden …“ liegen fertige Effekte zum Anhören und Lernen. Schau dir an, wie sie gebaut sind, und ändere sie nach Lust und Laune</li></ul>`,
      enBody: `<p class="gd-lead">No idea where to start? Let FX Bro suggest an effect and then adjust it.</p>
        <h4>Generator</h4>
        <ul><li>Bottom left, sorted into five tabs:
            <b>Action</b> (Jump, Landing, Footstep, Punch, Hit, Laser, Explosion),
            <b>Items</b> (Coin, Pick up, Power-up, Heal, Chest),
            <b>World</b> (Door, Teleport, Splash, Alarm),
            <b>Menu</b> (Blip, Confirm, Cancel, Talk) and
            <b>Jingles</b> (Victory, Game over, Random)</li>
          <li>Every click builds a new random effect of that kind – just keep clicking until one fits</li>
          <li>The difference to the examples: an example always sounds the same, the generator rolls the dice on every click</li>
          <li>It replaces the current effect. Liked the previous one better? <b>Ctrl+Z</b></li></ul>
        <h4>Mutate</h4>
        <ul><li><b>Mutate</b> (also in the Sound menu) changes the current effect slightly – good for several similar sounds, e.g. three different hits</li></ul>
        <h4>Examples</h4>
        <ul><li>“Load example …” has finished effects to listen to and learn from. See how they are built and change them as you like</li></ul>` },

    { id: 'project', de: 'Effekte & Projekte', en: 'Effects & projects',
      deBody: `<p class="gd-lead">Ein Projekt sammelt alle Soundeffekte eines Spiels in einer Datei.</p>
        <h4>Effekte</h4>
        <ul><li>Bis zu <b>100 Effekte</b> pro Projekt, links in der Liste</li>
          <li><b>+ Neu</b>, Duplizieren, Löschen und ↑ ↓ zum Sortieren – auch im Menü Bearbeiten</li>
          <li>Den Namen änderst du oben im Feld links neben „Abspielen“</li>
          <li>Doppelklick auf einen Effekt spielt ihn ab, Bild↑/Bild↓ wechselt</li></ul>
        <h4>Speichern</h4>
        <ul><li><b>Datei → Projekt speichern</b> (Strg+S) legt eine <code>.fxbro</code>-Datei an. Doppelklick auf die Datei im Explorer öffnet sie wieder in FX Bro</li>
          <li>Zusätzlich sichert FX Bro die aktuelle Arbeit automatisch</li>
          <li>Ein Punkt vor dem Namen im Fenstertitel heißt: es gibt ungespeicherte Änderungen</li></ul>`,
      enBody: `<p class="gd-lead">A project collects all sound effects of a game in one file.</p>
        <h4>Effects</h4>
        <ul><li>Up to <b>100 effects</b> per project, in the list on the left</li>
          <li><b>+ New</b>, duplicate, delete and ↑ ↓ to sort – also in the Edit menu</li>
          <li>Change the name in the field at the top, left of “Play”</li>
          <li>Double-click an effect to play it, Page Up/Page Down switches</li></ul>
        <h4>Saving</h4>
        <ul><li><b>File → Save project</b> (Ctrl+S) creates an <code>.fxbro</code> file. Double-click it in Explorer to open it in FX Bro again</li>
          <li>FX Bro also backs up your current work automatically</li>
          <li>A dot before the name in the window title means there are unsaved changes</li></ul>` },

    { id: 'gb', de: 'GB Studio', en: 'GB Studio', star: true,
      deBody: `<p class="gd-lead">FX-Bro-Effekte laufen in GB Studio auf dem echten Game-Boy-Soundchip – genau so, wie du sie hier hörst.</p>
        <div class="gd-steps">
          <div><b>1</b><p><b>Exportieren → VGM für GB Studio</b> (oder <b>Alle Effekte als VGM …</b> für alle auf einmal).</p></div>
          <div><b>2</b><p>Die <code>.vgm</code>-Datei in den Ordner <b>assets/sounds</b> deines GB-Studio-Projekts legen.</p></div>
          <div><b>3</b><p>In GB Studio mit dem Ereignis <b>„Soundeffekt abspielen“</b> auswählen – fertig.</p></div>
        </div>
        <h4>Kanäle und Musik</h4>
        <ul><li>Effekte dürfen <b>alle 4 Kanäle</b> benutzen. GB Studio schaltet während des Effekts nur die Musik auf den Kanälen ab, die er wirklich braucht</li>
          <li>Wer Kanal 1 und 3 für die Musik freihalten will: <b>Sound → GB-Studio-kompatibel</b>. Dann klingt alles nur über Kanal 2 und 4, K1 und K3 sind ausgegraut und stumm</li></ul>
        <h4>Gut zu wissen</h4>
        <ul><li>Braucht GB Studio <b>3.1 oder neuer</b></li>
          <li>Panorama wird nicht übernommen – es würde in GB Studio die Musik mit verändern</li>
          <li>Dateinamen ohne Umlaute (aus „Münze“ wird „Muenze“), weil GB Studio daraus Namen im Code macht</li></ul>`,
      enBody: `<p class="gd-lead">FX Bro effects run in GB Studio on the real Game Boy sound chip – exactly as you hear them here.</p>
        <div class="gd-steps">
          <div><b>1</b><p><b>Export → VGM for GB Studio</b> (or <b>All effects as VGM …</b> for all of them at once).</p></div>
          <div><b>2</b><p>Put the <code>.vgm</code> file into the <b>assets/sounds</b> folder of your GB Studio project.</p></div>
          <div><b>3</b><p>Pick it in GB Studio with the <b>“Play sound effect”</b> event – done.</p></div>
        </div>
        <h4>Channels and music</h4>
        <ul><li>Effects may use <b>all 4 channels</b>. During the effect GB Studio only mutes the music on the channels it really needs</li>
          <li>To keep channels 1 and 3 free for the music: <b>Sound → GB Studio compatible</b>. Then everything plays on channels 2 and 4 only; C1 and C3 are greyed out and muted</li></ul>
        <h4>Good to know</h4>
        <ul><li>Needs GB Studio <b>3.1 or later</b></li>
          <li>Panning is not carried over – in GB Studio it would change the music too</li>
          <li>File names without umlauts, because GB Studio turns them into names in code</li></ul>` },

    { id: 'export', de: 'WAV & andere Engines', en: 'WAV & other engines',
      deBody: `<p class="gd-lead">Der Retro-Klang passt nicht nur auf den Game Boy – als WAV läuft jeder Effekt überall.</p>
        <ul><li><b>Exportieren → WAV</b> speichert den aktuellen Effekt, <b>Alle Effekte als WAV …</b> legt eine Datei pro Effekt in einen Ordner</li>
          <li>Die WAV-Dateien funktionieren in <b>Godot, Unity, GameMaker</b> und jeder anderen Engine, in Videos oder zum Teilen</li>
          <li>Panorama bleibt im WAV erhalten (Stereo)</li>
          <li>Im Browser landet der Export im Download-Ordner</li></ul>`,
      enBody: `<p class="gd-lead">The retro sound doesn't only fit the Game Boy – as WAV, every effect works everywhere.</p>
        <ul><li><b>Export → WAV</b> saves the current effect, <b>All effects as WAV …</b> puts one file per effect into a folder</li>
          <li>The WAV files work in <b>Godot, Unity, GameMaker</b> and any other engine, in videos or for sharing</li>
          <li>Panning is kept in the WAV (stereo)</li>
          <li>In the browser the export goes to your downloads folder</li></ul>` },
  ];

  root.FXHelp = { WHATS_NEW, SHORTCUTS, GUIDE };
})(typeof window !== 'undefined' ? window : globalThis);
