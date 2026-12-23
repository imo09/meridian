/* meridian - migrazione dei dati: porta ogni database allo schema 2 senza perdere dati */
(function (M) {
  'use strict';

  const PROB = { 1: 10, 2: 30, 3: 50, 4: 70, 5: 90 };

  /* preferenze predefinite di un utente (modello-dati.md, sezione 3) */
  function defaultPrefs(settings) {
    const s = settings || {};
    return {
      palette: 'meridiana',
      density: 'comoda',
      splash: true,
      expert: !!s.expert,
      sidebar: { width: 232, collapsed: false, order: { progetto: ['programma', 'avanzamento', 'controllo', 'costi', 'risorse'] }, favorites: [], open: { programma: true } },
      panels: { detail: { dock: 'right', pinned: true, size: 380, collapsed: false, tab: 'stato' }, guide: { dock: 'right', pinned: false, size: 420 }, history: { dock: 'right', pinned: false, size: 380 }, schedule: { dock: 'right', pinned: false, size: 380 } },
      tableWidth: 560,
      shortcuts: {},
      gestures: { onBar: 'linkFS', sameRow: 'moveConstraint', startedRem: 'resume', rightEdge: 'duration', emptyRow: 'create', actualPart: 'off', alt: 'ask', snap: 'workdays' },
      guide: { level: s.guideMode ? 'completa' : 'essenziale', deepen: 'panel', acronymHover: true, f1: true },
      focusPersonal: [],
      focusOrder: [],
      learn: { offered: false, done: [], current: null },
      quickLink: true,
      recent: { projects: [], searches: [], lastChoices: {} }
    };
  }

  /* porta il database allo schema 2, poi aggiunge i modelli di pagina e i pacchetti di stampa predefiniti mancanti; true se ha cambiato qualcosa */
  function run(db) {
    if (!db) return false;
    const changed = toSchema2(db);
    const added = (M.PrintTpl ? M.PrintTpl.ensure(db) : 0) + (M.PrintPkg ? M.PrintPkg.ensure(db) : 0);
    return changed || added > 0;
  }
  function toSchema2(db) {
    db.meta = db.meta || {};
    if (db.meta.schema >= 2) return false;
    db.meta.app = 'meridian';
    db.prefs = db.prefs || {};
    (db.users || []).forEach((u) => { if (!db.prefs[u.id]) db.prefs[u.id] = defaultPrefs(db.settings); });
    if (!db.focusGlobal) db.focusGlobal = [];
    if (!db.printPackages) db.printPackages = [];
    if (!db.pageTemplates) db.pageTemplates = [];
    (db.projects || []).forEach((p) => {
      if (!p.lexicon) p.lexicon = { base: (db.settings && db.settings.defaultLexicon) || 'pm', custom: {} };
      if (!p.focus) p.focus = [];
      if (!p.log) p.log = [];
      if (!p.priceList) p.priceList = [];
      if (!p.kind) p.kind = 'normale';
      if (!p.assumptions) p.assumptions = [];
      (p.issues || []).forEach((it) => {
        if (!it.status) it.status = 'Aperto';
        if (it.on === undefined) it.on = false;
        if (!it.impact) it.impact = { days: 0, cost: 0, actId: it.actId || '' };
      });
      (p.risks || []).forEach((r) => {
        if (!r.status) r.status = 'Aperto';
        if (r.on === undefined) r.on = false;
        if (r.prob === undefined || r.prob === null) r.prob = PROB[r.p] || 50;
        if (!r.impact) r.impact = { days: 0, cost: 0, actId: (r.acts || [])[0] || '' };
      });
    });
    db.meta.schema = 2;
    return true;
  }

  M.Migrate = { run, defaultPrefs };
})(window.M = window.M || {});
