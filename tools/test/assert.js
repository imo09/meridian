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
    /* progetto di collaudo: lo crea, lo rende attivo e lo schedula; restituisce il progetto (per ora solo 'riferimento') */
    carica(id) {
      const S = M.Store;
      const p = T.progetti[id] ? T.progetti[id](S.db) : null;
      if (!p) throw new Error('progetto di collaudo sconosciuto: ' + id);
      S.db.projects = S.db.projects.filter((x) => x.id !== p.id && !(p.baselines && x.id === p.baselines.project));
      (p._extra || []).forEach((x) => { S.schedule(x); S.db.projects.push(x); });
      delete p._extra;
      S.db.projects.push(p);
      S.db.activeProject = p.id;
      S.schedule(p);
      S.save();
      return p;
    },
    /* definizioni dei progetti di collaudo usate da T.carica */
    progetti: {
      /* progetto di riferimento (progetti-collaudo.md, sezione 1): numeri calcolati a mano */
      riferimento(db) {
        if (!(db.calendars || []).some((c) => c.id === M.CPM.CAL24.id)) db.calendars.push(Object.assign({}, M.CPM.CAL24));
        const base = { wbsId: 'W-RIF', type: 'task', pct: 0, pctType: 'phys', durType: 'FDU', assign: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] };
        const cost = (code, bud, actual) => [{ id: 'c' + code, company: 'Impresa', desc: 'Lavorazioni ' + code, mat: '', um: 'a corpo', qty: 1, unit: bud, qtyDone: 0, actual: actual || 0, dist: 'linear', kind: 'Spesa', cbs: '' }];
        const rev = (code, qty, done) => [{ id: 'v' + code, itemId: 'V1', qty, qtyDone: done || 0, curve: 'attivita' }];
        const A = (code, od, bud, q, x) => Object.assign({}, base, { id: code, code, name: 'Attività ' + code, od, costs: cost(code, bud), rev: rev(code, q) }, x || {});
        const activities = [A('A', 10, 10000, 120), A('B', 20, 40000, 480), A('C', 15, 30000, 360), A('D', 5, 10000, 120), A('E', 13, 13000, 150), A('F', 8, 8000, 90),
          Object.assign({}, base, { id: 'M', code: 'M', name: 'Fine lavori', type: 'finish', od: 0, costs: [], rev: [] })];
        const R = (pred, succ, type, lag) => ({ id: pred + '>' + succ, pred, succ, type: type || 'FS', lag: lag || 0 });
        const rels = [R('A', 'B'), R('B', 'C'), R('C', 'D'), R('E', 'D'), R('F', 'D'), R('A', 'E'), R('A', 'F', 'SS', 5), R('D', 'M')];
        const p = {
          id: 'pRif', code: 'RIF', name: 'Progetto di riferimento', workName: 'Progetto di riferimento', status: 'CURR', work: 'RIF', epsId: (db.eps.find((e) => e.kind === 'CURR') || db.eps[0]).id, obsId: '',
          plannedStart: '2027-01-01', mustFinish: '', dataDate: '2026-12-31', nextCutoff: '2027-01-31', contractValue: 0, lexicon: 'pm',
          rateType: 'Price/Unit', calId: M.CPM.CAL24.id, periodsCal: 'Mensile 2026-27', defaults: { durType: 'FDU', pctType: 'phys', actType: 'task' },
          wbs: [{ id: 'W-RIF', code: 'RIF', name: 'Progetto di riferimento', parent: null }], activities, rels, drawings: [], baselines: {}, versions: [], version: 1, dirty: false, sched: null,
          priceList: [{ id: 'V1', code: 'V1', desc: 'Unità di lavoro', um: 'u', price: 100 }],
          progress: [], proposals: [], issues: [], risks: [], thresholds: [], changes: [], periodHistory: [], layouts: [], notes: [], log: []
        };
        /* baseline: copia del programma prima dell'avanzamento */
        const bl = JSON.parse(JSON.stringify(p));
        Object.assign(bl, { id: 'pRif_bl', code: 'RIF_BL01', name: 'Progetto di riferimento - baseline', status: 'BASE' });
        p.baselines = { project: bl.id };
        p._extra = [bl];
        /* avanzamento alla data date 20/01/27 */
        p.dataDate = '2027-01-20';
        const set = (code, x, actual, done) => { const a = activities.find((y) => y.code === code); Object.assign(a, x); a.costs[0].actual = actual; a.rev[0].qtyDone = done; };
        set('A', { as: '2027-01-01', af: '2027-01-10', pct: 100, rd: 0 }, 11000, 120);
        set('B', { as: '2027-01-11', pct: 50, rd: 10 }, 18000, 240);
        set('F', { as: '2027-01-06', af: '2027-01-13', pct: 100, rd: 0 }, 8000, 90);
        p.risks = [
          { id: 'R1', title: 'Ritardo su C', type: 'minaccia', p: 3, i: 3, status: 'Aperto', on: true, prob: 50, impact: { days: 5, cost: 10000, actId: 'C' } },
          { id: 'O1', title: 'Risparmio sui materiali', type: 'opportunità', p: 3, i: 3, status: 'Aperto', on: true, prob: 50, impact: { days: 0, cost: 4000, actId: '' } }
        ];
        p.issues = [{ id: 'I1', title: 'Ripristino danni', prio: 'Media', status: 'Aperto', on: true, source: 'manuale', impact: { days: 0, cost: 1000 } }];
        return p;
      }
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
