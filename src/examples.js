/* FX Bro – Beispiel-Effekte zum Ausprobieren (eigene Kreationen) */
(function (root) {
  'use strict';
  const E = root.FXEngine;

  // Baut einen Effekt aus kurzen Angaben: [frames, {1: {...}, 2: {...}, 3: {...}, 4: {...}}]
  function build(name, rows, wave) {
    const eff = E.defaultEffect();
    eff.name = name;
    if (wave) eff.wave = E.makeWave(wave);
    eff.steps = rows.map(([frames, cells]) => {
      const st = E.defaultStep();
      st.frames = frames;
      for (const k of Object.keys(cells || {})) Object.assign(st.ch[k - 1], cells[k]);
      return st;
    });
    return E.normalizeEffect(eff);
  }

  const play = (o) => Object.assign({ mode: 'play' }, o);
  const change = (o) => Object.assign({ mode: 'change' }, o);

  root.FXExamples = [
    {
      id: 'coin', de: 'Münze', en: 'Coin', gbs: true,
      make: () => build('Münze', [
        [4, { 2: play({ note: 83, duty: 2, vol: 12, envDir: -1, envPace: 4 }) }],
        [22, { 2: change({ note: 88, duty: 2 }) }],
      ]),
    },
    {
      id: 'jump', de: 'Sprung', en: 'Jump', gbs: false,
      make: () => build('Sprung', [
        [18, { 1: play({ note: 48, duty: 2, vol: 13, envDir: -1, envPace: 3, sweepPace: 2, sweepDir: 1, sweepShift: 4 }) }],
      ]),
    },
    {
      id: 'jump2', de: 'Sprung (Kanal 2)', en: 'Jump (channel 2)', gbs: true,
      make: () => build('Sprung (Kanal 2)', [
        [2, { 2: play({ note: 62, duty: 2, vol: 13, envDir: -1, envPace: 3 }) }],
        [2, { 2: change({ note: 65, duty: 2 }) }],
        [2, { 2: change({ note: 68, duty: 2 }) }],
        [2, { 2: change({ note: 71, duty: 2 }) }],
        [2, { 2: change({ note: 74, duty: 2 }) }],
        [8, { 2: change({ note: 77, duty: 2 }) }],
      ]),
    },
    {
      id: 'laser', de: 'Laser', en: 'Laser', gbs: false,
      make: () => build('Laser', [
        [16, { 1: play({ note: 98, duty: 1, vol: 15, envDir: -1, envPace: 2, sweepPace: 1, sweepDir: -1, sweepShift: 2 }) }],
      ]),
    },
    {
      id: 'explosion', de: 'Explosion', en: 'Explosion', gbs: true,
      make: () => build('Explosion', [
        [12, { 4: play({ shift: 4, div: 2, short: false, vol: 15, envDir: -1, envPace: 4 }) }],
        [36, { 4: change({ shift: 6, div: 3, short: false }) }],
      ]),
    },
    {
      id: 'hit', de: 'Treffer', en: 'Hit', gbs: true,
      make: () => build('Treffer', [
        [4, {
          2: play({ note: 50, duty: 0, vol: 13, envDir: -1, envPace: 1 }),
          4: play({ shift: 2, div: 1, short: true, vol: 15, envDir: -1, envPace: 1 }),
        }],
        [10, { 2: change({ note: 43, duty: 0 }), 4: change({ shift: 5, div: 1, short: false }) }],
      ]),
    },
    {
      id: 'powerup', de: 'Power-up', en: 'Power-up', gbs: true,
      make: () => build('Power-up', [60, 64, 67, 72, 76, 79, 84].map((note, i, a) => [
        i === a.length - 1 ? 24 : 3,
        { 2: play({ note, duty: 1, vol: i === a.length - 1 ? 12 : 10, envDir: -1, envPace: i === a.length - 1 ? 3 : 0 }) },
      ])),
    },
    {
      id: 'bubble', de: 'Blubb (Wave)', en: 'Bubble (wave)', gbs: false,
      make: () => build('Blubb', [
        [3, { 3: play({ note: 55, level: 1 }) }],
        [3, { 3: change({ note: 60, level: 1 }) }],
        [3, { 3: change({ note: 64, level: 2 }) }],
        [3, { 3: change({ note: 69, level: 3 }) }],
        [1, { 3: { mode: 'off' } }],
      ], 'sine'),
    },
  ];
})(typeof self !== 'undefined' ? self : this);
