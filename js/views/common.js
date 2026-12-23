/* meridian - funzioni comuni alle viste: contesto di calcolo, registro dei campi (colonne, export, import) */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store, CPM = M.CPM, L = M.L, low = (k, f) => M.Lex.low(L(k, f));
  const VH = {};

  /* valori tradotti con il lessico del progetto: tipi di durata, tipi di %, risposte ai rischi, ruoli delle baseline */
  VH.DUR_TYPES = () => ['FDU', 'FDQ', 'FR', 'FQ'].map((k) => [k, L('dt' + k)]);
  VH.durTypeLabel = (k) => L('dt' + (k || 'FDU'));
  VH.PCT_TYPES = () => [['phys', L('physPct')], ['dur', L('durPct')], ['units', L('unitsPct')], ['qty', 'Quantità (righe di costo)']];
  VH.pctTypeLabel = (k) => ({ phys: L('physPct'), dur: L('durPct'), units: L('unitsPct'), qty: 'Quantità' })[k || 'phys'];
  /* tipi di risorsa: il valore salvato resta Labor, Nonlabor, Material; nei titoli di gruppo toglie il tipo tra parentesi */
  const RES_TYPES = { Labor: 'Manodopera', Nonlabor: 'Mezzi', Material: 'Materiali' };
  VH.RES_TYPES = () => Object.keys(RES_TYPES).map((k) => [k, RES_TYPES[k]]);
  VH.resTypeLabel = (t) => RES_TYPES[t] || String(t || '').replace(/\s*\((Labor|Nonlabor|Material)\)$/, '');
  /* livello di calendari e codici */
  VH.scopeLabel = (k) => ({ global: 'comune', project: 'di progetto', resource: 'di risorsa' })[k] || k || '';
  VH.RESPONSES = () => ['Avoid', 'Mitigate', 'Transfer', 'Accept', 'Exploit', 'Enhance', 'Share'].map((k) => [k, L('resp' + k)]);
  VH.responseLabel = (k) => (M.Lex.TERMS['resp' + k] ? L('resp' + k) : k || '');
  /* tipo di driver del calcolo: il valore 'Data date' si mostra con il lessico */
  VH.driverLabel = (d) => (d === 'Data date' ? L('dataDate') : d || '');
  VH.BL_ROLES = () => [['project', L('blProject')], ['primary', L('blPrimary')], ['secondary', L('blSecondary')], ['tertiary', L('blTertiary')]];

  const evCache = new Map();
  VH.ctx = function (p) {
    p = p || S.P();
    const s = p.sched && p.sched.acts ? p.sched : { acts: {}, rels: {}, paths: [], log: [] };
    const bl = S.baseline(p);
    const bls = bl && bl.sched && bl.sched.acts ? bl.sched : null;
    const key = p.id + '|' + (p.version || 0) + '|' + (s.ranAt || '') + '|' + (bl ? bl.id + (bl.sched && bl.sched.ranAt) : '') + '|' + JSON.stringify(p.activities).length + '|' + S.S().evTechnique + S.S().eacMethod + (S.inPreview() ? 'pv' + S.preview.changes : '');
    let ev = evCache.get(key);
    if (!ev) { ev = M.Costs.ev(p, s, bl, bls, S.db, { technique: S.S().evTechnique, eac: S.S().eacMethod }); evCache.clear(); evCache.set(key, ev); }
    const wbsMap = new Map((p.wbs || []).map((w) => [w.id, w]));
    const byId = new Map(p.activities.map((a) => [a.id, a]));
    const pcal = S.cal(p.calId) || CPM.DEFAULT_CAL;
    return { p, s, bl, bls, ev, wbsMap, byId, pcal, blActs: bl ? new Map(bl.activities.map((a) => [a.id, a])) : new Map() };
  };
  VH.wbsPath = function (ctx, wid) { const out = []; let w = ctx.wbsMap.get(wid); while (w) { out.unshift(w.code); w = ctx.wbsMap.get(w.parent); } return out.join('.'); };

  /* date di visualizzazione: inizio reale (A) o previsto, fine reale o prevista */
  VH.dates = function (ctx, a) {
    const r = ctx.s.acts[a.id];
    const out = { start: null, finish: null, sA: false, fA: false };
    if (a.as) { out.start = U.dnOf(a.as); out.sA = true; } else if (r) out.start = r.es;
    if (a.af) { out.finish = U.dnOf(a.af); out.fA = true; } else if (r) out.finish = r.ef - 1;
    if (a.type === 'start') { out.finish = null; }
    if (a.type === 'finish') { out.start = null; if (!a.af && r) out.finish = r.ef - 1; }
    return out;
  };
  VH.blDates = function (ctx, a) {
    if (!ctx.bls) return {};
    const b = ctx.blActs.get(a.id); const r = b && ctx.bls.acts[a.id];
    if (!r) return {};
    return { start: a.type === 'finish' ? null : r.es, finish: a.type === 'start' ? null : r.ef - 1 };
  };
  VH.status = (a) => (a.af ? 'Completata' : a.as ? 'In corso' : 'Non iniziata');
  VH.statusChip = (a, r) => (a.af ? '<span class="chip ok">Completata</span>' : a.as ? '<span class="chip info">In corso</span>' : '<span class="chip neutral">Non iniziata</span>') + (r && r.crit ? ' <span class="chip bad">' + L('crit') + '</span>' : r && r.sub ? ' <span class="chip warn">' + L('subcrit') + '</span>' : '');
  VH.relText = (r, ctx) => { const p = ctx.byId.get(r.pred); return (p ? p.code : r.pred) + ' ' + CPM.lagText(r); };
  VH.pathColor = function (n) { return 'var(--g-crit-' + (((n - 1) % 6) + 1) + ')'; };
  VH.SUBCOLOR = 'var(--g-sub)';

  /* parser dei legami scritti come testo: "A1020 FS+2; A1015 SS" */
  VH.parseRels = function (text, p, succId) {
    const out = [], errs = [];
    String(text || '').split(/[;,\n]+/).map((x) => x.trim()).filter(Boolean).forEach((tok) => {
      const m = /^([^\s]+)\s*(FS|SS|FF|SF)?\s*([+-]\s*\d+)?\s*g?$/i.exec(tok);
      if (!m) { errs.push('"' + tok + '" non è un legame valido (es. A1020 FS+2)'); return; }
      const pred = p.activities.find((a) => a.code.toLowerCase() === m[1].toLowerCase());
      if (!pred) { errs.push('attività ' + m[1] + ' inesistente'); return; }
      if (pred.id === succId) { errs.push('un\'attività non può precedere se stessa'); return; }
      out.push({ pred: pred.id, type: (m[2] || 'FS').toUpperCase(), lag: m[3] ? Number(m[3].replace(/\s/g, '')) : 0 });
    });
    return { rels: out, errs };
  };

  const days = (v) => (v === null || v === undefined || v === '' ? '' : U.int(v));
  const dfmt = (v) => (v === null || v === undefined ? '' : U.fd(v));
  function setDate(a, k, v) { if (v === '' || v === null || v === undefined) { delete a[k]; return null; } const d = U.parseDate(v); if (d === null) return 'data non valida'; a[k] = U.isoOf(d); return null; }
  function setNum(a, k, v, min, max) { if (v === '' || v === null || v === undefined) return null; const n = U.parseNum(v); if (Number.isNaN(n)) return 'numero non valido'; if (min !== undefined && n < min) return 'minimo ' + min; if (max !== undefined && n > max) return 'massimo ' + max; a[k] = n; return null; }

  /* registro dei campi: colonne delle viste, export Excel, import e incolla; lab() dà etichetta e forma breve dal lessico */
  const F = {
    code: { label: 'ID attività', short: 'ID', w: 74, mono: 1, get: (c, a) => a.code, set: (a, v) => { if (!v) return 'obbligatorio'; a.code = String(v).trim(); return null; } },
    name: { label: 'Nome attività', short: 'Nome attività', w: 230, get: (c, a) => a.name, set: (a, v) => { a.name = String(v || ''); return null; } },
    wbs: { lab: () => [L('wbs')], w: 110, mono: 1, get: (c, a) => VH.wbsPath(c, a.wbsId), set: (a, v, c) => { const code = String(v || '').split('.').pop(); const w = (c.p.wbs || []).find((x) => x.code === code || VH.wbsPath(c, x.id) === v); if (!w) return 'WBS ' + v + ' inesistente'; a.wbsId = w.id; return null; } },
    type: { label: 'Tipo attività', w: 120, get: (c, a) => CPM.TYPES[a.type], set: (a, v) => { const k = Object.keys(CPM.TYPES).find((x) => CPM.TYPES[x].toLowerCase() === String(v).toLowerCase() || x === v || OLD_TYPES[x] === v); if (!k) return 'tipo non riconosciuto'; a.type = k; return null; } },
    status: { label: 'Stato', w: 96, get: (c, a) => VH.status(a) },
    od: { lab: () => [L('od'), 'Dur.'], w: 56, num: 1, get: (c, a) => (a.type === 'loe' ? (c.s.acts[a.id] || {}).odCalc : a.od), fmt: days, set: (a, v) => setNum(a, 'od', v, 0, 9999) },
    rd: { lab: () => [L('rd'), 'Rim.'], w: 56, num: 1, get: (c, a) => (a.af ? 0 : a.as ? a.rd : (c.s.acts[a.id] || {}).dur !== undefined && a.type === 'loe' ? (c.s.acts[a.id] || {}).dur : a.od), fmt: days, set: (a, v) => setNum(a, 'rd', v, 0, 9999) },
    start: { label: 'Inizio', w: 86, date: 1, get: (c, a) => VH.dates(c, a).start, fmt: dfmt, suffix: (c, a) => (VH.dates(c, a).sA ? ' A' : '') },
    finish: { label: 'Fine', w: 86, date: 1, get: (c, a) => VH.dates(c, a).finish, fmt: dfmt, suffix: (c, a) => (VH.dates(c, a).fA ? ' A' : '') },
    as: { lab: () => [L('as')], w: 86, date: 1, get: (c, a) => U.dnOf(a.as), fmt: dfmt, set: (a, v) => setDate(a, 'as', v) },
    af: { lab: () => [L('af')], w: 86, date: 1, get: (c, a) => U.dnOf(a.af), fmt: dfmt, set: (a, v) => setDate(a, 'af', v) },
    es: { label: 'Inizio al più presto', w: 86, date: 1, get: (c, a) => (c.s.acts[a.id] || {}).es, fmt: dfmt },
    ef: { label: 'Fine al più presto', w: 86, date: 1, get: (c, a) => { const r = c.s.acts[a.id]; return r ? r.ef - 1 : null; }, fmt: dfmt },
    ls: { label: 'Inizio al più tardi', w: 86, date: 1, get: (c, a) => (c.s.acts[a.id] || {}).ls, fmt: dfmt },
    lf: { label: 'Fine al più tardi', w: 86, date: 1, get: (c, a) => { const r = c.s.acts[a.id]; return r && r.lf !== undefined ? r.lf - 1 : null; }, fmt: dfmt },
    tf: { lab: () => [L('tf', 'esteso'), L('tf')], w: 54, num: 1, get: (c, a) => (c.s.acts[a.id] || {}).tf, fmt: days, cls: (v) => (v < 0 ? 'neg' : '') },
    ff: { lab: () => [L('ff', 'esteso'), L('ff')], w: 46, num: 1, get: (c, a) => (c.s.acts[a.id] || {}).ff, fmt: days },
    near: { lab: () => [L('tf') + ' verso la fine', 'Float fine'], w: 60, num: 1, get: (c, a) => (c.s.acts[a.id] || {}).near, fmt: days },
    pct: { lab: () => [L('physPct'), '%'], w: 64, num: 1, get: (c, a) => M.Costs.actPct(a, c.s.acts[a.id], S.db), fmt: (v) => (v === null || v === undefined ? '' : U.pct(v)), set: (a, v) => setNum(a, 'pct', v, 0, 100) },
    pctType: { label: 'Tipo % completamento', w: 110, get: (c, a) => VH.pctTypeLabel(a.pctType) },
    durType: { lab: () => [L('durType')], w: 120, get: (c, a) => VH.durTypeLabel(a.durType) },
    crit: { lab: () => [L('crit')], w: 56, get: (c, a) => ((c.s.acts[a.id] || {}).crit ? 'sì' : (c.s.acts[a.id] || {}).sub ? 'sub' : ''), set: null },
    path: { lab: () => [L('critPath'), 'Perc.'], w: 50, num: 1, get: (c, a) => (c.s.acts[a.id] || {}).path || '' },
    driverPred: { lab: () => ['Predecessore ' + low('driving'), 'Pred. ' + low('driving')], w: 100, mono: 1, get: (c, a) => ((c.s.acts[a.id] || {}).driverPreds || []).map((id) => (c.byId.get(id) || {}).code).join(', '), tip: (c, a) => (c.s.acts[a.id] || {}).why },
    driverType: { label: 'Tipo di driver', w: 104, get: (c, a) => VH.driverLabel((c.s.acts[a.id] || {}).driverType), tip: (c, a) => M.Lex.retell((c.s.acts[a.id] || {}).why) },
    drivenCount: { lab: () => ['Successori spinti', 'Succ. spinti'], short: 'Succ. spinti', w: 88, num: 1, get: (c, a) => (c.s.acts[a.id] || {}).drivenCount },
    margin: { label: 'Margine sul 2° vincolo', short: 'Margine 2°', w: 86, get: (c, a) => { const m = (c.s.acts[a.id] || {}).margin; return m ? m.days + ' g (' + m.by + ')' : ''; } },
    cstr: { lab: () => [L('cstr')], w: 130, get: (c, a) => (a.cstr && a.cstr.t ? a.cstr.t + (a.cstr.d ? ' ' + U.fd(a.cstr.d) : '') : ''), set: (a, v) => { if (!v) { delete a.cstr; return null; } const m = /^(SNET|FNET|SNLT|FNLT|SO|FO|MSO|MFO|ALAP)\s*(.*)$/i.exec(String(v).trim()); if (!m) return 'vincolo non valido (es. SNET 03/03/27)'; const d = m[2] ? U.parseDate(m[2]) : null; a.cstr = { t: m[1].toUpperCase(), d: d !== null ? U.isoOf(d) : '' }; return null; } },
    cstrD: { lab: () => ['Data ' + low('cstr')], w: 86, date: 1, get: (c, a) => (a.cstr && a.cstr.d ? U.dnOf(a.cstr.d) : null), fmt: dfmt },
    cal: { label: 'Calendario', w: 130, get: (c, a) => (S.cal(a.calId || c.p.calId) || {}).name, set: (a, v) => { const cal = S.db.calendars.find((x) => x.name === v || x.id === v); if (!cal) return 'calendario inesistente'; a.calId = cal.id; return null; } },
    preds: { label: 'Predecessori', w: 150, get: (c, a) => c.p.rels.filter((r) => r.succ === a.id).map((r) => VH.relText(r, c)).join('; '), setRels: true },
    succs: { label: 'Successori', w: 150, get: (c, a) => c.p.rels.filter((r) => r.pred === a.id).map((r) => { const s = c.byId.get(r.succ); return (s ? s.code : r.succ) + ' ' + CPM.lagText(r); }).join('; ') },
    blStart: { lab: () => ['Inizio ' + low('baseline'), 'Inizio BL'], w: 86, date: 1, get: (c, a) => VH.blDates(c, a).start, fmt: dfmt },
    blFinish: { lab: () => ['Fine ' + low('baseline'), 'Fine BL'], w: 86, date: 1, get: (c, a) => VH.blDates(c, a).finish, fmt: dfmt },
    varStart: { label: 'Variazione inizio (g)', short: 'Var. inizio', w: 66, num: 1, get: (c, a) => { const b = VH.blDates(c, a).start, d = VH.dates(c, a).start; return b !== undefined && b !== null && d !== null ? M.Cal.between(c.pcal, d, b) : null; }, fmt: days, cls: (v) => (v < 0 ? 'neg' : v > 0 ? 'pos' : '') },
    varFinish: { label: 'Variazione fine (g)', short: 'Var. fine', w: 66, num: 1, get: (c, a) => { const b = VH.blDates(c, a).finish, d = VH.dates(c, a).finish; return b !== undefined && b !== null && d !== null ? M.Cal.between(c.pcal, d + 1, b + 1) : null; }, fmt: days, cls: (v) => (v < 0 ? 'neg' : v > 0 ? 'pos' : '') },
    budget: { label: 'Budget (€)', short: 'Budget', w: 100, num: 1, get: (c, a) => (c.ev.per[a.id] || {}).bud, fmt: (v) => U.num(v) },
    pv: { lab: () => [L('pv', 'esteso') + ' (€)', L('pv')], w: 100, num: 1, get: (c, a) => (c.ev.per[a.id] || {}).pv, fmt: (v) => U.num(v) },
    ev: { lab: () => [L('ev', 'esteso') + ' (€)', L('ev')], w: 100, num: 1, get: (c, a) => (c.ev.per[a.id] || {}).ev, fmt: (v) => U.num(v) },
    ac: { lab: () => [L('ac', 'esteso') + ' (€)', L('ac')], w: 100, num: 1, get: (c, a) => (c.ev.per[a.id] || {}).ac, fmt: (v) => U.num(v) },
    etc: { lab: () => [L('etc', 'esteso') + ' (€)', L('etc')], w: 100, num: 1, get: (c, a) => (c.ev.per[a.id] || {}).rem, fmt: (v) => U.num(v) },
    spi: { lab: () => [L('spi', 'esteso'), L('spi')], w: 50, num: 1, get: (c, a) => { const e = c.ev.per[a.id]; return e && e.pv ? e.ev / e.pv : null; }, fmt: (v) => (v === null ? '' : U.num(v)), cls: (v) => (v !== null && v < 0.9 ? 'neg' : '') },
    cpi: { lab: () => [L('cpi', 'esteso'), L('cpi')], w: 50, num: 1, get: (c, a) => { const e = c.ev.per[a.id]; return e && e.ac ? e.ev / e.ac : null; }, fmt: (v) => (v === null ? '' : U.num(v)), cls: (v) => (v !== null && v < 0.9 ? 'neg' : '') },
    resources: { label: 'Risorse', w: 160, get: (c, a) => (a.assign || []).map((x) => (S.res(x.resId) || {}).name).filter(Boolean).join(', ') },
    drawings: { label: 'Tavole', w: 120, get: (c, a) => (a.drawings || []).map((id) => ((c.p.drawings || []).find((d) => d.id === id) || {}).code).filter(Boolean).join(', '), set: (a, v, c) => { const codes = String(v || '').split(/[;,]+/).map((x) => x.trim()).filter(Boolean); const ids = []; for (const code of codes) { const d = (c.p.drawings || []).find((x) => x.code === code); if (!d) return 'tavola ' + code + ' non nel registro'; ids.push(d.id); } a.drawings = ids; return null; } },
    /* curva previsionale: quella dell'attività, oppure "Mista" se le righe ne hanno di diverse */
    curve: { label: 'Curva', w: 120, get: (c, a) => { const own = M.Curves.resolve(a.curve || 'costante', S.db).name; const names = new Set((a.assign || []).map((x) => M.Costs.totalCurve(S.db, a, x.curve).name).concat((a.costs || []).map((l) => M.Costs.totalCurve(S.db, a, l.curve, l.dist).name))); return !names.size || (names.size === 1 && names.has(own)) ? own : 'Mista'; } },
    /* ricavi, produzione e margine dell'attività dalle righe di ricavo (vuoti senza righe) */
    revAmt: { lab: () => [L('revenue') + ' (€)', L('revenue')], w: 100, num: 1, get: (c, a) => { const r = VH.revAct(c.p, a, c.s.acts[a.id]); return r ? r.amount : null; }, fmt: (v) => (v === null || v === undefined ? '' : U.num(v)) },
    revProd: { lab: () => [L('prod') + ' (€)', L('prod')], w: 100, num: 1, get: (c, a) => { const r = VH.revAct(c.p, a, c.s.acts[a.id]); return r ? r.prod : null; }, fmt: (v) => (v === null || v === undefined ? '' : U.num(v)) },
    revMargin: { lab: () => [L('margin') + ' dell\'attività (€)', L('margin')], w: 100, num: 1, get: (c, a) => { const r = VH.revAct(c.p, a, c.s.acts[a.id]); return r ? r.margin : null; }, fmt: (v) => (v === null || v === undefined ? '' : U.num(v)), cls: (v) => (v !== null && v < 0 ? 'neg' : '') },
    notes: { label: 'Ultima nota', w: 180, get: (c, a) => { const n = (a.notes || [])[a.notes.length - 1]; return n ? n.text : ''; } }
  };
  /* modifica nelle celle della tabella: tipo, valore di partenza, scelte, controllo e applicazione (regole del pannello in M.Views.detail) */
  const DT = () => M.Views.detail;
  const ED = (type, key, o) => Object.assign({ type, key, value: (c, a) => a[key], check: (p, a, v) => DT().fieldError(p, a, key, v), apply: (w, a, v) => DT().applyField(a, key, v, w) }, o || {});
  const pctCalc = (a) => (a.steps && a.steps.length && a.stepsDrive !== false && (a.pctType || 'phys') === 'phys') || (a.pctType && a.pctType !== 'phys');
  /* date scritte in Inizio e Fine: diventano un vincolo, una data reale o una durata */
  const iso = (d) => (d === null || d === undefined ? '' : U.isoOf(d));
  const calOf = (p, a) => S.cal(a.calId || p.calId) || CPM.DEFAULT_CAL;
  /* primo giorno da contare fino alla fine scritta: inizio calcolato o, in corso, il giorno dopo la data date (o la ripresa se è sospesa) */
  const finFrom = (p, a) => { if (!a.as) return VH.dates(VH.ctx(p), a).start; const d = U.dnOf(p.dataDate) + 1; return a.susp && a.susp.to ? Math.max(d, U.dnOf(a.susp.to)) : d; };
  const finDays = (p, a, v) => { const d0 = finFrom(p, a), d1 = U.parseDate(v); return d1 < d0 ? 0 : M.Cal.workDaysIn(calOf(p, a), d0, d1); };
  const EDIT = {
    start: ED('date', null, { when: (a) => a.type !== 'wbs' && a.type !== 'loe' && !a.af, whyNot: 'calcolato per riassuntivi e attività di supporto; per le attività finite si cambia l\'inizio reale',
      value: (c, a) => iso(VH.dates(c, a).start),
      check: (p, a, v) => (U.parseDate(v) === null ? 'Data non valida' : a.as ? DT().fieldError(p, a, 'as', v) : null),
      apply: (w, a, v) => { if (a.as) return DT().applyField(a, 'as', v, w); a.cstr = { t: 'SNET', d: iso(U.parseDate(v)) }; return null; },
      done: (p, a) => a.code + ': ' + (a.as ? low('as') + ' ' + U.fd(U.dnOf(a.as)) : 'vincolo ' + CPM.CSTR.SNET + ' ' + U.fd(U.dnOf(a.cstr.d))) }),
    finish: ED('date', null, { when: (a) => a.type !== 'wbs' && a.type !== 'loe' && !CPM.isMile(a) && !a.af, whyNot: 'calcolata per milestone, riassuntivi e attività di supporto; per le attività finite si cambia la fine reale',
      value: (c, a) => iso(VH.dates(c, a).finish),
      check: (p, a, v) => (U.parseDate(v) === null ? 'Data non valida' : finFrom(p, a) === null || finFrom(p, a) === undefined ? 'Prima calcola il programma con F9' : finDays(p, a, v) < 1 ? 'La fine deve essere dopo l\'inizio' : null),
      apply: (w, a, v) => DT().applyField(a, a.as ? 'rd' : 'od', finDays(w, a, v), w),
      done: (p, a) => { const n = a.as ? a.rd : a.od; return a.code + ': ' + (a.as ? 'durata rimanente ' : 'durata ') + n + ' g (fine ' + U.fd(M.Cal.add(calOf(p, a), finFrom(p, a), n) - 1) + ' dopo F9)'; } }),
    code: ED('text', 'code'), name: ED('text', 'name'),
    od: ED('number', 'od', { when: (a) => !CPM.isMile(a) && a.type !== 'loe' && a.type !== 'wbs', whyNot: 'milestone, attività di supporto e riassuntivi hanno la durata calcolata' }),
    rd: ED('number', 'rd', { when: (a) => !!a.as && !a.af && !CPM.isMile(a), value: (c, a) => (a.rd !== undefined ? a.rd : a.od), whyNot: 'solo per le attività in corso (non per le milestone)' }),
    as: ED('date', 'as'), af: ED('date', 'af', { when: (a) => !!a.as, whyNot: 'serve prima l\'inizio reale' }),
    pct: ED('number', 'pct', { when: (a) => !pctCalc(a), whyNot: 'la percentuale si calcola dagli step o dal tipo di percentuale' }),
    wbs: ED('select', 'wbsId', { options: (c) => (c.p.wbs || []).map((w) => [w.id, VH.wbsPath(c, w.id) + ' ' + w.name]) }),
    cal: ED('select', 'calId', { value: (c, a) => a.calId || '', options: (c) => [['', 'Del progetto']].concat(S.db.calendars.map((x) => [x.id, x.name])) }),
    cstr: ED('select', 'cstrT', { value: (c, a) => (a.cstr || {}).t || '', options: () => [['', 'nessuno']].concat(Object.entries(CPM.CSTR)) }),
    cstrD: ED('date', 'cstrD', { value: (c, a) => (a.cstr || {}).d || '', when: (a) => !!(a.cstr && a.cstr.t && a.cstr.t !== 'ALAP'), whyNot: 'prima scegli un vincolo con data' }),
    /* predecessori scritti come testo: i legami entranti diventano quelli scritti; con lo stesso predecessore il legame tiene il suo id */
    preds: { type: 'text', key: 'preds', codes: true, value: (c, a) => F.preds.get(c, a),
      check: (p, a, v) => { const r = VH.parseRels(v, p, a.id); return r.errs.length ? r.errs.join('; ') : null; },
      apply: (w, a, v) => { const r = VH.parseRels(v, w, a.id); if (r.errs.length) return r.errs.join('; '); const old = w.rels.filter((x) => x.succ === a.id); w.rels = w.rels.filter((x) => x.succ !== a.id).concat(r.rels.map((n) => { const o = old.find((x) => x.pred === n.pred); return o ? Object.assign(o, { type: n.type, lag: n.lag }) : Object.assign({ id: U.uid('r'), succ: a.id }, n); })); return null; } }
  };
  /* modifica con la funzione set del campo (codici e campi personalizzati) */
  const EDS = (f, type, options) => ({ type, key: null, options, value: (c, a) => { const v = f.get(c, a); return v === undefined || v === null ? '' : v; },
    check: (p, a, v) => f.set(U.clone(a), v, VH.ctx(p)), apply: (w, a, v) => f.set(a, v, VH.ctx(w)) });

  /* tipo del valore di ogni colonna (per copia, incolla e calcoli sulla selezione) */
  const TYPES = { od: 'giorni', rd: 'giorni', tf: 'giorni', ff: 'giorni', near: 'giorni', varStart: 'giorni', varFinish: 'giorni', path: 'int', drivenCount: 'int', pct: 'pct',
    start: 'data', finish: 'data', as: 'data', af: 'data', es: 'data', ef: 'data', ls: 'data', lf: 'data', cstrD: 'data', blStart: 'data', blFinish: 'data',
    budget: 'eur', pv: 'eur', ev: 'eur', ac: 'eur', etc: 'eur', spi: 'num', cpi: 'num', revAmt: 'eur', revProd: 'eur', revMargin: 'eur' };
  /* perché una colonna non si modifica nella cella */
  const SCHED = 'calcolato dalla schedulazione: si cambia con durate, legami e vincoli';
  const RO = { es: SCHED, ef: SCHED, ls: SCHED, lf: SCHED, tf: SCHED, ff: SCHED, near: SCHED, crit: SCHED, path: SCHED, driverPred: SCHED, driverType: SCHED, drivenCount: SCHED, margin: SCHED,
    status: 'segue le date reali: si cambia con inizio e fine reali', type: 'si cambia nel pannello dettagli, scheda Generale', pctType: 'si cambia nel pannello dettagli, scheda Stato', durType: 'si cambia nel pannello dettagli, scheda Generale',
    succs: 'si scrive nella colonna Predecessori delle attività che seguono', blStart: 'viene dalla baseline', blFinish: 'viene dalla baseline', varStart: 'confronto con la baseline', varFinish: 'confronto con la baseline',
    budget: 'si cambia dalle righe di costo e dalle risorse nel pannello dettagli', pv: 'calcolato dai costi e dalle date', ev: 'calcolato dai costi e dall\'avanzamento', ac: 'si cambia con i consuntivi delle righe di costo e delle risorse', etc: 'calcolato dai costi e dall\'avanzamento',
    spi: 'indice calcolato', cpi: 'indice calcolato', resources: 'si cambia dalle assegnazioni nel pannello dettagli, scheda Risorse', curve: 'si cambia nel pannello dettagli, scheda Costi e ricavi', revAmt: 'si cambia con le righe di ricavo nel pannello dettagli, scheda Costi e ricavi', revProd: 'segue le quantità eseguite delle righe di ricavo o la % fisica', revMargin: 'ricavi meno costo a vita intera dell\'attività', drawings: 'si collega nel pannello dettagli, scheda Tavole', notes: 'si aggiunge nel pannello dettagli, scheda Note', level: 'livello della Traccia' };
  VH.FIELD_TYPES = TYPES;
  VH.FIELD_RO = RO;

  /* nomi in inglese della 1.0, accettati ancora all'import */
  const OLD_TYPES = { task: 'Task Dependent', rsrc: 'Resource Dependent', start: 'Start Milestone', finish: 'Finish Milestone', loe: 'Level of Effort', wbs: 'WBS Summary' };
  VH.fieldsAll = function () {
    const out = {};
    Object.entries(F).forEach(([k, f]) => { if (EDIT[k] && !f.edit) f.edit = EDIT[k]; if (!f.lab) { out[k] = f; return; } const l = f.lab(); out[k] = Object.assign({}, f, { label: l[0], short: l[1] || (f.short !== undefined ? f.short : undefined) }); if (!out[k].short) delete out[k].short; });
    (S.db.codeTypes || []).forEach((t) => { out['code_' + t.id] = { label: 'Codice ' + t.name, short: t.name, w: 90, get: (c, a) => (a.codes || {})[t.id] || '', set: (a, v) => { if (!v) { delete (a.codes || {})[t.id]; return null; } if (!t.values.some((x) => x.code === v)) return 'valore ' + v + ' non ammesso per ' + t.name; a.codes = a.codes || {}; a.codes[t.id] = v; return null; } }; });
    (S.db.udfTypes || []).forEach((t) => { out['udf_' + t.id] = { label: 'UDF ' + t.name, short: t.name, w: 86, num: t.type === 'number' || t.type === 'cost' ? 1 : 0, get: (c, a) => (a.udf || {})[t.id], fmt: (v) => (v === undefined || v === null ? '' : t.type === 'number' || t.type === 'cost' ? U.num(v) : String(v)), set: (a, v) => { a.udf = a.udf || {}; if (t.type === 'number' || t.type === 'cost') { const n = U.parseNum(v); if (v !== '' && Number.isNaN(n)) return 'numero non valido'; a.udf[t.id] = v === '' ? undefined : n; } else a.udf[t.id] = v; return null; } }; });
    Object.keys(out).forEach((k) => { const f = out[k]; if (f.edit) return; if (k.indexOf('code_') === 0) { const t = (S.db.codeTypes || []).find((x) => 'code_' + x.id === k); f.edit = EDS(f, 'select', () => [['', '-']].concat(t.values.map((v) => [v.code, v.code + ' ' + v.desc]))); } else if (k.indexOf('udf_') === 0) { const t = (S.db.udfTypes || []).find((x) => 'udf_' + x.id === k); f.edit = t.type === 'indicator' ? EDS(f, 'select', () => [['', '-'], ['Verde', 'Verde'], ['Giallo', 'Giallo'], ['Rosso', 'Rosso']]) : EDS(f, t.type === 'number' || t.type === 'cost' ? 'number' : t.type === 'date' ? 'date' : 'text'); } });
    /* ogni colonna dichiara il tipo e se si modifica (edit) o perché no (ro) */
    Object.keys(out).forEach((k) => { const f = out[k]; if (!f.type) { const u = k.indexOf('udf_') === 0 && (S.db.udfTypes || []).find((x) => 'udf_' + x.id === k); f.type = TYPES[k] || (u ? (u.type === 'number' ? 'num' : u.type === 'cost' ? 'eur' : u.type === 'date' ? 'data' : 'testo') : 'testo'); } if (!f.edit && !f.ro) f.ro = RO[k] || 'calcolato: non si modifica'; });
    return out;
  };
  /* etichetta di un campo con il lessico del progetto (forma breve se short) */
  VH.label = function (k, short) { const f = VH.fieldsAll()[k]; if (!f) return k; return short ? f.short || f.label : f.label; };
  /* acronimi del lessico (forma breve in sigla in una delle basi): nelle viste si disegnano con UI.term */
  VH.acr = (k) => M.Lex.BASES.some((b) => /^[A-Z]{2,5}$/.test(M.Lex.label(k, b[0])));
  /* come M.Lex.fill, per testo HTML: gli acronimi in forma breve passano da UI.term, gli altri termini sono testo */
  VH.fillT = (t) => String(t).replace(/\{(~?)(\w+)(?:\|(\w+))?\}/g, (m, lo, k, f) => { let v = L(k, f); if (lo) v = M.Lex.low(v); return VH.acr(k) && !f ? M.UI.term(k, v) : U.esc(v); });
  /* indicatore di UI.kpi con l'etichetta in HTML (acronimi con UI.term) */
  VH.kpiT = (labelHtml, val, sub, cls, info) => M.UI.kpi('', val, sub, cls, info).replace('<p class="ey">', '<p class="ey">' + labelHtml);
  /* acronimo dentro un pulsante (intestazioni ordinabili): UI.term senza pulsante annidato */
  VH.termIn = (k, t) => M.UI.term(k, t).replace(/^<button type="button"/, '<span').replace(/ aria-label="[^"]*"/, '').replace(/<\/button>$/, '</span>');
  VH.fmtField = function (f, c, a) { const v = f.get(c, a); let s = f.fmt ? f.fmt(v) : v === null || v === undefined ? '' : String(v); if (f.suffix && s) s += f.suffix(c, a); return s; };
  VH.cellValueForExcel = function (f, c, a) {
    const v = f.get(c, a);
    if (v === null || v === undefined || v === '') return '';
    if (f.date) return { v, t: 'd' };
    if (f.num && typeof v === 'number') return Math.round(v * 100) / 100;
    return String(v);
  };

  /* applica un insieme di valori (da incolla o import) a un'attività, con validazione per cella */
  VH.applyRow = function (p, a, rowVals, ctx, isNew) {
    const fields = VH.fieldsAll();
    const errs = {};
    Object.entries(rowVals).forEach(([k, v]) => {
      const f = fields[k]; if (!f) return;
      if (f.setRels) {
        const r = VH.parseRels(v, p, a.id);
        if (r.errs.length) { errs[k] = r.errs.join('; '); return; }
        p.rels = p.rels.filter((x) => x.succ !== a.id).concat(r.rels.map((x) => Object.assign({ id: U.uid('r'), succ: a.id }, x)));
        return;
      }
      if (!f.set) return;
      const e = f.set(a, v, ctx);
      if (e) errs[k] = e;
    });
    void isNew;
    return errs;
  };

  /* riga di ricavo: con quantità eseguita prodotto = qtyDone × prezzo, senza = importo × % fisica / 100 (fromPct) */
  VH.revLine = function (l, p, a, sres) { return M.Revenue.line(l, p, a, sres, S.db); };
  /* somme dell'attività: ricavi, prodotto, margine (ricavi meno costo a vita intera); null senza righe di ricavo */
  VH.revAct = function (p, a, sres) {
    if (!(a.rev || []).length) return null;
    let amount = 0, prod = 0;
    a.rev.forEach((l) => { const r = VH.revLine(l, p, a, sres); amount += r.amount; prod += r.prod; });
    return { amount, prod, margin: amount - M.Costs.actCost(a, S.db).atc };
  };

  VH.newActivity = function (p, o) {
    const n = p.activities.length;
    let num = 1000 + (n + 1) * 10, code = 'A' + num;
    while (p.activities.some((a) => a.code === code)) { num += 10; code = 'A' + num; }
    const d = p.defaults || {};
    return Object.assign({ id: U.uid('a'), code, name: 'Nuova attività', wbsId: ((p.wbs || []).find((w) => !w.parent) || {}).id, type: d.actType || 'task', od: 5, pct: 0, pctType: d.pctType || 'phys', durType: d.durType || 'FDU', assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] }, o || {});
  };

  VH.lastEV = null;
  M.VH = VH;
})(window.M = window.M || {});
