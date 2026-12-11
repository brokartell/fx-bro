/*
 * FX Bro – Zufallsgenerator
 * Erzeugt Soundeffekte nach Art (Münze, Sprung, …) und variiert bestehende Effekte.
 * Im GB-Studio-Modus werden nur Kanal 2 und 4 benutzt.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.FXGenerator = factory(root.FXEngine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  const KINDS = ['coin', 'jump', 'laser', 'explosion', 'hit', 'powerup', 'blip', 'win', 'lose', 'random'];
  const CHORDS = [[0, 4, 7], [0, 3, 7], [0, 5, 7], [0, 4, 7, 11], [0, 2, 4, 7]];

  function tools(rng) {
    const r = rng || Math.random;
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const chance = (p) => r() < p;
    return { r, int, pick, chance };
  }

  // Effekt-Bausteine
  function effectOf(rows) {
    const eff = E.defaultEffect();
    eff.steps = rows.map(([frames, cells]) => {
      const st = E.defaultStep();
      st.frames = frames;
      for (const k of Object.keys(cells)) Object.assign(st.ch[k], cells[k]);
      return st;
    });
    return eff;
  }
  const play = (o) => Object.assign({ mode: 'play' }, o);
  const change = (o) => Object.assign({ mode: 'change' }, o);
  const OFF = { mode: 'off' };

  const MAKERS = {
    coin(T) {
      const note = T.int(76, 88);
      const pulse = { duty: T.int(1, 2), vol: T.int(11, 15), envDir: -1, envPace: T.int(3, 5) };
      return [
        [T.int(3, 5), { 1: play(Object.assign({ note }, pulse)) }],
        [T.int(14, 26), { 1: change({ note: note + T.pick([4, 5, 7]), duty: pulse.duty }) }],
      ];
    },
    jump(T, gbs) {
      if (!gbs && T.chance(0.6)) {
        return [[T.int(14, 24), { 0: play({
          note: T.int(45, 57), duty: T.int(1, 2), vol: T.int(11, 14), envDir: -1, envPace: T.int(2, 4),
          sweepPace: T.int(1, 3), sweepDir: 1, sweepShift: T.int(3, 5),
        }) }]];
      }
      const n = T.int(5, 8), step = T.int(2, 4), start = T.int(55, 64), duty = T.int(1, 2);
      return Array.from({ length: n }, (_, i) => [
        i === n - 1 ? T.int(6, 10) : 2,
        { 1: i === 0 ? play({ note: start, duty, vol: T.int(11, 14), envDir: -1, envPace: T.int(3, 5) }) : change({ note: start + i * step, duty }) },
      ]);
    },
    laser(T, gbs) {
      if (!gbs && T.chance(0.65)) {
        return [[T.int(10, 20), { 0: play({
          note: T.int(86, 100), duty: T.int(0, 1), vol: 15, envDir: -1, envPace: T.int(1, 3),
          sweepPace: T.int(1, 2), sweepDir: -1, sweepShift: T.int(1, 3),
        }) }]];
      }
      const n = T.int(6, 10), step = T.int(2, 4), start = T.int(88, 100), duty = T.int(0, 1);
      return Array.from({ length: n }, (_, i) => [
        T.int(1, 2),
        { 1: i === 0 ? play({ note: start, duty, vol: 15, envDir: -1, envPace: T.int(1, 2) }) : change({ note: Math.max(24, start - i * step), duty }) },
      ]);
    },
    explosion(T) {
      const shift = T.int(3, 5), div = T.int(1, 4);
      const rows = [[T.int(8, 14), { 3: play({ shift, div, short: false, vol: 15, envDir: -1, envPace: T.int(4, 7) }) }]];
      const more = T.int(1, 2);
      for (let i = 1; i <= more; i++) rows.push([T.int(12, 30), { 3: change({ shift: Math.min(13, shift + i + T.int(0, 1)), div, short: false }) }]);
      return rows;
    },
    hit(T) {
      const note = T.int(40, 55), duty = T.int(0, 1);
      return [
        [T.int(2, 4), {
          1: play({ note, duty, vol: T.int(11, 14), envDir: -1, envPace: 1 }),
          3: play({ shift: T.int(1, 3), div: T.int(0, 2), short: T.chance(0.5), vol: 15, envDir: -1, envPace: T.int(1, 2) }),
        }],
        [T.int(6, 12), { 1: change({ note: note - T.int(3, 8), duty }), 3: change({ shift: T.int(4, 6), div: 1, short: false }) }],
      ];
    },
    powerup(T) {
      const chord = T.pick(CHORDS), base = T.int(55, 67), n = T.int(6, 10), len = T.int(2, 4), duty = T.int(0, 2);
      return Array.from({ length: n }, (_, i) => {
        const note = Math.min(100, base + chord[i % chord.length] + 12 * Math.floor(i / chord.length));
        const last = i === n - 1;
        return [last ? T.int(16, 28) : len, { 1: play({ note, duty, vol: last ? 13 : 11, envDir: -1, envPace: last ? T.int(3, 5) : 0 }) }];
      });
    },
    blip(T) {
      return [[T.int(3, 7), { 1: play({ note: T.int(70, 94), duty: T.int(0, 3), vol: T.int(10, 14), envDir: -1, envPace: T.int(1, 2) }) }]];
    },
    // Jingles: kleine Melodie auf K2, dazu (ohne GB-Studio-Modus) Begleitung auf K1 und Bass auf K3
    win(T, gbs) {
      const MOTIFS = [
        [[0, 1], [4, 1], [7, 1], [12, 4]],
        [[7, 1], [7, 1], [7, 1], [12, 4]],
        [[0, 1], [4, 1], [7, 1], [4, 1], [7, 1], [12, 4]],
        [[0, 1], [2, 1], [4, 1], [5, 1], [7, 2], [12, 4]],
        [[0, 1], [0, 1], [7, 2], [4, 1], [12, 4]],
      ];
      return jingle(T, gbs, T.pick(MOTIFS), T.int(60, 67), T.int(5, 7), [0, 4, 7]);
    },
    lose(T, gbs) {
      const MOTIFS = [
        [[3, 2], [2, 2], [1, 2], [0, 6]],
        [[12, 1], [7, 1], [3, 1], [0, 5]],
        [[7, 2], [3, 2], [0, 2], [-1, 1], [0, 5]],
        [[0, 1], [-2, 1], [-4, 1], [-5, 1], [-7, 5]],
      ];
      return jingle(T, gbs, T.pick(MOTIFS), T.int(62, 69), T.int(7, 9), [0, 3, 7]);
    },
    random(T, gbs) {
      const chans = gbs ? [1, 3] : [0, 1, 2, 3];
      const n = T.int(1, 6);
      const used = T.chance(0.5) ? [T.pick(chans)] : chans.filter(() => T.chance(0.5));
      if (!used.length) used.push(T.pick(chans));
      const rows = [];
      for (let i = 0; i < n; i++) {
        const cells = {};
        for (const c of used) {
          const mode = i === 0 ? 'play' : T.pick(['play', 'change', 'change', 'hold']);
          if (mode === 'hold') continue;
          const cell = { mode, pan: 'C' };
          if (c <= 1) Object.assign(cell, { note: T.int(40, 96), duty: T.int(0, 3), vol: T.int(9, 15), envDir: -1, envPace: T.int(0, 5) });
          if (c === 0) Object.assign(cell, { sweepPace: T.chance(0.5) ? T.int(1, 4) : 0, sweepDir: T.chance(0.5) ? 1 : -1, sweepShift: T.int(1, 5) });
          if (c === 2) Object.assign(cell, { note: T.int(40, 84), level: T.int(1, 2) });
          if (c === 3) Object.assign(cell, { shift: T.int(0, 9), div: T.int(0, 5), short: T.chance(0.3), vol: T.int(10, 15), envDir: -1, envPace: T.int(1, 6) });
          cells[c] = cell;
        }
        rows.push([T.int(2, 12), cells]);
      }
      if (used.includes(2)) rows.push([1, { 2: OFF }]); // Wave hat keine Hüllkurve – am Ende ausschalten
      return rows;
    },
  };

  /** Baut einen Jingle aus Motiv [[Halbton, Länge], …]: Melodie K2, Begleitung K1, Bass K3 (Wave), Schlag K4 im GB-Studio-Modus. */
  function jingle(T, gbs, motif, base, unit, chord) {
    const duty = T.int(1, 2), rows = [];
    motif.forEach(([off, len], i) => {
      const last = i === motif.length - 1;
      const cells = { 1: play({ note: base + off, duty, vol: last ? 14 : 12, envDir: -1, envPace: last ? T.int(4, 6) : 2 }) };
      if (!gbs) {
        if (i === 0) cells[2] = play({ note: base - 12 + chord[0], level: 2 });
        if (last) {
          let h = base + chord[2]; // Quinte des Akkords, knapp unter dem Schlusston
          while (h >= base + off) h -= 12;
          while (base + off - h > 12) h += 12;
          cells[0] = play({ note: h, duty: 1, vol: 9, envDir: -1, envPace: 5 });
          cells[2] = play({ note: base - 12 + (off >= 0 ? 0 : -12), level: 2 });
        }
      } else if (i === 0 || last) {
        cells[3] = play({ shift: T.int(1, 3), div: 1, short: true, vol: 9, envDir: -1, envPace: 1 });
      }
      rows.push([unit * len, cells]);
    });
    if (!gbs) rows.push([1, { 2: OFF }]); // Wave hat keine Hüllkurve – am Ende ausschalten
    return rows;
  }

  /** Neuer Effekt einer Art. opts: { gbs, rng, name } */
  function generate(kind, opts) {
    opts = opts || {};
    const T = tools(opts.rng);
    const make = MAKERS[kind] || MAKERS.random;
    const eff = effectOf(make(T, !!opts.gbs));
    if (opts.gbs) for (const st of eff.steps) { st.ch[0] = E.defaultCell(0); st.ch[2] = E.defaultCell(2); }
    if (kind === 'random' && T.chance(0.5)) eff.wave = E.makeWave(T.pick(Object.keys(E.WAVE_PRESETS)));
    eff.name = opts.name || kind;
    return E.normalizeEffect(eff);
  }

  /** Kleine zufällige Abwandlung eines Effekts (Original bleibt unverändert). */
  function mutate(effect, opts) {
    opts = opts || {};
    const T = tools(opts.rng);
    const eff = JSON.parse(JSON.stringify(effect));
    const nudge = (v, d, a, b) => Math.max(a, Math.min(b, v + T.int(-d, d)));
    for (const st of eff.steps) {
      if (T.chance(0.4)) st.frames = nudge(st.frames, 2, 1, E.MAX_FRAMES);
      st.ch.forEach((cell, c) => {
        if (cell.mode !== 'play' && cell.mode !== 'change') return;
        if ('note' in cell && T.chance(0.6)) cell.note = nudge(cell.note, 2, 24, 108);
        if ('fine' in cell && T.chance(0.3)) cell.fine = nudge(cell.fine, 6, -64, 64);
        if ('vol' in cell && T.chance(0.3)) cell.vol = nudge(cell.vol, 1, 1, 15);
        if ('envPace' in cell && cell.envPace && T.chance(0.3)) cell.envPace = nudge(cell.envPace, 1, 1, 7);
        if (c === 0 && cell.sweepPace && T.chance(0.3)) cell.sweepShift = nudge(cell.sweepShift, 1, 1, 7);
        if ('shift' in cell && T.chance(0.4)) cell.shift = nudge(cell.shift, 1, 0, 13);
        if ('duty' in cell && T.chance(0.15)) cell.duty = T.int(0, 3);
      });
    }
    return E.normalizeEffect(eff);
  }

  return { KINDS, generate, mutate };
});
