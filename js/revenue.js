/* meridian - ricavi, produzione (SIL), produzione programmata e margine */
(function (M) {
  'use strict';
  const U = M.U;

  const calOf = (db, p, a) => (db.calendars || []).find((c) => c.id === (a && a.calId)) || (db.calendars || []).find((c) => c.id === p.calId) || M.CPM.DEFAULT_CAL;
  const itemOf = (p, id) => (p.priceList || []).find((x) => x.id === id) || null;
  const hasDone = (l) => l.qtyDone !== undefined && l.qtyDone !== null && l.qtyDone !== '';

  /* riga di ricavo: importo = quantità contrattuale × prezzo; prodotto = quantità eseguita × prezzo, oppure importo × % fisica / 100 (fromPct) */
  function line(l, p, a, sres, db) {
    db = db || M.Store.db;
    const item = itemOf(p, l.itemId);
    const price = item ? Number(item.price) || 0 : 0;
    const amount = (Number(l.qty) || 0) * price;
    const fromPct = !hasDone(l);
    const pct = a ? M.Costs.actPct(a, sres, db) : 0;
    const prod = fromPct ? (amount * pct) / 100 : (Number(l.qtyDone) || 0) * price;
    const qtyDone = fromPct ? ((Number(l.qty) || 0) * pct) / 100 : Number(l.qtyDone) || 0;
    return { item, price, amount, prod, fromPct, qtyDone };
  }

  /* somme di un'attività */
  function activity(a, p, sres, db) {
    let amount = 0, prod = 0;
    const lines = (a.rev || []).map((l) => { const r = line(l, p, a, sres, db); amount += r.amount; prod += r.prod; return r; });
    return { amount, prod, lines };
  }

  const variantsOf = (p) => U.sum((p.changes || []).filter((c) => c.status === 'Approvata'), (c) => Number(c.amount) || 0);
  const withLines = (p) => (p.activities || []).some((a) => a.type !== 'wbs' && (a.rev || []).length);

  /* distribuisce l'importo di ogni riga sulle date della baseline dell'attività (sulle correnti se manca) con la curva della riga; cb(giorno, valore) */
  function spreadPlan(p, ctx, db, cb) {
    const s = (ctx && ctx.s) || p.sched || { acts: {} };
    const bls = ctx && ctx.bls;
    (p.activities || []).forEach((a) => {
      if (a.type === 'wbs' || !(a.rev || []).length) return;
      const r = (bls && bls.acts[a.id]) || (s.acts || {})[a.id]; if (!r) return;
      const cal = calOf(db, p, a);
      a.rev.forEach((l) => { const amt = line(l, p, a, (s.acts || {})[a.id], db).amount; if (amt) M.Costs.spread(amt, r.es, r.ef, cal, M.Costs.totalCurve(db, a, l.curve), cb); });
    });
  }

  /* prodotto stimato per giorno: il prodotto di ogni riga distribuito in modo costante tra inizio reale e fine reale (o data date) */
  function spreadDone(p, ctx, db, cb) {
    const s = (ctx && ctx.s) || p.sched || { acts: {} };
    const DD = U.dnOf(p.dataDate);
    (p.activities || []).forEach((a) => {
      if (a.type === 'wbs' || !(a.rev || []).length || !a.as) return;
      const cal = calOf(db, p, a); const s0 = U.dnOf(a.as), e0 = a.af ? U.dnOf(a.af) + 1 : DD + 1;
      const prod = activity(a, p, (s.acts || {})[a.id], db).prod;
      if (prod) M.Costs.spread(prod, s0, Math.max(s0 + 1, e0), cal, 'costante', cb);
    });
  }

  /* valore guadagnato per giorno, distribuito come spreadDone: serve alla parte del contratto da ripartire */
  function spreadEarned(p, ctx, db, cb) {
    const per = (ctx.ev || {}).per || {}, DD = U.dnOf(p.dataDate);
    (p.activities || []).forEach((a) => {
      const v = (per[a.id] || {}).ev; if (!v || !a.as) return;
      const s0 = U.dnOf(a.as), e0 = a.af ? U.dnOf(a.af) + 1 : DD + 1;
      M.Costs.spread(v, s0, Math.max(s0 + 1, e0), calOf(db, p, a), 'costante', cb);
    });
  }

  /* totali del progetto: ricavi, produzione alla data, produzione programmata, margine */
  function project(p, ctx, db) {
    db = db || M.Store.db;
    ctx = ctx || {};
    const ev = ctx.ev || {};
    const s = ctx.s || p.sched || { acts: {} };
    let fromLines = 0, prodLines = 0;
    (p.activities || []).forEach((a) => { if (a.type === 'wbs') return; const r = activity(a, p, (s.acts || {})[a.id], db); fromLines += r.amount; prodLines += r.prod; });
    const contract = Number(p.contractValue) || 0, variants = variantsOf(p);
    const lines = withLines(p);
    const BAC = Number(ev.BAC) || 0;
    /* parte del contratto ancora senza righe: resta nei ricavi, stimata come quando non ci sono righe (differenze fino allo 0,50% del contratto: arrotondamenti) */
    const open = lines && contract - fromLines > contract * 0.005 ? contract - fromLines : 0;
    const total = lines ? fromLines + open + variants : contract + variants;
    const estimated = !lines;
    const openProd = BAC ? (open * (Number(ev.EV) || 0)) / BAC : 0;
    const prod = lines ? prodLines + openProd : BAC ? (total * (Number(ev.EV) || 0)) / BAC : 0;
    let prodPlan;
    if (lines) { const DD = U.dnOf(p.dataDate); prodPlan = 0; spreadPlan(p, ctx, db, (d, v) => { if (d <= DD) prodPlan += v; }); if (open && BAC) prodPlan += (open * (Number(ev.PV) || 0)) / BAC; }
    else prodPlan = BAC ? (total * (Number(ev.PV) || 0)) / BAC : 0;
    const EAC = Number(ev.EAC) || 0, AC = Number(ev.AC) || 0;
    const margin = total - EAC;
    const out = { fromLines, contract, variants, total, prod, prodPlan, margin, marginPct: total ? (margin / total) * 100 : null, marginToDate: prod - AC, estimated, open, openProd };
    /* le righe superano il contratto: valgono le righe, con un avviso */
    if (lines && contract && fromLines - contract > contract * 0.005) out.warning = { diff: fromLines - contract, pct: ((fromLines - contract) / contract) * 100 };
    return out;
  }

  /* serie per periodo (mese): programmata e prodotta, del periodo e cumulate; i periodi storicizzati tengono il valore salvato */
  function curve(p, ctx, db) {
    db = db || M.Store.db;
    ctx = ctx || {};
    const tot = project(p, ctx, db);
    const DD = U.dnOf(p.dataDate), ddKey = U.monthKey(DD);
    const plan = new Map(), done = new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    if (!tot.estimated) {
      spreadPlan(p, ctx, db, (d, v) => add(plan, U.monthKey(d), v));
      spreadDone(p, ctx, db, (d, v) => add(done, U.monthKey(d), v));
    }
    /* senza righe tutto il contratto, con le righe la parte da ripartire: come il valore pianificato */
    const est = tot.estimated ? tot.total : tot.open;
    if (est && ctx.ev && ctx.ev.BAC) {
      const k = est / ctx.ev.BAC;
      if (tot.open) spreadEarned(p, ctx, db, (d, v) => add(done, U.monthKey(d), v * k));
      const pv = new Map(); M.Costs.plannedSpread(ctx.bl || p, ctx.bls || ctx.s || p.sched, db, undefined, pv);
      pv.forEach((v, key) => add(plan, key, v * k));
    }
    const hist = new Map((p.periodHistory || []).filter((h) => h.end).map((h) => [U.monthKey(U.dnOf(h.end)), h]));
    const keys = [...plan.keys(), ...done.keys(), ...hist.keys(), ddKey];
    const k0 = Math.min(...keys), k1 = Math.max(...keys);
    const k = ctx.ev && ctx.ev.BAC ? tot.total / ctx.ev.BAC : 0;
    const rows = [];
    let cPlan = 0, cDone = 0, prev = 0;
    for (let key = k0; key <= k1; key++) {
      cPlan += plan.get(key) || 0;
      const row = { key, plan: plan.get(key) || 0, planCum: cPlan, prod: null, prodCum: null, stored: false };
      if (key < ddKey) {
        cDone += done.get(key) || 0;
        const h = hist.get(key);
        if (h) { row.prodCum = h.prod !== undefined ? h.prod : tot.estimated ? (h.ev || 0) * k : cDone; row.stored = true; }
        else if (!tot.estimated) row.prodCum = cDone;
      } else if (key === ddKey) row.prodCum = tot.prod;
      if (row.prodCum !== null) { row.prod = row.prodCum - prev; prev = row.prodCum; }
      rows.push(row);
    }
    return rows;
  }

  /* aggregazioni: per WBS (ricavi, prodotto, costo a vita intera, margine) o per voce dell'elenco prezzi */
  function aggregate(p, ctx, dim, db) {
    db = db || M.Store.db;
    ctx = ctx || {};
    const s = ctx.s || p.sched || { acts: {} };
    const rows = new Map();
    if (dim === 'voce') {
      (p.priceList || []).forEach((it) => rows.set(it.id, { k: it.id, code: it.code, label: it.desc, um: it.um, price: Number(it.price) || 0, qty: 0, qtyDone: 0, amount: 0, prod: 0, acts: [] }));
      (p.activities || []).forEach((a) => (a.rev || []).forEach((l) => {
        const r = rows.get(l.itemId); if (!r) return;
        const x = line(l, p, a, (s.acts || {})[a.id], db);
        r.qty += Number(l.qty) || 0; r.qtyDone += x.qtyDone; r.amount += x.amount; r.prod += x.prod; if (!r.acts.includes(a.id)) r.acts.push(a.id);
      }));
      return [...rows.values()].filter((r) => r.amount || r.qty || r.acts.length).map((r) => Object.assign(r, { pct: r.amount ? (r.prod / r.amount) * 100 : 0 }));
    }
    const wbsName = new Map((p.wbs || []).map((w) => [w.id, w.code + ' ' + w.name]));
    (p.activities || []).forEach((a) => {
      if (a.type === 'wbs') return;
      const r = activity(a, p, (s.acts || {})[a.id], db);
      const c = M.Costs.actCost(a, db);
      if (!rows.has(a.wbsId)) rows.set(a.wbsId, { k: a.wbsId, label: wbsName.get(a.wbsId) || a.wbsId, amount: 0, prod: 0, eac: 0 });
      const w = rows.get(a.wbsId); w.amount += r.amount; w.prod += r.prod; w.eac += c.atc;
    });
    return [...rows.values()].map((r) => Object.assign(r, { margin: r.amount - r.eac }));
  }

  M.Revenue = { line, activity, project, curve, aggregate, variants: variantsOf, withLines };
})(window.M = window.M || {});
