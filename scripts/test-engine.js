// Prüft die Klang-Engine: alle Beispiele rendern, sinnvolle Pegel, gültige WAV-Datei.
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
global.self = global; global.FXEngine = E;
require('../src/examples.js');

// Frequenzregister: A4 (440 Hz) auf Puls = 2048 - 131072/440 ≈ 1750
assert.strictEqual(E.regForNote('pulse', 69, 0), 1750);
assert.strictEqual(E.regForNote('wave', 69, 0), 1899);

for (const ex of global.FXExamples) {
  const eff = ex.make();
  const t0 = Date.now();
  const res = E.render(eff, { sampleRate: 44100, channels: true });
  const ms = Date.now() - t0;
  let nan = 0, energy = 0;
  for (let i = 0; i < res.left.length; i++) { if (!isFinite(res.left[i]) || !isFinite(res.right[i])) nan++; energy += res.left[i] ** 2; }
  const rms = Math.sqrt(energy / res.left.length);
  assert.strictEqual(nan, 0, ex.id + ': ungültige Werte');
  assert.ok(res.peak > 0.05 && res.peak <= 2, ex.id + ': Pegel ' + res.peak);
  const wav = E.encodeWav(res, true);
  assert.strictEqual(Buffer.from(wav.slice(0, 4)).toString(), 'RIFF');
  assert.strictEqual(wav.length, 44 + res.left.length * 4);
  console.log(`${ex.id.padEnd(10)} ${E.duration(eff).toFixed(2)} s  Spitze ${res.peak.toFixed(2)}  RMS ${rms.toFixed(3)}  ${ms} ms`);
  if (process.argv[2]) require('fs').writeFileSync(`${process.argv[2]}/${ex.id}.wav`, wav);
}

// Stummschalten per Maske (GB-Studio-Modus): Sprung nutzt nur Kanal 1 → still
const jump = global.FXExamples.find((x) => x.id === 'jump').make();
assert.ok(E.render(jump, { mask: [false, true, true, true] }).peak < 1e-6, 'Maske wirkt nicht');

// Sweep nach oben muss die Tonhöhe steigern: Nulldurchgänge am Anfang vs. Ende zählen
const r = E.render(jump, { channels: true });
const zc = (a, from, to) => { let z = 0; for (let i = from + 1; i < to; i++) if ((a[i - 1] < 0) !== (a[i] < 0)) z++; return z; };
const q = Math.floor(r.left.length / 4);
assert.ok(zc(r.chans[0], q, q * 2) > zc(r.chans[0], 0, q) * 1.2, 'Sweep steigt nicht');

// Kaputte Daten werden repariert
const fixed = E.normalizeEffect({ steps: [{ frames: 999, ch: [{ mode: 'x', vol: 99 }] }], wave: [1] });
assert.strictEqual(fixed.steps[0].frames, 255);
assert.strictEqual(fixed.steps[0].ch[0].mode, 'hold');
assert.strictEqual(fixed.steps[0].ch[0].vol, 15);
console.log('Engine-Test OK');
