/*
 * FX Bro – Projekte (.fxbro)
 * Ein Projekt ist eine Liste von Effekten. Gespeichert wird es als JSON.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.FXProject = factory(root.FXEngine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  const FORMAT = 'fxbro';
  const VERSION = 1;
  const MAX_EFFECTS = 100;

  function create(firstEffect) {
    return { effects: [E.normalizeEffect(firstEffect || E.defaultEffect())] };
  }

  /** Bringt geladene Daten in eine sichere Form. Wirft bei völlig unbrauchbaren Daten. */
  function normalize(p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.effects) || !p.effects.length) {
      throw new Error('no-effects');
    }
    return { effects: p.effects.slice(0, MAX_EFFECTS).map(E.normalizeEffect) };
  }

  function serialize(p) {
    return JSON.stringify({ format: FORMAT, version: VERSION, app: 'FX Bro', effects: p.effects }, null, 1);
  }

  /** Liest den Text einer .fxbro-Datei. Fehler: 'not-fxbro', 'too-new' oder 'no-effects'. */
  function parse(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('not-fxbro'); }
    if (!data || data.format !== FORMAT) throw new Error('not-fxbro');
    if ((data.version | 0) > VERSION) throw new Error('too-new');
    return normalize(data);
  }

  return { FORMAT, VERSION, MAX_EFFECTS, create, normalize, serialize, parse };
});
