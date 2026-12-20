/* meridian - issue e rischi quantificati: valore atteso, riserva per rischi, costo a vita intera con rischi, anteprima what-if dei tempi */
(function (M) {
  'use strict';
  const U = M.U;

  /* i rischi hanno un tipo (minaccia o opportunità), gli issue no */
  const isRisk = (x) => !!x && (x.type === 'minaccia' || x.type === 'opportunità');
  const isOpen = (x) => x.status !== 'Chiuso';
  const imp = (x) => x.impact || {};

  /* valore atteso economico: impatto × probabilità / 100 per i rischi, impatto per gli issue (certi); negativo per le opportunità (risparmi) */
  function expected(x) {
    const cost = Number(imp(x).cost) || 0;
    const v = isRisk(x) ? (cost * (Number(x.prob) || 0)) / 100 : cost;
    return x.type === 'opportunità' ? -v : v;
  }
  /* elementi accesi e aperti (issue e rischi) */
  const active = (p) => (p.issues || []).concat(p.risks || []).filter((x) => x.on && isOpen(x));
  /* riserva: somma dei valori attesi degli elementi accesi e aperti */
  function reserve(p) { return active(p).reduce((t, x) => t + expected(x), 0); }
  function eacWithRisk(p, ctx) { return ((ctx && ctx.ev && ctx.ev.EAC) || 0) + reserve(p); }
  /* vero se ha almeno un impatto (giorni o euro) */
  function quantified(x) { return !!(Number(imp(x).days) || Number(imp(x).cost)); }

  /* ---------- anteprima what-if dei tempi ---------- */
  const S = () => M.Store;
  /* elementi accesi e aperti con giorni e attività: sono quelli che spostano i tempi */
  const timed = (p) => active(p).filter((x) => Number(imp(x).days) && imp(x).actId && (p.activities || []).some((a) => a.id === imp(x).actId));
  /* applica gli impatti sui tempi a una copia: non iniziata od += giorni, iniziata rd += giorni; le opportunità tolgono, senza scendere sotto 1 */
  function apply(w, items) {
    items.forEach((x) => {
      const a = w.activities.find((y) => y.id === imp(x).actId); if (!a || a.af || M.CPM.isMile(a)) return;
      const d = (Number(imp(x).days) || 0) * (x.type === 'opportunità' ? -1 : 1);
      if (!a.as) a.od = Math.max(1, (Number(a.od) || 0) + d);
      else a.rd = Math.max(1, (a.rd !== undefined ? Number(a.rd) : Number(a.od) || 0) + d);
    });
    return w;
  }
  function run(p, items, db) { const w = apply(U.clone(p), items); w.sched = M.CPM.schedule(w, db, S().schedOpt()); return w; }
  /* confronto tra due programmi dello stesso progetto: attività spostate e cambio del percorso critico */
  function compare(base, other, db) {
    const a = base.sched, b = other.sched; const pc = (db.calendars || []).find((c) => c.id === base.calId) || M.CPM.DEFAULT_CAL;
    const moved = []; let critChanged = false;
    other.activities.forEach((x) => {
      const r1 = a && a.acts[x.id], r2 = b && b.acts[x.id]; if (!r1 || !r2) return;
      if (!!r1.crit !== !!r2.crit) critChanged = true;
      const ds = M.Cal.between(pc, r1.es, r2.es), df = M.Cal.between(pc, r1.ef, r2.ef);
      if (ds || df) moved.push({ id: x.id, code: x.code, name: x.name, s1: r1.es, f1: r1.ef - 1, s2: r2.es, f2: r2.ef - 1, ds, df });
    });
    moved.sort((x, y) => y.df - x.df || (x.code < y.code ? -1 : 1));
    return { finishBase: a.finishDay, finishRisk: b.finishDay, delta: M.Cal.between(pc, a.finish, b.finish), critChanged, moved };
  }
  /* copia del progetto confermato con gli impatti degli elementi accesi; il programma corrente non cambia. Il delta di ogni elemento si calcola applicandolo da solo (al massimo 20) */
  function whatIf(p, db) {
    db = db || S().db;
    const items = timed(p);
    const base = run(p, [], db), w = run(p, items, db);
    if (!base.sched.ok || !w.sched.ok) return { error: true, items: [] };
    const out = compare(base, w, db);
    out.items = items.map((x) => ({ id: x.id, title: x.title, delta: items.length <= 20 ? compare(base, run(p, [x], db), db).delta : null }));
    out.at = new Date().toISOString();
    out.work = w;
    return out;
  }
  /* riga di assunzione di un elemento, es. "R-03 Ritardo fornitura acciaio: +15 g su A1015, probabilità 70,00%" */
  function assumption(p, x) {
    const a = (p.activities || []).find((y) => y.id === imp(x).actId) || {};
    const opp = x.type === 'opportunità';
    return x.id + ' ' + x.title + ': ' + (opp ? '-' : '+') + (Number(imp(x).days) || 0) + ' g su ' + (a.code || '?') + (isRisk(x) ? ', probabilità ' + U.num(Number(x.prob) || 0) + '%' : '') + (Number(imp(x).cost) ? ', ' + U.num(Number(imp(x).cost)) + ' €' + (opp ? ' di risparmio' : '') : '');
  }
  /* progetto di studio nel nodo BKG con gli impatti applicati e le assunzioni scritte */
  function createStudy(p, extra) {
    const st = S(); const items = timed(p);
    const today = U.todayDn();
    const name = p.code + ' - studio ' + U.fd(today);
    const src = apply(U.clone(p), items);
    const assumptions = items.map((x) => ({ id: U.uid('as'), text: assumption(p, x), source: x.id }));
    if (extra && String(extra).trim()) assumptions.push({ id: U.uid('as'), text: String(extra).trim(), source: 'altre' });
    return st.copyProject(src, { code: name, name, status: 'BKG', kind: 'studio', studyOf: p.id, assumptions, epsId: st.epsNodeFor(p.work, 'BKG') || p.epsId, savedAt: U.isoOf(today), log: [], dirty: false });
  }
  /* righe del confronto per l'Excel: fine e attività spostate */
  function compareSheet(base, other, db) {
    db = db || S().db;
    const c = compare(base, other, db);
    const d = (v) => (v === null || v === undefined ? '' : { v, t: 'd' });
    const rows = [['Programma', 'Fine', 'Scostamento (g lavorativi)'].map((h) => ({ v: h, s: 1 })), [base.code, d(c.finishBase), ''], [other.code, d(c.finishRisk), c.delta], [], ['ID', 'Attività', 'Inizio corrente', 'Fine corrente', 'Inizio studio', 'Fine studio', 'Var. inizio (g)', 'Var. fine (g)'].map((h) => ({ v: h, s: 1 }))];
    c.moved.forEach((m) => rows.push([m.code, m.name, d(m.s1), d(m.f1), d(m.s2), d(m.f2), m.ds, m.df]));
    return { name: 'Confronto', rows, freeze: 5, cols: [12, 36, 13, 13, 13, 13, 12, 12] };
  }

  M.Risk = { isRisk, isOpen, expected, active, reserve, eacWithRisk, quantified, timed, whatIf, compare, assumption, createStudy, compareSheet };
})(window.M = window.M || {});
