/* meridian - mini libreria di test, caricata nella pagina dell'app */
(function () {
  'use strict';
  const casi = [];
  const T = {
    test(nome, fn) { casi.push({ nome, fn }); },
    eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg ? msg + ': ' : '') + 'atteso ' + JSON.stringify(b) + ', ottenuto ' + JSON.stringify(a)); },
    ok(v, msg) { if (!v) throw new Error(msg || 'condizione falsa'); },
    reset() { M.Store.reset(); M.Store.ui.sel = null; },
    /* progetto minimo come project() di js/demo.js, schedulato con M.CPM.schedule; restituisce p.sched.
       Calendario del progetto M.CPM.CAL24 (tutti i giorni lavorativi), data date il giorno prima dell'inizio.
       attivita: ['A', 10] (codice e durata) oppure ['A', 10, { as, rd, cstr, susp, type }];
       legami: ['A', 'B'] (FS) oppure ['A', 'B', 'SS', 5]; opzioni: { inizio, dataDate, sched } */
    mini(attivita, legami, opzioni) {
      const U = M.U, o = opzioni || {};
      const inizio = o.inizio || '2027-01-04';
      const dataDate = o.dataDate || U.isoOf(U.dnOf(inizio) - 1);
      const activities = (attivita || []).map(([code, od, x]) => Object.assign({ id: code, code, name: 'Attività ' + code, wbsId: 'W-MINI', type: 'task', od: od || 0, pct: 0, pctType: 'phys', durType: 'FDU', assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] }, x || {}));
      const rels = (legami || []).map(([pred, succ, type, lag]) => ({ id: pred + '>' + succ, pred, succ, type: type || 'FS', lag: lag || 0 }));
      const p = {
        id: 'pMini', code: 'MINI', name: 'Progetto minimo', status: 'BKG', work: 'MINI', plannedStart: inizio, dataDate, nextCutoff: dataDate,
        rateType: 'Price/Unit', calId: M.CPM.CAL24.id, periodsCal: 'Mensile 2026-27', defaults: { durType: 'FDU', pctType: 'phys', actType: 'task' },
        wbs: [{ id: 'W-MINI', code: 'MINI', name: 'Progetto minimo', parent: null }], activities, rels, drawings: [], baselines: {}, versions: [], version: 1, dirty: false, sched: null,
        progress: [], proposals: [], issues: [], risks: [], thresholds: [], changes: [], periodHistory: [], layouts: [], notes: []
      };
      /* il calendario di 24 ore non è nel database: lo si aggiunge a una copia superficiale */
      const db = Object.assign({}, M.Store.db, { calendars: [M.CPM.CAL24].concat(M.Store.db.calendars || []) });
      p.sched = M.CPM.schedule(p, db, Object.assign(M.Store.schedOpt(), o.sched || {}));
      return p.sched;
    },
    /* progetto di collaudo (M.Collaudo): lo crea con i dati comuni, lo rende attivo e lo schedula; restituisce il progetto */
    carica(id) {
      const S = M.Store;
      const p = M.Collaudo.install([id], S.db)[0];
      S.db.activeProject = p.id;
      S.save();
      return p;
    },
    async run() {
      const esiti = [];
      for (const c of casi) {
        try { T.reset(); await c.fn(); esiti.push({ nome: c.nome, ok: true }); }
        catch (e) { esiti.push({ nome: c.nome, ok: false, err: e.message }); }
      }
      return esiti;
    }
  };
  window.T = T;
})();
