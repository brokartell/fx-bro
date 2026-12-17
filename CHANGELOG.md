# Changelog

## 0.7.0
- Generator: 13 neue Sorten – Landung, Schritt, Schlag, Aufheben, Heilen, Truhe, Tür, Teleport, Platsch, Alarm, Bestätigen, Abbrechen und Sprechen
- Die Generator-Knöpfe sind in fünf Reiter sortiert (Aktion · Dinge · Welt · Menü · Jingles), der gewählte Reiter bleibt gemerkt
- Alle neuen Sorten nutzen nur Kanal 2 und 4 und klingen damit auch in GB Studio
- Anleitung: Kapitel „Generator & Beispiele“ erklärt die Reiter und den Unterschied zwischen Beispiel und Generator

## 0.6.1
- Deutlicherer Hinweis beim Update: FX Bro sagt jetzt, dass es sich schließt und nach etwa 20 Sekunden von selbst wieder startet – bitte in der Zeit nicht selbst öffnen. Der Hinweis bleibt lang genug stehen, um ihn zu lesen
- Bei „Später“ steht dabei, nach dem Schließen etwa 20 Sekunden zu warten, bevor man FX Bro wieder öffnet

## 0.6.0
- Melodien & Jingles: Noten über die Tastatur eingeben wie auf einem Klavier (untere Buchstabenreihe = eine Oktave, Reihe darüber = die nächste, Zahlen = Halbtöne). Jede Note wird kurz angespielt und springt einen Schritt weiter, am Ende kommt automatisch ein neuer Schritt dazu
- Taste 1 = Pause, + / − = Oktave (Anzeige über der Tabelle)
- Klaviatur unter der Tonhöhe: Note direkt anklicken statt am Regler zu suchen, ‹ › wechselt die Oktave, die aktuelle Note leuchtet in der Kanalfarbe
- Knopf „Für alle Schritte“ bei der Dauer – gleichmäßiges Tempo für Melodien
- Generator: neue Jingles „Geschafft“ und „Game Over“
- Bis zu 128 Schritte pro Effekt (vorher 64)
- Anleitung: neues Kapitel „Melodien & Jingles“, Tastenkürzel ergänzt

## 0.5.4
- Namensfeld oben genauso breit wie die Effekte-Liste, „Abspielen“ beginnt genau über den Schritten – alles schön in einer Flucht
- Kanal-Oszilloskope: K1–K4 stehen jetzt links neben dem Kästchen statt in der Welle, die Welle hat oben und unten etwas Luft
- Übersicht unten zeigt die Lautstärke jedes Kanals in seiner Farbe (übereinander gestapelt) statt eines vollen Balkens – man sieht, wann welcher Kanal spielt und wie er ausklingt; Schritte durch feine Linien getrennt
- „Was ist neu?“ und die anderen Hilfe-Fenster ohne waagerechten Schieberegler – bei langem Inhalt wird nur senkrecht gescrollt, das Fenster ist etwas breiter

## 0.5.3
- Neues Hilfe-Menü wie bei Pixel Bro: **Anleitung** (Erste Schritte, Schritte & Aktionen, die 4 Kanäle, Generator, Projekte, GB Studio, WAV), **Tastenkürzel** (F1) und **Was ist neu?**
- Nach einem Update zeigt FX Bro einmal kurz, was neu ist

## 0.5.2
- „Über FX Bro“: neue Beschreibung – Editor für 8-Bit-Soundeffekte im Game-Boy-Klang, für GB Studio und jede andere Engine
- Icon ohne durchsichtigen Rand – in der Taskleiste jetzt so groß wie andere Programme

## 0.5.1
- „Über FX Bro“ aufgeräumt wie bei Pixel Bro: Version neben dem Namen, Copyright „Alle Rechte vorbehalten“, Hinweis zu Projektdateien und Updates, Knopf „OK“
- Update-Knöpfe aus dem Fenster entfernt – sie stehen jetzt im Menü Hilfe
- Neues Programm-Symbol: der Bro aus Pixel Bro mit lila Kopfhörern

## 0.5.0
- Neue Menüleiste oben wie bei Pixel Bro: Datei · Bearbeiten · Sound · Ansicht · Hilfe
- „GB-Studio-kompatibel“ ist jetzt im Menü Sound (mit Haken, wenn an)
- Sprache und helles/dunkles Design unter Ansicht, Updates und „Über FX Bro“ unter Hilfe
- Oben rechts bleiben Rückgängig, Wiederholen und Exportieren, darunter eine Zeile mit Effektname, Abspielen, Schleife und Lautstärke

## 0.4.3
- „FX Bro“ steht jetzt in der Mitte der Kopfzeile, mit Farbverlauf aus den drei Gelbtönen des Logos – ein Klick öffnet „Über FX Bro“ (der Info-Knopf rechts entfällt)
- „Über FX Bro“: entwickelt von Jens Niebisch für Bro Kartell Games
- Symbole „Duplizieren“ und „Löschen“ neben „+ Neu“ wieder gut erkennbar
- Schmale Fenster: Kopfzeile bleibt einzeilig

## 0.4.2
- „Über FX Bro“: Link zur FX-Bro-Homepage, Impressum und Feedback-Adresse fxbro@bro-kartell.com
- Update-Hinweis der portablen Version führt auf bro-kartell.com/fx-bro.html

## 0.4.1
- VGM-Export: Effekte laufen in GB Studio jetzt im richtigen Tempo – vorher spielte GB Studio sie viermal zu schnell ab (z. B. Münze nur „bip bip“)

## 0.4.0
- Export für GB Studio: Effekte als VGM-Datei, die GB Studio (ab 3.1) als Soundeffekt einliest – mit allen 4 Kanälen
- Export-Menü: WAV oder VGM, für den aktuellen Effekt oder alle Effekte auf einmal in einen Ordner
- VGM-Dateinamen ohne Umlaute (GB Studio macht daraus Code-Namen)
- Schalter „GB-Studio-kompatibel“ erklärt jetzt: für VGM nicht nötig, er beschränkt auf Kanal 2 und 4 wie FX-Hammer-Effekte

## 0.3.0
- Erste Windows-Version: Installer, portable EXE und ZIP
- Automatische Updates (Installer-Version), Hinweis mit Download-Link bei portable/ZIP
- Doppelklick auf `.fxbro`-Dateien öffnet sie in FX Bro
- Info-Dialog mit Version und Update-Suche
- Eigenes Programm-Symbol

## 0.2.0
- Projekte mit bis zu 100 Effekten, `.fxbro`-Dateien
- Rückgängig/Wiederholen
- Zufallsgenerator (Münze, Sprung, Laser, Explosion, Treffer, Power-up, Blip, Zufall) und „Variieren“

## 0.1.0
- Klang-Engine (Nachbau des Game-Boy-Soundchips, alle 4 Kanäle) und Editor
- WAV-Export, GB-Studio-Schalter, Beispiele, Deutsch/Englisch, hell/dunkel
