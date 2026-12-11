/*
 * FX Bro – Klang-Engine
 * Nachbau des Game-Boy-Soundchips (2× Puls, Wave, Rauschen) für Soundeffekte.
 * Läuft im Browser, in Electron und in Node (für Tests).
 *
 * Ein Effekt besteht aus Schritten. Jeder Schritt dauert eine Anzahl Game-Boy-Frames
 * (≈ 59,73 pro Sekunde) und sagt für jeden der 4 Kanäle, was passieren soll:
 *   hold   – weiterlaufen lassen (nichts ändern)
 *   play   – mit den Einstellungen neu anschlagen
 *   change – Tonhöhe/Klangfarbe/Panorama ändern, ohne neu anzuschlagen
 *   off    – Kanal ausschalten
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FXEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CPU_HZ = 4194304;
  const FRAME_HZ = CPU_HZ / 70224; // ≈ 59,7275 Bilder pro Sekunde
  const OVERSAMPLE = 8;
  const MAX_STEPS = 128; // seit 0.6.0 (vorher 64) – Platz für Melodien und Jingles
  const MAX_FRAMES = 255;

  // Pulsbreiten 12,5 % / 25 % / 50 % / 75 %
  const DUTY = [
    [0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 0],
  ];
  const PAN = { L: 1, R: 2, C: 3 };
  const KINDS = ['pulse', 'pulse', 'wave', 'noise'];

  // ---------- Hilfen ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const noteHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /** Frequenzregister (0–2047) für eine Note; Puls- und Wave-Kanal rechnen unterschiedlich. */
  function regForNote(kind, note, fine) {
    const base = kind === 'wave' ? 65536 : 131072;
    const reg = Math.round(2048 - base / noteHz(note)) + (fine | 0);
    return clamp(reg, 0, 2047);
  }
  function hzForReg(kind, reg) {
    return (kind === 'wave' ? 65536 : 131072) / (2048 - reg);
  }
  function noiseHz(shift, div) {
    return 262144 / (div === 0 ? 0.5 : div) / Math.pow(2, shift);
  }

  // ---------- Wellenformen für Kanal 3 (32 Werte, 0–15) ----------
  const WAVE_PRESETS = {
    sine: (i) => Math.round(7.5 + 7.5 * Math.sin((i / 32) * Math.PI * 2)),
    triangle: (i) => (i < 16 ? i : 31 - i),
    saw: (i) => Math.floor(i / 2),
    square: (i) => (i < 16 ? 15 : 0),
    pulse: (i) => (i < 8 ? 15 : 0),
    organ: (i) => Math.round(7.5 + 3.75 * Math.sin((i / 32) * Math.PI * 2) + 3.75 * Math.sin((i / 32) * Math.PI * 6)),
  };
  function makeWave(name) {
    const f = WAVE_PRESETS[name] || WAVE_PRESETS.triangle;
    return Array.from({ length: 32 }, (_, i) => clamp(f(i) | 0, 0, 15));
  }

  // ---------- Standardwerte ----------
  function defaultCell(ch) {
    const kind = KINDS[ch];
    const c = { mode: 'hold', pan: 'C' };
    if (kind === 'pulse') Object.assign(c, { note: 72, fine: 0, duty: 2, vol: 15, envDir: -1, envPace: 2 });
    if (ch === 0) Object.assign(c, { sweepPace: 0, sweepDir: 1, sweepShift: 0 });
    if (kind === 'wave') Object.assign(c, { note: 60, fine: 0, level: 1 });
    if (kind === 'noise') Object.assign(c, { shift: 4, div: 1, short: false, vol: 15, envDir: -1, envPace: 2 });
    return c;
  }
  function defaultStep() {
    return { frames: 8, ch: [0, 1, 2, 3].map(defaultCell) };
  }
  function defaultEffect() {
    return { name: 'Neuer Effekt', wave: makeWave('triangle'), steps: [defaultStep()] };
  }

  /** Bringt geladene/fremde Daten in eine sichere, vollständige Form. */
  function normalizeEffect(e) {
    const out = defaultEffect();
    if (!e || typeof e !== 'object') return out;
    if (typeof e.name === 'string') out.name = e.name.slice(0, 64);
    if (Array.isArray(e.wave) && e.wave.length === 32) out.wave = e.wave.map((v) => clamp(v | 0, 0, 15));
    if (Array.isArray(e.steps) && e.steps.length) {
      out.steps = e.steps.slice(0, MAX_STEPS).map((s) => {
        const st = defaultStep();
        st.frames = clamp((s && s.frames) | 0, 1, MAX_FRAMES);
        for (let c = 0; c < 4; c++) {
          const src = s && Array.isArray(s.ch) ? s.ch[c] : null;
          if (src && typeof src === 'object') {
            for (const k of Object.keys(st.ch[c])) if (k in src) st.ch[c][k] = src[k];
          }
          const cell = st.ch[c];
          if (!['hold', 'play', 'change', 'off'].includes(cell.mode)) cell.mode = 'hold';
          if (!(cell.pan in PAN)) cell.pan = 'C';
          for (const k of ['note', 'fine', 'duty', 'vol', 'envPace', 'sweepPace', 'sweepShift', 'level', 'shift', 'div']) {
            if (k in cell) cell[k] = Number(cell[k]) | 0;
          }
          if ('note' in cell) cell.note = clamp(cell.note, 24, 108);
          if ('fine' in cell) cell.fine = clamp(cell.fine, -64, 64);
          if ('duty' in cell) cell.duty = clamp(cell.duty, 0, 3);
          if ('vol' in cell) cell.vol = clamp(cell.vol, 0, 15);
          if ('envDir' in cell) cell.envDir = cell.envDir > 0 ? 1 : -1;
          if ('envPace' in cell) cell.envPace = clamp(cell.envPace, 0, 7);
          if ('sweepPace' in cell) cell.sweepPace = clamp(cell.sweepPace, 0, 7);
          if ('sweepDir' in cell) cell.sweepDir = cell.sweepDir > 0 ? 1 : -1;
          if ('sweepShift' in cell) cell.sweepShift = clamp(cell.sweepShift, 0, 7);
          if ('level' in cell) cell.level = clamp(cell.level, 0, 3);
          if ('shift' in cell) cell.shift = clamp(cell.shift, 0, 15);
          if ('div' in cell) cell.div = clamp(cell.div, 0, 7);
          if ('short' in cell) cell.short = !!cell.short;
        }
        return st;
      });
    }
    return out;
  }

  // ---------- Kanalzustand ----------
  function makeState() {
    return [0, 1, 2, 3].map((i) => ({
      kind: KINDS[i], on: false, dac: false, pan: 3,
      vol: 0, envDir: -1, envPace: 0, envTimer: 0,
      reg: 0, duty: 2, phase: 0,
      sweepPace: 0, sweepDir: 1, sweepShift: 0, sweepTimer: 0, sweepOn: false, shadow: 0,
      level: 1, pos: 0,
      shift: 0, div: 0, short: false, lfsr: 0x7fff, acc: 0,
    }));
  }

  function sweepCalc(ch) {
    const delta = ch.shadow >> ch.sweepShift;
    const next = ch.sweepDir > 0 ? ch.shadow + delta : ch.shadow - delta;
    if (next > 2047) ch.on = false; // Überlauf schaltet Kanal 1 ab – wie auf dem Gerät
    return next;
  }

  function applyCell(ch, cell, i) {
    if (!cell || cell.mode === 'hold') return;
    if (cell.mode === 'off') { ch.on = false; return; }
    ch.pan = PAN[cell.pan] || 3;
    if (ch.kind === 'pulse') {
      ch.reg = regForNote('pulse', cell.note, cell.fine);
      ch.shadow = ch.reg;
      ch.duty = cell.duty;
    } else if (ch.kind === 'wave') {
      ch.reg = regForNote('wave', cell.note, cell.fine);
      ch.level = cell.level;
    } else {
      ch.shift = cell.shift; ch.div = cell.div; ch.short = cell.short;
    }
    if (cell.mode !== 'play') return;

    // Neu anschlagen
    if (ch.kind === 'wave') {
      ch.dac = true; ch.on = true; ch.pos = 0;
      return;
    }
    ch.vol = cell.vol; ch.envDir = cell.envDir; ch.envPace = cell.envPace; ch.envTimer = cell.envPace;
    ch.dac = cell.vol > 0 || cell.envDir > 0;
    ch.on = ch.dac;
    if (ch.kind === 'noise') { ch.lfsr = 0x7fff; ch.acc = 0; }
    if (i === 0) {
      ch.sweepPace = cell.sweepPace; ch.sweepDir = cell.sweepDir; ch.sweepShift = cell.sweepShift;
      ch.sweepTimer = cell.sweepPace || 8;
      ch.sweepOn = cell.sweepPace > 0 || cell.sweepShift > 0;
      if (cell.sweepShift > 0) sweepCalc(ch);
    }
  }

  // Frame-Sequencer mit 512 Hz: Sweep bei Schritt 2 und 6 (128 Hz), Hüllkurve bei Schritt 7 (64 Hz)
  function sequencerTick(state, step) {
    if (step === 2 || step === 6) {
      const ch = state[0];
      if (ch.sweepOn && ch.on) {
        if (--ch.sweepTimer <= 0) {
          ch.sweepTimer = ch.sweepPace || 8;
          if (ch.sweepPace > 0) {
            const next = sweepCalc(ch);
            if (ch.on && ch.sweepShift > 0) {
              ch.shadow = next; ch.reg = next;
              sweepCalc(ch); // zweite Prüfung wie auf dem Gerät
            }
          }
        }
      }
    }
    if (step === 7) {
      for (const ch of state) {
        if (ch.kind === 'wave' || !ch.envPace) continue;
        if (--ch.envTimer <= 0) {
          ch.envTimer = ch.envPace;
          const v = ch.vol + ch.envDir;
          if (v >= 0 && v <= 15) ch.vol = v;
        }
      }
    }
  }

  /** Dauer eines Effekts in Sekunden. */
  function duration(effect) {
    return effect.steps.reduce((a, s) => a + s.frames, 0) / FRAME_HZ;
  }

  /**
   * Rechnet einen Effekt in Audiodaten um.
   * opts: { sampleRate, mask: [bool×4], channels: true (Einzelspuren mitliefern) }
   * Ergebnis: { left, right, chans?, stepStarts, sampleRate, peak }
   */
  function render(effect, opts) {
    opts = opts || {};
    const rate = opts.sampleRate || 44100;
    const mask = opts.mask || [true, true, true, true];
    const steps = effect.steps;
    const wave = effect.wave;
    const totalFrames = steps.reduce((a, s) => a + s.frames, 0);
    const n = Math.max(1, Math.ceil((totalFrames / FRAME_HZ) * rate));
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    const chans = opts.channels ? [0, 1, 2, 3].map(() => new Float32Array(n)) : null;

    const stepStarts = [];
    let acc = 0;
    for (const s of steps) { stepStarts.push(Math.round((acc / FRAME_HZ) * rate)); acc += s.frames; }

    const state = makeState();
    const subRate = rate * OVERSAMPLE;
    const cyclesPerSub = CPU_HZ / subRate;
    const charge = Math.pow(0.999958, CPU_HZ / rate); // Hochpass wie im Gerät
    let capL = 0, capR = 0;
    let seqAcc = 0, seqStep = 0;
    let nextStep = 0;
    const out = [0, 0, 0, 0];
    const fadeLen = Math.min(n, Math.round(rate * 0.004));
    let peak = 0;

    for (let s = 0; s < n; s++) {
      while (nextStep < steps.length && stepStarts[nextStep] <= s) {
        const st = steps[nextStep];
        for (let c = 0; c < 4; c++) if (mask[c]) applyCell(state[c], st.ch[c], c);
        nextStep++;
      }
      out[0] = out[1] = out[2] = out[3] = 0;
      for (let k = 0; k < OVERSAMPLE; k++) {
        seqAcc += cyclesPerSub;
        while (seqAcc >= 8192) { seqAcc -= 8192; seqStep = (seqStep + 1) & 7; sequencerTick(state, seqStep); }
        for (let c = 0; c < 4; c++) {
          const ch = state[c];
          if (!ch.dac) continue;
          let dig = 0;
          if (ch.on) {
            if (ch.kind === 'pulse') {
              ch.phase += hzForReg('pulse', ch.reg) / subRate;
              ch.phase -= Math.floor(ch.phase);
              dig = DUTY[ch.duty][(ch.phase * 8) | 0] * ch.vol;
            } else if (ch.kind === 'wave') {
              ch.pos += (hzForReg('wave', ch.reg) * 32) / subRate;
              ch.pos -= Math.floor(ch.pos / 32) * 32;
              dig = ch.level ? wave[ch.pos | 0] >> (ch.level - 1) : 0;
            } else {
              if (ch.shift < 14) {
                ch.acc += noiseHz(ch.shift, ch.div) / subRate;
                let guard = 0;
                while (ch.acc >= 1 && guard++ < 64) {
                  ch.acc -= 1;
                  const bit = (ch.lfsr ^ (ch.lfsr >> 1)) & 1;
                  ch.lfsr = (ch.lfsr >> 1) | (bit << 14);
                  if (ch.short) ch.lfsr = (ch.lfsr & ~0x40) | (bit << 6);
                }
                if (ch.acc >= 1) ch.acc -= Math.floor(ch.acc);
              }
              dig = (~ch.lfsr & 1) * ch.vol;
            }
          }
          out[c] += dig / 7.5 - 1; // DAC: 0…15 → −1…+1
        }
      }
      let l = 0, r = 0;
      for (let c = 0; c < 4; c++) {
        const v = out[c] / OVERSAMPLE;
        if (chans) chans[c][s] = state[c].dac ? v : 0;
        if (state[c].pan & 1) l += v;
        if (state[c].pan & 2) r += v;
      }
      l /= 4; r /= 4;
      let ol = l - capL; capL = l - ol * charge;
      let or = r - capR; capR = r - or * charge;
      if (s >= n - fadeLen) { const g = (n - s) / fadeLen; ol *= g; or *= g; }
      left[s] = ol; right[s] = or;
      const a = Math.max(Math.abs(ol), Math.abs(or));
      if (a > peak) peak = a;
    }
    return { left, right, chans, stepStarts, sampleRate: rate, peak };
  }

  /** 16-Bit-Stereo-WAV als Uint8Array. normalize: Spitze auf −1 dB anheben/absenken. */
  function encodeWav(res, normalize) {
    const n = res.left.length;
    const gain = normalize && res.peak > 1e-6 ? 0.891 / res.peak : 1;
    const buf = new ArrayBuffer(44 + n * 4);
    const v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, res.sampleRate, true); v.setUint32(28, res.sampleRate * 4, true);
    v.setUint16(32, 4, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 4, true);
    let o = 44;
    for (let i = 0; i < n; i++) {
      v.setInt16(o, Math.round(clamp(res.left[i] * gain, -1, 1) * 32767), true);
      v.setInt16(o + 2, Math.round(clamp(res.right[i] * gain, -1, 1) * 32767), true);
      o += 4;
    }
    return new Uint8Array(buf);
  }

  // ---------- VGM-Export (für GB Studio) ----------
  /*
   * Schreibt die Register des Game-Boy-Soundchips Frame für Frame in eine VGM-Datei (Version 1.61).
   * GB Studio wandelt VGM-Soundeffekte mit VGM2GBSFX um. Dabei gilt:
   *  - jede Warte-Anweisung = ein Schritt des Effektspielers (in GB Studio 4 pro Frame),
   *  - ein Kanal gilt nur als benutzt, wenn im selben Frame sein NRx4-Register geschrieben wird,
   *  - NR50/NR51/NR52 würden die Musik mit beeinflussen → werden nicht geschrieben (kein Panorama).
   */
  const TICK_SAMPLES = [184, 184, 184, 183]; // ein Frame = 4 Schritte des GB-Studio-Effektspielers
  const VGM_REG = {
    0: [0x00, 0x01, 0x02, 0x03, 0x04], // NR10–NR14
    1: [null, 0x06, 0x07, 0x08, 0x09], // NR21–NR24
    2: [0x0a, 0x0b, 0x0c, 0x0d, 0x0e], // NR30–NR34
    3: [null, 0x10, 0x11, 0x12, 0x13], // NR41–NR44
  };

  /** Registerwerte für ein Feld. Ergebnis: Liste [Registernummer 0–4, Wert]; leer bei „weiter“. */
  function cellWrites(c, cell, wave) {
    if (!cell || cell.mode === 'hold') return [];
    const kind = KINDS[c];
    if (cell.mode === 'off') {
      // DAC aus = Kanal stumm; NRx4 muss mitgeschrieben werden, sonst verwirft der Umwandler den Kanal
      return kind === 'wave' ? [[0, 0x00], [4, 0x00]] : [[2, 0x00], [4, 0x00]];
    }
    const trig = cell.mode === 'play' ? 0x80 : 0x00;
    const env = (v) => ((v.vol & 15) << 4) | (v.envDir > 0 ? 0x08 : 0) | (v.envPace & 7);
    if (kind === 'pulse') {
      const reg = regForNote('pulse', cell.note, cell.fine);
      const w = [];
      if (c === 0 && trig) w.push([0, ((cell.sweepPace & 7) << 4) | (cell.sweepDir < 0 ? 0x08 : 0) | (cell.sweepShift & 7)]);
      w.push([1, (cell.duty & 3) << 6]);
      if (trig) w.push([2, env(cell)]);
      w.push([3, reg & 0xff], [4, trig | (reg >> 8)]);
      return w;
    }
    if (kind === 'wave') {
      const reg = regForNote('wave', cell.note, cell.fine);
      const w = [];
      if (trig) w.push([0, 0x80], [1, 0x00]);
      w.push([2, (cell.level & 3) << 5], [3, reg & 0xff], [4, trig | (reg >> 8)]);
      return w;
    }
    const w = [];
    if (trig) w.push([1, 0x00], [2, env(cell)]);
    w.push([3, ((cell.shift & 15) << 4) | (cell.short ? 0x08 : 0) | (cell.div & 7)], [4, trig]);
    return w;
  }

  /**
   * VGM-Datei für einen Effekt. opts: { mask: [bool×4] }
   * Ergebnis: { data: Uint8Array, channels: [benutzte Kanäle 0–3], panIgnored: bool, frames }
   */
  function encodeVgm(effect, opts) {
    opts = opts || {};
    const mask = opts.mask || [true, true, true, true];
    const body = [];
    const used = new Set();
    let panIgnored = false;
    let waveLoaded = false;
    let frames = 0;
    const write = (aa, v) => body.push(0xb3, aa, v & 0xff);

    for (const st of effect.steps) {
      for (let c = 0; c < 4; c++) {
        if (!mask[c]) continue;
        const cell = st.ch[c];
        const w = cellWrites(c, cell, effect.wave);
        if (!w.length) continue;
        if (cell.mode !== 'off') used.add(c);
        if (cell.pan && cell.pan !== 'C') panIgnored = true;
        // Wellenform einmal komplett (16 Bytes) laden, bevor Kanal 3 zum ersten Mal anschlägt
        if (c === 2 && cell.mode === 'play' && !waveLoaded) {
          write(0x0a, 0x00); // DAC aus, damit der Wave-Speicher beschrieben werden darf
          for (let i = 0; i < 16; i++) write(0x20 + i, ((effect.wave[i * 2] & 15) << 4) | (effect.wave[i * 2 + 1] & 15));
          waveLoaded = true;
        }
        for (const [r, v] of w) write(VGM_REG[c][r], v);
      }
      // GB Studio spielt VGM-Effekte mit 4 Schritten pro Bild ab (getestet: 1 Warte-Befehl = 1/240 s).
      // Deshalb pro Frame 4 Warte-Befehle à 1/240 s (184+184+184+183 = 735 Samples = 1/60 s) –
      // so stimmt das Tempo in GB Studio und die Datei hat trotzdem die richtige Länge.
      for (let f = 0; f < st.frames; f++) {
        for (const n of TICK_SAMPLES) body.push(0x61, n & 0xff, n >> 8);
        frames++;
      }
    }
    // Am Ende alle benutzten Kanäle stumm schalten, damit nichts nachklingt
    for (const c of [...used].sort()) for (const [r, v] of cellWrites(c, { mode: 'off' })) write(VGM_REG[c][r], v);
    body.push(0x66);

    const HEADER = 0x100;
    const buf = new Uint8Array(HEADER + body.length);
    const v = new DataView(buf.buffer);
    buf.set([0x56, 0x67, 0x6d, 0x20], 0);           // "Vgm "
    v.setUint32(0x04, buf.length - 4, true);          // Dateiende
    v.setUint32(0x08, 0x161, true);                   // Version 1.61
    v.setUint32(0x18, frames * 735, true);            // Gesamtlänge in Samples (44,1 kHz)
    v.setUint32(0x24, 60, true);                      // Bildrate
    v.setUint32(0x34, HEADER - 0x34, true);           // Daten beginnen bei 0x100
    v.setUint32(0x80, CPU_HZ, true);                  // Game Boy (DMG)
    buf.set(body, HEADER);
    return { data: buf, channels: [...used].sort(), panIgnored, frames };
  }

  return {
    CPU_HZ, FRAME_HZ, MAX_STEPS, MAX_FRAMES, KINDS, WAVE_PRESETS,
    noteHz, regForNote, hzForReg, noiseHz, makeWave,
    defaultCell, defaultStep, defaultEffect, normalizeEffect,
    duration, render, encodeWav, encodeVgm,
  };
});
