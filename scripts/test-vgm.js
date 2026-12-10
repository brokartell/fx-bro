// Prüft den VGM-Export mit den Regeln des GB-Studio-Umwandlers (VGM2GBSFX, utils/vgm2data.py):
// Kopf, erlaubte Befehle und Register, NRx4 in jeder Zeile mit Kanal-Änderung, vier Warte-Befehle (à 1/240 s) pro Frame.
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
const G = require('../src/generator.js');
global.self = global; global.FXEngine = E;
require('../src/examples.js');

const ALLOWED = new Set([
  ...[0x10, 0x11, 0x12, 0x13, 0x14, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x1b, 0x1c, 0x1d, 0x1e, 0x20, 0x21, 0x22, 0x23],
  ...Array.from({ length: 16 }, (_, i) => 0x30 + i),
]);
const CH_OF = (a) => (a <= 0x14 ? 0 : a <= 0x19 ? 1 : a <= 0x1e ? 2 : a <= 0x23 ? 3 : -1);
const NRX4 = [0x14, 0x19, 0x1e, 0x23];

/** Liest eine VGM-Datei wie der Umwandler. Ergebnis: Zeilen (ein Frame je Zeile) mit Registerwerten. */
function parseVgm(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  assert.strictEqual(String.fromCharCode(...buf.slice(0, 4)), 'Vgm ', 'Kennung');
  assert.ok(v.getUint32(0x08, true) >= 0x161, 'Version zu alt');
  assert.ok(v.getUint32(0x80, true) > 0, 'keine Game-Boy-Daten');
  assert.strictEqual(v.getUint32(0x04, true), buf.length - 4, 'Dateiende-Angabe');
  let p = 0x34 + v.getUint32(0x34, true);
  const rows = [];
  const ticks = [];
  let row = new Map();
  for (;;) {
    const cmd = buf[p++];
    if (cmd === 0xb3) {
      const addr = buf[p++] + 0xff10 - 0xff00;
      const val = buf[p++];
      assert.ok(ALLOWED.has(addr), `verbotenes Register FF${addr.toString(16)}`);
      row.set(addr, val);
    } else if (cmd === 0x61 || cmd === 0x66) {
      if (cmd === 0x61) { ticks.push(buf[p] | (buf[p + 1] << 8)); p += 2; }
      rows.push(row); row = new Map();
      if (cmd === 0x66) break;
    } else {
      assert.fail(`nicht unterstützter Befehl 0x${cmd.toString(16)}`);
    }
  }
  assert.strictEqual(p, buf.length, 'Daten nach dem Ende');
  // 4 Schritte pro Frame, zusammen genau 735 Samples (1/60 s)
  assert.strictEqual(ticks.length % 4, 0, 'Schritte pro Frame');
  for (let i = 0; i < ticks.length; i += 4) assert.strictEqual(ticks[i] + ticks[i + 1] + ticks[i + 2] + ticks[i + 3], 735);
  assert.strictEqual(v.getUint32(0x18, true), ticks.reduce((a, b) => a + b, 0), 'Gesamtlänge');
  // nur die erste Zeile eines Frames darf Register schreiben
  rows.forEach((r, i) => { if (i % 4 && i !== rows.length - 1) assert.strictEqual(r.size, 0, 'Schreiben mitten im Frame'); });
  // Zeilen auf Frames zusammenfassen (die Schlusszeile bleibt die letzte)
  const framesOut = rows.filter((_, i) => i % 4 === 0 || i === rows.length - 1);
  return framesOut;
}

function check(eff, mask, label) {
  const res = E.encodeVgm(eff, { mask });
  const rows = parseVgm(res.data);
  // ein Frame pro Zeile, plus die Schlusszeile
  const frames = eff.steps.reduce((a, s) => a + s.frames, 0);
  assert.strictEqual(rows.length, frames + 1, `${label}: Frames`);
  assert.strictEqual(res.frames, frames);
  for (const r of rows) {
    for (const addr of r.keys()) {
      const c = CH_OF(addr);
      if (c >= 0) assert.ok(r.has(NRX4[c]), `${label}: Kanal ${c + 1} ohne NRx4 – Änderung ginge verloren`);
      if (c >= 0) assert.ok(mask[c], `${label}: abgeschalteter Kanal ${c + 1} geschrieben`);
    }
    // Wellenform immer komplett (16 Bytes)
    const waveBytes = [...r.keys()].filter((a) => a >= 0x30).length;
    assert.ok(waveBytes === 0 || waveBytes === 16, `${label}: Wellenform unvollständig`);
  }
  // Benutzte Kanäle = Kanäle mit Anschlag in irgendeiner Zeile
  const trig = new Set();
  rows.forEach((r) => NRX4.forEach((a, c) => { if ((r.get(a) || 0) & 0x80) trig.add(c); }));
  assert.deepStrictEqual([...trig].sort(), res.channels, `${label}: benutzte Kanäle`);
  // Schlusszeile schaltet alle benutzten Kanäle stumm
  const last = rows[rows.length - 1];
  for (const c of res.channels) assert.ok(last.has(NRX4[c]), `${label}: Kanal ${c + 1} am Ende nicht stumm`);
  return res;
}

// Registerwerte einzeln prüfen: Münze = K2 anschlagen mit H5 (Reg 1915), 50 %, Lautstärke 12, leiser, Tempo 4
const coin = global.FXExamples.find((x) => x.id === 'coin').make();
const rows = parseVgm(E.encodeVgm(coin).data);
assert.strictEqual(rows[0].get(0x16), 0x80);           // NR21: 50 %
assert.strictEqual(rows[0].get(0x17), (12 << 4) | 4); // NR22: Lautstärke 12, leiser, Tempo 4
assert.strictEqual(rows[0].get(0x18), 1915 & 0xff);    // NR23
assert.strictEqual(rows[0].get(0x19), 0x80 | (1915 >> 8)); // NR24: Anschlag
assert.strictEqual(rows[4].get(0x19) & 0x80, 0);       // Schritt 2: „Ändern“ ohne Anschlag
assert.ok(!rows[4].has(0x17), 'Ändern darf die Hüllkurve nicht neu setzen');

const ALL = [true, true, true, true], GBS = [false, true, false, true];
let n = 0;
for (const ex of global.FXExamples) { check(ex.make(), ALL, ex.id); check(ex.make(), GBS, ex.id + ' (GBS)'); n += 2; }
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
for (const kind of G.KINDS) for (let seed = 1; seed <= 30; seed++) {
  check(G.generate(kind, { rng: seeded(seed) }), ALL, kind);
  check(G.generate(kind, { rng: seeded(seed), gbs: true }), GBS, kind + ' (GBS)');
  n += 2;
}
const bubble = check(global.FXExamples.find((x) => x.id === 'bubble').make(), ALL, 'bubble');
assert.deepStrictEqual(bubble.channels, [2]);
console.log(`VGM-Test OK (${n} Effekte geprüft)`);
