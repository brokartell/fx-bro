/* FX Bro – Editor */
(function () {
  'use strict';
  const E = window.FXEngine;
  const EX = window.FXExamples;
  const I18N = window.FXI18n;
  const $ = (s, r) => (r || document).querySelector(s);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const P = window.FXProject;
  const G = window.FXGenerator;
  const KEY_EFFECT = 'fxbro.effect'; // Sicherung aus Phase 1 (wird übernommen)
  const KEY_PROJECT = 'fxbro.project';
  const KEY_PREFS = 'fxbro.prefs';
  const SR = 44100;
  const APP_VERSION = '0.7.0'; // muss zu package.json passen (prüft npm test)

  // ---------- Zustand ----------
  const hadStoredState = !!(readJson(KEY_PREFS) || readJson(KEY_PROJECT) || readJson(KEY_EFFECT)); // schon mal benutzt?
  const prefs = Object.assign(
    { lang: 'de', theme: 'dark', gbs: false, loop: false, vol: 70, autoUpdate: true, octave: 5 },
    readJson(KEY_PREFS) || {}
  );
  const stored = loadStored();
  let project = stored.project;
  let cur = stored.cur;
  let effect = project.effects[cur];
  let fileName = stored.fileName || null;
  let filePath = stored.filePath || null;
  let dirty = !!stored.dirty;
  const sel = { step: 0, ch: 1 };
  let rendered = null;
  let renderTimer = 0;

  function readJson(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function savePrefs() { try { localStorage.setItem(KEY_PREFS, JSON.stringify(prefs)); } catch (e) { /* voll */ } }
  function loadStored() {
    const st = readJson(KEY_PROJECT);
    if (st && st.project) {
      try {
        const pr = P.normalize(st.project);
        return { project: pr, cur: clamp(st.cur | 0, 0, pr.effects.length - 1), fileName: st.fileName, filePath: st.filePath, dirty: st.dirty };
      } catch (e) { /* kaputt – neu anfangen */ }
    }
    const old = readJson(KEY_EFFECT);
    const first = old ? E.normalizeEffect(old) : EX[0] ? EX[0].make() : E.defaultEffect();
    return { project: P.create(first), cur: 0 };
  }
  function saveState() {
    try { localStorage.setItem(KEY_PROJECT, JSON.stringify({ project, cur, fileName, filePath, dirty })); } catch (e) { /* voll */ }
  }
  /** Nach jeder Änderung am Projekt: als ungespeichert markieren und sichern. */
  function touched() {
    dirty = true;
    saveState();
    updateTitle();
    updateListItem();
  }

  // ---------- Rückgängig / Wiederholen ----------
  const undoStack = [], redoStack = [];
  let lastTag = null, lastTime = 0;
  function snapshot() { return JSON.stringify({ effects: project.effects, cur, step: sel.step, ch: sel.ch }); }
  /** Merkt sich den Zustand VOR einer Änderung. Gleiche Markierung kurz hintereinander = ein Schritt (z. B. Schieberegler ziehen). */
  function checkpoint(tag) {
    const now = Date.now();
    if (tag && tag === lastTag && now - lastTime < 1500) { lastTime = now; return; }
    lastTag = tag || null; lastTime = now;
    undoStack.push(snapshot());
    if (undoStack.length > 200) undoStack.shift();
    redoStack.length = 0;
    updateUndoButtons();
  }
  function restore(snap) {
    const d = JSON.parse(snap);
    stop();
    project = { effects: d.effects };
    cur = clamp(d.cur, 0, project.effects.length - 1);
    effect = project.effects[cur];
    sel.step = clamp(d.step, 0, effect.steps.length - 1);
    sel.ch = clamp(d.ch, 0, 3);
    lastTag = null;
    touched();
    refreshAll();
  }
  function undo() { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()); updateUndoButtons(); }
  function redo() { if (!redoStack.length) return; undoStack.push(snapshot()); restore(redoStack.pop()); updateUndoButtons(); }
  function clearHistory() { undoStack.length = 0; redoStack.length = 0; lastTag = null; updateUndoButtons(); }
  function updateUndoButtons() {
    $('#btnUndo').disabled = !undoStack.length;
    $('#btnRedo').disabled = !redoStack.length;
  }

  const L = () => I18N[prefs.lang] || I18N.de;
  const t = (k) => L()[k];
  const mask = () => (prefs.gbs ? [false, true, false, true] : [true, true, true, true]);
  const isMuted = (c) => !mask()[c];

  // ---------- Hilfen für Anzeigen ----------
  function noteName(n) { return t('noteNames')[n % 12] + (Math.floor(n / 12) - 1); }
  function fmtHz(hz) { return hz >= 1000 ? (hz / 1000).toFixed(hz >= 10000 ? 0 : 1) + ' kHz' : Math.round(hz) + ' Hz'; }
  function framesMs(f) { return Math.round((f / E.FRAME_HZ) * 1000); }
  function volStr(c) { return c.envPace ? `${c.vol}${c.envDir > 0 ? '↑' : '↓'}${c.envPace}` : String(c.vol); }
  const DUTY_TXT = ['12,5%', '25%', '50%', '75%'];

  function cellSummary(cell, ch) {
    if (cell.mode === 'hold') return t('cellHold');
    if (cell.mode === 'off') return t('cellOff');
    const tag = cell.mode === 'play' ? '▶' : '→';
    let s;
    const kind = E.KINDS[ch];
    if (kind === 'pulse') {
      s = `${noteName(cell.note).padEnd(4)} ${DUTY_TXT[cell.duty].replace(',', prefs.lang === 'en' ? '.' : ',')}`;
      if (cell.mode === 'play') s += `  ${volStr(cell)}`;
      if (ch === 0 && cell.mode === 'play' && cell.sweepPace) s += `  ${cell.sweepDir > 0 ? '↗' : '↘'}${cell.sweepPace}/${cell.sweepShift}`;
    } else if (kind === 'wave') {
      s = `${noteName(cell.note).padEnd(4)} ${t('levels')[cell.level]}`;
    } else {
      s = `${cell.shift}/${cell.div} ${cell.short ? '◆' : '≈'}`;
      if (cell.mode === 'play') s += `  ${volStr(cell)}`;
    }
    if (cell.pan !== 'C') s += `  ${cell.pan === 'L' ? '◧' : '◨'}`;
    return `<span class="tag">${tag}</span>${escapeHtml(s)}`;
  }
  /** Verlässt ein Text-/Zahlenfeld, damit die Tastenkürzel wieder wirken. */
  function leaveField() {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT')) a.blur();
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  // ---------- Texte ----------
  function applyI18n() {
    document.documentElement.lang = prefs.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { const v = t(el.dataset.i18n); if (typeof v === 'string') el.textContent = v; });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    // Tastenkürzel in den Menüs auf Englisch mit englischen Tastennamen
    document.querySelectorAll('.mb-list kbd').forEach((k) => {
      if (!k.dataset.de) k.dataset.de = k.textContent;
      k.textContent = prefs.lang === 'en' ? k.dataset.de.replace(/Strg/g, 'Ctrl').replace(/Umschalt/g, 'Shift').replace('Entf', 'Del').replace('Einfg', 'Ins').replace('Leertaste', 'Space') : k.dataset.de;
    });
    if (window.native && window.native.setLanguage) window.native.setLanguage(prefs.lang);
    fillExamples();
    fillGenerator();
    updateOctInfo();
    updatePlayButton();
    updateTitle();
  }

  function fillExamples() {
    const s = $('#exampleSelect');
    s.innerHTML = '';
    const first = document.createElement('option');
    first.value = ''; first.textContent = t('examples');
    s.appendChild(first);
    for (const ex of EX) {
      const o = document.createElement('option');
      o.value = ex.id;
      o.textContent = ex[prefs.lang] + (prefs.gbs && !ex.gbs ? ` (${t('gbsExample')})` : '');
      s.appendChild(o);
    }
  }

  // ---------- Schritt-Raster ----------
  function renderGrid() {
    const tb = $('#grid tbody');
    tb.innerHTML = '';
    effect.steps.forEach((st, i) => {
      const tr = document.createElement('tr');
      if (i === sel.step) tr.className = 'sel';
      tr.innerHTML = `<td class="num">${i + 1}</td><td><input class="frames-input" type="number" min="1" max="${E.MAX_FRAMES}" value="${st.frames}"></td>`;
      const fi = tr.querySelector('input');
      fi.addEventListener('focus', () => { sel.step = i; markSelection(); renderInspector(); });
      fi.addEventListener('change', () => {
        checkpoint();
        st.frames = clamp(parseInt(fi.value, 10) || 1, 1, E.MAX_FRAMES);
        fi.value = st.frames;
        changed({ grid: false });
        updateStepInfo();
        renderInspector();
      });
      for (let c = 0; c < 4; c++) {
        const td = document.createElement('td');
        const cell = st.ch[c];
        td.className = `cell ch${c + 1} ${cell.mode}` + (isMuted(c) ? ' muted-ch' : '') + (i === sel.step && c === sel.ch ? ' sel' : '');
        td.innerHTML = cellSummary(cell, c);
        td.addEventListener('mousedown', (e) => { e.preventDefault(); leaveField(); select(i, c); });
        td.addEventListener('dblclick', () => { checkpoint(); cell.mode = cell.mode === 'play' ? 'hold' : 'play'; changed(); preview(); });
        tr.appendChild(td);
      }
      tb.appendChild(tr);
    });
    updateStepInfo();
  }

  function markSelection() {
    const rows = $('#grid tbody').rows;
    for (let i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('sel', i === sel.step);
      for (let c = 0; c < 4; c++) rows[i].cells[c + 2].classList.toggle('sel', i === sel.step && c === sel.ch);
    }
    const row = rows[sel.step];
    if (row) row.scrollIntoView({ block: 'nearest' });
    drawOverview();
    if (!playing) drawScopes(null);
  }

  function select(step, ch) {
    sel.step = clamp(step, 0, effect.steps.length - 1);
    sel.ch = clamp(ch, 0, 3);
    markSelection();
    renderInspector();
  }

  function updateStepInfo() {
    const secs = E.duration(effect).toFixed(2).replace('.', prefs.lang === 'de' ? ',' : '.');
    $('#stepInfo').textContent = t('stepInfo')(effect.steps.length, secs);
    $('#btnAddStep').disabled = $('#btnDupStep').disabled = effect.steps.length >= E.MAX_STEPS;
    $('#btnDelStep').disabled = effect.steps.length <= 1;
    $('#btnUp').disabled = sel.step <= 0;
    $('#btnDown').disabled = sel.step >= effect.steps.length - 1;
  }

  // ---------- Inspektor ----------
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function slider(label, min, max, value, fmt, onInput) {
    const row = el('div', 'row');
    row.appendChild(el('label', '', escapeHtml(label)));
    const inp = el('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = 1; inp.value = value;
    const val = el('span', 'val', escapeHtml(fmt(value)));
    inp.addEventListener('input', () => {
      const v = parseInt(inp.value, 10);
      checkpoint(`s:${cur}:${sel.step}:${sel.ch}:${label}`);
      val.textContent = fmt(v); onInput(v); changed({ inspector: false });
    });
    inp.addEventListener('change', () => preview());
    row.appendChild(inp); row.appendChild(val);
    return row;
  }

  function seg(label, options, value, onPick, cls) {
    const row = el('div', label ? 'row wide' : '');
    if (label) row.appendChild(el('label', '', escapeHtml(label)));
    const s = el('div', 'seg' + (cls ? ' ' + cls : ''));
    for (const o of options) {
      const b = el('button', o.v === value ? 'on' : '', o.html || escapeHtml(o.label));
      if (o.title) b.title = o.title;
      b.addEventListener('click', () => { checkpoint(); onPick(o.v); changed(); preview(); });
      s.appendChild(b);
    }
    row.appendChild(s);
    return row;
  }

  /** Kleine Klaviatur unter der Tonhöhe: eine Oktave zum Anklicken, ‹ › blättert, die aktuelle Note ist markiert. */
  const pianoView = { key: '', oct: 5 };
  function pianoKeys(cell, c) {
    const key = `${cur}:${sel.step}:${c}`;
    if (pianoView.key !== key) { pianoView.key = key; pianoView.oct = Math.floor(cell.note / 12) - 1; }
    const box = el('div', 'piano');
    const nav = el('div', 'piano-nav');
    const prev = el('button', 'btn small icon', '‹'), next = el('button', 'btn small icon', '›');
    const lbl = el('span', 'piano-oct', escapeHtml(t('octave')(pianoView.oct)));
    prev.title = t('pianoPrev'); next.title = t('pianoNext');
    prev.disabled = pianoView.oct <= 1; next.disabled = pianoView.oct >= 7;
    const redraw = () => { const n = pianoKeys(cell, c); box.replaceWith(n); };
    prev.addEventListener('click', () => { pianoView.oct--; redraw(); });
    next.addEventListener('click', () => { pianoView.oct++; redraw(); });
    nav.append(prev, lbl, next);
    const keys = el('div', 'piano-keys');
    const base = (pianoView.oct + 1) * 12;
    const WHITE = [0, 2, 4, 5, 7, 9, 11, 12], BLACK = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]];
    const names = t('noteNames');
    const mk = (semi, cls, pos) => {
      const n = base + semi;
      const b = el('button', 'pk ' + cls + (n === cell.note ? ' on' : ''));
      b.style.setProperty('--i', pos);
      b.title = noteName(n);
      if (cls === 'w') b.textContent = semi % 12 === 0 ? noteName(n) : names[semi % 12];
      b.disabled = n < 24 || n > 108;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => {
        checkpoint();
        cell.note = n;
        if (cell.mode === 'hold' || cell.mode === 'off') cell.mode = 'play';
        changed();
        previewNote(sel.step, c);
      });
      keys.appendChild(b);
    };
    WHITE.forEach((semi, i) => mk(semi, 'w', i));
    BLACK.forEach(([semi, after]) => mk(semi, 'b', after));
    box.append(nav, keys);
    return box;
  }

  function section(title) {
    const s = el('div', 'section');
    if (title) s.appendChild(el('h3', '', escapeHtml(title)));
    return s;
  }

  function dutyIcon(d) {
    const hi = [1, 2, 4, 6][d];
    const w = 40, h = 12, px = w / 8;
    const x1 = hi * px;
    return `<svg class="duty-ico" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M0 ${h - 1} V1 H${x1} V${h - 1} H${w}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
  }

  function panSeg(cell) {
    return seg(t('pan'), [
      { v: 'L', label: t('panL') }, { v: 'C', label: t('panC') }, { v: 'R', label: t('panR') },
    ], cell.pan, (v) => { cell.pan = v; });
  }

  function envelopeSection(cell, enabled) {
    const s = section(t('envelope'));
    if (!enabled) s.classList.add('disabled');
    s.appendChild(slider(t('volume'), 0, 15, cell.vol, String, (v) => { cell.vol = v; }));
    s.appendChild(seg(t('envDir'), [{ v: -1, label: t('envDown') }, { v: 1, label: t('envUp') }], cell.envDir, (v) => { cell.envDir = v; }));
    s.appendChild(slider(t('envPace'), 0, 7, cell.envPace, (v) => (v ? `${Math.round((v * 1000) / 64)} ms` : t('off')), (v) => { cell.envPace = v; }));
    return s;
  }

  function renderInspector() {
    const box = $('#inspector');
    box.innerHTML = '';
    const st = effect.steps[sel.step];
    const c = sel.ch;
    const cell = st.ch[c];
    const kind = E.KINDS[c];
    box.className = `panel inspector ch${c + 1}`;

    // Kopf
    const head = el('div');
    head.appendChild(el('div', 'insp-title', `<span class="dot"></span>${escapeHtml(t('chName')[c])}`));
    head.appendChild(el('div', 'insp-sub', `${escapeHtml(t('step'))} ${sel.step + 1} / ${effect.steps.length}`));
    box.appendChild(head);

    if (isMuted(c)) box.appendChild(el('div', 'note-box', escapeHtml(t('gbsMuted'))));

    // Dauer des Schritts
    const sd = section(`${t('step')} ${sel.step + 1}`);
    sd.appendChild(slider(t('duration'), 1, 120, Math.min(st.frames, 120), (v) => `${v} F · ${framesMs(v)} ms`, (v) => {
      st.frames = v;
      const inp = $('#grid tbody').rows[sel.step].querySelector('input');
      if (inp) inp.value = v;
      updateStepInfo();
    }));
    if (effect.steps.length > 1) {
      const all = el('button', 'btn small dur-all', escapeHtml(t('durAll')));
      all.title = t('durAllTitle');
      all.addEventListener('click', () => {
        checkpoint();
        for (const s2 of effect.steps) s2.frames = st.frames;
        touched(); renderGrid(); markSelection(); scheduleRender();
        toast(t('durAllDone')(st.frames));
      });
      sd.appendChild(all);
    }
    box.appendChild(sd);

    // Aktion
    const sm = section(t('mode'));
    const M = t('modes');
    sm.appendChild(seg('', ['hold', 'play', 'change', 'off'].map((v) => ({ v, label: M[v] })), cell.mode, (v) => { cell.mode = v; }, 'modes'));
    sm.appendChild(el('div', 'help', escapeHtml(t('modeHelp')[cell.mode])));
    box.appendChild(sm);

    if (cell.mode === 'hold' || cell.mode === 'off') return;
    const onPlay = cell.mode === 'play';

    if (kind === 'pulse' || kind === 'wave') {
      const sp = section(t('note'));
      const hzHelp = el('div', 'help');
      const showHz = () => {
        const reg = E.regForNote(kind, cell.note, cell.fine);
        hzHelp.textContent = `${fmtHz(E.hzForReg(kind, reg))} · Reg ${reg}`;
      };
      sp.appendChild(slider(t('note'), 24, 108, cell.note, (v) => noteName(v), (v) => {
        cell.note = v; showHz();
        const pn = sp.querySelector('.piano'); // Klaviatur läuft mit
        if (pn) { pianoView.key = ''; pn.replaceWith(pianoKeys(cell, c)); }
      }));
      sp.appendChild(pianoKeys(cell, c));
      sp.appendChild(slider(t('fine'), -64, 64, cell.fine, (v) => (v > 0 ? '+' + v : String(v)), (v) => { cell.fine = v; showHz(); }));
      showHz();
      sp.appendChild(hzHelp);
      if (kind === 'pulse') {
        sp.appendChild(seg(t('duty'), [0, 1, 2, 3].map((d) => ({ v: d, html: dutyIcon(d), title: DUTY_TXT[d] })), cell.duty, (v) => { cell.duty = v; }));
      } else {
        sp.appendChild(seg(t('level'), [0, 1, 2, 3].map((v) => ({ v, label: t('levels')[v] })), cell.level, (v) => { cell.level = v; }));
      }
      sp.appendChild(panSeg(cell));
      box.appendChild(sp);
    }

    if (kind === 'noise') {
      const sn = section(t('noiseType'));
      sn.appendChild(seg(t('noiseType'), [{ v: false, label: t('noiseLong') }, { v: true, label: t('noiseShort') }], cell.short, (v) => { cell.short = v; }));
      sn.appendChild(slider(t('noiseShift'), 0, 15, 15 - cell.shift, (v) => String(v), (v) => { cell.shift = 15 - v; }));
      sn.appendChild(slider(t('noiseDiv'), 0, 7, cell.div, String, (v) => { cell.div = v; }));
      sn.appendChild(el('div', 'help', `${escapeHtml(t('noiseHelp'))} ${cell.shift >= 14 ? '' : '(' + fmtHz(E.noiseHz(cell.shift, cell.div)) + ')'}`));
      sn.appendChild(panSeg(cell));
      box.appendChild(sn);
    }

    if (kind !== 'wave') {
      const env = envelopeSection(cell, onPlay);
      box.appendChild(env);
      if (!onPlay) box.appendChild(el('div', 'help', escapeHtml(t('onlyOnPlay'))));
    }

    if (c === 0) {
      const sw = section(t('sweep'));
      if (!onPlay) sw.classList.add('disabled');
      sw.appendChild(slider(t('sweepPace'), 0, 7, cell.sweepPace, (v) => (v ? `${Math.round((v * 1000) / 128)} ms` : t('off')), (v) => { cell.sweepPace = v; }));
      sw.appendChild(seg(t('sweepDir'), [{ v: 1, label: t('sweepUp') }, { v: -1, label: t('sweepDown') }], cell.sweepDir, (v) => { cell.sweepDir = v; }));
      sw.appendChild(slider(t('sweepShift'), 0, 7, cell.sweepShift, (v) => (v ? String(8 - v) : t('off')), (v) => { cell.sweepShift = v ? 8 - v : 0; }));
      box.appendChild(sw);
    }

    if (kind === 'wave') box.appendChild(waveSection());
  }

  // Wellenform-Editor (für den ganzen Effekt)
  function waveSection() {
    const s = section(t('waveform'));
    const cv = el('canvas', 'wave-editor');
    s.appendChild(cv);
    s.appendChild(el('div', 'help', escapeHtml(t('waveShared'))));
    const pr = el('div', 'wave-presets');
    const P = t('wavePresets');
    for (const k of Object.keys(E.WAVE_PRESETS)) {
      const b = el('button', 'btn small', escapeHtml(P[k] || k));
      b.addEventListener('click', () => { checkpoint(); effect.wave = E.makeWave(k); draw(); changed({ inspector: false }); preview(); });
      pr.appendChild(b);
    }
    s.appendChild(pr);

    function draw() {
      const r = cv.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      const g = cv.getContext('2d');
      const W = cv.width, H = cv.height, bw = W / 32;
      g.clearRect(0, 0, W, H);
      const col = getComputedStyle(cv).getPropertyValue('--c3').trim() || '#38bdf8';
      g.fillStyle = col;
      for (let i = 0; i < 32; i++) {
        const v = effect.wave[i];
        const y = H - ((v + 1) / 16) * H;
        g.globalAlpha = 0.85;
        g.fillRect(i * bw + 1, y, bw - 2, H - y);
      }
      g.globalAlpha = 1;
    }
    let drawing = false;
    function paint(e) {
      const r = cv.getBoundingClientRect();
      const i = clamp(Math.floor(((e.clientX - r.left) / r.width) * 32), 0, 31);
      const v = clamp(Math.round((1 - (e.clientY - r.top) / r.height) * 16 - 0.5), 0, 15);
      if (effect.wave[i] !== v) { effect.wave[i] = v; draw(); changed({ inspector: false, grid: false }); }
    }
    cv.addEventListener('pointerdown', (e) => { checkpoint(); drawing = true; cv.setPointerCapture(e.pointerId); paint(e); });
    cv.addEventListener('pointermove', (e) => { if (drawing) paint(e); });
    cv.addEventListener('pointerup', () => { if (drawing) { drawing = false; preview(); } });
    requestAnimationFrame(draw);
    return s;
  }

  // ---------- Änderungen ----------
  function changed(o) {
    o = o || {};
    touched();
    if (o.grid !== false) {
      const tr = $('#grid tbody').rows[sel.step];
      if (tr) {
        for (let c = 0; c < 4; c++) {
          const td = tr.cells[c + 2];
          const cell = effect.steps[sel.step].ch[c];
          td.className = `cell ch${c + 1} ${cell.mode}` + (isMuted(c) ? ' muted-ch' : '') + (c === sel.ch ? ' sel' : '');
          td.innerHTML = cellSummary(cell, c);
        }
      }
    }
    if (o.inspector !== false) renderInspector();
    scheduleRender();
  }

  function scheduleRender() {
    rendered = null;
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => { getRendered(); drawOverview(); if (!playing) drawScopes(null); }, 40);
  }

  function getRendered() {
    if (!rendered) rendered = E.render(effect, { sampleRate: SR, mask: mask(), channels: true });
    return rendered;
  }

  // ---------- Noten über die Tastatur (für Melodien und Jingles) ----------
  // Nach Tastenposition (e.code), damit es mit deutscher und englischer Tastatur gleich liegt:
  // untere Buchstabenreihe = eine Oktave, Reihe darüber = die nächste, Zahlen = schwarze Tasten.
  const NOTE_KEYS = {
    KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11, Comma: 12,
    KeyQ: 12, Digit2: 13, KeyW: 14, Digit3: 15, KeyE: 16, KeyR: 17, Digit5: 18, KeyT: 19, Digit6: 20, KeyY: 21, Digit7: 22, KeyU: 23, KeyI: 24,
  };
  const OCT_MIN = 2, OCT_MAX = 7;
  function updateOctInfo() {
    const o = $('#octInfo');
    if (o) { o.textContent = t('octave')(prefs.octave); o.title = t('octaveTitle'); }
  }
  function setOctave(o) {
    prefs.octave = clamp(o, OCT_MIN, OCT_MAX);
    savePrefs();
    updateOctInfo();
    toast(t('octave')(prefs.octave));
  }
  /** Note in den gewählten Kanal: anschlagen, kurz anspielen, einen Schritt weiter (am Ende neuer Schritt). */
  function enterNote(semi) {
    const c = sel.ch, kind = E.KINDS[c];
    if (kind === 'noise') { toast(t('noNoteNoise')); return; }
    if (isMuted(c)) { toast(t('gbsMuted')); return; }
    checkpoint();
    const cell = effect.steps[sel.step].ch[c];
    cell.mode = 'play';
    cell.note = clamp((prefs.octave + 1) * 12 + semi, 24, 108);
    if (kind === 'pulse' && !cell.vol) cell.vol = 15;
    if (kind === 'wave' && !cell.level) cell.level = 1;
    changed();
    previewNote(sel.step, c);
    advance();
  }
  /** Pause: Kanal aus, einen Schritt weiter. */
  function enterRest() {
    checkpoint();
    effect.steps[sel.step].ch[sel.ch].mode = 'off';
    changed();
    advance();
  }
  function advance() {
    if (sel.step < effect.steps.length - 1) { select(sel.step + 1, sel.ch); return; }
    if (effect.steps.length >= E.MAX_STEPS) { toast(t('stepsLeft')); return; }
    const st = E.defaultStep();
    st.frames = effect.steps[sel.step].frames;
    effect.steps.push(st);
    sel.step++;
    structural();
  }
  /** Spielt nur diese eine Note kurz an (ohne die übrigen Kanäle), damit man beim Tippen hört, was man eingibt. */
  let noteSrc = null;
  function previewNote(step, c) {
    const st = JSON.parse(JSON.stringify(effect.steps[step]));
    for (let k = 0; k < 4; k++) if (k !== c) st.ch[k] = E.defaultCell(k);
    st.frames = clamp(st.frames, 10, 30);
    const r = E.render({ name: '', wave: effect.wave, steps: [st] }, { sampleRate: SR, mask: mask() });
    if (playing) stop();
    ensureAudio();
    if (noteSrc) { try { noteSrc.stop(); } catch (e) { /* schon aus */ } }
    const buf = actx.createBuffer(2, r.left.length, r.sampleRate);
    buf.copyToChannel(r.left, 0);
    buf.copyToChannel(r.right, 1);
    noteSrc = actx.createBufferSource();
    noteSrc.buffer = buf;
    noteSrc.connect(gain);
    noteSrc.start();
  }

  // ---------- Schritte bearbeiten ----------
  function addStep() {
    if (effect.steps.length >= E.MAX_STEPS) return;
    checkpoint();
    const st = E.defaultStep();
    st.frames = effect.steps[sel.step].frames;
    effect.steps.splice(sel.step + 1, 0, st);
    sel.step++;
    structural();
  }
  function dupStep() {
    if (effect.steps.length >= E.MAX_STEPS) return;
    checkpoint();
    effect.steps.splice(sel.step + 1, 0, JSON.parse(JSON.stringify(effect.steps[sel.step])));
    sel.step++;
    structural();
  }
  function delStep() {
    if (effect.steps.length <= 1) return;
    checkpoint();
    effect.steps.splice(sel.step, 1);
    sel.step = Math.min(sel.step, effect.steps.length - 1);
    structural();
  }
  function moveStep(d) {
    const j = sel.step + d;
    if (j < 0 || j >= effect.steps.length) return;
    checkpoint();
    const a = effect.steps;
    [a[sel.step], a[j]] = [a[j], a[sel.step]];
    sel.step = j;
    structural();
  }
  function structural() {
    touched();
    renderGrid();
    markSelection();
    renderInspector();
    scheduleRender();
  }

  function loadEffect(e) {
    stop();
    checkpoint();
    effect = E.normalizeEffect(e);
    project.effects[cur] = effect;
    sel.step = 0;
    sel.ch = firstUsedChannel();
    touched();
    refreshAll();
  }

  /** Alles neu zeichnen (nach Laden, Rückgängig, Effektwechsel). */
  function refreshAll() {
    sel.step = clamp(sel.step, 0, effect.steps.length - 1);
    $('#effectName').value = effect.name;
    updateTitle();
    renderList();
    renderGrid();
    markSelection();
    renderInspector();
    scheduleRender();
  }

  // ---------- Effekt-Liste ----------
  function fmtSecs(sec) { return sec.toFixed(2).replace('.', prefs.lang === 'de' ? ',' : '.') + ' s'; }
  function renderList() {
    const ol = $('#effectList');
    ol.innerHTML = '';
    project.effects.forEach((ef, i) => {
      const li = el('li', i === cur ? 'sel' : '',
        `<span class="idx">${String(i + 1).padStart(2, '0')}</span><span class="nm"></span><span class="len"></span>`);
      li.querySelector('.nm').textContent = ef.name || t('untitled');
      li.querySelector('.len').textContent = fmtSecs(E.duration(ef));
      li.addEventListener('mousedown', (e) => { e.preventDefault(); leaveField(); selectEffect(i); });
      li.addEventListener('dblclick', () => play());
      ol.appendChild(li);
    });
    const n = project.effects.length;
    $('#effectCount').textContent = String(n);
    $('#btnAddEffect').disabled = $('#btnDupEffect').disabled = n >= P.MAX_EFFECTS;
    $('#btnDelEffect').disabled = n <= 1;
    $('#btnEffUp').disabled = cur <= 0;
    $('#btnEffDown').disabled = cur >= n - 1;
    const li = ol.children[cur];
    if (li) li.scrollIntoView({ block: 'nearest' });
  }
  function updateListItem() {
    const li = $('#effectList').children[cur];
    if (!li) return;
    li.querySelector('.nm').textContent = effect.name || t('untitled');
    li.querySelector('.len').textContent = fmtSecs(E.duration(effect));
  }
  function selectEffect(i) {
    i = clamp(i, 0, project.effects.length - 1);
    if (i === cur) return;
    stop();
    cur = i;
    effect = project.effects[cur];
    sel.step = 0;
    sel.ch = firstUsedChannel();
    saveState();
    refreshAll();
  }
  function uniqueName(base) {
    const names = new Set(project.effects.map((e) => e.name));
    if (!names.has(base)) return base;
    let n = 2;
    while (names.has(`${base} ${n}`)) n++;
    return `${base} ${n}`;
  }
  function insertEffect(ef) {
    if (project.effects.length >= P.MAX_EFFECTS) { toast(t('maxEffects')); return; }
    stop();
    checkpoint();
    project.effects.splice(cur + 1, 0, ef);
    cur++;
    effect = ef;
    sel.step = 0;
    sel.ch = firstUsedChannel();
    touched();
    refreshAll();
  }
  function addEffect() {
    const ef = E.defaultEffect();
    ef.name = uniqueName(t('newName'));
    ef.steps[0].ch[1].mode = 'play';
    insertEffect(ef);
  }
  function dupEffect() {
    const ef = JSON.parse(JSON.stringify(effect));
    ef.name = uniqueName(effect.name);
    insertEffect(ef);
  }
  async function delEffect() {
    if (project.effects.length <= 1) return;
    if (!(await ask(t('delEffectConfirm')(effect.name || t('untitled'))))) return;
    stop();
    checkpoint();
    project.effects.splice(cur, 1);
    cur = Math.min(cur, project.effects.length - 1);
    effect = project.effects[cur];
    sel.step = 0;
    sel.ch = firstUsedChannel();
    touched();
    refreshAll();
  }
  function moveEffect(d) {
    const j = cur + d;
    if (j < 0 || j >= project.effects.length) return;
    checkpoint();
    const a = project.effects;
    [a[cur], a[j]] = [a[j], a[cur]];
    cur = j;
    touched();
    renderList();
  }

  // ---------- Generator ----------
  function fillGenerator() {
    const box = $('#genButtons');
    box.innerHTML = '';
    const K = t('genKinds'), GR = t('genGroups'), GS = t('genGroupsShort');
    if (!G.GROUPS.some((g) => g.id === prefs.genGroup)) prefs.genGroup = G.GROUPS[0].id;
    const tabs = el('div', 'seg gen-tabs');
    for (const group of G.GROUPS) {
      const tb = el('button', group.id === prefs.genGroup ? 'on' : '');
      tb.type = 'button';
      tb.textContent = GS[group.id];
      tb.title = GR[group.id];
      tb.addEventListener('click', () => { prefs.genGroup = group.id; savePrefs(); fillGenerator(); });
      tabs.appendChild(tb);
    }
    box.appendChild(tabs);
    for (const group of G.GROUPS.filter((g) => g.id === prefs.genGroup)) {
      for (const kind of group.kinds) {
        const b = el('button', 'btn small');
        b.textContent = K[kind];
        b.title = t('genTitle');
        b.addEventListener('click', () => {
          const ef = G.generate(kind, { gbs: prefs.gbs, name: uniqueName(K[kind]) });
          loadEffect(ef);
          play();
        });
        box.appendChild(b);
      }
    }
  }
  function mutateEffect() {
    const m = G.mutate(effect);
    m.name = effect.name;
    loadEffect(m);
    play();
  }

  // ---------- Projektdateien ----------
  const hasNative = () => !!(window.native && window.native.saveFile);
  const inPreview = () => !!(window.claude && typeof window.claude.use === 'function');
  const baseName = (p) => String(p).split(/[\\/]/).pop();

  async function confirmDiscard() { return !dirty || ask(t('discardConfirm')); }

  async function newProject() {
    if (!(await confirmDiscard())) return;
    stop();
    const ef = E.defaultEffect();
    ef.name = t('newName');
    ef.steps[0].ch[1].mode = 'play';
    project = P.create(ef);
    cur = 0;
    effect = project.effects[0];
    fileName = filePath = null;
    dirty = false;
    sel.step = 0; sel.ch = 1;
    clearHistory();
    saveState();
    refreshAll();
  }

  function openData(text, name, path) {
    let pr;
    try { pr = P.parse(text); } catch (e) { toast(t('openError')[e.message] || t('openError').read); return false; }
    stop();
    project = pr;
    cur = 0;
    effect = project.effects[0];
    fileName = name;
    filePath = path || null;
    dirty = false;
    sel.step = 0;
    sel.ch = firstUsedChannel();
    clearHistory();
    saveState();
    refreshAll();
    toast(t('projectOpened')(name));
    return true;
  }

  async function openProject() {
    if (!(await confirmDiscard())) return;
    if (window.native && window.native.openFile) {
      const r = await window.native.openFile({ filters: [{ name: 'FX Bro', extensions: ['fxbro'] }] });
      if (r) openData(new TextDecoder().decode(r.data), r.name, r.path);
      return;
    }
    const fi = $('#fileInput');
    fi.value = '';
    fi.click();
  }

  async function saveProject(saveAs) {
    const data = new TextEncoder().encode(P.serialize(project));
    const def = fileName || `${t('untitled')}.fxbro`;
    if (hasNative()) {
      try {
        const p = await window.native.saveFile({
          path: saveAs ? null : filePath, defaultPath: def,
          filters: [{ name: 'FX Bro', extensions: ['fxbro'] }], data,
        });
        if (!p) return false;
        filePath = p;
        fileName = baseName(p);
      } catch (e) { toast(t('saveError')); return false; }
    } else if (inPreview()) {
      toast(t('projectPreview'));
      return false;
    } else {
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = def;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      fileName = def;
    }
    dirty = false;
    saveState();
    updateTitle();
    toast(t('projectSaved')(fileName));
    return true;
  }
  function firstUsedChannel() {
    for (let c = 0; c < 4; c++) if (effect.steps[0].ch[c].mode !== 'hold' && !isMuted(c)) return c;
    return 1;
  }

  function updateTitle() { document.title = `${dirty ? '• ' : ''}${fileName || t('untitled')} – FX Bro`; }

  // ---------- Wiedergabe ----------
  let actx = null, gain = null, src = null, startedAt = 0, playing = false, rafId = 0;

  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
      gain = actx.createGain();
      gain.connect(actx.destination);
    }
    applyVolume();
    if (actx.state === 'suspended') actx.resume();
  }
  function applyVolume() { if (gain) gain.gain.value = Math.pow(prefs.vol / 100, 1.5) * 1.6; }

  function play() {
    stop();
    const r = getRendered();
    ensureAudio();
    const buf = actx.createBuffer(2, r.left.length, r.sampleRate);
    buf.copyToChannel(r.left, 0);
    buf.copyToChannel(r.right, 1);
    const s = actx.createBufferSource();
    s.buffer = buf;
    s.loop = prefs.loop;
    s.connect(gain);
    s.onended = () => { if (src === s) { src = null; playing = false; updatePlayButton(); highlightNow(-1); drawOverview(); drawScopes(null); } };
    s.start();
    src = s;
    startedAt = actx.currentTime;
    playing = true;
    updatePlayButton();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }
  function stop() {
    if (src) { const s = src; src = null; try { s.stop(); } catch (e) { /* schon aus */ } }
    playing = false;
    updatePlayButton();
    highlightNow(-1);
  }
  function togglePlay() { if (playing) { stop(); drawOverview(); drawScopes(null); } else play(); }
  function preview() { play(); }

  function updatePlayButton() {
    const b = $('#btnPlay');
    b.classList.toggle('playing', playing);
    b.querySelector('span').textContent = t(playing ? 'stop' : 'play');
  }

  function playPos() {
    if (!playing || !rendered) return -1;
    const n = rendered.left.length;
    let p = Math.floor((actx.currentTime - startedAt) * rendered.sampleRate);
    if (prefs.loop) p %= n;
    return Math.min(p, n - 1);
  }

  let lastNow = -1;
  function highlightNow(i) {
    if (i === lastNow) return;
    const rows = $('#grid tbody').rows;
    if (rows[lastNow]) rows[lastNow].classList.remove('now');
    if (rows[i]) rows[i].classList.add('now');
    lastNow = i;
  }

  function tick() {
    if (!playing) return;
    const p = playPos();
    if (p >= 0 && rendered) {
      const ss = rendered.stepStarts;
      let i = 0;
      while (i + 1 < ss.length && ss[i + 1] <= p) i++;
      highlightNow(i);
      drawOverview(p);
      drawScopes(p);
    }
    rafId = requestAnimationFrame(tick);
  }

  // ---------- Grafik ----------
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function fitCanvas(cv) {
    const r = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { g: cv.getContext('2d'), W: w, H: h, dpr };
  }

  let overviewCache = null;
  function drawOverview(pos) {
    const cv = $('#overview');
    const { g, W, H, dpr } = fitCanvas(cv);
    const r = getRendered();
    const n = r.left.length;
    g.clearRect(0, 0, W, H);

    // gewählter Schritt
    const s0 = r.stepStarts[sel.step], s1 = sel.step + 1 < r.stepStarts.length ? r.stepStarts[sel.step + 1] : n;
    g.fillStyle = cssVar('--accent-soft');
    g.fillRect((s0 / n) * W, 0, ((s1 - s0) / n) * W, H);

    // Schrittgrenzen
    g.fillStyle = cssVar('--line-2');
    for (let i = 1; i < r.stepStarts.length; i++) g.fillRect(Math.round((r.stepStarts[i] / n) * W), 0, dpr, H);

    // Lautstärke pro Kanal in den Kanalfarben, von der Mitte aus gestapelt (rohe Rechteckwellen wären nur ein Balken)
    const key = r;
    if (!overviewCache || overviewCache.key !== key || overviewCache.W !== W) {
      // Lautstärke = halbe Spanne (max − min) in kurzen Abschnitten; Stille liegt beim Game Boy nicht bei 0 (DAC)
      const CH = 512, nc = Math.ceil(n / CH);
      const amps = [0, 1, 2, 3].map(() => new Float32Array(W));
      for (let c = 0; c < 4; c++) {
        const d = r.chans[c], chunk = new Float32Array(nc);
        for (let k = 0; k < nc; k++) {
          let mn = Infinity, mx = -Infinity;
          for (let i = k * CH, e = Math.min(n, i + CH); i < e; i++) { const v = d[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
          chunk[k] = mx > mn ? (mx - mn) / 2 : 0;
        }
        for (let x = 0; x < W; x++) {
          const f = (((x + 0.5) / W) * n) / CH - 0.5;
          const k0 = Math.max(0, Math.min(nc - 1, Math.floor(f))), k1 = Math.min(nc - 1, k0 + 1), t = Math.max(0, Math.min(1, f - k0));
          amps[c][x] = chunk[k0] * (1 - t) + chunk[k1] * t;
        }
      }
      let peak = 1e-6;
      for (let x = 0; x < W; x++) { const sum = amps[0][x] + amps[1][x] + amps[2][x] + amps[3][x]; if (sum > peak) peak = sum; }
      overviewCache = { key, W, amps, peak };
    }
    const { amps, peak } = overviewCache;
    const half = H / 2 - 4 * dpr;
    const scale = half / Math.max(peak, 0.5);
    const colors = ['--c1', '--c2', '--c3', '--c4'].map(cssVar);
    const base = new Float32Array(W);
    for (let c = 0; c < 4; c++) {
      const A = amps[c];
      let any = false;
      for (let x = 0; x < W; x++) if (A[x] > 0.001) { any = true; break; }
      if (!any) continue;
      g.fillStyle = colors[c];
      g.globalAlpha = 0.9;
      for (let side = -1; side <= 1; side += 2) {
        g.beginPath();
        g.moveTo(0, H / 2 + side * base[0] * scale);
        for (let x = 0; x < W; x++) g.lineTo(x + 0.5, H / 2 + side * (base[x] + A[x]) * scale);
        for (let x = W - 1; x >= 0; x--) g.lineTo(x + 0.5, H / 2 + side * base[x] * scale);
        g.closePath();
        g.fill();
      }
      for (let x = 0; x < W; x++) base[x] += A[x];
    }
    g.globalAlpha = 1;
    // Schrittgrenzen als feine Lücke in der Fläche
    g.fillStyle = cssVar('--stage');
    for (let i = 1; i < r.stepStarts.length; i++) g.fillRect(Math.round((r.stepStarts[i] / n) * W), 0, dpr, H);

    // Abspielposition
    if (pos != null && pos >= 0) {
      g.fillStyle = cssVar('--text');
      g.fillRect(Math.round((pos / n) * W), 0, 2 * dpr, H);
    }
  }

  function drawScopes(pos) {
    const r = getRendered();
    const n = r.left.length;
    const WIN = 1024;
    const center = pos != null && pos >= 0 ? pos : Math.min(n - 1, r.stepStarts[sel.step] + WIN);
    const scopes = document.querySelectorAll('.chan-scopes .scope');
    scopes.forEach((sc, c) => {
      const cv = sc.querySelector('canvas');
      const { g, W, H, dpr } = fitCanvas(cv);
      g.clearRect(0, 0, W, H);
      g.fillStyle = cssVar('--line');
      g.fillRect(0, Math.round(H / 2), W, dpr);
      const data = r.chans[c];
      const a = Math.max(0, center - WIN / 2);
      g.strokeStyle = getComputedStyle(sc).getPropertyValue('--ch').trim();
      g.lineWidth = 1.5 * dpr;
      g.beginPath();
      for (let x = 0; x < W; x++) {
        const i = a + Math.floor((x / W) * WIN);
        const v = i < n ? data[i] : 0;
        const y = H / 2 - v * (H / 2 - 6 * dpr);
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    });
  }

  $('#overview').addEventListener('mousedown', (e) => {
    const r = getRendered();
    const b = e.currentTarget.getBoundingClientRect();
    const p = ((e.clientX - b.left) / b.width) * r.left.length;
    let i = 0;
    while (i + 1 < r.stepStarts.length && r.stepStarts[i + 1] <= p) i++;
    select(i, sel.ch);
  });

  // ---------- Export ----------
  const safeName = (n) => (n || 'effekt').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim() || 'effekt';
  /** Für GB Studio: Umlaute umschreiben und nur einfache Zeichen behalten (GB Studio macht daraus Code-Namen). */
  function asciiName(n) {
    const map = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' };
    const out = n.replace(/[äöüÄÖÜß]/g, (c) => map[c]).normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();
    return out || 'effekt';
  }
  /** Datei für einen Effekt: { name, data, info } */
  function exportFile(ef, kind) {
    if (kind === 'vgm') {
      const r = E.encodeVgm(ef, { mask: mask() });
      return { name: asciiName(safeName(ef.name)) + '.vgm', data: r.data, info: r };
    }
    return { name: safeName(ef.name) + '.wav', data: E.encodeWav(E.render(ef, { sampleRate: SR, mask: mask() }), true) };
  }
  function downloadBlob(name, data) {
    const type = /\.wav$/i.test(name) ? 'audio/wav' : 'application/octet-stream';
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function vgmNote(info) {
    const names = info.channels.map((c) => t('s' + (c + 1))).join(', ') || '–';
    return t('vgmChannels')(names) + (info.panIgnored ? ' · ' + t('vgmPan') : '');
  }

  async function exportOne(kind) {
    if (!hasNative() && inPreview()) { toast(t('previewNoSave')); return; }
    const f = exportFile(effect, kind);
    if (hasNative()) {
      const filters = kind === 'vgm' ? [{ name: 'VGM (GB Studio)', extensions: ['vgm'] }] : [{ name: 'WAV', extensions: ['wav'] }];
      const p = await window.native.saveFile({ defaultPath: f.name, filters, data: f.data });
      if (!p) return;
      toast(t('saved')(baseName(p)) + (f.info ? ' · ' + vgmNote(f.info) : ''));
      return;
    }
    downloadBlob(f.name, f.data);
    toast(t(kind === 'vgm' ? 'vgmDone' : 'wavDone') + (f.info ? ' · ' + vgmNote(f.info) : ''));
  }

  async function exportAll(kind) {
    if (!hasNative() && inPreview()) { toast(t('previewNoSave')); return; }
    const files = [];
    const seen = new Set();
    project.effects.forEach((ef, i) => {
      const f = exportFile(ef, kind);
      let name = f.name;
      // doppelte Namen durchnummerieren, damit keine Datei eine andere überschreibt
      for (let n = 2; seen.has(name.toLowerCase()); n++) name = f.name.replace(/(\.\w+)$/, ` ${n}$1`);
      seen.add(name.toLowerCase());
      files.push({ name, data: f.data });
    });
    if (window.native && window.native.saveToFolder) {
      const r = await window.native.saveToFolder({ files });
      if (r) toast(t('allDone')(r.count, r.folder));
      return;
    }
    for (const f of files) downloadBlob(f.name, f.data);
    toast(t('allDone')(files.length, 'Downloads'));
  }

  // Export-Menü
  const exportMenu = $('#exportMenu');
  function toggleExportMenu(open) {
    const show = open == null ? exportMenu.hidden : open;
    exportMenu.hidden = !show;
    $('#btnExport').setAttribute('aria-expanded', String(show));
    if (show) exportMenu.querySelector('button').focus();
  }
  $('#btnExport').addEventListener('click', (e) => { e.stopPropagation(); toggleExportMenu(); });
  exportMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-export]');
    if (!b) return;
    toggleExportMenu(false);
    const k = b.dataset.export;
    if (k.endsWith('-all')) exportAll(k.slice(0, 3)); else exportOne(k);
  });
  document.addEventListener('mousedown', (e) => { if (!exportMenu.hidden && !e.target.closest('.menu-wrap')) toggleExportMenu(false); });
  exportMenu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { toggleExportMenu(false); $('#btnExport').focus(); e.stopPropagation(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...exportMenu.querySelectorAll('button')];
      const i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      e.preventDefault(); e.stopPropagation();
    }
  });

  let toastTimer = 0;
  function toast(msg) {
    const tEl = $('#toast');
    tEl.textContent = msg;
    tEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => tEl.classList.remove('show'), 2200);
  }

  // ---------- Bedienelemente ----------
  function applyTheme() {
    document.documentElement.dataset.theme = prefs.theme;
    overviewCache = null;
    drawOverview(); drawScopes(null);
    if (E.KINDS[sel.ch] === 'wave') renderInspector();
  }

  $('#btnPlay').addEventListener('click', togglePlay);
  function toggleLoop() {
    prefs.loop = !prefs.loop; savePrefs();
    $('#btnLoop').setAttribute('aria-pressed', String(prefs.loop));
    if (src) src.loop = prefs.loop;
  }
  $('#btnLoop').addEventListener('click', toggleLoop);
  $('#masterVol').addEventListener('input', (e) => { prefs.vol = +e.target.value; applyVolume(); savePrefs(); });
  // Eigener Bestätigungsdialog (statt confirm(), das nicht überall erlaubt ist)
  function ask(msg) {
    return new Promise((resolve) => {
      const dlg = $('#confirm');
      $('#confirmText').textContent = msg;
      $('#confirmOk').textContent = t('ok');
      $('#confirmCancel').textContent = t('cancel');
      dlg.hidden = false;
      $('#confirmOk').focus();
      const done = (v) => {
        dlg.hidden = true;
        $('#confirmOk').onclick = $('#confirmCancel').onclick = dlg.onkeydown = dlg.onmousedown = null;
        resolve(v);
      };
      $('#confirmOk').onclick = () => done(true);
      $('#confirmCancel').onclick = () => done(false);
      dlg.onmousedown = (e) => { if (e.target === dlg) done(false); };
      dlg.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') done(false); };
    });
  }

  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#btnAddEffect').addEventListener('click', addEffect);
  $('#btnDupEffect').addEventListener('click', dupEffect);
  $('#btnDelEffect').addEventListener('click', delEffect);
  $('#btnEffUp').addEventListener('click', () => moveEffect(-1));
  $('#btnEffDown').addEventListener('click', () => moveEffect(1));
  $('#btnMutate').addEventListener('click', mutateEffect);
  $('#fileInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    f.text().then((txt) => openData(txt, f.name, null)).catch(() => toast(t('openError').read));
  });
  if (window.native) {
    if (window.native.onOpenPath) {
      window.native.onOpenPath(async (p, data) => {
        if (!(await confirmDiscard())) return;
        openData(new TextDecoder().decode(data), baseName(p), p);
      });
    }
    if (window.native.onSaveAndClose) {
      window.native.onSaveAndClose(async () => { if (await saveProject(false)) window.close(); });
    }
    // Ungespeicherte Änderungen: das Programm fragt beim Schließen nach
    window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  }
  $('#exampleSelect').addEventListener('change', async (e) => {
    const ex = EX.find((x) => x.id === e.target.value);
    e.target.value = '';
    e.target.blur();
    if (!ex || !(await ask(t('exampleConfirm')))) return;
    const eff = ex.make();
    if (prefs.lang === 'en') eff.name = ex.en;
    loadEffect(eff);
    preview();
  });
  $('#effectName').addEventListener('input', (e) => { checkpoint(`name:${cur}`); effect.name = e.target.value; touched(); });
  function setGbs(on) {
    prefs.gbs = on; savePrefs();
    fillExamples();
    renderGrid(); markSelection(); renderInspector(); scheduleRender();
    toast(t(on ? 'gbsOn' : 'gbsOff'));
  }
  function setLang(lang) {
    if (prefs.lang === lang) return;
    prefs.lang = lang; savePrefs();
    applyI18n(); refreshAll();
  }
  function toggleTheme() { prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark'; savePrefs(); applyTheme(); }
  $('#btnAddStep').addEventListener('click', addStep);
  $('#btnDupStep').addEventListener('click', dupStep);
  $('#btnDelStep').addEventListener('click', delStep);
  $('#btnUp').addEventListener('click', () => moveStep(-1));
  $('#btnDown').addEventListener('click', () => moveStep(1));

  document.addEventListener('keydown', (e) => {
    if (!$('#confirm').hidden) return;
    if (!$('#about').hidden) { if (e.key === 'Escape') closeAbout(); return; }
    if (document.querySelector('.modal.dlg')) return; // Hilfe-Fenster kümmern sich selbst um Esc
    if (document.querySelector('.mb-menu.open')) { if (e.key === 'Escape') { closeMenus(); e.preventDefault(); return; } }
    if (e.key === 'F1') { e.preventDefault(); closeMenus(); showShortcuts(); return; }
    const tag = e.target.tagName;
    const typing = tag === 'INPUT' && (e.target.type === 'text' || e.target.type === 'number');
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && !e.altKey) {
      const k = e.key.toLowerCase();
      let h = true;
      if (k === 's') saveProject(e.shiftKey);
      else if (k === 'o') openProject();
      else if (k === 'n') newProject();
      else if (!typing && k === 'z' && !e.shiftKey) undo();
      else if (!typing && (k === 'y' || (k === 'z' && e.shiftKey))) redo();
      else h = false;
      if (h) { e.preventDefault(); return; }
    }
    if (typing) { if (e.key === 'Escape' || e.key === 'Enter') e.target.blur(); return; }
    let handled = true;
    if (e.key === ' ') togglePlay();
    else if (tag === 'INPUT' || tag === 'SELECT') handled = false; // Schieberegler behalten ihre Pfeiltasten
    else if (e.key === 'ArrowUp') select(sel.step - 1, sel.ch);
    else if (e.key === 'ArrowDown') select(sel.step + 1, sel.ch);
    else if (e.key === 'ArrowLeft') select(sel.step, sel.ch - 1);
    else if (e.key === 'ArrowRight') select(sel.step, sel.ch + 1);
    else if (e.key === 'Delete' && ctrl) delStep();
    else if (e.key === 'PageUp') selectEffect(cur - 1);
    else if (e.key === 'PageDown') selectEffect(cur + 1);
    else if (e.key === 'Delete' || e.key === 'Backspace') { checkpoint(); effect.steps[sel.step].ch[sel.ch].mode = 'hold'; changed(); }
    else if (e.key === 'Insert') addStep();
    else if (ctrl && (e.key === 'd' || e.key === 'D')) dupStep();
    else if (e.key === 'Enter') { checkpoint(); const c = effect.steps[sel.step].ch[sel.ch]; c.mode = c.mode === 'play' ? 'hold' : 'play'; changed(); preview(); }
    else if (!ctrl && !e.altKey && e.code in NOTE_KEYS) { if (!e.repeat) enterNote(NOTE_KEYS[e.code]); }
    else if (!ctrl && !e.altKey && e.code === 'Digit1') { if (!e.repeat) enterRest(); }
    else if (!ctrl && !e.altKey && (e.key === '+' || e.code === 'NumpadAdd')) setOctave(prefs.octave + 1);
    else if (!ctrl && !e.altKey && (e.key === '-' || e.code === 'NumpadSubtract')) setOctave(prefs.octave - 1);
    else handled = false;
    if (handled) { e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); }
  });
  window.addEventListener('resize', () => { overviewCache = null; drawOverview(); drawScopes(null); });

  // ---------- Info-Dialog ----------
  const native = window.native || null;
  let appVersion = null;
  async function openAbout() {
    if (native && native.updateInfo && !appVersion) {
      try { appVersion = (await native.updateInfo()).version; } catch (e) { /* egal */ }
    }
    $('#aboutName').textContent = appVersion ? `FX Bro ${appVersion}` : `FX Bro · ${t('browserVersion')}`;
    $('#aboutYear').textContent = String(new Date().getFullYear());
    const upd = $('#aboutUpdHint');
    upd.hidden = !(native && native.checkForUpdates);
    upd.textContent = t(prefs.autoUpdate ? 'aboutUpdAuto' : 'aboutUpdManual');
    $('#about').hidden = false;
    $('#aboutClose').focus();
  }
  function closeAbout() { $('#about').hidden = true; }
  $('#brandBtn').addEventListener('click', openAbout);
  $('#aboutClose').addEventListener('click', closeAbout);
  $('#about').addEventListener('mousedown', (e) => { if (e.target.id === 'about') closeAbout(); });
  function setAutoUpdate(on) {
    prefs.autoUpdate = on; savePrefs();
    toast(t(on ? 'autoUpdateOn' : 'autoUpdateOff'));
  }

  // ---------- Menüleiste (wie bei Pixel Bro) ----------
  const COMMANDS = {
    new: newProject, open: openProject, save: () => saveProject(false), 'save-as': () => saveProject(true),
    'exp-wav': () => exportOne('wav'), 'exp-vgm': () => exportOne('vgm'),
    'exp-wav-all': () => exportAll('wav'), 'exp-vgm-all': () => exportAll('vgm'),
    undo, redo,
    'eff-add': addEffect, 'eff-dup': dupEffect, 'eff-del': delEffect,
    'step-add': addStep, 'step-dup': dupStep, 'step-del': delStep,
    play: togglePlay, loop: toggleLoop, mutate: mutateEffect, gbs: () => setGbs(!prefs.gbs),
    theme: toggleTheme, 'lang-de': () => setLang('de'), 'lang-en': () => setLang('en'),
    'update-check': () => checkForUpdates(true), 'auto-update': () => setAutoUpdate(!prefs.autoUpdate),
    guide: () => showGuide(), shortcuts: showShortcuts, 'whats-new': () => whatsNewDialog(H.WHATS_NEW.slice(0, 3), false),
    about: openAbout,
  };
  function closeMenus() { document.querySelectorAll('.mb-menu.open').forEach((m) => m.classList.remove('open')); }
  /** Haken und ausgegraute Einträge passend zum aktuellen Stand. */
  function updateMenuState() {
    const check = { loop: prefs.loop, gbs: prefs.gbs, 'lang-de': prefs.lang === 'de', 'lang-en': prefs.lang === 'en', 'auto-update': !!prefs.autoUpdate };
    const off = {
      undo: $('#btnUndo').disabled, redo: $('#btnRedo').disabled,
      'eff-add': $('#btnAddEffect').disabled, 'eff-dup': $('#btnDupEffect').disabled, 'eff-del': $('#btnDelEffect').disabled,
      'step-add': $('#btnAddStep').disabled, 'step-dup': $('#btnDupStep').disabled, 'step-del': $('#btnDelStep').disabled,
    };
    document.querySelectorAll('.mb-list [data-cmd]').forEach((b) => {
      b.classList.toggle('checked', !!check[b.dataset.cmd]);
      b.disabled = !!off[b.dataset.cmd];
    });
  }
  document.querySelectorAll('.mb-menu').forEach((m) => {
    const btn = m.querySelector('.mb-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !m.classList.contains('open');
      closeMenus(); toggleExportMenu(false);
      if (open) { updateMenuState(); m.classList.add('open'); }
    });
    btn.addEventListener('mouseenter', () => {
      if (document.querySelector('.mb-menu.open') && !m.classList.contains('open')) { closeMenus(); updateMenuState(); m.classList.add('open'); }
    });
    m.querySelector('.mb-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cmd]');
      if (!b || b.disabled) return;
      closeMenus();
      b.blur();
      COMMANDS[b.dataset.cmd]();
    });
  });
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('.mb-menu')) closeMenus(); });
  window.addEventListener('blur', closeMenus);
  if (!(native && native.checkForUpdates)) document.querySelectorAll('.desktop-only').forEach((el) => { el.hidden = true; });

  // ---------- Hilfe: Anleitung, Tastenkürzel, Was ist neu? (wie bei Pixel Bro; Texte in help.js) ----------
  const H = window.FXHelp;
  const isEn = () => prefs.lang === 'en';
  const verNum = (v) => String(v || '0').split('.').reduce((a, n) => a * 1000 + (parseInt(n, 10) || 0), 0);
  /** Einfaches Fenster mit Titel, Inhalt und OK-Knopf. Esc, OK oder Klick daneben schließt es. */
  function openModal({ title, body, size, okLabel }) {
    document.querySelectorAll('.modal.dlg').forEach((m) => m.remove());
    const wrap = document.createElement('div');
    wrap.className = 'modal dlg';
    wrap.innerHTML = `<div class="modal-box dlg-box ${size || ''}" role="dialog" aria-modal="true">
      <h2 class="dlg-title"></h2><div class="dlg-body"></div>
      <div class="modal-buttons"><button class="btn primary dlg-ok"></button></div></div>`;
    wrap.querySelector('.dlg-title').textContent = title;
    wrap.querySelector('.dlg-body').appendChild(body);
    wrap.querySelector('.dlg-ok').textContent = okLabel || 'OK';
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('.dlg-ok').addEventListener('click', close);
    document.body.appendChild(wrap);
    wrap.querySelector('.dlg-ok').focus();
    return wrap;
  }
  function html(str) { const d = document.createElement('div'); d.innerHTML = str; return d.firstElementChild; }

  function showGuide(startId) {
    const en = isEn();
    const body = html(`<div class="gd"><nav class="gd-nav"></nav><div class="gd-page"></div></div>`);
    const nav = body.querySelector('.gd-nav'), page = body.querySelector('.gd-page');
    const show = (ch) => {
      nav.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.id === ch.id));
      page.innerHTML = `<h3>${ch.star ? '<span class="gd-star">★</span>' : ''}${en ? ch.en : ch.de}</h3>${en ? ch.enBody : ch.deBody}`;
      page.scrollTop = 0;
    };
    H.GUIDE.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = ch.id;
      b.innerHTML = `${ch.star ? '<span class="gd-star">★</span>' : ''}${en ? ch.en : ch.de}`;
      b.addEventListener('click', () => show(ch));
      nav.appendChild(b);
    });
    show(H.GUIDE.find((c) => c.id === startId) || H.GUIDE[0]);
    openModal({ title: en ? 'FX Bro – Guide' : 'FX Bro – Anleitung', body, size: 'xl' });
  }

  function showShortcuts() {
    const en = isEn();
    const rows = H.SHORTCUTS.map((r) => `<tr><td><kbd>${en ? r[1] : r[0]}</kbd></td><td>${en ? r[3] : r[2]}</td></tr>`).join('');
    const body = html(`<div class="sc"><table class="sc-table">${rows}</table>
      <p class="sc-foot">${en ? 'More help: Help → Guide' : 'Mehr Hilfe: Hilfe → Anleitung'}</p></div>`);
    openModal({ title: en ? 'Keyboard shortcuts' : 'Tastenkürzel', body, size: 'md' });
  }

  const WN_MAX = 6;
  function whatsNewDialog(entries, afterUpdate) {
    if (!entries.length) return;
    const en = isEn();
    // Kleines Update ohne eigenen Eintrag: oben ein Standard-Eintrag, damit nie eine ältere Nummer ganz oben steht
    if (verNum(APP_VERSION) > verNum(H.WHATS_NEW[0].v)) {
      entries = [{ v: APP_VERSION, de: 'Feinschliff & Fehlerbehebungen', en: 'Polish & bug fixes',
        itemsDe: ['Kleine Verbesserungen und Fehlerbehebungen – Details im Changelog auf der FX-Bro-Seite'],
        itemsEn: ['Small improvements and bug fixes – details in the changelog on the FX Bro page'] }, ...entries];
    }
    const more = Math.max(0, entries.length - WN_MAX);
    entries = entries.slice(0, WN_MAX);
    const body = html(`<div class="wn">
      ${afterUpdate ? `<p class="wn-lead">${en ? `FX Bro has been updated to <b>${APP_VERSION}</b>. Here's what's new:` : `FX Bro wurde auf <b>${APP_VERSION}</b> aktualisiert. Das ist neu:`}</p>` : ''}
      <div class="wn-list">${entries.map((e) => `<section class="wn-entry"><h4><span class="wn-v">${e.v}</span>${en ? e.en : e.de}</h4>
        <ul>${(en ? e.itemsEn : e.itemsDe).map((i) => `<li>${i}</li>`).join('')}</ul></section>`).join('')}
        ${more ? `<p class="wn-more">${en ? `… and ${more} more update(s) – see the FX Bro page` : `… und ${more} weitere Update(s) – siehe FX-Bro-Seite`}</p>` : ''}</div>
      <p class="wn-foot"><a href="https://bro-kartell.com/fx-bro.html" target="_blank" rel="noopener">${en ? 'All changes on the FX Bro page' : 'Alle Änderungen auf der FX-Bro-Seite'}</a>
        · ${en ? "Open again any time: Help → What's new?" : 'Jederzeit wieder: Hilfe → Was ist neu?'}</p>
    </div>`);
    openModal({ title: en ? "What's new in FX Bro" : 'Was ist neu in FX Bro', body, size: 'md', okLabel: en ? 'Got it' : 'Alles klar' });
  }
  /** Beim Start: nach einem Update einmal die Neuerungen zeigen (Neuinstallation: nichts). */
  function checkWhatsNew() {
    const seen = prefs.seenVersion;
    if (verNum(seen) >= verNum(APP_VERSION)) return;
    let entries;
    if (!seen) entries = hadStoredState ? H.WHATS_NEW.slice(0, 1) : []; // Update von einer Version ohne diese Funktion
    else entries = H.WHATS_NEW.filter((e) => verNum(e.v) > verNum(seen) && verNum(e.v) <= verNum(APP_VERSION));
    prefs.seenVersion = APP_VERSION;
    savePrefs();
    if (!entries.length) return;
    const show = (tries = 0) => {
      const busy = !$('#confirm').hidden || !$('#about').hidden || document.querySelector('.modal.dlg');
      if (busy && tries < 20) return setTimeout(() => show(tries + 1), 1000);
      whatsNewDialog(entries, true);
    };
    setTimeout(show, 900);
  }

  // ---------- Updates ----------
  const banner = $('#updateBanner');
  let bannerDismissed = false;
  let updVersion = null;

  function checkForUpdates(manual) {
    if (!native || !native.checkForUpdates) return;
    if (manual) bannerDismissed = false;
    native.checkForUpdates(manual);
  }
  function showBanner({ title, text, progress = null, actions = [] }) {
    if (bannerDismissed) return;
    $('#ubTitle').textContent = title;
    $('#ubText').textContent = text;
    $('#ubProgress').hidden = progress === null;
    if (progress !== null) $('#ubBar').style.width = clamp(progress, 0, 100) + '%';
    const box = $('#ubActions');
    box.innerHTML = '';
    for (const a of actions) {
      const b = el('button', 'btn small' + (a.primary ? ' primary' : ''));
      b.textContent = a.label;
      b.addEventListener('click', a.onClick);
      box.appendChild(b);
    }
    banner.hidden = false;
  }
  function hideBanner(dismiss) {
    banner.hidden = true;
    if (dismiss) bannerDismissed = true;
  }
  function onUpdateStatus(st) {
    switch (st.state) {
      case 'checking':
        if (st.manual) toast(t('searching'));
        break;
      case 'none':
        hideBanner();
        if (st.manual) toast(t('upToDate')(st.version));
        break;
      case 'error':
        if (st.manual) toast(t('updateFailed')(st.message));
        break;
      case 'downloading':
        if (st.version) updVersion = st.version;
        showBanner({ title: t('updLoading')(updVersion), text: t('updLoadingText'), progress: st.percent || 0 });
        break;
      case 'ready':
        bannerDismissed = false;
        showBanner({
          title: t('updReady')(st.version), text: t('updReadyText'),
          actions: [
            { label: t('updRestart'), primary: true, onClick: installUpdateNow },
            { label: t('updLater'), onClick: () => hideBanner(true) },
          ],
        });
        break;
      case 'available-manual':
        showBanner({
          title: t('updAvailable')(st.version),
          text: st.kind === 'portable' ? t('updPortable') : t('updZip'),
          actions: [
            { label: t('updDownload'), primary: true, onClick: () => { native.openDownloadPage(); hideBanner(true); } },
            { label: t('updLater'), onClick: () => hideBanner(true) },
          ],
        });
        break;
    }
  }
  async function installUpdateNow() {
    stop();
    saveState(); // Projekt bleibt im Programm erhalten und ist nach dem Neustart wieder da
    showBanner({ title: t('updInstalling'), text: t('updInstallingText') });
    await new Promise((r) => setTimeout(r, 3000)); // Hinweis lesbar lassen, bevor das Fenster zugeht
    const ok = await native.installUpdate();
    if (!ok) { hideBanner(); toast(t('updInstallFailed')); }
  }
  if (native && native.onUpdateStatus) {
    native.onUpdateStatus(onUpdateStatus);
    if (prefs.autoUpdate) setTimeout(() => checkForUpdates(false), 4000);
  }

  // ---------- Start ----------
  $('#masterVol').value = prefs.vol;
  $('#btnLoop').setAttribute('aria-pressed', String(prefs.loop));
  $('#effectName').value = effect.name;
  document.documentElement.dataset.theme = prefs.theme;
  sel.ch = firstUsedChannel();
  applyI18n();
  updateUndoButtons();
  renderList();
  renderGrid();
  renderInspector();
  requestAnimationFrame(() => { markSelection(); });
  checkWhatsNew();

  // Für Tests im Browser
  window.FXBro = {
    get effect() { return effect; }, get project() { return project; }, get dirty() { return dirty; },
    select, selectEffect, play, stop, loadEffect, getRendered, undo, redo, openData, showGuide, showShortcuts, version: APP_VERSION,
  };
})();
