// Prüft Projektdateien (.fxbro) und den Zufallsgenerator.
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
const P = require('../src/project.js');
const G = require('../src/generator.js');

// Speichern und Laden ergibt dasselbe Projekt
const proj = P.create();
proj.effects.push(G.generate('coin', { name: 'Münze 1' }));
const back = P.parse(P.serialize(proj));
assert.deepStrictEqual(back, proj);

// Fehlerfälle
const err = (fn) => { try { fn(); } catch (e) { return e.message; } return 'kein Fehler'; };
assert.strictEqual(err(() => P.parse('kein json')), 'not-fxbro');
assert.strictEqual(err(() => P.parse('{"format":"anders"}')), 'not-fxbro');
assert.strictEqual(err(() => P.parse('{"format":"fxbro","version":99,"effects":[{}]}')), 'too-new');
assert.strictEqual(err(() => P.parse('{"format":"fxbro","version":1,"effects":[]}')), 'no-effects');
// Zu viele Effekte werden gekürzt
assert.strictEqual(P.normalize({ effects: Array(150).fill({}) }).effects.length, P.MAX_EFFECTS);

// Generator: feste Zufallsfolge, damit der Test immer gleich läuft
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
for (const kind of G.KINDS) {
  for (let seed = 1; seed <= 40; seed++) {
    for (const gbs of [false, true]) {
      const eff = G.generate(kind, { rng: seeded(seed * 7 + (gbs ? 1 : 0)), gbs });
      assert.deepStrictEqual(E.normalizeEffect(eff), eff, `${kind}: nicht normalisiert`);
      if (gbs) {
        for (const st of eff.steps) assert.ok(st.ch[0].mode === 'hold' && st.ch[2].mode === 'hold', `${kind}: K1/K3 im GB-Studio-Modus benutzt`);
      }
      const res = E.render(eff, { mask: gbs ? [false, true, false, true] : undefined });
      assert.ok(res.peak > 0.02, `${kind} (Seed ${seed}, gbs ${gbs}): zu leise (${res.peak})`);
      assert.ok(E.duration(eff) < 4, `${kind}: zu lang`);
    }
  }
}

// Variieren verändert etwas, aber nicht das Original
const base = G.generate('powerup', { rng: seeded(3) });
const copy = JSON.parse(JSON.stringify(base));
const m = G.mutate(base, { rng: seeded(9) });
assert.deepStrictEqual(base, copy, 'Original verändert');
assert.notDeepStrictEqual(m, base, 'Variante gleicht dem Original');
assert.strictEqual(m.steps.length, base.steps.length);
console.log('Projekt- und Generator-Test OK');
