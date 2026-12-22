/* meridian - progetti di esempio e di collaudo generati da script, sempre uguali (seme fisso): villetta, polo, software, convegno, riferimento, grande */
(function (M) {
  'use strict';
  const U = M.U;
  const IDS = ['riferimento', 'polo', 'software', 'convegno', 'grande'];
  /* galleria degli esempi: i primi per tutti, gli altri solo con il livello Esperto */
  const ESEMPI = ['villetta', 'polo', 'software', 'convegno'];
  const ESPERTO = ['riferimento', 'grande'];
  const INFO = {
    villetta: { name: 'Villetta bifamiliare', n: 25, lex: 'cos', desc: 'Il primo piano da leggere e modificare.' },
    polo: { name: 'Polo scolastico', n: 800, lex: 'cos', desc: 'Tutte le funzioni su un progetto grande.' },
    software: { name: 'Piattaforma gestionale web', n: 150, lex: 'pm', desc: 'Risorse per ruolo, rilasci.' },
    convegno: { name: 'Convegno nazionale', n: 60, lex: 'pm', desc: 'Date fisse, acconti e saldi.' },
    riferimento: { name: 'Progetto di riferimento', n: 7, lex: 'pm', desc: 'Numeri esatti, da rifare a mano.' },
    grande: { name: 'Progetto da 3.000 attività', n: 3000, lex: 'pm', desc: 'Per provare la velocità.' }
  };
  const NAMES = { villetta: 'Villetta bifamiliare', riferimento: 'Progetto di riferimento', polo: 'Polo scolastico', software: 'Piattaforma gestionale web', convegno: 'Convegno nazionale di due giorni', grande: 'Progetto da 3.000 attività' };
  /* ramo EPS degli esempi (il codice resta COLL) */
  const EPS = [{ id: 'eK', code: 'COLL', name: 'Esempi', kind: 'node' }, { id: 'eK_c', code: 'COLL.CURR', name: 'CURR', kind: 'CURR' }, { id: 'eK_b', code: 'COLL.BASE', name: 'BASE', kind: 'BASE' }, { id: 'eK_k', code: 'COLL.BKG', name: 'BKG', kind: 'BKG' }];
  const KINDS = ['calendars', 'resources', 'codeTypes', 'curves'];

  /* generatore pseudocasuale con seme fisso */
  function mulberry32(a) {
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const r2 = (v) => Math.round(v * 100) / 100;
  const pick = (rnd, xs) => xs[Math.floor(rnd() * xs.length)];
  const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

  function A(id, code, name, wbsId, o) { return Object.assign({ id, code, name, wbsId, type: 'task', od: 0, pct: 0, pctType: 'phys', durType: 'FDU', assign: [], costs: [], rev: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] }, o || {}); }
  function R(pred, succ, type, lag) { pred = pred && pred.id ? pred.id : pred; succ = succ && succ.id ? succ.id : succ; return { id: pred + '>' + succ + (type && type !== 'FS' ? type : ''), pred, succ, type: type || 'FS', lag: lag || 0 }; }
  function project(o) {
    return Object.assign({
      status: 'CURR', epsId: 'eK_c', obsId: '', rateType: 'Price/Unit', calId: 'kc5', periodsCal: 'Mensile 2026-27', defaults: { durType: 'FDU', pctType: 'phys', actType: 'task' },
      wbs: [], activities: [], rels: [], drawings: [], baselines: {}, versions: [], version: 1, dirty: false, sched: null, mustFinish: '', contractValue: 0,
      progress: [], proposals: [], issues: [], risks: [], thresholds: [], changes: [], periodHistory: [], layouts: [], notes: [],
      lexicon: { base: 'pm', custom: {} }, focus: [], log: [], priceList: [], kind: 'normale', assumptions: [], collaudo: true
    }, o);
  }
  const cost = (id, desc, um, qty, unit, o) => Object.assign({ id, company: 'Impresa', desc, mat: '', um, qty, unit: r2(unit), qtyDone: 0, actual: 0, dist: 'linear', kind: 'Spesa', cbs: '' }, o || {});
  const asg = (id, resId, upd, od, o) => Object.assign({ id, resId, upd, bud: upd * od, act: 0, rem: upd * od, curve: 'attivita' }, o || {});

  /* dati comuni dei progetti di collaudo */
  function shared() {
    const it = M.Cal.italianRecurring.slice(), easter = M.Cal.pasquette(2025, 2030);
    const cal = (id, name, week, hoursDay, holidays, rec) => ({ id, name, type: 'global', week, hoursDay, recurring: rec === false ? [] : it.slice(), holidays: holidays || [], workdays: [], collaudo: true });
    const calendars = [
      cal('kc5', 'Collaudo 5x8 Italia', [8, 8, 8, 8, 8, 0, 0], 8, easter.concat(['2026-08-10..2026-08-21', '2027-08-09..2027-08-20'])),
      cal('kc6', 'Collaudo 6x8 getti', [8, 8, 8, 8, 8, 8, 0], 8, easter),
      cal('kc7', 'Collaudo 7 giorni su 7 maturazioni', [24, 24, 24, 24, 24, 24, 24], 24, [], false),
      cal('kcSw', 'Collaudo 5x8 con chiusura di agosto', [8, 8, 8, 8, 8, 0, 0], 8, easter.concat(['2026-08-03..2026-08-28', '2027-08-02..2027-08-27', '2026-12-24..2026-12-31'])),
      cal('kcEv', 'Collaudo evento, sabato e domenica lavorativi', [8, 8, 8, 8, 8, 8, 8], 8, [])
    ];
    const g = (id, code, name) => ({ id, code, name, group: true, parent: null, collaudo: true });
    const r = (id, code, name, type, parent, unit, price, upd, o) => Object.assign({ id, code, name, type, parent, unit, price, defUpd: upd, maxUpd: upd * 1.25, calId: 'kc5', collaudo: true }, o || {});
    const resources = [
      g('kg_lab', 'K-LAB', 'Collaudo - squadre'), g('kg_nl', 'K-NL', 'Collaudo - mezzi'), g('kg_mat', 'K-MAT', 'Collaudo - materiali'), g('kg_sw', 'K-SW', 'Collaudo - ruoli del progetto software'),
      r('kr_carp', 'K-CARP', 'Squadra carpentieri', 'Labor', 'kg_lab', 'h', 38.5, 32, { role: 'Carpentiere' }), r('kr_ferr', 'K-FERR', 'Squadra ferraioli', 'Labor', 'kg_lab', 'h', 36, 24, { role: 'Ferraiolo' }),
      r('kr_mur', 'K-MUR', 'Squadra muratori', 'Labor', 'kg_lab', 'h', 34, 24, { role: 'Muratore' }), r('kr_elet', 'K-ELET', 'Elettricisti', 'Labor', 'kg_lab', 'h', 35, 16, { role: 'Elettricista' }),
      r('kr_idr', 'K-IDR', 'Idraulici', 'Labor', 'kg_lab', 'h', 35, 16, { role: 'Idraulico' }), r('kr_term', 'K-TERM', 'Termoidraulici', 'Labor', 'kg_lab', 'h', 37, 16, { role: 'Termoidraulico' }),
      r('kr_pitt', 'K-PITT', 'Pittori', 'Labor', 'kg_lab', 'h', 30, 16, { role: 'Pittore' }), r('kr_pav', 'K-PAV', 'Pavimentisti', 'Labor', 'kg_lab', 'h', 33, 16, { role: 'Pavimentista' }),
      r('kr_cart', 'K-CART', 'Cartongessisti', 'Labor', 'kg_lab', 'h', 32, 16, { role: 'Cartongessista' }), r('kr_capo', 'K-CAPO', 'Capocantiere', 'Labor', 'kg_lab', 'h', 45, 8, { role: 'Capocantiere' }),
      r('kr_gru', 'K-GRU', 'Gru a torre', 'Nonlabor', 'kg_nl', 'h', 65, 8), r('kr_pom', 'K-POM', 'Autobetonpompa', 'Nonlabor', 'kg_nl', 'h', 120, 6), r('kr_esc', 'K-ESC', 'Escavatore', 'Nonlabor', 'kg_nl', 'h', 55, 8),
      r('kr_pia', 'K-PIA', 'Piattaforma aerea', 'Nonlabor', 'kg_nl', 'h', 28, 8), r('kr_pon', 'K-PON', 'Ponteggio', 'Nonlabor', 'kg_nl', 'g', 90, 1),
      r('kr_cls', 'K-CLS', 'Calcestruzzo C30/37', 'Material', 'kg_mat', 'm³', 112, 20), r('kr_acc', 'K-ACC', 'Acciaio B450C', 'Material', 'kg_mat', 't', 1050, 2),
      r('kr_lat', 'K-LAT', 'Laterizi', 'Material', 'kg_mat', 'm²', 18, 40), r('kr_cg', 'K-CG', 'Lastre in cartongesso', 'Material', 'kg_mat', 'm²', 9.5, 60), r('kr_pit', 'K-PIT', 'Pittura lavabile', 'Material', 'kg_mat', 'l', 6.2, 40),
      r('ks_pm', 'K-PM', 'Capo progetto', 'Labor', 'kg_sw', 'h', 70, 8, { role: 'Capo progetto', calId: 'kcSw' }), r('ks_an', 'K-AN', 'Analista', 'Labor', 'kg_sw', 'h', 55, 8, { role: 'Analista', calId: 'kcSw' }),
      r('ks_arc', 'K-ARC', 'Architetto del software', 'Labor', 'kg_sw', 'h', 65, 8, { role: 'Architetto', calId: 'kcSw' }),
      r('ks_dev1', 'K-DEV1', 'Sviluppatore 1', 'Labor', 'kg_sw', 'h', 45, 8, { role: 'Sviluppatore', calId: 'kcSw' }), r('ks_dev2', 'K-DEV2', 'Sviluppatore 2', 'Labor', 'kg_sw', 'h', 45, 8, { role: 'Sviluppatore', calId: 'kcSw' }),
      r('ks_dev3', 'K-DEV3', 'Sviluppatore 3', 'Labor', 'kg_sw', 'h', 45, 8, { role: 'Sviluppatore', calId: 'kcSw' }), r('ks_dev4', 'K-DEV4', 'Sviluppatore 4', 'Labor', 'kg_sw', 'h', 45, 8, { role: 'Sviluppatore', calId: 'kcSw' }),
      r('ks_tst1', 'K-TST1', 'Tester 1', 'Labor', 'kg_sw', 'h', 40, 8, { role: 'Tester', calId: 'kcSw' }), r('ks_tst2', 'K-TST2', 'Tester 2', 'Labor', 'kg_sw', 'h', 40, 8, { role: 'Tester', calId: 'kcSw' }),
      r('ks_ux', 'K-UX', 'Esperto di interfacce', 'Labor', 'kg_sw', 'h', 50, 8, { role: 'Esperto di interfacce', calId: 'kcSw' })
    ];
    const codeTypes = [
      { id: 'K-IMP', name: 'Impresa', scope: 'global', collaudo: true, values: [{ code: 'IMPRESA', desc: 'Impresa' }, { code: 'SUB-STR', desc: 'Subappalto strutture' }, { code: 'SUB-ELE', desc: 'Impianti elettrici' }, { code: 'SUB-MEC', desc: 'Impianti meccanici' }, { code: 'SUB-FIN', desc: 'Finiture' }, { code: 'SUB-EST', desc: 'Esterni' }] },
      { id: 'K-AREA', name: 'Area', scope: 'global', collaudo: true, values: [{ code: 'E1', desc: 'Edificio aule' }, { code: 'E2', desc: 'Palestra' }, { code: 'E3', desc: 'Mensa e laboratori' }, { code: 'EST', desc: 'Aree esterne' }, { code: 'GEN', desc: 'Generale' }] }
    ];
    const curves = [{ id: 'kcv_trap', name: 'Collaudo - trapezio 15-70-15', start: 0, end: 0, points: M.Curves.sample((t) => (t < 0.15 ? (t * t) / 0.3 / 0.85 : t > 0.85 ? 1 - ((1 - t) * (1 - t)) / 0.3 / 0.85 : (t - 0.075) / 0.85), 20), collaudo: true }];
    return { calendars, resources, codeTypes, curves };
  }

  /* database su cui calcolare: quello passato più i dati comuni del collaudo */
  function withShared(db, sh) {
    const out = Object.assign({}, db);
    KINDS.forEach((k) => { const have = new Set((db[k] || []).map((x) => x.id)); out[k] = (db[k] || []).concat(sh[k].filter((x) => !have.has(x.id))); });
    return out;
  }
  const schedOpt = () => (M.Store && M.Store.db ? M.Store.schedOpt() : { criticalMode: 'LP', tfThreshold: 0, lagCal: 'pred', oos: 'retained' });
  function sched(p, db) { p.sched = M.CPM.schedule(p, db, schedOpt()); return p.sched; }

  /* baseline: copia del programma prima dell'avanzamento */
  function baseline(p, db) {
    const bl = U.clone(p);
    Object.assign(bl, { id: p.id + '_bl', code: p.work + '_BL01', name: p.workName + ' - baseline', status: 'BASE', epsId: 'eK_b', savedAt: p.plannedStart, baselines: {}, issues: [], risks: [], changes: [], focus: [] });
    sched(bl, db);
    p.baselines = { project: bl.id };
    return bl;
  }

  /* aggiornamento come lo fa l'app: date reali, percentuali, rimanenti e consuntivi alla nuova data date; poi F9 e, se chiesto, storicizza il periodo */
  function aggiorna(p, bl, db, DD, rnd, o) {
    o = o || {};
    sched(p, db);
    const dd = U.dnOf(DD), prev = U.dnOf(p.dataDate);
    const byId = new Map(p.activities.map((a) => [a.id, a]));
    const preds = new Map(); p.rels.forEach((r) => { if (!preds.has(r.succ)) preds.set(r.succ, []); preds.get(r.succ).push(r); });
    const list = p.activities.filter((a) => a.type !== 'wbs' && a.type !== 'loe' && !a.af && p.sched.acts[a.id]).sort((x, y) => p.sched.acts[x.id].es - p.sched.acts[y.id].es || (x.code < y.code ? -1 : 1));
    list.forEach((a) => {
      const r = p.sched.acts[a.id];
      let st = Math.max(r.es, prev + 1);
      if (!a.as) {
        /* niente fuori sequenza: i predecessori FS devono essere finiti, quelli SS iniziati; l'inizio segue le loro date reali */
        let ok = true;
        (preds.get(a.id) || []).forEach((l) => { const x = byId.get(l.pred); if (!x) return; if (l.type === 'FS') { if (!x.af) ok = false; else st = Math.max(st, U.dnOf(x.af) + 1 + (l.lag || 0)); } else if (l.type === 'SS') { if (!x.as) ok = false; else st = Math.max(st, U.dnOf(x.as) + (l.lag || 0)); } });
        if (!ok || st > dd) return;
      }
      if (M.CPM.isMile(a)) { a.as = a.af = U.isoOf(st); a.pct = 100; return; }
      const nuova = !a.as;
      if (nuova) a.as = U.isoOf(st);
      const s0 = nuova ? st : prev + 1, end = nuova ? st + Math.max(1, r.ef - r.es) : Math.max(r.ef, prev + 2);
      const frac = Math.min(1, Math.max(0, (dd + 1 - s0) / Math.max(1, end - s0)));
      const old = Number(a.pct) || 0, perf = 0.8 + rnd() * 0.25, cf = 0.92 + rnd() * 0.2;
      if (frac >= 1 && (end - 1 <= dd - 5 || rnd() > 0.25)) { a.af = U.isoOf(Math.max(U.dnOf(a.as), Math.min(dd, end - 1 + int(rnd, 0, 2)))); a.pct = 100; a.rd = 0; }
      else { a.pct = Math.min(95, Math.max(old + 1, Math.round(old + (100 - old) * frac * perf))); a.rd = Math.max(1, Math.round((Number(a.od) || 1) * (100 - a.pct) / 100)); }
      (a.costs || []).forEach((l) => { l.qtyDone = r2((Number(l.qty) || 0) * a.pct / 100); l.actual = r2(M.Costs.lineAmount(l) * a.pct / 100 * cf); });
      (a.assign || []).forEach((x) => { x.act = r2((x.bud || 0) * a.pct / 100 * cf); x.rem = r2(Math.max(0, (x.bud || 0) * (100 - a.pct) / 100)); });
      (a.rev || []).forEach((l) => { l.qtyDone = r2((Number(l.qty) || 0) * a.pct / 100); });
    });
    p.dataDate = DD;
    p.nextCutoff = U.isoOf(U.lastOfMonth(dd + 1));
    sched(p, db);
    if (o.store) {
      const ev = M.Costs.ev(p, p.sched, bl, bl.sched, db, { technique: 'pct', eac: 'cpi' });
      const prod = M.Revenue.project(p, { s: p.sched, ev }, db).prod;
      p.periodHistory.push({ periodId: 'fp' + U.monthKey(dd), end: DD, pv: Math.round(ev.PV), ev: Math.round(ev.EV), ac: Math.round(ev.AC), spi: ev.SPI, cpi: ev.CPI, prod: r2(prod), storedAt: DD + 'T18:00:00Z', by: 'Collaudo' });
      p.activities.forEach((a) => (a.assign || []).forEach((x) => { x.storedAct = x.act || 0; }));
    }
    p.version = (p.version || 0) + 1;
    p.versions.push({ n: p.version, at: DD + 'T17:00:00Z', by: 'Collaudo', note: 'Aggiornamento ' + U.monthLabel(U.monthKey(dd), true), finish: U.isoOf(p.sched.finishDay) });
    p.code = p.work + '_' + DD;
  }

  /* progetto di studio con gli impatti dei rischi accesi e le assunzioni scritte */
  function study(p, db) {
    const st = U.clone(p);
    const items = (p.issues || []).concat(p.risks || []).filter((x) => x.on && x.status !== 'Chiuso' && x.impact && Number(x.impact.days) && x.impact.actId);
    items.forEach((x) => {
      const a = st.activities.find((y) => y.id === x.impact.actId); if (!a || a.af || M.CPM.isMile(a)) return;
      const d = Number(x.impact.days) * (x.type === 'opportunità' ? -1 : 1);
      if (!a.as) a.od = Math.max(1, a.od + d); else a.rd = Math.max(1, (a.rd !== undefined ? a.rd : a.od) + d);
    });
    Object.assign(st, { id: p.id + '_st', code: p.work + ' - studio rischi', name: p.workName + ' - studio con i rischi accesi', status: 'BKG', epsId: 'eK_k', kind: 'studio', studyOf: p.id, savedAt: p.dataDate, versions: [], log: [], dirty: false,
      assumptions: items.map((x, i) => ({ id: p.id + '_as' + (i + 1), text: M.Risk.assumption(p, x), source: x.id })) });
    sched(st, db);
    return st;
  }

  /* ---------- progetto di riferimento (T-94, progetti-collaudo.md sezione 1) ---------- */
  function riferimento(db) {
    const base = { wbsId: 'W-RIF', type: 'task', pct: 0, pctType: 'phys', durType: 'FDU', assign: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] };
    const costs = (code, bud) => [cost('c' + code, 'Lavorazioni ' + code, 'a corpo', 1, bud)];
    const rev = (code, qty) => [{ id: 'v' + code, itemId: 'V1', qty, qtyDone: 0, curve: 'attivita' }];
    const X = (code, od, bud, q) => Object.assign({}, base, { id: code, code, name: 'Attività ' + code, od, costs: costs(code, bud), rev: rev(code, q) });
    const activities = [X('A', 10, 10000, 120), X('B', 20, 40000, 480), X('C', 15, 30000, 360), X('D', 5, 10000, 120), X('E', 13, 13000, 150), X('F', 8, 8000, 90),
      Object.assign({}, base, { id: 'M', code: 'M', name: 'Fine lavori', type: 'finish', od: 0, costs: [], rev: [] })];
    const rels = [R('A', 'B'), R('B', 'C'), R('C', 'D'), R('E', 'D'), R('F', 'D'), R('A', 'E'), R('A', 'F', 'SS', 5), R('D', 'M')];
    const p = project({
      id: 'pK-riferimento', code: 'RIF_2027-01-20', name: NAMES.riferimento, work: 'RIF', workName: NAMES.riferimento, calId: M.CPM.CAL24.id,
      plannedStart: '2027-01-01', dataDate: '2026-12-31', nextCutoff: '2027-01-31',
      wbs: [{ id: 'W-RIF', code: 'RIF', name: NAMES.riferimento, parent: null }], activities, rels,
      priceList: [{ id: 'V1', code: 'V1', desc: 'Unità di lavoro', um: 'u', price: 100 }]
    });
    const bl = U.clone(p);
    Object.assign(bl, { id: p.id + '_bl', code: 'RIF_BL01', name: NAMES.riferimento + ' - baseline', status: 'BASE', epsId: 'eK_b' });
    sched(bl, db);
    p.baselines = { project: bl.id };
    /* avanzamento alla data date 20/01/27 */
    p.dataDate = '2027-01-20'; p.nextCutoff = '2027-01-31';
    const set = (code, x, actual, done) => { const a = activities.find((y) => y.code === code); Object.assign(a, x); a.costs[0].actual = actual; a.rev[0].qtyDone = done; };
    set('A', { as: '2027-01-01', af: '2027-01-10', pct: 100, rd: 0 }, 11000, 120);
    set('B', { as: '2027-01-11', pct: 50, rd: 10 }, 18000, 240);
    set('F', { as: '2027-01-06', af: '2027-01-13', pct: 100, rd: 0 }, 8000, 90);
    p.risks = [
      { id: 'R1', title: 'Ritardo su C', type: 'minaccia', p: 3, i: 3, response: 'Mitigate', owner: '', note: '', acts: ['C'], status: 'Aperto', on: true, prob: 50, impact: { days: 5, cost: 10000, actId: 'C' } },
      { id: 'O1', title: 'Risparmio sui materiali', type: 'opportunità', p: 3, i: 3, response: 'Exploit', owner: '', note: '', acts: [], status: 'Aperto', on: true, prob: 50, impact: { days: 0, cost: 4000, actId: '' } }
    ];
    p.issues = [{ id: 'I1', title: 'Ripristino danni', prio: 'Media', status: 'Aperto', owner: '', source: 'manuale', created: '2027-01-15', on: true, impact: { days: 0, cost: 1000, actId: '' } }];
    return [p, bl];
  }

  /* ---------- Polo scolastico (sezione 3) ---------- */
  function polo(db, rnd) {
    const P = 'KP';
    const cats = ['Calcestruzzo', 'Acciaio', 'Casseforme', 'Impianto elettrico', 'Impianto idrico', 'Impianto meccanico', 'Antincendio', 'Tramezzi', 'Intonaci', 'Massetti', 'Pavimenti', 'Rivestimenti', 'Serramenti', 'Tinteggiature', 'Controsoffitti', 'Coperture', 'Facciate', 'Scavi', 'Fondazioni', 'Esterni'];
    const ums = ['m³', 't', 'm²', 'm', 'm²', 'm', 'cad', 'm²', 'm²', 'm²', 'm²', 'm²', 'cad', 'm²', 'm²', 'm²', 'm²', 'm³', 'm³', 'm²'];
    const priceList = [];
    cats.forEach((c, i) => { for (let v = 1; v <= 10; v++) priceList.push({ id: P + '-V' + String(i * 10 + v).padStart(3, '0'), code: 'PS.' + String(i + 1).padStart(2, '0') + '.' + String(v).padStart(2, '0'), desc: c + ' - voce ' + v, um: ums[i], price: r2(15 + rnd() * 285) }); });
    const item = (cat, k) => priceList[cats.indexOf(cat) * 10 + (k % 10)];
    const wbs = [{ id: P + '-W', code: 'POLO', name: 'Polo scolastico', parent: null }];
    const acts = [], rels = [];
    let n = 0;
    const add = (wbsId, name, od, o) => { n++; const id = P + String(n).padStart(4, '0'); acts.push(A(id, 'P' + String(n * 10).padStart(5, '0'), name, wbsId, Object.assign({ od }, o || {}))); return id; };
    const work = (a, cat, res, upd, area, imp) => {
      const it = item(cat, acts.length), qty = int(rnd, 20, 400);
      a.costs.push(cost(a.id + '-c', it.desc, it.um, qty, it.price * 0.85, { kind: imp === 'IMPRESA' ? 'Materiale' : 'Subappalto', company: imp === 'IMPRESA' ? 'Impresa' : imp }));
      a.rev.push({ id: a.id + '-r', itemId: it.id, qty, qtyDone: 0, curve: 'attivita' });
      if (res) a.assign.push(asg(a.id + '-a', res, upd, a.od));
      a.codes = { 'K-IMP': imp, 'K-AREA': area };
    };
    const last = () => acts[acts.length - 1];
    /* generali */
    const gen = { id: P + '-WG', code: 'GEN', name: 'Generale', parent: P + '-W' }; wbs.push(gen);
    const start = add(gen.id, 'Inizio lavori', 0, { type: 'start', codes: { 'K-IMP': 'IMPRESA', 'K-AREA': 'GEN' } });
    const cant = add(gen.id, 'Allestimento del cantiere', 15); work(last(), 'Esterni', 'kr_mur', 16, 'GEN', 'IMPRESA'); rels.push(R(start, cant));
    const loe = add(gen.id, 'Direzione del cantiere', 0, { type: 'loe' }); last().assign.push(asg(loe + '-a', 'kr_capo', 8, 1));
    const appr = [['Approvvigionamento acciaio', 'Acciaio', 25], ['Approvvigionamento prefabbricati', 'Calcestruzzo', 35], ['Approvvigionamento serramenti', 'Serramenti', 60]].map(([nm, c, d]) => { const id = add(gen.id, nm, d); work(last(), c, null, 0, 'GEN', 'IMPRESA'); rels.push(R(start, id)); return id; });
    const edifici = [['E1', 'Edificio aule', 5], ['E2', 'Palestra', 3], ['E3', 'Mensa e laboratori', 4]];
    const STR = [['Casseri e armature pilastri', 4, 'kr_carp', 32], ['Getto pilastri', 1, 'kr_pom', 6], ['Maturazione pilastri', 7, null, 0], ['Casseri e armature solaio', 6, 'kr_carp', 32], ['Posa ferro solaio', 3, 'kr_ferr', 24], ['Getto solaio', 1, 'kr_pom', 6], ['Maturazione solaio', 14, null, 0]];
    const IMP = [['Tracce e predisposizioni', 4, 'kr_elet', 16, 'Impianto elettrico', 'SUB-ELE'], ['Impianto elettrico', 8, 'kr_elet', 16, 'Impianto elettrico', 'SUB-ELE'], ['Impianto idrico-sanitario', 7, 'kr_idr', 16, 'Impianto idrico', 'SUB-MEC'], ['Impianto di riscaldamento', 8, 'kr_term', 16, 'Impianto meccanico', 'SUB-MEC'], ['Impianto antincendio', 5, 'kr_idr', 8, 'Antincendio', 'SUB-MEC'], ['Reti dati e impianti speciali', 4, 'kr_elet', 8, 'Impianto elettrico', 'SUB-ELE']];
    const FIN = [['Tramezzi', 6, 'kr_mur', 24, 'Tramezzi'], ['Intonaci', 6, 'kr_mur', 24, 'Intonaci'], ['Massetti', 4, 'kr_mur', 16, 'Massetti'], ['Controsoffitti', 5, 'kr_cart', 16, 'Controsoffitti'], ['Pavimenti', 6, 'kr_pav', 16, 'Pavimenti'], ['Rivestimenti', 4, 'kr_pav', 16, 'Rivestimenti'], ['Serramenti interni', 3, 'kr_mur', 8, 'Serramenti'], ['Tinteggiature', 5, 'kr_pitt', 16, 'Tinteggiature']];
    const fineEd = [];
    edifici.forEach(([ec, en, piani], ei) => {
      const we = { id: P + '-W' + ec, code: ec, name: en, parent: P + '-W' }; wbs.push(we);
      const edEnd = [];
      for (let c = 1; c <= 3; c++) {
        const wc = { id: we.id + 'C' + c, code: ec + '.C' + c, name: 'Corpo ' + c, parent: we.id }; wbs.push(wc);
        const sca = add(wc.id, 'Scavi ' + ec + ' corpo ' + c, int(rnd, 6, 10), { calId: 'kc5' }); work(last(), 'Scavi', 'kr_esc', 8, ec, 'SUB-EST'); rels.push(R(cant, sca, 'FS', (ei * 3 + c - 1) * 5));
        const fon = add(wc.id, 'Fondazioni ' + ec + ' corpo ' + c, int(rnd, 10, 16), { calId: 'kc6' }); work(last(), 'Fondazioni', 'kr_carp', 32, ec, 'SUB-STR'); rels.push(R(sca, fon)); rels.push(R(appr[0], fon));
        let prevStr = fon, prevImp = null, prevFin = null;
        for (let k = 0; k < piani; k++) {
          const wp = { id: wc.id + 'P' + k, code: wc.code + '.P' + k, name: 'Piano ' + k, parent: wc.id }; wbs.push(wp);
          const ws = { id: wp.id + 'S', code: wp.code + '.STR', name: 'Strutture', parent: wp.id }, wi = { id: wp.id + 'I', code: wp.code + '.IMP', name: 'Impianti', parent: wp.id }, wf = { id: wp.id + 'F', code: wp.code + '.FIN', name: 'Finiture', parent: wp.id };
          wbs.push(ws, wi, wf);
          let pr = prevStr; const sid = [];
          STR.forEach(([nm, d, res, upd], j) => { const id = add(ws.id, nm + ' ' + wp.code, d + (d > 2 ? int(rnd, 0, 2) : 0), { calId: nm.startsWith('Maturazione') ? 'kc7' : 'kc6' }); work(last(), nm.startsWith('Getto') ? 'Calcestruzzo' : nm.startsWith('Posa') ? 'Acciaio' : 'Casseforme', res, upd, ec, 'SUB-STR'); if (!res) { last().costs = []; last().rev = []; } rels.push(R(pr, id)); pr = id; sid.push(id); });
          prevStr = sid[5];
          let pi = null; const iid = [];
          IMP.forEach(([nm, d, res, upd, cat, imp], j) => { const id = add(wi.id, nm + ' ' + wp.code, d + int(rnd, 0, 3)); work(last(), cat, res, upd, ec, imp); if (j === 0) rels.push(R(sid[6], id)); else rels.push(R(pi, id, 'SS', int(rnd, 1, 3))); if (j && j === IMP.length - 1) rels.push(R(iid[1], id, 'FF', 1)); pi = id; iid.push(id); });
          if (prevImp) rels.push(R(prevImp, iid[0]));
          prevImp = iid[0];
          let pf = null; const fid = [];
          FIN.forEach(([nm, d, res, upd, cat], j) => { const id = add(wf.id, nm + ' ' + wp.code, d + int(rnd, 0, 3)); work(last(), cat, res, upd, ec, 'SUB-FIN'); if (j === 0) { rels.push(R(iid[1], id)); rels.push(R(iid[2], id)); } else rels.push(R(pf, id)); if (cat === 'Serramenti') rels.push(R(appr[2], id)); pf = id; fid.push(id); });
          if (prevFin) rels.push(R(prevFin, fid[0], 'SS', 5));
          prevFin = fid[0];
          if (k === piani - 1) edEnd.push(fid[fid.length - 1]);
        }
      }
      const wx = { id: we.id + 'X', code: ec + '.CHI', name: 'Involucro e collaudi', parent: we.id }; wbs.push(wx);
      const cop = add(wx.id, 'Copertura ' + en, int(rnd, 15, 25)); work(last(), 'Coperture', 'kr_mur', 24, ec, 'SUB-FIN'); edEnd.forEach((x) => rels.push(R(x, cop, 'SS', 10)));
      const fac = add(wx.id, 'Facciate ' + en, int(rnd, 20, 30)); work(last(), 'Facciate', 'kr_mur', 24, ec, 'SUB-FIN'); rels.push(R(cop, fac, 'SS', 5)); rels.push(R(appr[1], fac));
      const col = add(wx.id, 'Collaudi ' + en, int(rnd, 5, 10)); work(last(), 'Impianto elettrico', 'kr_elet', 8, ec, 'IMPRESA'); rels.push(R(fac, col)); edEnd.forEach((x) => rels.push(R(x, col)));
      fineEd.push(col);
    });
    const wo = { id: P + '-WO', code: 'EST', name: 'Esterni e consegna', parent: P + '-W' }; wbs.push(wo);
    const est = add(wo.id, 'Sistemazioni esterne', 30); work(last(), 'Esterni', 'kr_esc', 8, 'EST', 'SUB-EST'); rels.push(R(fineEd[1], est, 'SS', 0));
    const all = add(wo.id, 'Allacci alle reti', 10); work(last(), 'Impianto idrico', 'kr_idr', 8, 'EST', 'SUB-MEC'); rels.push(R(est, all, 'SS', 10));
    const cf = add(wo.id, 'Collaudo finale', 10); work(last(), 'Esterni', 'kr_capo', 8, 'GEN', 'IMPRESA'); fineEd.forEach((x) => rels.push(R(x, cf))); rels.push(R(all, cf)); rels.push(R(est, cf));
    const end = add(wo.id, 'Fine lavori', 0, { type: 'finish', codes: { 'K-IMP': 'IMPRESA', 'K-AREA': 'GEN' } }); rels.push(R(cf, end));
    rels.push(R(start, loe, 'SS')); rels.push(R(end, loe, 'FF'));
    /* curve personalizzate su 10 righe: trapezoidali, acconto, a fine */
    const cvs = [{ kind: 'preset', id: 'trapezio-20', mode: 'totale' }, { kind: 'libreria', id: 'kcv_trap', mode: 'totale' }, { kind: 'preset', id: 'acconto', mode: 'totale' }, { kind: 'preset', id: 'fine', mode: 'totale' }];
    acts.filter((a) => a.costs.length).filter((a, i) => i % 70 === 3).slice(0, 10).forEach((a, i) => { a.costs[0].curve = U.clone(cvs[i % cvs.length]); });
    /* 30 tavole con revisioni */
    const drawings = [];
    for (let i = 1; i <= 30; i++) {
      const revs = int(rnd, 1, 4), hist = [];
      for (let k = 0; k < revs; k++) hist.push({ rev: String.fromCharCode(65 + k), date: U.isoOf(U.dnOf('2026-01-15') + k * 40 + i) });
      const d = { id: P + '-T' + String(i).padStart(2, '0'), code: ['STR', 'ARC', 'IMP'][i % 3] + '-' + String(i).padStart(3, '0'), title: ['Carpenterie', 'Piante architettoniche', 'Schema impianti'][i % 3] + ' ' + edifici[i % 3][1] + ' tav. ' + i, rev: hist[hist.length - 1].rev, date: hist[hist.length - 1].date, link: '', history: hist };
      if (revs > 3) d.changedAt = d.date;
      drawings.push(d);
    }
    acts.filter((a) => a.type === 'task').forEach((a, i) => { if (i % 9 === 0) a.drawings = [drawings[i % 30].id]; });
    const p = project({
      id: 'pK-polo', code: 'POLO', name: NAMES.polo, work: 'POLO', workName: NAMES.polo, calId: 'kc5', lexicon: { base: 'cos', custom: {} },
      plannedStart: '2026-03-02', dataDate: '2026-03-01', nextCutoff: '2026-03-31', mustFinish: '', contractValue: 0, wbs, activities: acts, rels, drawings, priceList,
      focus: [
        { id: P + '-F1', name: 'Edificio aule', color: 'var(--c-2)', scope: 'progetto', builtIn: false, filter: { logic: 'E', conds: [{ field: 'code_K-AREA', op: '=', value: 'E1' }] }, group: 'wbs', sort: { col: null, dir: 1 }, zoom: 'month' },
        { id: P + '-F2', name: 'Impianti', color: 'var(--c-4)', scope: 'progetto', builtIn: false, filter: { logic: 'E', conds: [{ field: 'name', op: 'contiene', value: 'Impianto' }] }, group: 'wbs', sort: { col: null, dir: 1 }, zoom: 'month' },
        { id: P + '-F3', name: 'Scorrimento entro 10 g', color: 'var(--c-3)', scope: 'progetto', builtIn: false, filter: { logic: 'E', conds: [{ field: 'tf', op: '<=', value: 10 }] }, group: 'none', sort: { col: null, dir: 1 }, zoom: 'week' }
      ]
    });
    const bl = baseline(p, db);
    ['2026-06-30', '2026-07-31', '2026-08-31'].forEach((DD) => aggiorna(p, bl, db, DD, rnd, { store: true }));
    /* una sospensione con ripresa e un'attività divisa */
    const DD = U.dnOf(p.dataDate);
    const going = p.activities.filter((a) => a.as && !a.af && a.type === 'task' && a.rd > 4 && !a.susp);
    const su = going[0];
    if (su) su.susp = { from: U.isoOf(DD - 2), to: U.isoOf(DD + 12) };
    const sp = going[1];
    if (sp) {
      const nw = U.clone(sp), done = sp.pct / 100, i = p.activities.indexOf(sp);
      Object.assign(nw, { id: sp.id + 'R', code: sp.code + '-2', name: sp.name + ' (ripresa)', od: sp.rd, pct: 0, splitFrom: sp.id, steps: [], notes: [] });
      delete nw.as; delete nw.af; delete nw.rd; delete nw.susp;
      nw.costs = sp.costs.map((l) => Object.assign({}, l, { id: l.id + 'R', qty: r2(l.qty * (1 - done)), qtyDone: 0, actual: 0 }));
      nw.rev = sp.rev.map((l) => Object.assign({}, l, { id: l.id + 'R', qty: r2(l.qty * (1 - done)), qtyDone: 0 }));
      nw.assign = sp.assign.map((x) => Object.assign({}, x, { id: x.id + 'R', bud: r2(x.bud - x.act), act: 0, rem: x.rem }));
      sp.costs.forEach((l) => { l.qty = l.qtyDone; }); sp.rev.forEach((l) => { l.qty = l.qtyDone; }); sp.assign.forEach((x) => { x.bud = x.act; x.rem = 0; });
      sp.af = p.dataDate; sp.rd = 0; sp.pct = 100; sp.od = Math.max(1, DD - U.dnOf(sp.as) + 1);
      p.activities.splice(i + 1, 0, nw);
      p.rels.forEach((l) => { if (l.pred === sp.id) l.pred = nw.id; });
      p.rels.push(R(sp.id, nw.id, 'FS', 5));
    }
    /* rischi: 12 tra issue, minacce e opportunità; 2 varianti */
    const open = p.activities.filter((a) => !a.as && a.type === 'task');
    const on = (i) => i % 2 === 0;
    p.issues = [['Ritardo consegna acciaio', 'Alta', 8, 12000], ['Interferenza sottoservizi', 'Media', 5, 6000], ['Richiesta di varianti dalla scuola', 'Media', 0, 15000], ['Infiltrazioni in copertura', 'Bassa', 0, 4000]].map(([t, prio, days, c], i) => ({ id: 'KP-I' + (i + 1), title: t, prio, status: 'Aperto', owner: 'Direzione lavori', source: 'manuale', created: '2026-08-' + String(10 + i), actId: open[i * 20].id, on: on(i), impact: { days, cost: c, actId: open[i * 20].id } }));
    p.risks = [['Maltempo invernale sui getti', 'minaccia', 60, 10, 20000], ['Ritardo serramenti', 'minaccia', 40, 15, 18000], ['Fallimento di un subappaltatore', 'minaccia', 20, 20, 60000], ['Prezzi dell\'acciaio in aumento', 'minaccia', 50, 0, 35000], ['Collaudi impianti ripetuti', 'minaccia', 30, 6, 8000],
      ['Prefabbricati al posto del getto', 'opportunità', 50, 10, 25000], ['Seconda gru disponibile', 'opportunità', 40, 8, 6000], ['Riuso delle casseforme', 'opportunità', 70, 0, 12000]].map(([t, type, prob, days, c], i) => {
      const a = open[10 + i * 25];
      return { id: 'KP-R' + (i + 1), title: t, type, p: 3, i: 3, response: type === 'minaccia' ? 'Mitigate' : 'Exploit', owner: 'Pianificazione', note: '', acts: [a.id], status: 'Aperto', on: on(i), prob, impact: { days, cost: c, actId: days ? a.id : '' } };
    });
    p.changes = [{ id: 'KP-V1', type: 'Variante', title: 'Laboratorio di informatica aggiuntivo', amount: 85000, status: 'Approvata', date: '2026-07-20' }, { id: 'KP-V2', type: 'Variante', title: 'Pannelli fotovoltaici sulla palestra', amount: 120000, status: 'Proposta', date: '2026-08-25' }];
    sched(p, db);
    return [p, bl, study(p, db)];
  }

  /* ---------- Piattaforma gestionale web (sezione 4) ---------- */
  function software(db, rnd) {
    const P = 'KS';
    const wbs = [{ id: P + '-W', code: 'PGW', name: 'Piattaforma gestionale web', parent: null }];
    const W = (code, name, parent) => { const w = { id: P + '-W' + code, code, name, parent: parent || P + '-W' }; wbs.push(w); return w.id; };
    const acts = [], rels = [];
    let n = 0;
    const add = (wbsId, name, od, o) => { n++; const id = P + String(n).padStart(3, '0'); acts.push(A(id, 'S' + String(n * 10).padStart(4, '0'), name, wbsId, Object.assign({ od, calId: 'kcSw' }, o || {}))); return acts[acts.length - 1]; };
    const res = (a, ids, curve) => ids.forEach((r, i) => a.assign.push(asg(a.id + '-a' + i, r, 8, a.od, curve ? { curve: U.clone(curve) } : {})));
    const chain = (list) => { for (let i = 1; i < list.length; i++) rels.push(R(list[i - 1].id, list[i].id)); };
    const trap = { kind: 'preset', id: 'trapezio-10', mode: 'totale' };
    const st = add(W('AVV', 'Avvio'), 'Avvio del progetto', 0, { type: 'start' });
    const wAvv = P + '-WAVV';
    const avvio = ['Riunione di avvio', 'Piano di progetto', 'Piano della qualità', 'Analisi dei rischi'].map((t, i) => { const a = add(wAvv, t, [1, 5, 3, 2][i]); res(a, ['ks_pm']); return a; });
    chain([st].concat(avvio));
    const wAn = W('ANA', 'Analisi dei requisiti');
    const an = ['Interviste agli utenti', 'Analisi dei processi', 'Requisiti funzionali', 'Requisiti non funzionali', 'Casi d\'uso', 'Prototipo delle schermate', 'Revisione con il cliente', 'Documento dei requisiti', 'Analisi delle integrazioni', 'Modello dei dati', 'Stima di dettaglio'].map((t) => { const a = add(wAn, t, int(rnd, 3, 8)); res(a, t.includes('schermate') ? ['ks_ux'] : ['ks_an']); return a; });
    chain([avvio[avvio.length - 1]].concat(an.slice(0, 8)));
    rels.push(R(an[3], an[8], 'SS', 2)); rels.push(R(an[8], an[9])); rels.push(R(an[9], an[10])); rels.push(R(an[7], an[10], 'FF', 0));
    const reqOk = add(wAn, 'Documento dei requisiti approvato', 0, { type: 'finish' }); rels.push(R(an[7], reqOk)); rels.push(R(an[10], reqOk));
    const wAr = W('ARC', 'Architettura');
    const ar = ['Scelte tecnologiche', 'Architettura dei servizi', 'Sicurezza e accessi', 'Ambienti di sviluppo e prova', 'Pipeline di rilascio', 'Schema della base dati', 'Linee guida di sviluppo', 'Prova di fattibilità', 'Revisione dell\'architettura'].map((t) => { const a = add(wAr, t, int(rnd, 3, 7)); res(a, ['ks_arc']); return a; });
    chain([reqOk].concat(ar));
    const arcOk = add(wAr, 'Architettura approvata', 0, { type: 'finish' }); rels.push(R(ar[ar.length - 1], arcOk));
    const wSv = W('SVI', 'Sviluppo');
    const MODS = ['Anagrafiche', 'Ordini', 'Magazzino', 'Fatturazione'];
    const SPR = ['Progettazione di dettaglio', 'Sviluppo dei servizi', 'Sviluppo dell\'interfaccia', 'Revisione del codice', 'Test unitari', 'Integrazione', 'Demo dello sprint', 'Correzioni'];
    const modEnd = [];
    MODS.forEach((m, mi) => {
      const wm = W('M' + (mi + 1), 'Modulo ' + m, wSv);
      let prev = arcOk;
      for (let s = 1; s <= 3; s++) {
        const ws = W('M' + (mi + 1) + 'S' + s, 'Sprint ' + s, wm);
        const sp = SPR.map((t, k) => { const a = add(ws, t + ' - ' + m + ' sprint ' + s, [2, 6, 6, 2, 3, 2, 1, 2][k]); res(a, k === 2 ? ['ks_dev' + ((mi % 4) + 1), 'ks_ux'] : k === 4 || k === 6 ? ['ks_tst' + ((mi % 2) + 1)] : ['ks_dev' + ((mi % 4) + 1)], k === 1 || k === 2 ? trap : null); return a; });
        rels.push(R(prev.id, sp[0].id, 'FS', mi && s === 1 ? mi * 5 : 0)); rels.push(R(sp[0].id, sp[1].id)); rels.push(R(sp[0].id, sp[2].id, 'SS', 1)); rels.push(R(sp[1].id, sp[3].id)); rels.push(R(sp[2].id, sp[3].id));
        rels.push(R(sp[3].id, sp[4].id)); rels.push(R(sp[4].id, sp[5].id)); rels.push(R(sp[5].id, sp[6].id)); rels.push(R(sp[6].id, sp[7].id));
        prev = sp[7];
      }
      const ok = add(wm, 'Modulo ' + m + ' pronto', 0, { type: 'finish' }); rels.push(R(prev.id, ok.id)); modEnd.push(ok);
    });
    const wT = W('TST', 'Test di sistema');
    const ts = ['Piano di test', 'Dati di prova', 'Test funzionali', 'Test delle integrazioni', 'Test di carico', 'Test di sicurezza', 'Test di accessibilità', 'Correzione dei difetti', 'Test di regressione', 'Rapporto di test'].map((t) => { const a = add(wT, t, int(rnd, 3, 8)); res(a, ['ks_tst1', 'ks_tst2']); return a; });
    rels.push(R(an[7].id, ts[0].id)); rels.push(R(ts[0].id, ts[1].id)); modEnd.forEach((x) => rels.push(R(x.id, ts[2].id))); chain(ts.slice(2)); rels.push(R(ts[1].id, ts[2].id));
    const wC = W('COL', 'Collaudo con il cliente');
    const co = ['Preparazione del collaudo', 'Collaudo funzionale', 'Verbale delle osservazioni', 'Correzioni post collaudo', 'Verifica finale'].map((t) => { const a = add(wC, t, int(rnd, 2, 6)); res(a, ['ks_pm', 'ks_tst1']); return a; });
    chain([ts[ts.length - 1]].concat(co));
    const colOk = add(wC, 'Collaudo superato', 0, { type: 'finish' }); rels.push(R(co[co.length - 1].id, colOk.id));
    const wR = W('RIL', 'Rilascio');
    const ri = ['Piano di rilascio', 'Migrazione dei dati', 'Configurazione della produzione', 'Prove in produzione'].map((t) => { const a = add(wR, t, int(rnd, 2, 5)); res(a, ['ks_arc', 'ks_dev1']); return a; });
    rels.push(R(colOk.id, ri[0].id)); chain(ri);
    const rel = add(wR, 'Rilascio in produzione', 0, { type: 'finish', cstr: { t: 'FNLT', d: '2027-06-30' } }); rels.push(R(ri[ri.length - 1].id, rel.id));
    const wF = W('FOR', 'Formazione');
    const fo = ['Materiale didattico', 'Formazione dei referenti', 'Formazione degli utenti', 'Affiancamento all\'avvio', 'Manuale d\'uso'].map((t) => { const a = add(wF, t, int(rnd, 3, 6)); res(a, ['ks_an']); return a; });
    rels.push(R(colOk.id, fo[0].id, 'SS', 0)); rels.push(R(co[1].id, fo[0].id)); chain(fo.slice(0, 3)); rels.push(R(rel.id, fo[3].id)); rels.push(R(fo[2].id, fo[4].id, 'SS', 2));
    const avv = add(wF, 'Avviamento', 0, { type: 'finish' }); rels.push(R(fo[3].id, avv.id)); rels.push(R(fo[4].id, avv.id));
    const wG = W('GES', 'Gestione del progetto');
    const ges = add(wG, 'Gestione e coordinamento', 0, { type: 'loe' }); ges.assign.push(asg(ges.id + '-a', 'ks_pm', 4, 1));
    rels.push(R(st.id, ges.id, 'SS')); rels.push(R(avv.id, ges.id, 'FF'));
    const fin = add(wG, 'Chiusura del progetto', 0, { type: 'finish' }); rels.push(R(avv.id, fin.id));
    /* ricavi: contratto a corpo per consegne */
    const priceList = [{ id: 'KS-V1', code: 'DOC-REQ', desc: 'Documento dei requisiti', um: 'a corpo', price: 60000 }].concat(MODS.map((m, i) => ({ id: 'KS-V' + (i + 2), code: 'MOD-' + (i + 1), desc: 'Modulo ' + m, um: 'a corpo', price: 95000 }))).concat([{ id: 'KS-V6', code: 'COLL', desc: 'Collaudo', um: 'a corpo', price: 40000 }, { id: 'KS-V7', code: 'AVV', desc: 'Avviamento', um: 'a corpo', price: 30000 }]);
    reqOk.rev.push({ id: reqOk.id + '-r', itemId: 'KS-V1', qty: 1, curve: 'attivita' });
    modEnd.forEach((a, i) => a.rev.push({ id: a.id + '-r', itemId: 'KS-V' + (i + 2), qty: 1, curve: 'attivita' }));
    colOk.rev.push({ id: colOk.id + '-r', itemId: 'KS-V6', qty: 1, curve: 'attivita' });
    avv.rev.push({ id: avv.id + '-r', itemId: 'KS-V7', qty: 1, curve: 'attivita' });
    const p = project({
      id: 'pK-software', code: 'PGW', name: NAMES.software, work: 'PGW', workName: NAMES.software, calId: 'kcSw', lexicon: { base: 'pm', custom: {} },
      plannedStart: '2026-05-04', dataDate: '2026-05-01', nextCutoff: '2026-05-31', contractValue: 500000, wbs, activities: acts, rels, priceList
    });
    p.risks = [
      { id: 'KS-R1', title: 'Requisiti instabili', type: 'minaccia', p: 4, i: 3, response: 'Mitigate', owner: 'Capo progetto', note: 'Revisioni settimanali con il cliente.', acts: [an[2].id], status: 'Aperto', on: true, prob: 60, impact: { days: 10, cost: 15000, actId: an[2].id } },
      { id: 'KS-R2', title: 'Integrazione con il sistema contabile esterno', type: 'minaccia', p: 3, i: 4, response: 'Mitigate', owner: 'Architetto', note: '', acts: [ts[3].id], status: 'Aperto', on: true, prob: 40, impact: { days: 8, cost: 12000, actId: ts[3].id } },
      { id: 'KS-R3', title: 'Uscita di uno sviluppatore', type: 'minaccia', p: 2, i: 4, response: 'Accept', owner: 'Capo progetto', note: '', acts: [], status: 'Aperto', on: false, prob: 20, impact: { days: 5, cost: 10000, actId: '' } },
      { id: 'KS-O1', title: 'Riuso di componenti esistenti', type: 'opportunità', p: 3, i: 3, response: 'Exploit', owner: 'Architetto', note: '', acts: [], status: 'Aperto', on: true, prob: 50, impact: { days: 6, cost: 9000, actId: '' } }
    ];
    const bl = baseline(p, db);
    ['2026-07-31', '2026-09-30'].forEach((DD) => aggiorna(p, bl, db, DD, rnd, { store: true }));
    /* le opportunità sui moduli puntano a un'attività non ancora iniziata */
    const todo = p.activities.find((a) => !a.as && a.type === 'task' && a.name.startsWith('Sviluppo dei servizi'));
    if (todo) { p.risks[3].impact.actId = todo.id; p.risks[3].acts = [todo.id]; }
    const r2a = p.activities.find((a) => a.id === p.risks[0].impact.actId);
    if (r2a && r2a.af) { const t2 = p.activities.find((a) => !a.as && a.type === 'task'); p.risks[0].impact.actId = t2.id; p.risks[0].acts = [t2.id]; }
    sched(p, db);
    return [p, bl];
  }

  /* ---------- Convegno nazionale di due giorni (sezione 5) ---------- */
  function convegno(db, rnd) {
    const P = 'KC';
    const wbs = [{ id: P + '-W', code: 'CNV', name: 'Convegno nazionale', parent: null }];
    const W = (code, name, parent) => { const w = { id: P + '-W' + code, code, name, parent: parent || P + '-W' }; wbs.push(w); return w.id; };
    const acts = [], rels = [];
    let n = 0;
    const add = (wbsId, name, od, o) => { n++; const id = P + String(n).padStart(3, '0'); acts.push(A(id, 'C' + String(n * 10).padStart(4, '0'), name, wbsId, Object.assign({ od }, o || {}))); return acts[acts.length - 1]; };
    const chain = (list) => { for (let i = 1; i < list.length; i++) rels.push(R(list[i - 1].id, list[i].id)); };
    const st = add(W('GEN', 'Generale'), 'Avvio dell\'organizzazione', 0, { type: 'start' });
    const wP = W('PRG', 'Programma e relatori');
    const prg = ['Tema e comitato scientifico', 'Bozza del programma', 'Inviti ai relatori', 'Conferma relatori', 'Programma definitivo', 'Raccolta delle presentazioni', 'Logistica dei relatori'].map((t) => add(wP, t, int(rnd, 4, 9)));
    chain([st].concat(prg.slice(0, 5))); rels.push(R(prg[4].id, prg[5].id, 'SS', 10)); rels.push(R(prg[3].id, prg[6].id));
    const wS = W('SED', 'Sede e logistica');
    const sed = ['Ricerca della sede', 'Sopralluoghi', 'Contratto con la sede', 'Alberghi convenzionati', 'Trasporti', 'Catering', 'Impianti audio e video'].map((t) => add(wS, t, int(rnd, 5, 12)));
    chain([st].concat(sed.slice(0, 3))); rels.push(R(sed[2].id, sed[3].id)); rels.push(R(sed[2].id, sed[4].id, 'SS', 5)); rels.push(R(sed[2].id, sed[5].id, 'SS', 10)); rels.push(R(sed[2].id, sed[6].id, 'SS', 10));
    sed[2].costs.push(cost(sed[2].id + '-c', 'Affitto della sede: acconto 30% e saldo', 'a corpo', 1, 36000, { curve: { kind: 'preset', id: 'acconto', mode: 'totale' }, kind: 'Servizio' }));
    sed[5].costs.push(cost(sed[5].id + '-c', 'Catering per due giorni', 'pasti', 600, 38, { curve: { kind: 'preset', id: 'fine', mode: 'totale' }, kind: 'Servizio' }));
    sed[4].costs.push(cost(sed[4].id + '-c', 'Navette', 'a corpo', 1, 6500, { kind: 'Servizio' }));
    sed[6].costs.push(cost(sed[6].id + '-c', 'Noleggio audio e video', 'a corpo', 1, 9800, { kind: 'Servizio' }));
    const wC = W('COM', 'Comunicazione');
    const com = ['Identità visiva', 'Sito del convegno', 'Piano dei contenuti', 'Campagna sui social', 'Ufficio stampa', 'Stampa dei materiali'].map((t) => add(wC, t, int(rnd, 5, 15)));
    rels.push(R(prg[1].id, com[0].id)); chain(com.slice(0, 2)); rels.push(R(com[1].id, com[2].id, 'SS', 3)); rels.push(R(com[2].id, com[3].id, 'SS', 5)); rels.push(R(com[3].id, com[4].id, 'FF', 5)); rels.push(R(prg[4].id, com[5].id));
    com[0].costs.push(cost(com[0].id + '-c', 'Progetto grafico', 'a corpo', 1, 4500, { kind: 'Servizio' }));
    com[1].costs.push(cost(com[1].id + '-c', 'Sito e iscrizioni in rete', 'a corpo', 1, 7200, { kind: 'Servizio' }));
    com[5].costs.push(cost(com[5].id + '-c', 'Stampa dei materiali', 'copie', 400, 12.5, { kind: 'Materiale' }));
    const inviti = add(wC, 'Invio degli inviti', 0, { type: 'finish' }); rels.push(R(com[1].id, inviti.id)); rels.push(R(prg[4].id, inviti.id));
    const wI = W('ISC', 'Iscrizioni');
    const isc = ['Apertura delle iscrizioni', 'Raccolta delle iscrizioni', 'Solleciti', 'Gestione dei pagamenti'].map((t, i) => add(wI, t, [1, 45, 15, 45][i]));
    rels.push(R(inviti.id, isc[0].id)); rels.push(R(isc[0].id, isc[1].id)); rels.push(R(isc[1].id, isc[2].id, 'SS', 25)); rels.push(R(isc[1].id, isc[3].id, 'SS', 0)); rels.push(R(isc[1].id, isc[3].id, 'FF', 5));
    const chiusIsc = add(wI, 'Chiusura delle iscrizioni', 0, { type: 'finish' }); rels.push(R(isc[1].id, chiusIsc.id));
    const wSp = W('SPO', 'Sponsor');
    const spo = ['Proposta agli sponsor', 'Trattative', 'Contratti con gli sponsor', 'Materiali degli sponsor'].map((t) => add(wSp, t, int(rnd, 8, 20)));
    rels.push(R(prg[1].id, spo[0].id)); chain(spo);
    const wA = W('ALL', 'Allestimento');
    const all = ['Progetto dell\'allestimento', 'Noleggio arredi', 'Segnaletica', 'Montaggio dell\'allestimento', 'Prove tecniche'].map((t, i) => add(wA, t, [5, 3, 3, 1, 1][i], i >= 3 ? { calId: 'kcEv' } : {}));
    rels.push(R(sed[2].id, all[0].id)); chain(all.slice(0, 3)); rels.push(R(all[2].id, all[3].id)); rels.push(R(all[3].id, all[4].id)); rels.push(R(com[5].id, all[3].id)); rels.push(R(spo[3].id, all[3].id));
    all[1].costs.push(cost(all[1].id + '-c', 'Arredi e stand', 'a corpo', 1, 8400, { kind: 'Servizio' }));
    const wE = W('SVO', 'Svolgimento');
    const w1 = W('G1', 'Giorno 1', wE), w2 = W('G2', 'Giorno 2', wE);
    const g1 = add(w1, 'Giorno 1: sessioni plenarie', 1, { calId: 'kcEv', cstr: { t: 'MSO', d: '2027-03-13' } });
    const g1b = add(w1, 'Giorno 1: sessioni parallele', 1, { calId: 'kcEv' });
    const g2 = add(w2, 'Giorno 2: tavole rotonde', 1, { calId: 'kcEv', cstr: { t: 'MSO', d: '2027-03-14' } });
    const g2b = add(w2, 'Giorno 2: chiusura dei lavori', 1, { calId: 'kcEv' });
    rels.push(R(all[4].id, g1.id)); rels.push(R(g1.id, g1b.id, 'SS')); rels.push(R(g1.id, g2.id)); rels.push(R(g2.id, g2b.id, 'SS')); rels.push(R(prg[5].id, g1.id)); rels.push(R(chiusIsc.id, g1.id)); rels.push(R(sed[3].id, g1.id)); rels.push(R(sed[4].id, g1.id)); rels.push(R(sed[6].id, all[4].id));
    rels.push(R(sed[5].id, g2b.id, 'FF')); rels.push(R(g1.id, sed[5].id, 'FF', 1)); rels.push(R(prg[6].id, g1.id));
    const wX = W('CHI', 'Chiusura e rendiconto');
    const chi = ['Smontaggio', 'Questionari di gradimento', 'Atti del convegno', 'Rendiconto economico'].map((t, i) => add(wX, t, [1, 10, 20, 10][i], i === 0 ? { calId: 'kcEv' } : {}));
    rels.push(R(g2b.id, chi[0].id)); rels.push(R(g2b.id, chi[1].id)); rels.push(R(g2b.id, chi[2].id)); rels.push(R(chi[1].id, chi[3].id)); rels.push(R(chi[2].id, chi[3].id, 'FF', 0));
    const fin = add(wX, 'Fine del convegno', 0, { type: 'finish' }); rels.push(R(chi[3].id, fin.id));
    /* altre attività per arrivare al dettaglio di un vero convegno */
    const extra = [[wP, 'Moderatori delle sessioni', prg[3]], [wP, 'Premi e riconoscimenti', prg[4]], [wS, 'Permessi e assicurazioni', sed[2]], [wS, 'Accoglienza e guardaroba', sed[2]], [wC, 'Comunicati stampa', com[4]], [wC, 'Newsletter agli iscritti', isc[0]], [wI, 'Badge e kit di benvenuto', chiusIsc], [wI, 'Elenco dei partecipanti', chiusIsc], [wSp, 'Spazi espositivi', spo[2]], [wA, 'Rete senza fili per i partecipanti', all[0]], [wX, 'Ringraziamenti a relatori e sponsor', g2b], [wX, 'Archivio delle foto', g2b]];
    extra.forEach(([w, t, pr]) => { const a = add(w, t, int(rnd, 3, 8)); rels.push(R(pr.id, a.id)); if (!t.startsWith('Ring') && !t.startsWith('Arch') && !t.startsWith('Newsletter') && !t.startsWith('Comunicati')) rels.push(R(a.id, g1.id)); });
    /* ricavi: quote di iscrizione (300 attese) e tre sponsor */
    const priceList = [{ id: 'KC-P1', code: 'ISCR', desc: 'Quota di iscrizione', um: 'iscritti', price: 250 }, { id: 'KC-P2', code: 'SP-ORO', desc: 'Sponsor oro', um: 'contratto', price: 25000 }, { id: 'KC-P3', code: 'SP-ARG', desc: 'Sponsor argento', um: 'contratto', price: 15000 }, { id: 'KC-P4', code: 'SP-BRO', desc: 'Sponsor bronzo', um: 'contratto', price: 8000 }];
    isc[1].rev.push({ id: isc[1].id + '-r', itemId: 'KC-P1', qty: 300, qtyDone: 0, curve: 'attivita' });
    ['KC-P2', 'KC-P3', 'KC-P4'].forEach((it, i) => spo[2].rev.push({ id: spo[2].id + '-r' + i, itemId: it, qty: 1, curve: 'attivita' }));
    const p = project({
      id: 'pK-convegno', code: 'CNV', name: NAMES.convegno, work: 'CNV', workName: NAMES.convegno, calId: 'kc5', lexicon: { base: 'pm', custom: {} },
      plannedStart: '2026-09-07', dataDate: '2026-09-04', nextCutoff: '2026-09-30', mustFinish: '', contractValue: 0, wbs, activities: acts, rels, priceList
    });
    p.risks = [
      { id: 'KC-R1', title: 'Relatore principale non disponibile', type: 'minaccia', p: 3, i: 4, response: 'Mitigate', owner: 'Comitato scientifico', note: 'Un sostituto già contattato.', acts: [all[0].id], status: 'Aperto', on: true, prob: 30, impact: { days: 25, cost: 5000, actId: all[0].id } },
      { id: 'KC-R2', title: 'Iscrizioni sotto le attese', type: 'minaccia', p: 3, i: 3, response: 'Mitigate', owner: 'Segreteria', note: 'Impatto economico come minori ricavi: 60 iscritti in meno.', acts: [isc[1].id], status: 'Aperto', on: true, prob: 40, impact: { days: 0, cost: 15000, actId: '' } },
      { id: 'KC-O1', title: 'Uno sponsor in più', type: 'opportunità', p: 2, i: 3, response: 'Exploit', owner: 'Segreteria', note: '', acts: [spo[1].id], status: 'Aperto', on: true, prob: 30, impact: { days: 0, cost: 8000, actId: '' } }
    ];
    const bl = baseline(p, db);
    aggiorna(p, bl, db, '2026-11-30', rnd, { store: true });
    /* iscrizioni parziali alla data date */
    isc[1].rev[0].qtyDone = isc[1].as ? 140 : 0;
    /* con le giornate dell'evento fisse, il rischio sul relatore porta lo scorrimento sotto zero nel what-if: i giorni superano lo scorrimento di 8 */
    sched(p, db);
    const tgt = [prg[5], all[0], all[2]].find((a) => !a.af) || all[3];
    const tf = Math.max(0, Number((p.sched.acts[tgt.id] || {}).tf) || 0);
    Object.assign(p.risks[0], { acts: [tgt.id], impact: { days: tf + 8, cost: 5000, actId: tgt.id } });
    return [p, bl];
  }

  /* ---------- Villetta bifamiliare (sezione 2): lo stesso progetto che lo scenario 01 crea a mano ---------- */
  const VIL = [
    ['Scavi e fondazioni', [['Tracciamento', 2, 1200], ['Scavo di sbancamento', 4, 9800], ['Magrone', 2, 3400], ['Getto fondazioni', 5, 25000], ['Impermeabilizzazione fondazioni', 3, 4600]]],
    ['Strutture', [['Pilastri piano terra', 6, 11500], ['Solaio piano terra', 7, 25000], ['Pilastri primo piano', 6, 11500], ['Solaio primo piano', 7, 23500], ['Murature perimetrali', 10, 28000]]],
    ['Copertura', [['Struttura del tetto', 6, 19500], ['Isolamento della copertura', 3, 7200], ['Manto di copertura', 5, 25000], ['Lattonerie', 2, 3900]]],
    ['Impianti', [['Impianto elettrico', 12, 21000], ['Impianto idrico-sanitario', 10, 17500], ['Impianto di riscaldamento', 10, 22000], ['Fotovoltaico', 4, 13500], ['Collaudo impianti', 2, 1800]]],
    ['Finiture', [['Intonaci', 10, 18500], ['Massetti', 5, 8200], ['Pavimenti e rivestimenti', 10, 24500], ['Serramenti', 4, 29000], ['Tinteggiature', 6, 9500], ['Pulizia e consegna', 2, 1600]]]
  ];
  /* lavorazioni che partono sfalsate con la precedente: nome e giorni di ritardo sull'inizio */
  const VIL_SS = { 'Impianto idrico-sanitario': 3, 'Massetti': 6 };
  function villetta(db, rnd) {
    const root = 'KV-W', wbs = [{ id: root, code: 'VIL', name: 'Villetta bifamiliare', parent: null }], acts = [], rels = [], priceList = [];
    const st = A('KV000', 'V0000', 'Inizio lavori', root, { type: 'start' });
    acts.push(st);
    let prev = st, n = 0;
    VIL.forEach(([g, list], gi) => {
      const w = { id: root + (gi + 1), code: String(gi + 1), name: g, parent: root };
      wbs.push(w);
      list.forEach(([name, od, eur]) => {
        n++;
        const a = A('KV' + String(n).padStart(3, '0'), 'V' + String(n * 10).padStart(4, '0'), name, w.id, { od });
        a.costs.push(cost(a.id + '-c', name, 'a corpo', 1, eur));
        /* quindici voci di elenco prezzi, sulle lavorazioni da almeno 9.000 euro */
        if (eur >= 9000 && priceList.length < 15) {
          const k = priceList.length + 1;
          priceList.push({ id: 'KV-P' + k, code: 'V' + String(k).padStart(2, '0'), desc: name, um: 'a corpo', price: Math.round(eur * 1.18 / 100) * 100 });
          a.rev.push({ id: a.id + '-r', itemId: 'KV-P' + k, qty: 1, curve: 'attivita' });
        }
        acts.push(a);
        const lag = VIL_SS[name];
        if (lag) { rels.push(R(prev, a, 'SS', lag)); rels.push(R(prev, a, 'FF', 0)); } else rels.push(R(prev, a));
        prev = a;
      });
    });
    const fin = A('KV999', 'V9990', 'Fine lavori', root, { type: 'finish' });
    acts.push(fin); rels.push(R(prev, fin));
    const p = project({
      id: 'pK-villetta', code: 'VIL', name: NAMES.villetta, work: 'VIL', workName: NAMES.villetta, calId: 'kc5', lexicon: { base: 'cos', custom: {} },
      plannedStart: '2027-03-01', dataDate: '2027-02-28', nextCutoff: '2027-03-31', contractValue: priceList.reduce((t, x) => t + x.price, 0), wbs, activities: acts, rels, priceList
    });
    const bl = baseline(p, db);
    ['2027-03-31', '2027-04-30'].forEach((DD) => aggiorna(p, bl, db, DD, rnd, { store: true }));
    return [p, bl];
  }

  /* ---------- progetto da 3.000 attività ---------- */
  function grande() {
    const p = M.Demo.big(3000, { project: { id: 'pK-grande', code: 'BIG-3000', name: NAMES.grande, work: 'BIG', workName: NAMES.grande, status: 'CURR', epsId: 'eK_c', collaudo: true } });
    return [p];
  }

  const BUILD = { villetta, riferimento, polo, software, convegno, grande };

  /* costruisce progetto e dati comuni; nessuna modifica al database passato. Restituisce { project, projects, shared } (i progetti senza i risultati del calcolo) */
  function build(id, db) {
    db = db || (M.Store && M.Store.db) || {};
    if (!BUILD[id]) throw new Error('progetto di collaudo sconosciuto: ' + id);
    const sh = shared();
    const wdb = withShared(db, sh);
    if (!wdb.calendars.some((c) => c.id === M.CPM.CAL24.id)) wdb.calendars = wdb.calendars.concat([Object.assign({}, M.CPM.CAL24, { collaudo: true })]);
    if (id === 'riferimento') sh.calendars.push(Object.assign({}, M.CPM.CAL24, { collaudo: true }));
    const projects = BUILD[id](wdb, mulberry32(2027));
    projects.forEach((p) => { delete p.sched; p.collaudo = true; p.esempio = id; });
    return { project: projects[0], projects, shared: sh };
  }

  /* aggiunge al database i progetti indicati (tutti se mancano), i dati comuni e il ramo EPS Esempi; restituisce i progetti principali */
  function install(ids, db) {
    const S = M.Store; db = db || S.db;
    ids = ids || IDS;
    const root = (db.eps.find((e) => !e.parent) || {}).id || null;
    EPS.forEach((e, i) => { if (!db.eps.some((x) => x.id === e.id)) db.eps.push(Object.assign({ parent: i ? 'eK' : root, collaudo: true }, e)); });
    db.eps.forEach((e) => { if (e.id === 'eK') e.name = EPS[0].name; });
    const out = [];
    ids.forEach((id) => {
      const b = build(id, db);
      KINDS.forEach((k) => { db[k] = db[k] || []; b.shared[k].forEach((x) => { if (!db[k].some((y) => y.id === x.id)) db[k].push(U.clone(x)); }); });
      if (M.Cal && M.Cal.invalidate) M.Cal.invalidate();
      const ids2 = new Set(b.projects.map((p) => p.id));
      db.projects = db.projects.filter((p) => !ids2.has(p.id));
      b.projects.slice().reverse().forEach((p) => { if (p !== b.project) { S.schedule(p); db.projects.push(p); } });
      S.schedule(b.project); db.projects.push(b.project);
      out.push(b.project);
    });
    return out;
  }
  /* progetti nati da un esempio: quello, la sua baseline e le copie fatte da lì (il codice pK- vale per i dati creati prima del campo esempio) */
  const natoDa = (p, id) => !!p.collaudo && (p.esempio ? p.esempio === id : String(p.id).indexOf('pK-' + id) === 0);
  /* progetto principale di un esempio, se è caricato */
  const loaded = (id, db) => ((db || M.Store.db).projects.find((p) => p.id === 'pK-' + id) || null);
  /* toglie i progetti degli esempi indicati (tutti se manca l'elenco); con l'ultimo se ne vanno anche il ramo EPS e i dati comuni che nessun altro progetto usa */
  function remove(db, ids) {
    const S = M.Store; db = db || S.db;
    const via = new Set(db.projects.filter((p) => p.collaudo && (!ids || ids.some((id) => natoDa(p, id)))).map((p) => p.id));
    db.projects = db.projects.filter((p) => !via.has(p.id));
    db.projects.forEach((p) => { Object.keys(p.baselines || {}).forEach((k) => { if (via.has(p.baselines[k])) p.baselines[k] = ''; }); });
    if (!db.projects.some((p) => p.collaudo)) {
      const eps = new Set(db.projects.map((p) => p.epsId));
      if (!EPS.some((e) => eps.has(e.id))) db.eps = db.eps.filter((e) => !e.collaudo && !EPS.some((x) => x.id === e.id));
      const used = new Set();
      db.projects.forEach((p) => { used.add(p.calId); p.activities.forEach((a) => { if (a.calId) used.add(a.calId); (a.assign || []).forEach((x) => used.add(x.resId)); Object.keys(a.codes || {}).forEach((k) => used.add(k)); }); });
      KINDS.forEach((k) => { db[k] = (db[k] || []).filter((x) => !x.collaudo || used.has(x.id)); });
    }
    if (M.Cal && M.Cal.invalidate) M.Cal.invalidate();
    if (!db.projects.some((p) => p.id === db.activeProject)) db.activeProject = (db.projects.find((p) => p.status === 'CURR') || db.projects[0] || {}).id;
    return via.size;
  }

  M.Collaudo = { IDS, NAMES, ESEMPI, ESPERTO, INFO, build, install, remove, loaded, mulberry32 };
})(window.M = window.M || {});
