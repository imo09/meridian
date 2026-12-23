/* meridian - elementi stampabili: ogni schermata, Focus e report descritti come sequenza di blocchi (titolo, testo, KPI, tabella, disegno, interruzione) */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store, VH = M.VH, L = M.L;
  const low = (k, f) => M.Lex.low(L(k, f));
  const fill = (t) => M.Lex.fill(t);
  const REG = [];

  /* celle: testo semplice oppure valore con il suo testo (numeri e date restano numeri e date nell'Excel) */
  const N = (v, d) => (v === null || v === undefined || Number.isNaN(v) ? '' : { t: U.num(v, d === undefined ? 2 : d), v: Number(v), k: 'n' });
  const I = (v) => (v === null || v === undefined || v === '' ? '' : { t: String(v), v: Number(v), k: 'n', int: true });
  const D = (dn) => { if (dn === null || dn === undefined || dn === '') return ''; const x = typeof dn === 'number' ? dn : U.dnOf(String(dn).slice(0, 10)); return { t: U.fd(x), v: x, k: 'd' }; };
  const txt = (c) => (c === null || c === undefined ? '' : typeof c === 'object' ? c.t : String(c));

  /* registra un elemento: { id, label, opts: [{ k, label, type, values, def }], blocks(opzioni, contesto), excel?(opzioni) } */
  function register(el) {
    const i = REG.findIndex((x) => x.id === el.id);
    if (i >= 0) REG.splice(i, 1, el); else REG.push(el);
    return el;
  }
  /* etichette con il lessico del progetto aperto: label può essere una funzione */
  const lab = (x) => (typeof x === 'function' ? x() : x);
  const resolved = (el) => Object.assign({}, el, { label: lab(el.label), opts: (el.opts || []).map((o) => Object.assign({}, o, { label: lab(o.label) })) });
  function list() { return REG.map(resolved); }
  function get(id) { const el = REG.find((x) => x.id === id); return el ? resolved(el) : null; }
  /* opzioni con i valori predefiniti dell'elemento */
  function defaults(id, o) { const el = get(id); const out = {}; ((el && el.opts) || []).forEach((x) => { out[x.k] = x.def; }); return Object.assign(out, o || {}); }
  function blocks(id, o, ctx) { const el = get(id); if (!el) return []; return el.blocks(defaults(id, o), ctx || VH.ctx()); }
  /* fogli Excel dalle tabelle dei blocchi (stesso contenuto della stampa) */
  function excelFromBlocks(bl, name) {
    const sheets = [];
    bl.filter((b) => b.type === 'table' || (b.type === 'svg' && b.left)).forEach((b, i) => {
      const t = b.type === 'table' ? b : b.left;
      const grp = new Set(t.groups || []);
      const rows = [t.cols.map((c) => ({ v: c.label, s: 1 }))].concat(t.rows.map((r, ri) => r.map((c, ci) => {
        const g = grp.has(ri);
        if (c && typeof c === 'object' && c.k === 'd') return { v: c.v, t: 'd' };
        if (c && typeof c === 'object' && c.k === 'n') return g ? { v: c.v, s: 6 } : c.int ? { v: c.v, s: 5 } : { v: c.v, s: 4 };
        const v = txt(c);
        return g ? { v: (ci === 0 && t.indent && t.indent[ri] ? '  '.repeat(t.indent[ri]) : '') + v, s: 3 } : (ci === 0 && t.indent && t.indent[ri] ? '  '.repeat(t.indent[ri]) + v : v);
      })));
      sheets.push({ name: String((t.title || name || 'Foglio') + (i ? ' ' + (i + 1) : '')).slice(0, 31), rows, freeze: 1, autoFilter: true, cols: t.cols.map((c) => Math.max(8, Math.round((c.px || (c.w || 1) * 80) / 7))) });
    });
    return sheets;
  }

  /* ---------- aiuti ---------- */
  const title = (text) => ({ type: 'title', text });
  const text = (t, o) => Object.assign({ type: 'text', text: t, size: 9, bold: false }, o || {});
  const kpis = (items) => ({ type: 'kpis', items });
  const table = (cols, rows, o) => Object.assign({ type: 'table', cols, rows, repeatHead: true, groups: [] }, o || {});
  const col = (label, w, align, px) => ({ label, w: w || 1, align: align || 'left', px });
  const svgB = (svg, w, h, o) => Object.assign({ type: 'svg', svg, w, h, split: 'none' }, o || {});
  const pagebreak = () => ({ type: 'pagebreak' });
  const isOpen = (x) => x.status !== 'Chiuso';
  const fin = (ctx) => ctx.s.finishDay;
  const blFin = (ctx) => (ctx.bls ? ctx.bls.finishDay : null);
  const wdays = (ctx, a, b) => (a === null || b === null || a === undefined || b === undefined ? null : M.Cal.between(ctx.pcal, a + 1, b + 1));
  const actCode = (p, id) => ((p.activities || []).find((a) => a.id === id) || {}).code || '';
  /* il Focus scelto per la stampa vale solo durante la preparazione dei blocchi */
  function withFocus(id, patch, fn) {
    const f0 = S.ui.focusId, d0 = S.ui.focusDraft;
    const known = id && M.Focus.get(id);
    try {
      if (id) { S.ui.focusId = known ? id : 'full'; S.ui.focusDraft = null; }
      if (patch) S.ui.focusDraft = Object.assign({}, id ? {} : d0 || {}, patch, { gantt: Object.assign({}, ((id ? {} : d0) || {}).gantt || {}, patch.gantt || {}) });
      return fn(!id || !!known);
    } finally { S.ui.focusId = f0; S.ui.focusDraft = d0; }
  }
  function focusValues() { return [['', 'Focus attivo']].concat(M.Focus.list().map((f) => [f.id, f.name])); }
  const ZOOMS = [['', 'come il Focus'], ['day', 'Giorni'], ['week', 'Settimane'], ['month', 'Mesi'], ['quarter', 'Trimestri'], ['year', 'Anni']];

  /* toglie le righe di gruppo rimaste senza attività */
  function prune(rows) { return rows.filter((r, i) => { if (!r.g) return true; for (let j = i + 1; j < rows.length; j++) { const x = rows[j]; if (x.g) { if (x.lvl <= r.lvl) return false; continue; } return true; } return false; }); }
  /* Gantt: tabella del Focus a sinistra e barre a destra, diviso in larghezza su più pagine */
  function ganttBlocks(o, ctx, extra) {
    const A = M.Views.attivita; if (!A || !A.ganttSvg) return [text('Gantt non disponibile.')];
    const patch = {};
    if (o.zoom) patch.zoom = o.zoom;
    if (o.baseline) patch.gantt = { baseline: true };
    return withFocus(o.focusId || '', Object.keys(patch).length ? patch : null, (found) => {
      const tr = A.traceInfo(ctx);
      let rows = A.buildRows(ctx, tr);
      if (extra && extra.filter) rows = prune(rows.filter((r) => r.g || extra.filter(r.a)));
      if (o.summary) rows = rows.filter((r) => r.g || r.a.type === 'start' || r.a.type === 'finish');
      const cks = A.cols().filter((k) => k !== 'level' || tr).slice(0, o.cols || 6);
      const F = VH.fieldsAll();
      const out = [];
      if (!found) out.push(text('Il Focus scelto non c\'è in questo progetto: si stampa il Programma completo.', { size: 8.5, bold: true }));
      const parts = [];
      if (o.wbsBreak) { let cur = null; rows.forEach((r) => { if (r.g && r.lvl === 0) { cur = []; parts.push(cur); } if (!cur) { cur = []; parts.push(cur); } cur.push(r); }); } else parts.push(rows);
      parts.filter((pr) => pr.length).forEach((pr, pi) => {
        const g = A.ganttSvg(pr);
        const crop = extra && extra.window ? { x0: Math.max(0, g.X(extra.window[0])), x1: Math.min(g.W, g.X(extra.window[1] + 1)) } : null;
        const left = table(cks.map((k) => col(F[k].short || F[k].label, Math.max(1, (F[k].w || 80) / 60), F[k].num || F[k].date ? (F[k].date ? 'left' : 'right') : 'left', F[k].w || 80)),
          pr.map((r) => (r.g ? cks.map((k, i) => (i === 0 ? r.label + ' (' + r.members.length + ')' : '')) : cks.map((k) => { const f = F[k]; const v = f.get(ctx, r.a); if (f.date) return D(v); if (f.num && typeof v === 'number') return Number.isInteger(v) ? I(v) : N(v); return VH.fmtField(f, ctx, r.a); }))),
          { groups: pr.map((r, i) => (r.g ? i : -1)).filter((i) => i >= 0), indent: pr.map((r) => r.lvl || 0), title: 'Gantt' });
        if (pi) out.push(pagebreak());
        out.push(svgB(g.svg, g.W, g.geom.HH + pr.length * g.geom.ROWH, { split: 'x', left, rowH: g.geom.ROWH, headH: g.geom.HH, nrows: pr.length, fitPages: Number(o.fitPages) || 0, crop }));
      });
      if (o.legend !== false) out.push(text('Legenda: barre piene per le attività, rosse per le critiche; ' + (o.baseline ? 'barra grigia sottile per ' + low('baseline') + ' sotto le barre' : 'senza ' + low('baseline')) + '; linea tratteggiata alla ' + low('dataDate') + ' ' + U.fd(ctx.p.dataDate) + '.', { size: 8 }));
      return out;
    });
  }

  /* reticolo come a schermo, con le impostazioni correnti */
  function netBlocks(o, ctx) {
    const R = M.Views.reticolo; if (!R) return [text('Reticolo non disponibile.')];
    const A = M.Views.attivita;
    return withFocus(o.focusId || '', null, () => {
      const tr = A && A.traceInfo ? A.traceInfo(ctx) : null;
      const html = R.render(ctx, tr);
      const div = document.createElement('div'); div.innerHTML = html;
      const svg = div.querySelector('#netsvg'); if (!svg) return [text('Reticolo vuoto.')];
      const vb = (svg.getAttribute('viewBox') || '0 0 800 600').split(/\s+/).map(Number);
      const z = S.ui.net.zoom || 1; const W = Math.round(vb[2] * z), H = Math.round(vb[3] * z);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.removeAttribute('style'); svg.removeAttribute('id');
      return [svgB(svg.outerHTML, W, H, { split: 'x', fitPages: Number(o.fitPages) || 1 })];
    });
  }

  function evCurves(ctx, w, h) {
    const p = ctx.p, rows = M.Costs.curves(p, ctx.s, ctx.bl, ctx.bls, S.db, ctx.ev);
    const ddi = rows.findIndex((r) => r.key === U.monthKey(U.dnOf(p.dataDate)));
    const kf = (v) => U.num(v / 1000, 0);
    const e = ctx.ev, mk = (k, v, c) => ({ x: ddi, y: v, color: c, label: L(k) + ' ' + kf(v) });
    return M.UI.lineChart({ w: w || 1000, h: h || 320, mr: 150, labels: rows.map((r) => U.monthLabel(r.key, true)), yFmt: (v) => U.num(v / 1000, 0), series: [
      { name: L('pv'), color: 'var(--c-4)', pts: rows.map((r, i) => [i, r.pv]), endFmt: (v) => kf(v) },
      { name: L('ev'), color: 'var(--c-2)', w: 3, pts: rows.map((r, i) => (r.ev !== undefined ? [i, r.ev] : null)), label: false },
      { name: L('ac'), color: 'var(--c-3)', w: 3, pts: rows.map((r, i) => (r.ac !== undefined ? [i, r.ac] : null)), label: false },
      { name: 'Stima a finire', color: 'var(--c-3)', dash: '4 4', pts: rows.map((r, i) => (r.fc !== undefined ? [i, r.fc] : null)), endFmt: (v) => L('eac') + ' ' + kf(v) }
    ], vline: ddi, vlabel: L('dataDate') + ' ' + U.fd(p.dataDate), marksCol: true, marks: ddi < 0 ? [] : [mk('pv', e.PV, 'var(--c-4)'), mk('ev', e.EV, 'var(--c-2)'), mk('ac', e.AC, 'var(--c-3)')], aria: 'Curve cumulate' });
  }
  const svgSize = (s) => { const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(s); return m ? [Number(m[1]), Number(m[2])] : [1000, 400]; };
  const chart = (s) => { const z = svgSize(s); return svgB(s, z[0], z[1]); };

  function irRows(p, kind, all) {
    const list = kind === 'iss' ? p.issues || [] : p.risks || [];
    return list.filter((x) => all || isOpen(x));
  }

  /* ---------- registro degli elementi (stampe.md, sezione 1) ---------- */
  register({ id: 'sintesi', label: () => 'Sintesi ' + L('projOf'), paper: 'A4', orient: 'portrait', opts: [],
    blocks(o, ctx) {
      const p = ctx.p, e = ctx.ev, f = fin(ctx), bf = blFin(ctx), dv = wdays(ctx, f, bf);
      const paths = (ctx.s.paths || []).slice(0, 6);
      const act = M.Risk.active(p);
      return [title(p.code + ' - ' + (p.workName || p.name)),
        text(L('dataDate') + ' ' + U.fd(p.dataDate) + ', ' + low('baseline') + ' ' + (ctx.bl ? ctx.bl.code : 'da assegnare') + '.', { size: 9 }),
        kpis([{ label: 'Fine prevista', value: U.fd(f), note: bf !== null ? U.vsBase(dv || 0) + ' su ' + low('baseline') : '' }, { label: L('spi'), value: U.num(e.SPI) }, { label: L('cpi'), value: U.num(e.CPI) }, { label: L('bac'), value: U.keur(e.BAC) }, { label: L('eac'), value: U.keur(e.EAC), note: L('vac') + ' ' + U.keur(e.VAC) }, { label: L('ev'), value: U.keur(e.EV), note: e.BAC ? U.pct((e.EV / e.BAC) * 100) + ' del ' + L('bac') : '' }, { label: L('contingency'), value: U.keur(M.Risk.reserve(p)), note: U.cnt(act.length, 'elemento acceso', 'elementi accesi') }, { label: 'Attività', value: String(p.activities.filter((a) => a.type !== 'wbs').length) }]),
        title(L('critPath') + ': catene principali'),
        table([col('Percorso', 0.8), col('Attività', 0.8, 'right'), col('Durata (g)', 0.9, 'right'), col('Inizio', 1), col('Fine', 1), col(L('tf') + ' (g)', 0.9, 'right'), col('Prima e ultima attività', 3)],
          paths.map((x) => ['P' + x.n, I(x.count), I(x.length), D(x.start), D(x.finish - 1), I(x.float), actCode(p, x.members[0]) + ' ... ' + actCode(p, x.members[x.members.length - 1])]), { title: 'Percorsi critici' }),
        title(L('issue') + ' e rischi accesi'),
        table([col('ID', 0.7), col('Tipo', 1), col('Titolo', 4), col('Giorni', 0.7, 'right'), col('Euro', 1.2, 'right'), col(L('expected'), 1.2, 'right')],
          act.map((x) => [x.id, M.Risk.isRisk(x) ? x.type || 'minaccia' : L('issue'), x.title, I((x.impact || {}).days || ''), N((x.impact || {}).cost || 0), N(M.Risk.expected(x))]), { title: 'Accesi', empty: 'Nessun elemento acceso' })];
    } });

  register({ id: 'gantt', label: 'Gantt', paper: 'A3', orient: 'landscape', excel: true,
    opts: [{ k: 'focusId', label: 'Focus', type: 'select', values: focusValues, def: '' }, { k: 'zoom', label: 'Scala del tempo', type: 'select', values: () => ZOOMS, def: '' }, { k: 'fitPages', label: 'Adatta a N pagine in larghezza', type: 'number', def: 1 }, { k: 'wbsBreak', label: () => 'Interruzione di pagina per ' + L('wbs'), type: 'check', def: false }, { k: 'baseline', label: () => 'Mostra ' + low('baseline'), type: 'check', def: false }, { k: 'summary', label: () => 'Solo i riassuntivi ' + L('wbs'), type: 'check', def: false }, { k: 'legend', label: 'Legenda', type: 'check', def: true }],
    blocks(o, ctx) { return ganttBlocks(o, ctx); } });

  register({ id: 'lookahead', label: () => L('lookahead'), paper: 'A3', orient: 'landscape', excel: true,
    opts: [{ k: 'weeks', label: 'Settimane', type: 'select', values: () => [['2', '2 settimane'], ['4', '4 settimane']], def: '4' }],
    blocks(o, ctx) {
      const wk = Number(o.weeks) === 2 ? 2 : 4; const DD = U.dnOf(ctx.p.dataDate); const w = [DD - 1, DD + wk * 7];
      const inWin = (a) => { const d = VH.dates(ctx, a); const s = d.start !== null ? d.start : d.finish, f = d.finish !== null ? d.finish : d.start; return !a.af && s !== null && s <= w[1] && f >= w[0]; };
      return [text('Attività da ' + U.fd(w[0] + 1) + ' a ' + U.fd(w[1]) + ', scala giornaliera.', { size: 9 })].concat(ganttBlocks({ focusId: 'lookahead' + wk, zoom: 'day', fitPages: 1, legend: false }, ctx, { filter: inWin, window: w }));
    } });

  register({ id: 'critico', label: 'Percorso critico', paper: 'A4', orient: 'landscape',
    opts: [{ k: 'paths', label: 'Percorsi da stampare', type: 'number', def: 3 }],
    blocks(o, ctx) {
      const p = ctx.p; const out = [];
      (ctx.s.paths || []).slice(0, Math.max(1, Number(o.paths) || 3)).forEach((x) => {
        out.push(title('Percorso ' + x.n + ': ' + x.count + ' attività, ' + x.length + ' g, ' + L('tf') + ' ' + x.float + ' g'));
        out.push(table([col('ID', 0.8), col('Attività', 3.2), col('Durata (g)', 0.8, 'right'), col('Rimanente (g)', 0.9, 'right'), col('Inizio', 0.9), col('Fine', 0.9), col(L('tf') + ' (g)', 0.7, 'right'), col('Driver', 1.4)],
          x.members.map((id) => { const a = ctx.byId.get(id); const r = ctx.s.acts[id] || {}; const d = VH.dates(ctx, a); return [a.code, a.name, I(a.od), I(a.rd), D(d.start), D(d.finish), I(r.tf), VH.driverLabel(r.driverType || r.driver || '')]; }), { title: 'Percorso ' + x.n }));
      });
      if (!out.length) out.push(text('Nessun percorso critico: schedula il progetto (F9).'));
      return out;
    } });

  register({ id: 'reticolo', label: 'Reticolo', paper: 'A3', orient: 'landscape',
    opts: [{ k: 'fitPages', label: 'Adatta a N pagine in larghezza', type: 'number', def: 1 }],
    blocks(o, ctx) { return netBlocks(o, ctx); } });

  register({ id: 'ev', label: 'Earned Value', paper: 'A4', orient: 'landscape', opts: [],
    blocks(o, ctx) {
      const e = ctx.ev; const K = ['BAC', 'PV', 'EV', 'AC', 'SV', 'SPI', 'CV', 'CPI', 'EAC', 'ETC', 'VAC', 'TCPI'];
      const fmt = (k, v) => (v === null || v === undefined ? '-' : ['SPI', 'CPI', 'TCPI'].includes(k) ? U.num(v) : U.keur(v));
      const EVI = M.Info.EVI;
      const hist = (ctx.p.periodHistory || []).slice().sort((a, b) => (a.end < b.end ? -1 : 1));
      return [kpis(K.map((k) => ({ label: L(k.toLowerCase(), 'esteso') || k, value: fmt(k, e[k]) }))),
        table([col('Indice', 1.9), col('Valore', 0.8, 'right'), col('Formula', 3.4), col('Lettura', 3.9)], K.map((k) => { const x = EVI[k] || {}; return [L(k.toLowerCase(), 'esteso') || k, fmt(k, e[k]), fill(x.f || ''), x.say ? x.say(e) : '']; }), { title: 'Indici' }),
        title('Curve cumulate (k€)'), chart(evCurves(ctx)),
        title('Andamento per periodo'),
        table([col('Periodo', 1.2), col(L('pv'), 1, 'right'), col(L('ev'), 1, 'right'), col(L('ac'), 1, 'right'), col(L('spi'), 0.8, 'right'), col(L('cpi'), 0.8, 'right')],
          hist.map((h) => [U.monthLabel(U.monthKey(U.dnOf(h.end)), true), N(h.pv), N(h.ev), N(h.ac), h.pv ? N(h.ev / h.pv) : '', h.ac ? N(h.ev / h.ac) : '']).concat([[L('dataDate') + ' ' + U.fd(ctx.p.dataDate), N(e.PV), N(e.EV), N(e.AC), N(e.SPI), N(e.CPI)]]), { title: 'Periodi' })];
    } });

  register({ id: 'scostamenti', label: 'Scostamenti sulla fine', paper: 'A4', orient: 'portrait', excel: true,
    opts: [{ k: 'only', label: 'Solo le attività in ritardo', type: 'check', def: true }],
    blocks(o, ctx) {
      const F = VH.fieldsAll();
      const rows = ctx.p.activities.filter((a) => a.type !== 'wbs').map((a) => ({ a, v: F.varFinish.get(ctx, a) })).filter((x) => x.v !== null && (!o.only || x.v < 0)).sort((x, y) => x.v - y.v);
      return [text('Variazione della fine rispetto a ' + low('baseline') + ' ' + (ctx.bl ? ctx.bl.code : '(da assegnare)') + ', in giorni lavorativi: negativa = in ritardo.'),
        table([col('ID', 0.8), col('Attività', 3.4), col(L('wbs'), 1), col('Fine ' + low('baseline'), 1), col('Fine', 1), col('Variazione (g)', 1, 'right'), col('Stato', 1)],
          rows.map((x) => [x.a.code, x.a.name, VH.wbsPath(ctx, x.a.wbsId), D(F.blFinish.get(ctx, x.a)), D(F.finish.get(ctx, x.a)), I(x.v), VH.status(x.a)]), { title: 'Scostamenti', empty: 'Nessuno scostamento' })];
    } });

  register({ id: 'costi', label: 'Costi e ricavi', paper: 'A4', orient: 'landscape', excel: true,
    opts: [{ k: 'dim', label: 'Aggregazione', type: 'select', values: () => [['wbs', 'Per ' + L('wbs')], ['company', 'Per impresa'], ['mat', 'Per materiale'], ['cbs', 'Per conto'], ['kind', 'Per natura']], def: 'wbs' }],
    blocks(o, ctx) {
      const rows = M.Costs.aggregate(ctx.p, S.db, ctx.s, ctx.ev, o.dim || 'wbs');
      const rv = M.Revenue.project(ctx.p, ctx);
      const tot = rows.reduce((a, r) => ({ bud: a.bud + r.bud, act: a.act + r.act, rem: a.rem + r.rem, ev: a.ev + r.ev }), { bud: 0, act: 0, rem: 0, ev: 0 });
      const cbs = (k) => { const c = (S.db.costAccounts || []).find((x) => x.id === k); return c ? c.code + ' ' + c.name : k; };
      const body = rows.map((r) => { const atc = r.act + r.rem; return [o.dim === 'cbs' ? cbs(r.label) : r.label, N(r.bud), N(r.ev), N(r.act), N(r.rem), N(atc), N(r.bud - atc), r.act ? N(r.ev / r.act) : '']; });
      body.push(['Totale', N(tot.bud), N(tot.ev), N(tot.act), N(tot.rem), N(tot.act + tot.rem), N(tot.bud - tot.act - tot.rem), tot.act ? N(tot.ev / tot.act) : '']);
      return [kpis([{ label: L('revTotal'), value: U.keur(rv.total), note: rv.open ? 'da ripartire ' + U.keur(rv.open) : '' }, { label: L('ac'), value: U.keur(ctx.ev.AC) }, { label: L('eac'), value: U.keur(ctx.ev.EAC) }, { label: 'Margine previsto', value: U.keur(rv.total - ctx.ev.EAC), note: rv.total ? U.pct(((rv.total - ctx.ev.EAC) / rv.total) * 100) : '' }]),
        table([col('Voce', 3), col(L('bac'), 1.1, 'right'), col(L('ev'), 1.1, 'right'), col(L('ac'), 1.1, 'right'), col(L('etc'), 1.1, 'right'), col(L('eac'), 1.1, 'right'), col('Differenza', 1.1, 'right'), col(L('cpi'), 0.7, 'right')], body, { title: 'Costi', groups: [body.length - 1] })];
    } });

  register({ id: 'cashflow', label: 'Cash flow e SIL', paper: 'A4', orient: 'landscape', opts: [],
    blocks(o, ctx) {
      const C = M.Views.costi;
      const c = C && C.cashRows ? C.cashRows(ctx) : { list: [] };
      const cur = M.Revenue.curve(ctx.p, ctx);
      const out = [];
      if (C && C.cashChart && c.list.length) out.push(chart(C.cashChart(c.list)), text('Per ogni mese la barra a sinistra sono le entrate, quella a destra le uscite; la linea è il saldo cumulato.', { size: 8 }));
      out.push(table([col('Periodo', 1.3), col('Uscite', 1, 'right'), col('Entrate', 1, 'right'), col('Saldo', 1, 'right'), col('Saldo cumulato', 1.1, 'right')], c.list.map((x) => [U.monthLabel(x.key, true), N(x.out), N(x.in), N(x.bal), N(x.cum)]), { title: 'Cash flow' }));
      out.push(title(L('prod') + ' per periodo'));
      out.push(table([col('Periodo', 1.3), col(L('prodPlan'), 1, 'right'), col(L('prod'), 1, 'right'), col('Cumulata programmata', 1.1, 'right'), col('Cumulata prodotta', 1.1, 'right')], cur.map((r) => [U.monthLabel(r.key, true), N(r.plan), r.prod === null || r.prod === undefined ? '' : N(r.prod), N(r.planCum), r.prodCum === null || r.prodCum === undefined ? '' : N(r.prodCum)]), { title: 'SIL' }));
      return out;
    } });

  register({ id: 'risultato', label: 'Risultato di commessa', paper: 'A4', orient: 'portrait', opts: [],
    blocks(o, ctx) {
      const C = M.Views.controllo; if (!C || !C.resultData) return [text('Risultato non disponibile.')];
      const d = C.resultData(ctx), p = ctx.p;
      const r = (l, a, b) => [l, a === null ? '-' : N(a), N(b), a === null ? '' : N(b - a)];
      const MF = p.mustFinish ? U.dnOf(p.mustFinish) : null, f = fin(ctx);
      return [kpis([{ label: 'Risultato', value: U.keur(d.res1), note: d.rev1 ? U.pct((d.res1 / d.rev1) * 100) + ' dei ricavi' : '' }, { label: 'Risultato con opportunità e rischi', value: U.keur(d.fin1) }, { label: L('contingency'), value: U.keur(M.Risk.reserve(p)) }, { label: 'Fine prevista', value: U.fd(f), note: MF ? 'contrattuale ' + U.fd(MF) + ', ' + U.vsPrev(wdays(ctx, MF, f) || 0) : '' }]),
        table([col('', 2.6), col('Budget iniziale', 1, 'right'), col('Previsione attuale', 1, 'right'), col('Variazione', 1, 'right')],
          [r(L('revTotal'), d.rev0, d.rev1), r('Costi totali', d.cost0, d.cost1), r('Risultato', d.res0, d.res1), r('Opportunità accese', null, d.opp), r('Rischi accesi', null, -d.thr), r(L('issue') + ' (voci accese)', null, -d.iss), r('Risultato con opportunità e rischi', d.fin0, d.fin1)], { title: 'Prospetto', groups: [2, 6] }),
        title('Dal ricavo al risultato'), chart(C.waterfall(d)),
        title('Curve cumulate (k€)'), chart(evCurves(ctx, 900, 320))];
    } });

  const irCols = (kind) => [col('ID', 0.6), col('Tipo', 0.9), col('Titolo', 3.2), col('Responsabile', 1.1), col('Stato', 0.8)].concat(kind === 'risk' ? [col('P x I', 0.6), col('Probabilità', 0.9, 'right')] : [col('Priorità', 0.7)]).concat([col('Giorni', 0.6, 'right'), col('Euro', 1, 'right'), col(L('expected'), 1, 'right'), col('Attività', 0.7), col(kind === 'risk' ? 'Risposta' : 'Azione', 1.8), col('Creato', 0.8)]);
  const irRow = (p, x, kind) => { const im = x.impact || {}; return [x.id, kind === 'risk' ? x.type || 'minaccia' : L('issue'), x.title, x.owner || '', x.status || 'Aperto'].concat(kind === 'risk' ? [x.p && x.i ? x.p + ' x ' + x.i : '', x.prob ? N(x.prob) : ''] : [x.prio || '']).concat([I(im.days || ''), im.cost ? N(im.cost) : '', M.Risk.quantified(x) ? N(M.Risk.expected(x)) : '', actCode(p, im.actId || x.actId || (x.acts || [])[0]), kind === 'risk' ? VH.responseLabel(x.response) : x.note || '', D(x.created)]); };
  ['issue', 'rischi'].forEach((id) => {
    const kind = id === 'issue' ? 'iss' : 'risk';
    register({ id, label: id === 'issue' ? () => (L('issue') === 'Issue' || L('issue') === 'Criticità' ? L('issueLog') : 'Registro ' + low('issue')) : 'Registro dei rischi', paper: 'A4', orient: 'landscape', excel: true,
      opts: [{ k: 'all', label: 'Anche i chiusi', type: 'check', def: false }],
      blocks(o, ctx) {
        const items = irRows(ctx.p, kind, o.all);
        return [text((o.all ? 'Tutti gli elementi' : 'Elementi aperti') + ': ' + items.length + '. ' + L('contingency') + ' ' + U.eur(M.Risk.reserve(ctx.p)) + '.'),
          table(irCols(kind), items.map((x) => irRow(ctx.p, x, kind)), { title: id === 'issue' ? L('issue') : 'Rischi', empty: 'Nessun elemento' })];
      } });
  });

  register({ id: 'tavole', label: 'Registro tavole', paper: 'A4', orient: 'portrait', excel: true, opts: [],
    blocks(o, ctx) {
      const p = ctx.p;
      return [table([col('Codice', 1), col('Titolo', 3), col('Revisione', 0.7), col('Data', 0.8), col('Attività collegate', 2.2)],
        (p.drawings || []).map((d) => [d.code, d.title, d.rev || '', D(d.date), p.activities.filter((a) => (a.drawings || []).includes(d.id)).map((a) => a.code).join(', ')]), { title: 'Tavole', empty: 'Nessuna tavola' })];
    } });

  register({ id: 'avanzamento', label: 'Avanzamento del periodo', paper: 'A4', orient: 'landscape', excel: true, opts: [],
    blocks(o, ctx) {
      const p = ctx.p, DD = U.dnOf(p.dataDate);
      const per = (S.db.periods || []).find((f) => U.dnOf(f.start) <= DD && U.dnOf(f.end) >= DD);
      const from = per ? U.dnOf(per.start) : DD - 30;
      const users = (id) => (S.db.users.find((u) => u.id === id) || { name: id || '' }).name;
      const ent = (p.progress || []).slice().sort((a, b) => (a.at < b.at ? -1 : 1));
      const upd = p.activities.filter((a) => a.type !== 'wbs' && ((a.as && U.dnOf(a.as) >= from) || (a.af && U.dnOf(a.af) >= from) || (a.as && !a.af)));
      return [text('Periodo dal ' + U.fd(from) + ' alla ' + low('dataDate') + ' ' + U.fd(DD) + '.'),
        table([col('ID', 0.8), col('Attività', 3), col('Inizio reale', 0.9), col('Fine reale', 0.9), col(L('physPct'), 0.8, 'right'), col('Rimanente (g)', 0.9, 'right'), col('Stato', 1)],
          upd.map((a) => [a.code, a.name, D(a.as), D(a.af), N(a.pct || 0), I(a.rd || 0), VH.status(a)]), { title: 'Attività aggiornate', empty: 'Nessuna attività aggiornata' }),
        title('Inserimenti e approvazioni'),
        table([col('ID', 0.8), col('Attività', 2.4), col('Da', 1.2), col('Il', 1.1), col('Valori', 2), col('Stato', 1), col('Note', 2)],
          ent.map((e) => { const a = ctx.byId.get(e.actId) || {}; const v = e.values || {}; return [a.code || '', a.name || '', users(e.by), U.fts(e.at), (v.as ? 'inizio ' + U.fd(v.as) + ' ' : '') + (v.af ? 'fine ' + U.fd(v.af) + ' ' : '') + (v.pct !== undefined ? '% ' + U.num(v.pct) + ' ' : '') + (v.rd !== undefined ? 'rim. ' + v.rd + ' g' : ''), e.status || '', e.note || '']; }), { title: 'Inserimenti', empty: 'Nessun inserimento' })];
    } });

  register({ id: 'qualita', label: 'Controlli di qualità', paper: 'A4', orient: 'portrait', opts: [],
    blocks(o, ctx) {
      let q = [];
      try { q = ctx.s.acts && Object.keys(ctx.s.acts).length ? M.CPM.quality(ctx.p, ctx.s, ctx.bls, S.db, S.S().dcma) : []; } catch (e) { q = []; }
      return [text(q.length ? q.filter((x) => x.ok).length + ' controlli superati su ' + q.length + '.' : 'Schedula il progetto (F9) per calcolare i controlli.'),
        table([col('Controllo', 1.6), col('Cosa misura', 3), col('Soglia', 0.9), col('Valore', 1.1, 'right'), col('Esito', 0.8)], q.map((x) => [x.name, x.what, x.th, x.val, x.ok ? 'superato' : 'da vedere']), { title: 'Qualità' })];
    } });

  /* schermata corrente: l'elemento della pagina aperta, altrimenti titoli, KPI, tabelle e grafici letti dalla pagina */
  const ROUTE_EL = { 'programma/gantt': 'gantt', 'programma/reticolo': 'reticolo', 'programma/schedulazione': 'qualita', 'controllo/ev': 'ev', 'controllo/risultato': 'risultato', 'controllo/baseline': 'scostamenti', 'costi/sintesi': 'costi', 'costi/cashflow': 'cashflow', 'costi/ricavi': 'cashflow', 'struttura/tavole': 'tavole', 'avanzamento/inserimento': 'avanzamento', 'avanzamento/campo': 'avanzamento' };
  function domBlocks(root) {
    const out = [];
    if (!root) return [text('Nessuna pagina aperta.')];
    const h1 = root.querySelector('h1'); if (h1) out.push(title(h1.textContent.trim()));
    root.querySelectorAll('.kpis').forEach((k) => { const it = [...k.querySelectorAll('.kpi')].map((x) => ({ label: ((x.querySelector('.ey') || {}).textContent || '').trim(), value: ((x.querySelector('.v') || {}).textContent || '').trim(), note: ((x.querySelector('p:not(.ey)') || {}).textContent || '').trim() })); if (it.length) out.push(kpis(it)); });
    root.querySelectorAll('table').forEach((t) => {
      if (t.closest('.modal-bg')) return;
      const head = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
      const body = [...t.querySelectorAll('tbody tr')].filter((tr) => tr.offsetParent !== null || !tr.closest('[hidden]'));
      if (!body.length) return;
      const n = Math.max(head.length, ...body.map((tr) => tr.children.length));
      const cols = Array.from({ length: n }, (x, i) => col(head[i] || '', 1, (body[0].children[i] && body[0].children[i].classList.contains('n')) ? 'right' : 'left'));
      const rows = body.map((tr) => Array.from({ length: n }, (x, i) => { const c = tr.children[i]; if (!c) return ''; const inp = c.querySelector('input:not([type=checkbox]),select'); return (inp ? (inp.tagName === 'SELECT' ? (inp.options[inp.selectedIndex] || {}).text || '' : inp.value) : c.textContent).replace(/\s+/g, ' ').trim(); }));
      out.push(table(cols, rows, { groups: body.map((tr, i) => (tr.classList.contains('tot') || tr.classList.contains('grp') ? i : -1)).filter((i) => i >= 0), title: 'Tabella' }));
    });
    root.querySelectorAll('svg.chart').forEach((s) => { const z = svgSize(s.outerHTML); out.push(svgB(s.outerHTML, z[0], z[1])); });
    if (out.length <= 1) out.push(text('La pagina non ha tabelle o grafici da stampare.'));
    return out;
  }
  register({ id: 'schermata', label: 'Schermata corrente', paper: '', orient: '', opts: [],
    blocks(o, ctx) {
      const r = o.route || (M.App && M.App.route ? M.App.route() : { mod: 'programma', sub: 'gantt' });
      const k = r.mod + '/' + r.sub;
      if (k === 'programma/gantt' && S.ui.view === 'net') return netBlocks({}, ctx);
      if (k === 'programma/gantt' || k === 'programma/reticolo') return k === 'programma/reticolo' ? netBlocks({}, ctx) : ganttBlocks({ fitPages: 1 }, ctx);
      if (ROUTE_EL[k] && ROUTE_EL[k] !== 'schermata') return get(ROUTE_EL[k]).blocks(defaults(ROUTE_EL[k]), ctx);
      if (k === 'controllo/issue-rischi') return get('issue').blocks(defaults('issue'), ctx).concat([pagebreak()], get('rischi').blocks(defaults('rischi'), ctx));
      if (o.route && M.App && M.App.route && M.App.route().mod === 'stampe') return [text('Questa pagina si stampa dalla pagina stessa: aprila e premi Ctrl+P.')];
      return domBlocks(document.querySelector('#main'));
    } });

  REG.forEach((el) => { if (el.excel) el.excel = function (o) { return excelFromBlocks(el.blocks(defaults(el.id, o), VH.ctx()), lab(el.label)); }; });

  M.Printables = { register, list, get, defaults, blocks, excelFromBlocks, cell: { N, I, D, txt } };
})(window.M = window.M || {});
