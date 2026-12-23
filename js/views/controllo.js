/* meridian - 07 Baseline ed Earned Value: baseline, indici spiegati, curve, andamento, confronti, scostamenti, issue, rischi, soglie */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);
  const EVK = ['BAC', 'PV', 'EV', 'AC', 'SV', 'CV', 'SPI', 'CPI', 'EAC', 'ETC', 'VAC', 'TCPI'];
  /* indici che aprono l'elenco che li genera */
  const KL = { SPI: 'spi', CPI: 'cpi', EAC: 'eac' };

  function evFor(ctx, wbs) { return wbs ? M.Costs.ev(ctx.p, ctx.s, ctx.bl, ctx.bls, S.db, { technique: S.S().evTechnique, eac: S.S().eacMethod, wbs }) : ctx.ev; }
  /* riga breve sotto il valore: sigla e formula, oppure sigla e parole dove la formula è lunga; EAC segue il metodo scelto */
  const EAC_F = { cpi: '{bac} / {cpi}', rem: '{ac} + costo rimanente', cpispi: '{ac} + ({bac} - {ev}) / ({cpi} x {spi})', pf1: '{ac} + ({bac} - {ev})' };
  const EV_LINE = { BAC: 'costo pianificato', PV: 'lavoro previsto', EV: 'lavoro fatto', AC: 'speso per farlo', TCPI: 'efficienza da qui' };
  const evLine = (k) => {
    const e = M.Info.EVI[k], eac = EAC_F[S.S().eacMethod] || EAC_F.cpi;
    /* senza sigle il nome è già nell'etichetta: resta la sola formula, scritta come testo perché vada a capo tra le parole */
    if (L(e.lx) === L(e.lx, 'esteso')) return EV_LINE[k] || '= ' + esc(fill(k === 'EAC' ? eac : e.fx || e.f));
    return UI.term(e.lx) + (EV_LINE[k] ? ' - ' + EV_LINE[k] : ' = ' + (k === 'EAC' ? VH.fillT(eac) : UI.formula(k)));
  };
  const fmtEV = (k, v) => (v === null || v === undefined ? '-' : ['SPI', 'CPI', 'TCPI'].includes(k) ? U.num(v) : U.keur(v));

  function matrix(e) {
    const ci = e.CPI === null ? 1 : e.CPI > 1.005 ? 0 : e.CPI >= 0.995 ? 1 : 2;
    const si = e.SPI === null ? 1 : e.SPI > 1.005 ? 0 : e.SPI >= 0.995 ? 1 : 2;
    const H = [' &gt; 1', ' = 1', ' &lt; 1'].map((x) => '<span>' + UI.term('spi') + x + '</span>'), R = [' &gt; 1', ' = 1', ' &lt; 1'].map((x) => '<span>' + UI.term('cpi') + x + '</span>');
    const T = [['anticipo, sotto budget', 'nei tempi, sotto budget', 'ritardo, sotto budget'], ['anticipo, nel budget', 'nei tempi, nel budget', 'ritardo, nel budget'], ['anticipo, sopra budget', 'nei tempi, sopra budget', 'ritardo, sopra budget']];
    const C = [['ok', 'ok', 'warn'], ['ok', 'ok', 'warn'], ['warn', 'warn', 'bad']];
    let h = '<div class="mx" role="table" aria-label="Matrice tempi e costi"><div role="row" class="mxr"><span role="columnheader"></span>' + H.map((x) => '<span role="columnheader" class="mxh">' + x + '</span>').join('') + '</div>';
    R.forEach((r, i) => { h += '<div role="row" class="mxr"><span role="rowheader" class="mxh">' + r + '</span>' + T[i].map((t, j) => '<span role="cell" class="mxc ' + C[i][j] + (i === ci && j === si ? ' cur' : '') + '">' + t + (i === ci && j === si ? '<b> - siamo qui</b>' : '') + '</span>').join('') + '</div>'; });
    return h + '</div>';
  }

  function compareTable(ctx) {
    const A = S.proj(S.ui.ctrlA) || ctx.bl || ctx.p, B = S.ui.ctrlB === ctx.p.id || !S.proj(S.ui.ctrlB) ? ctx.p : S.proj(S.ui.ctrlB);
    const ca = VH.ctx(A), cb = VH.ctx(B.id === ctx.p.id ? ctx.p : B);
    const wf = M.Costs.wbsFilter(ctx.p, S.ui.ctrlWbs || null);
    const rows = [];
    const ids = new Set(A.activities.map((a) => a.id).concat(B.activities.map((a) => a.id)));
    let sum = { db: 0, dev: 0 };
    ids.forEach((id) => {
      const a = A.activities.find((x) => x.id === id), b = cb.p.activities.find((x) => x.id === id);
      const ref = b || a; if (!wf(ref)) return;
      if (!a || !b) { rows.push('<tr><td class="mono">' + esc(ref.code) + '</td><td>' + esc(ref.name) + '</td><td colspan="9" class="muted">' + (a ? 'solo in A' : 'solo in B') + '</td></tr>'); return; }
      const da = VH.dates(ca, a), dbb = VH.dates(cb, b);
      const sv = da.start !== null && dbb.start !== null ? M.Cal.between(ctx.pcal, dbb.start, da.start) : null;
      const fv = da.finish !== null && dbb.finish !== null ? M.Cal.between(ctx.pcal, dbb.finish + 1, da.finish + 1) : null;
      const ra = ca.s.acts[id] || {}, rb = cb.s.acts[id] || {};
      const ea = ca.ev.per[id] || {}, eb = cb.ev.per[id] || {};
      const dBud = (eb.bud || 0) - (ea.bud || 0), dEv = (eb.ev || 0) - (ea.ev || 0);
      sum.db += dBud; sum.dev += dEv;
      if (!sv && !fv && !dBud && !dEv && ra.tf === rb.tf && (a.od || 0) === (b.od || 0) && !S.ui.ctrlAll) return;
      rows.push('<tr><td class="mono">' + esc(b.code) + '</td><td>' + esc(b.name) + '</td><td>' + U.fd(da.start) + '</td><td>' + U.fd(dbb.start) + '</td><td class="n ' + UI.dayCls(sv) + '">' + (sv === null ? '' : U.vsBase(sv)) + '</td><td>' + U.fd(da.finish) + '</td><td>' + U.fd(dbb.finish) + '</td><td class="n ' + UI.dayCls(fv) + '">' + (fv === null ? '' : U.vsBase(fv)) + '</td><td class="n">' + (ra.tf === null || ra.tf === undefined ? '' : ra.tf) + ' → ' + (rb.tf === null || rb.tf === undefined ? '' : rb.tf) + '</td><td class="n">' + (dBud ? U.num(dBud) : '') + '</td><td class="n">' + (dEv ? U.num(dEv) : '') + '</td></tr>');
    });
    const fa = ca.s.finishDay, fb = cb.s.finishDay;
    const opts = S.projects((x) => x.work === ctx.p.work).map((x) => [x.id, x.code + ' (' + x.status + ')']);
    return '<div class="tool cmp"><label class="lbl">A ' + UI.sel('ctrlA', opts, A.id) + '</label><label class="lbl">B ' + UI.sel('ctrlB', opts, B.id) + '</label><label class="lbl">' + UI.term('wbs') + ' ' + UI.sel('ctrlWbs', [['', 'Tutta']].concat((ctx.p.wbs || []).map((w) => [w.id, VH.wbsPath(ctx, w.id) + ' ' + w.name])), S.ui.ctrlWbs || '') + '</label><label class="sw"><input type="checkbox" data-c="ctrlAll"' + (S.ui.ctrlAll ? ' checked' : '') + '> Anche le righe senza differenze</label><span class="sp"></span><button type="button" class="btn sm" data-a="ctrlExport">' + UI.ic('down', 16) + 'Excel</button></div>' +
      '<div class="kpis sm cmp"><div class="kpi"><p class="ey">Fine A</p><div class="v">' + U.fd(fa) + '</div><p>' + esc(A.code) + '</p></div><div class="kpi"><p class="ey">Fine B</p><div class="v">' + U.fd(fb) + '</div><p>' + esc(B.code) + '</p></div><div class="kpi"><p class="ey">Scostamento fine (A - B)</p><div class="v ' + UI.dayCls(M.Cal.between(ctx.pcal, cb.s.finish, ca.s.finish)) + '">' + U.vsBase(M.Cal.between(ctx.pcal, cb.s.finish, ca.s.finish)) + '</div></div><div class="kpi"><p class="ey">Delta budget (B - A)</p><div class="v">' + U.keur(sum.db) + '</div></div><div class="kpi"><p class="ey">Delta ' + L('ev') + ' (B - A)</p><div class="v">' + U.keur(sum.dev) + '</div></div></div>' +
      UI.table(['ID', 'Attività', 'Inizio A', 'Inizio B', { t: 'Var. inizio', n: 1 }, 'Fine A', 'Fine B', { t: 'Var. fine', n: 1 }, { t: UI.term('tf') + ' A → B', n: 1 }, { t: 'Delta budget', n: 1 }, { t: 'Delta ' + UI.term('ev'), n: 1 }], rows, { empty: 'Nessuna differenza', cls: 'compact' }) + '<p class="help">Variazioni in giorni lavorativi come A - B: negativo significa che B è più tardi di A.</p>';
  }

  function periodTable(ctx) {
    const h = (ctx.p.periodHistory || []).slice().sort((a, b) => (a.end < b.end ? -1 : 1));
    const cur = { periodId: 'cur', end: ctx.p.dataDate, pv: ctx.ev.PV, ev: ctx.ev.EV, ac: ctx.ev.AC, current: true };
    const all = h.concat(h.some((x) => x.end === ctx.p.dataDate) ? [] : [cur]);
    let prev = null;
    const rows = all.map((x) => { const spi = x.pv ? x.ev / x.pv : null, cpi = x.ac ? x.ev / x.ac : null; const dev = prev ? x.ev - prev.ev : x.ev, dac = prev ? x.ac - prev.ac : x.ac, dpv = prev ? x.pv - prev.pv : x.pv; const pspi = dpv ? dev / dpv : null, pcpi = dac ? dev / dac : null; prev = x; const per = (S.db.periods || []).find((f) => f.id === x.periodId); return '<tr class="' + (x.current ? 'sel' : '') + '"><td>' + esc(per ? per.name : 'Corrente ' + U.fd(x.end)) + (x.current ? ' ' + UI.chip('non storicizzato', 'warn') : '') + '</td><td class="n">' + U.keur(x.pv) + '</td><td class="n">' + U.keur(x.ev) + '</td><td class="n">' + U.keur(x.ac) + '</td><td class="n ' + (spi < 0.9 ? 'neg' : '') + '">' + U.num(spi) + '</td><td class="n ' + (cpi < 0.9 ? 'neg' : '') + '">' + U.num(cpi) + '</td><td class="n">' + U.keur(dev) + '</td><td class="n">' + U.keur(dac) + '</td><td class="n ' + (pspi !== null && pspi < 0.9 ? 'neg' : '') + '">' + (pspi === null ? '' : U.num(pspi)) + '</td><td class="n ' + (pcpi !== null && pcpi < 0.9 ? 'neg' : '') + '">' + (pcpi === null ? '' : U.num(pcpi)) + '</td></tr>'; });
    return UI.table(['Periodo', { t: UI.term('pv') + ' cum.', n: 1 }, { t: UI.term('ev') + ' cum.', n: 1 }, { t: UI.term('ac') + ' cum.', n: 1 }, { t: UI.term('spi') + ' cum.', n: 1 }, { t: UI.term('cpi') + ' cum.', n: 1 }, { t: UI.term('ev') + ' del periodo', n: 1 }, { t: UI.term('ac') + ' del periodo', n: 1 }, { t: UI.term('spi') + ' del periodo', n: 1 }, { t: UI.term('cpi') + ' del periodo', n: 1 }], rows, { cls: 'compact' }) + '<p class="help">Confronto periodo contro periodo dai valori storicizzati (' + L('periodStore') + '). Gli indici del periodo leggono solo il lavoro del mese.</p>';
  }

  /* ---------- issue e rischi: permesso, filtro, identificativi, comandi ---------- */
  const canIR = () => S.can('baseline') || S.can('cost');
  const capIR = () => (S.can('baseline') ? 'baseline' : 'cost');
  const isOpen = (x) => x.status !== 'Chiuso';
  const irFilter = () => S.ui.irFilter || 'aperti';
  const shown = (x) => { const f = irFilter(); return f === 'tutti' || (f === 'chiusi' ? !isOpen(x) : isOpen(x)); };
  /* prossimo identificativo libero (I-nnn, R-nn), anche dopo le eliminazioni */
  function nextId(list, pre, base, pad) { let n = base; (list || []).forEach((x) => { const m = new RegExp('^' + pre + '-(\\d+)$').exec(x.id || ''); if (m) n = Math.max(n, Number(m[1])); }); return pre + '-' + String(n + 1).padStart(pad, '0'); }
  const irName = (kind) => (kind === 'iss' ? L('issue') : 'Rischio');
  const irList = (w, kind) => (kind === 'iss' ? (w.issues = w.issues || []) : (w.risks = w.risks || []));
  function irSet(kind, id, fn, label) { return S.mutate((w) => { const x = irList(w, kind).find((y) => y.id === id); if (x) fn(x, w); }, { affects: false, cap: capIR(), label }); }

  /* ---------- registro di issue e rischi: filtri, tabella, matrice cliccabile ---------- */
  const irKind = (x) => (M.Risk.isRisk(x) ? x.type : 'issue');
  const irTypeLabel = (x) => (M.Risk.isRisk(x) ? (x.type === 'opportunità' ? L('opportunity') : 'Minaccia') : L('issue'));
  /* elementi del registro con i filtri: stato, solo accesi, tipo, testo, casella della matrice */
  function irItems(p) {
    const f = S.ui.irf || {}; const q = String(S.ui.irQ || '').trim().toLowerCase();
    const codeOf = (id) => ((p.activities || []).find((a) => a.id === id) || {}).code || '';
    return (p.issues || []).map((x) => ({ x, kind: 'iss' })).concat((p.risks || []).map((x) => ({ x, kind: 'risk' }))).filter(({ x }) => {
      if (!shown(x)) return false;
      if (f.on && !x.on) return false;
      if (f.type && f.type !== 'tutti' && irKind(x) !== f.type) return false;
      if (S.ui.irCell) { const [pp, ii] = S.ui.irCell.split('|').map(Number); if (!M.Risk.isRisk(x) || x.p !== pp || x.i !== ii) return false; }
      if (q) { const t = [x.id, x.title, x.owner, x.note, x.response, codeOf((x.impact || {}).actId || x.actId)].join(' ').toLowerCase(); if (!t.includes(q)) return false; }
      return true;
    });
  }
  /* il termine del registro cambia con il lessico (issue, criticità): articolo e aggettivo lo seguono */
  const issueF = () => /(à|[^m]a|ione)$/.test(low('issue'));
  const newIssue = () => (issueF() ? 'Nuova ' : 'Nuovo ') + low('issue');

  function registry(ctx) {
    const p = ctx.p; const f = S.ui.irf || {};
    const list = irItems(p);
    const codeOf = (id) => ((p.activities || []).find((a) => a.id === id) || {});
    const can = canIR(); const d = can ? '' : ' disabled';
    const rows = list.map(({ x, kind }) => {
      const im = x.impact || {}; const actId = im.actId || x.actId || (x.acts || [])[0]; const a = actId ? codeOf(actId) : null;
      const q = M.Risk.quantified(x), ev = M.Risk.expected(x), opp = x.type === 'opportunità';
      return '<tr data-ctx="' + kind + '" data-id="' + esc(x.id) + '" class="' + (isOpen(x) ? '' : 'closed') + '"><td class="mono">' + esc(x.id) + '</td><td>' + UI.chip(irTypeLabel(x), kind === 'iss' ? (x.prio === 'Alta' ? 'bad' : x.prio === 'Media' ? 'warn' : 'info') : opp ? 'ok' : 'warn') + '</td><td>' + esc(x.title) + (q ? '' : ' ' + UI.chip('Solo formalizzato', 'info')) + (x.source === 'soglia' ? ' <span class="small muted">da soglia</span>' : '') + '</td><td>' + esc(x.owner || '') + '</td><td>' + esc(x.status || 'Aperto') + (isOpen(x) ? '' : '<br><span class="small muted">' + U.fd(x.closedAt) + '</span>') + '</td>' +
        '<td><label class="ck"><input type="checkbox" data-c="irOn" data-k="' + kind + '" data-id="' + esc(x.id) + '"' + (x.on ? ' checked' : '') + d + ' aria-label="Acceso ' + esc(x.id) + '"></label></td>' +
        '<td class="n">' + (kind === 'risk' ? U.pct(x.prob || 0) : '-') + '</td><td class="n">' + (im.days ? (opp ? '-' : '+') + im.days : '') + '</td><td class="n">' + (im.cost ? U.num(im.cost) : '') + '</td><td class="n ' + (ev < 0 ? 'pos' : ev > 0 ? 'neg' : '') + '">' + (q ? U.num(ev) : '') + '</td>' +
        '<td>' + (a && a.id ? '<button type="button" class="lnk mono" data-a="selAct" data-id="' + esc(a.id) + '" data-r="attivita" title="Apri nel Gantt">' + esc(a.code) + '</button>' : '') + '</td><td class="small">' + esc(kind === 'risk' ? VH.responseLabel(x.response) : x.note || '') + '</td><td>' + U.fd(x.created) + '</td>' +
        '<td class="ra">' + (can ? '<button type="button" class="ibx" data-a="irEdit" data-k="' + kind + '" data-id="' + esc(x.id) + '" aria-label="Modifica ' + esc(x.id) + '" title="Modifica">' + UI.ic('edit', 15) + '</button>' : '') + '</td></tr>';
    });
    const res = M.Risk.reserve(p);
    const shownOn = list.filter(({ x }) => x.on && isOpen(x));
    rows.push('<tr class="tot"><td colspan="8"><b>Totale degli elementi mostrati</b> <span class="small muted">' + list.length + ' elementi, ' + shownOn.length + ' accesi</span></td><td class="n"><b>' + U.num(U.sum(list, ({ x }) => Number((x.impact || {}).cost) || 0)) + '</b></td><td class="n"><b>' + U.num(U.sum(shownOn, ({ x }) => M.Risk.expected(x))) + '</b></td><td colspan="4"><b>' + esc(L('contingency')) + ' ' + U.eur(res) + '</b></td></tr>');
    const tsel = [['tutti', 'Tutti i tipi'], ['issue', L('issue')], ['minaccia', 'Minacce'], ['opportunità', 'Opportunità']];
    const tools = '<div class="irtool"><div class="seg sm" role="group" aria-label="Filtro per stato">' + [['aperti', 'Aperti'], ['chiusi', 'Chiusi'], ['tutti', 'Tutti']].map(([k, l]) => '<button type="button" class="btn sm' + (irFilter() === k ? ' on' : '') + '" aria-pressed="' + (irFilter() === k) + '" data-a="irFilter" data-k="' + k + '">' + l + '</button>').join('') + '</div>' +
      '<label class="sw"><input type="checkbox" data-c="irfOn"' + (f.on ? ' checked' : '') + '> Solo accesi</label><label class="lbl">Tipo ' + UI.sel('irfType', tsel, f.type || 'tutti', '', 'sm') + '</label><input class="inp sm" type="search" placeholder="Cerca nel testo" value="' + esc(S.ui.irQ || '') + '" data-i="irQ" aria-label="Cerca in issue e rischi">' +
      (S.ui.irCell ? '<span class="chip info">P' + S.ui.irCell.replace('|', ' x I') + ' <button type="button" class="ibx" data-a="irCell" data-k="" aria-label="Togli il filtro della matrice">' + UI.ic('x', 13) + '</button></span>' : '') + '</div>';
    const heat = (function () { let h = '<div class="heat" role="grid" aria-label="Matrice probabilità per impatto: clic per filtrare">'; for (let pr = 5; pr >= 1; pr--) { for (let im = 1; im <= 5; im++) { const n = (p.risks || []).filter((r) => isOpen(r) && r.p === pr && r.i === im); const sc = pr * im; const k = pr + '|' + im; h += '<button type="button" class="hc ' + (sc >= 15 ? 'bad' : sc >= 8 ? 'warn' : 'ok') + (S.ui.irCell === k ? ' on' : '') + '" data-a="irCell" data-k="' + (S.ui.irCell === k ? '' : k) + '" title="P' + pr + ' x I' + im + (n.length ? ': ' + n.map((r) => r.id).join(', ') : '') + '" aria-label="Probabilità ' + pr + ', impatto ' + im + ': ' + esc(n.length ? n.map((r) => r.id).join(', ') : 'nessun rischio') + '" aria-pressed="' + (S.ui.irCell === k) + '">' + (n.length ? n.map((r) => esc(r.id)).join(' ') : '') + '</button>'; } } return h + '</div><p class="small muted">Righe: probabilità 5 → 1. Colonne: impatto 1 → 5. Rischi aperti.</p>'; })();
    return '<div class="kpis sm"><div class="kpi"><p class="ey">' + esc(L('contingency')) + '</p><div class="v">' + U.keur(res) + '</div><p>' + (M.Risk.active(p).length === 1 ? '1 elemento acceso e aperto' : M.Risk.active(p).length + ' elementi accesi e aperti') + '</p></div><div class="kpi"><p class="ey">' + esc(L('eac', 'esteso')) + ' con rischi</p><div class="v">' + U.keur(M.Risk.eacWithRisk(p, ctx)) + '</div></div><div class="kpi"><p class="ey">Aperti</p><div class="v">' + (p.issues || []).concat(p.risks || []).filter(isOpen).length + '</div><p>' + (p.issues || []).filter(isOpen).length + ' ' + esc(low('issue')) + ', ' + (p.risks || []).filter(isOpen).length + ' rischi</p></div></div>' +
      '<div class="row">' + UI.card('Registro', UI.table(['ID', 'Tipo', 'Titolo', 'Responsabile', 'Stato', 'Acceso', { t: 'Probabilità', n: 1 }, { t: 'Giorni', n: 1 }, { t: 'Euro', n: 1 }, { t: L('expected'), n: 1 }, 'Attività', 'Risposta o azione', 'Creato', ''], rows, { cls: 'compact irreg', empty: 'Nessun elemento con questi filtri', scroll: true }) + '<p class="help">Clic destro su una riga: Modifica, Accendi o spegni, Chiudi o Riapri, Elimina, Apri in. Gli elementi accesi e aperti contano nel totale di ' + low('contingency') + '; per le opportunità giorni ed euro sono risparmi.</p>', { info: 'issues', tools, style: 'flex:4 1 1100px' }) +
      UI.card('Matrice probabilità per impatto', heat, { info: 'risks', style: 'flex:1 1 260px' }) + '</div>';
  }

  /* ---------- risultato di commessa: ricavi, costi, opportunità e rischi, tempi ---------- */
  function resultData(ctx) {
    const p = ctx.p, rv = M.Revenue.project(p, ctx);
    const blBac = ctx.bl ? U.sum((ctx.bl.activities || []).filter((a) => a.type !== 'wbs'), (a) => M.Costs.actCost(a, S.db).bud) : ctx.ev.BAC;
    const act = M.Risk.active(p);
    const opp = U.sum(act.filter((x) => x.type === 'opportunità'), (x) => -M.Risk.expected(x));
    const thr = U.sum(act.filter((x) => x.type === 'minaccia'), (x) => M.Risk.expected(x));
    const iss = U.sum(act.filter((x) => !M.Risk.isRisk(x)), (x) => M.Risk.expected(x));
    const rev0 = Number(p.contractValue) || 0, cost0 = blBac, res0 = rev0 - cost0;
    const rev1 = rv.total, cost1 = ctx.ev.EAC, res1 = rev1 - cost1;
    const fin1 = res1 + opp - thr - iss;
    return { p, rv, rev0, rev1, cost0, cost1, res0, res1, opp, thr, iss, fin0: res0, fin1, pct: (v, r) => (r ? (v / r) * 100 : null) };
  }
  /* cascata: ricavi, meno costi, risultato, più opportunità, meno rischi e issue, risultato finale */
  function waterfall(d) {
    const steps = [{ l: L('revenue'), v: d.rev1, tot: true }, { l: 'Costi', v: -d.cost1 }, { l: 'Risultato', v: d.res1, tot: true }, { l: 'Opportunità', v: d.opp }, { l: 'Rischi e ' + low('issue'), v: -(d.thr + d.iss) }, { l: 'Risultato finale', v: d.fin1, tot: true }];
    let run = 0; const bars = steps.map((s) => { let y0, y1; if (s.tot) { y0 = 0; y1 = s.v; run = s.v; } else { y0 = run; y1 = run + s.v; run = y1; } return Object.assign({}, s, { y0, y1 }); });
    const W = 680, H = 300, ml = 70, mr = 16, mt = 24, mb = 34, iw = W - ml - mr, ih = H - mt - mb;
    let lo = 0, hi = 0; bars.forEach((b) => { lo = Math.min(lo, b.y0, b.y1); hi = Math.max(hi, b.y0, b.y1); }); if (hi === lo) hi = lo + 1; const pad = (hi - lo) * 0.08; hi += pad; if (lo < 0) lo -= pad;
    const X = (i) => ml + (i + 0.5) * (iw / bars.length), Y = (v) => mt + ih - ((v - lo) / (hi - lo)) * ih, bw = Math.min(70, (iw / bars.length) * 0.6), kf = (v) => U.num(v / 1000, 0) + ' k€';
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Cascata del ' + esc(low('result')) + '">';
    for (let k = 0; k <= 4; k++) { const v = lo + ((hi - lo) * k) / 4; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="cgl"/><text x="' + (ml - 8) + '" y="' + (Y(v) + 4) + '" class="ax" text-anchor="end">' + esc(kf(v)) + '</text>'; }
    if (lo < 0) g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" style="stroke:var(--muted)"/>';
    bars.forEach((b, i) => {
      const top = Math.max(b.y0, b.y1), bot = Math.min(b.y0, b.y1); const col = b.tot ? 'var(--summary)' : b.v >= 0 ? 'var(--c-2)' : 'var(--c-3)';
      g += '<rect x="' + (X(i) - bw / 2) + '" y="' + Y(top) + '" width="' + bw + '" height="' + Math.max(1, Y(bot) - Y(top)) + '" style="fill:' + col + '"><title>' + esc(b.l + ': ' + U.eur(b.v)) + '</title></rect>';
      g += '<text x="' + X(i) + '" y="' + ((b.y1 === b.y0 && top < 0 ? Y(0) : Y(top)) - 6) + '" class="lbl" text-anchor="middle">' + esc((b.tot || b.v < 0 ? '' : '+') + kf(b.v)) + '</text><text x="' + X(i) + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + esc(b.l) + '</text>';
      if (i < bars.length - 1) g += '<line x1="' + (X(i) + bw / 2) + '" x2="' + (X(i + 1) - bw / 2) + '" y1="' + Y(b.y1) + '" y2="' + Y(b.y1) + '" style="stroke:var(--muted)" stroke-dasharray="3 3"/>';
    });
    return g + '</svg>';
  }
  function result(ctx) {
    const d = resultData(ctx), p = ctx.p;
    const go = (html, a, v) => '<button type="button" class="klink" data-a="' + a + '" data-v="' + esc(v || '') + '" title="Mostra l\'elenco">' + html + '</button>';
    const pct = (v, r) => (r ? ' <span class="small muted">' + U.pct((v / r) * 100) + '</span>' : '');
    const row = (lab, v0, v1, link, o) => { o = o || {}; const dv = v0 === null ? null : v1 - v0; return '<tr class="' + (o.cls || '') + '"><td>' + (o.b ? '<b>' + lab + '</b>' : lab) + '</td><td class="n">' + (v0 === null ? '-' : U.num(v0) + (o.p ? pct(v0, d.rev0) : '')) + '</td><td class="n ' + (o.sign && v1 < 0 ? 'neg' : '') + '">' + (link ? go(U.num(v1), link[0], link[1]) : U.num(v1)) + (o.p ? pct(v1, d.rev1) : '') + '</td><td class="n ' + (dv === null || !dv ? '' : (o.inv ? -dv : dv) < 0 ? 'neg' : 'pos') + '">' + (dv === null ? '' : U.num(dv)) + '</td></tr>'; };
    const rows = [row(L('revTotal'), d.rev0, d.rev1, ['resGo', 'ricavi']), row('Costi totali', d.cost0, d.cost1, ['resGo', 'sintesi'], { inv: 1 }), row('Risultato', d.res0, d.res1, null, { b: 1, p: 1, sign: 1, cls: 'sub' }),
      row('Opportunità accese', null, d.opp, ['resRisk', 'opportunità']), row('Rischi accesi', null, -d.thr, ['resRisk', 'minaccia']), row(L('issue') + ' (voci accese)', null, -d.iss, ['resRisk', 'issue']), row('Risultato con opportunità e rischi', d.fin0, d.fin1, null, { b: 1, p: 1, sign: 1, cls: 'tot' })];
    /* tempi */
    const MF = p.mustFinish ? U.dnOf(p.mustFinish) : null, fin = ctx.s.finishDay, wi = M.Views.controllo.lastWhatIf && M.Views.controllo.lastWhatIf.pid === p.id ? M.Views.controllo.lastWhatIf : null;
    const wd = (a, b) => (a === null || b === null || a === undefined || b === undefined ? null : M.Cal.between(ctx.pcal, a + 1, b + 1));
    const tv = (v) => (v === null ? '' : '<span class="' + UI.dayCls(-v) + '">' + U.vsPrev(v) + '</span>');
    const times = '<dl class="kv"><dt>' + L('mustFinish') + '</dt><dd>' + (MF ? U.fd(MF) : '<span class="muted">non indicata</span>') + '</dd><dt>Fine prevista</dt><dd><b>' + U.fd(fin) + '</b> ' + tv(wd(MF, fin)) + '</dd><dt>Fine con rischi accesi</dt><dd class="calc"><span>' + (wi && !wi.error ? '<b>' + U.fd(wi.finishRisk) + '</b> ' + tv(wd(MF, wi.finishRisk)) + ' <span class="small muted">(' + U.signed(wi.delta) + ' g sulla prevista, calcolata alle ' + new Date(wi.at).toTimeString().slice(0, 5) + ')</span>' : '<span class="muted">da calcolare</span>') + '</span><button type="button" class="btn sm" data-a="resCalc">Calcola</button></dd></dl><p class="help">Scostamenti in giorni lavorativi rispetto alla ' + low('mustFinish') + ': positivo significa più tardi.</p>';
    /* curve EV cumulate con previsione e previsione con riserva */
    const cr = M.Costs.curves(p, ctx.s, ctx.bl, ctx.bls, S.db, ctx.ev);
    const R = M.Risk.reserve(p), ETC = ctx.ev.ETC || 0, ddKey = U.monthKey(U.dnOf(p.dataDate));
    const ddi = cr.findIndex((r) => r.key === ddKey);
    const showRev = !!S.ui.resRev; const revK = showRev ? new Map(M.Revenue.curve(p, ctx).map((r) => [r.key, r])) : null;
    const kf = (v) => U.num(v / 1000, 0);
    const series = [
      { name: L('pv'), color: 'var(--c-4)', pts: cr.map((r, i) => [i, r.pv]), endFmt: kf },
      { name: L('ev'), color: 'var(--c-2)', w: 3, pts: cr.map((r, i) => (r.ev !== undefined ? [i, r.ev] : null)), label: false },
      { name: L('ac'), color: 'var(--c-3)', w: 3, pts: cr.map((r, i) => (r.ac !== undefined ? [i, r.ac] : null)), label: false },
      { name: 'Previsione', color: 'var(--c-3)', dash: '4 4', pts: cr.map((r, i) => (r.fc !== undefined ? [i, r.fc] : null)), endFmt: kf },
      { name: 'Previsione con rischi', color: 'var(--c-6)', dash: '2 5', pts: cr.map((r, i) => (r.fc !== undefined ? [i, ETC ? r.fc + ((r.fc - ctx.ev.AC) / ETC) * R : r.fc] : null)), endFmt: kf }
    ].concat(showRev ? [{ name: L('prodPlan'), color: 'var(--c-5)', dash: '6 4', pts: cr.map((r, i) => (revK.has(r.key) ? [i, revK.get(r.key).planCum] : null)), endFmt: kf }, { name: L('prod'), color: 'var(--c-5)', w: 3, pts: cr.map((r, i) => (revK.has(r.key) && revK.get(r.key).prodCum !== null ? [i, revK.get(r.key).prodCum] : null)), label: false }] : []);
    const chart = UI.lineChart({ w: 940, h: 380, mr: 170, labels: cr.map((r) => U.monthLabel(r.key, true)), yFmt: (v) => U.num(v / 1000, 0), series, vline: ddi, vlabel: L('dataDate'), aria: 'Curve cumulate con previsione e riserva per rischi' });
    /* i cinque elementi con il valore atteso più alto */
    const top = (p.issues || []).concat(p.risks || []).filter((x) => M.Risk.isOpen(x) && M.Risk.quantified(x)).sort((a, b) => Math.abs(M.Risk.expected(b)) - Math.abs(M.Risk.expected(a))).slice(0, 5)
      .map((x) => '<tr data-ctx="' + (M.Risk.isRisk(x) ? 'risk' : 'iss') + '" data-id="' + esc(x.id) + '"><td>' + go('<span class="mono">' + esc(x.id) + '</span>', 'resItem', x.id) + '</td><td>' + esc(x.title) + '</td><td>' + (x.on ? UI.chip('acceso', 'warn') : UI.chip('spento', 'info')) + '</td><td class="n ' + (M.Risk.expected(x) < 0 ? 'pos' : 'neg') + '">' + U.num(M.Risk.expected(x)) + '</td></tr>');
    return '<div class="kpis">' + UI.kpi('Risultato', go(U.keur(d.res1), 'resGo', 'ricavi'), d.rev1 ? U.pct((d.res1 / d.rev1) * 100) + ' dei ricavi' : '', d.res1 < 0 ? 'neg' : 'pos') + UI.kpi('Risultato con opportunità e rischi', U.keur(d.fin1), d.rev1 ? U.pct((d.fin1 / d.rev1) * 100) + ' dei ricavi' : '', d.fin1 < 0 ? 'neg' : 'pos') + UI.kpi(L('contingency'), go(U.keur(R), 'resRisk', ''), U.cnt(M.Risk.active(p).length, 'elemento acceso', 'elementi accesi')) + UI.kpi('Fine prevista', U.fd(fin), MF ? 'contrattuale ' + U.fd(MF) : '') + '</div>' +
      '<div class="row eq">' + UI.card('Prospetto', UI.table(['', { t: 'Budget iniziale', n: 1 }, { t: 'Previsione attuale', n: 1 }, { t: 'Variazione', n: 1 }], rows, { cls: 'compact' }) + '<p class="help">' + VH.fillT('Budget iniziale: valore contrattuale e {bac} del piano approvato ({~baseline}). Previsione: ricavi con le varianti approvate e {eac}. Opportunità, rischi e {~issue} accesi al valore atteso. Importi in euro; ogni numero apre l\'elenco che lo genera.') + (d.rv.estimated ? ' Ricavi stimati: il progetto non ha righe di ricavo.' : d.rv.open ? ' Ricavi in parte da ripartire: ' + U.eur(d.rv.open) + ' di contratto senza righe di ricavo.' : '') + '</p>', { info: 'contract', style: 'flex:3 1 560px' }) +
      UI.card('Tempi', times, { style: 'flex:2 1 360px' }) + '</div>' +
      '<div class="row">' + UI.card('Dal ricavo al risultato', waterfall(d) + UI.legend([['Positivi', 'var(--c-2)'], ['Negativi', 'var(--c-3)'], ['Totali', 'var(--summary)']]), { style: 'flex:3 1 640px' }) +
      UI.card('Elementi con il valore atteso più alto', UI.table(['ID', 'Titolo', 'Stato', { t: L('expected'), n: 1 }], top, { cls: 'compact', empty: 'Nessun elemento quantificato' }) + '<p class="help">Clic destro su una riga per Apri in...</p>', { style: 'flex:2 1 360px' }) + '</div>' +
      UI.card('Curve cumulate (k€)', '<label class="sw"><input type="checkbox" data-c="resRev"' + (showRev ? ' checked' : '') + '> Mostra ' + low('prodPlan') + ' e ' + low('prod') + '</label>' + chart + '<p class="help">' + VH.fillT('Previsione a finire fino al {eac}; tratteggiata a punti la stessa previsione più {~contingency} (') + U.keur(R) + ').</p>', { info: 'EV' });
  }

  /* riserva per rischi e costo a vita intera con rischi, separati dagli indici (che non cambiano) */
  function riskRow(p, e) {
    const r = M.Risk.reserve(p), n = M.Risk.active(p).length;
    return '<div class="kpis sm"><div class="kpi"><p class="ey">' + esc(L('contingency')) + '</p><div class="v">' + M.Links.num(U.keur(r), 'iss') + '</div><p>' + n + (n === 1 ? ' elemento acceso' : ' elementi accesi') + '</p></div><div class="kpi"><p class="ey">' + esc(L('eac', 'esteso')) + ' con rischi</p><div class="v">' + U.keur((e.EAC || 0) + r) + '</div><p>' + esc(L('eac')) + ' ' + U.keur(e.EAC) + ' + ' + esc(low('contingency')) + '</p></div></div>';
  }
  M.Views.controllo = {
    title: 'Controllo',
    render() {
      const ctx = VH.ctx(); const p = ctx.p;
      const wbs = S.ui.evWbs || '';
      const e = evFor(ctx, wbs); M.VH.lastEV = e;
      const es = !wbs ? M.Costs.earnedSchedule(p, e, ctx.bl, ctx.bls, S.db) : null;
      const canB = S.can('baseline');
      const sameWork = S.projects((x) => x.work === p.work && x.id !== p.id && (x.status === 'BASE' || x.status === 'BKG'));
      const bls = UI.table(['Ruolo', L('baseline'), 'Data di salvataggio', 'Fine'], VH.BL_ROLES().map(([k, l]) => { const b = p.baselines && p.baselines[k] ? S.proj(p.baselines[k]) : null; return '<tr><td>' + l + '</td><td>' + (canB ? UI.sel('blAssign', [['', L('blNone')]].concat(sameWork.map((x) => [x.id, x.code])), b ? b.id : '', 'data-k="' + k + '"', 'sm') : esc(b ? b.code : L('blNone'))) + '</td><td>' + (b ? U.fd(b.savedAt) : '') + '</td><td>' + (b && b.sched ? U.fd(b.sched.finishDay) : '') + '</td></tr>'; }));
      /* riquadri a tre fasce: etichetta, valore, sigla con la formula; la frase lunga è nell'icona i */
      const cards = EVK.map((k) => { const ev = M.Info.EVI[k]; const l = ev.light(e); const v = e[k]; const fm = evLine(k); return '<div class="evk ' + (l || '') + '"><p class="ey"><span class="two" title="' + esc(L(ev.lx, 'esteso')) + '">' + esc(L(ev.lx, 'esteso')) + '</span>' + UI.i(k, true) + '</p><b class="' + (l === 'bad' ? 'neg' : '') + '">' + (KL[k] ? M.Links.num(fmtEV(k, v), KL[k], S.db.activeProject) : fmtEV(k, v)) + '</b><small>' + fm + '</small></div>'; }).join('');
      /* curve */
      const rows = M.Costs.curves(p, ctx.s, ctx.bl, ctx.bls, S.db, ctx.ev);
      const labels = rows.map((r) => U.monthLabel(r.key, true));
      const ddi = rows.findIndex((r) => r.key === U.monthKey(U.dnOf(p.dataDate)));
      const kf = (v) => U.num(v / 1000, 0);
      /* le etichette alla data di aggiornamento vanno in colonna, fuori dalle curve: ci stanno anche i termini lunghi */
      const chart = wbs ? '<p class="muted">Le curve sono calcolate sull\'intero progetto: togli il filtro WBS per vederle.</p>' : UI.lineChart({ w: 940, h: 400, mr: 150, labels, yFmt: (v) => U.num(v / 1000, 0), series: [
        { name: L('pv'), color: 'var(--c-4)', pts: rows.map((r, i) => [i, r.pv]), endFmt: (v) => kf(v) },
        { name: L('ev'), color: 'var(--c-2)', w: 3, pts: rows.map((r, i) => (r.ev !== undefined ? [i, r.ev] : null)), label: false },
        { name: L('ac'), color: 'var(--c-3)', w: 3, pts: rows.map((r, i) => (r.ac !== undefined ? [i, r.ac] : null)), label: false },
        { name: 'Stima a finire', color: 'var(--c-3)', dash: '4 4', pts: rows.map((r, i) => (r.fc !== undefined ? [i, r.fc] : null)), endFmt: (v) => L('eac') + ' ' + kf(v) }
      ], vline: ddi, vlabel: L('dataDate'), areas: ddi >= 0 ? [{ x: ddi - 0.18, y1: e.PV, y2: e.EV, color: 'var(--c-4)', label: '' }, { x: ddi + 0.18, y1: e.AC, y2: e.EV, color: 'var(--c-3)', label: '' }] : [], marksCol: true, marks: ddi < 0 ? [] : [{ x: ddi, y: e.PV, color: 'var(--c-4)', label: L('pv') + ' ' + kf(e.PV) }, { x: ddi, y: e.EV, color: 'var(--c-2)', label: L('ev') + ' ' + kf(e.EV) }, { x: ddi, y: e.AC, color: 'var(--c-3)', label: L('ac') + ' ' + kf(e.AC) }, { x: ddi, y: (e.PV + e.EV) / 2, color: 'var(--c-4)', label: L('sv') + ' ' + kf(e.SV), dot: false }, { x: ddi, y: (e.AC + e.EV) / 2, color: 'var(--c-3)', label: L('cv') + ' ' + kf(e.CV), dot: false }], aria: 'Curve cumulate di ' + L('pv') + ', ' + L('ev') + ' e ' + L('ac') });
      /* andamento SPI e CPI */
      const hist = (p.periodHistory || []).slice().sort((a, b) => (a.end < b.end ? -1 : 1)).concat([{ end: p.dataDate, pv: ctx.ev.PV, ev: ctx.ev.EV, ac: ctx.ev.AC }]).filter((x, i, arr) => arr.findIndex((y) => y.end === x.end) === i);
      const trend = UI.lineChart({ w: 640, h: 280, mr: 90, labels: hist.map((h) => U.monthLabel(U.monthKey(U.dnOf(h.end)), true)), minY: 0.6, maxY: 1.2, band: [0.95, 1.05], refLine: 1, refLabel: '1,00', yFmt: (v) => U.num(v, 2), series: [{ name: L('spi'), color: 'var(--c-1)', w: 3, pts: hist.map((h, i) => [i, h.pv ? h.ev / h.pv : null]), dots: hist.map((h, i) => [i, h.pv ? h.ev / h.pv : null]), endFmt: (v) => U.num(v) }, { name: L('cpi'), color: 'var(--c-3)', w: 3, pts: hist.map((h, i) => [i, h.ac ? h.ev / h.ac : null]), dots: hist.map((h, i) => [i, h.ac ? h.ev / h.ac : null]), endFmt: (v) => U.num(v) }], aria: 'Andamento di ' + L('spi') + ' e ' + L('cpi') + ' per periodo' });
      /* scostamenti sulla fine */
      const fld = VH.fieldsAll();
      const varRows = p.activities.map((a) => ({ a, v: fld.varFinish.get(ctx, a) })).filter((x) => x.v !== null && x.v < 0).sort((x, y) => x.v - y.v).slice(0, 8).map((x) => '<tr data-ctx="act" data-id="' + esc(x.a.id) + '"><td><span class="mono">' + esc(x.a.code) + '</span> ' + esc(x.a.name) + '</td><td>' + U.fd(fld.blFinish.get(ctx, x.a)) + '</td><td>' + U.fd(fld.finish.get(ctx, x.a)) + (x.a.af ? ' A' : '') + '</td><td class="n neg">' + U.vsBase(x.v) + '</td></tr>');
      const ths = UI.table(['Parametro', UI.term('wbs'), 'Condizione', 'Priorità', 'Responsabile', ''], (p.thresholds || []).map((t, i) => '<tr><td>' + UI.sel('thF', [['SPI', L('spi')], ['CPI', L('cpi')], ['TF', L('tf')], ['VarFine', 'Variazione fine']], t.param, 'data-i="' + i + '" data-k="param"', 'sm') + '</td><td>' + UI.sel('thF', (p.wbs || []).map((w) => [w.id, VH.wbsPath(ctx, w.id)]), t.wbsId, 'data-i="' + i + '" data-k="wbsId"', 'sm') + '</td><td><div class="inl thc">' + UI.sel('thF', ['<', '>'], t.op, 'data-i="' + i + '" data-k="op" aria-label="Segno"', 'xs') + UI.numIn(t.value, 'data-c="thF" data-i="' + i + '" data-k="value" aria-label="Valore della soglia"', ['SPI', 'CPI'].includes(t.param) ? 2 : 0, 'xs') + '</div></td><td>' + UI.sel('thF', ['Alta', 'Media', 'Bassa'], t.prio, 'data-i="' + i + '" data-k="prio"', 'sm') + '</td><td><input class="inp sm" value="' + esc(t.owner) + '" data-c="thF" data-i="' + i + '" data-k="owner"></td><td class="ra"><button type="button" class="ibx" data-a="thDel" data-i="' + i + '" aria-label="Elimina soglia">' + UI.ic('trash', 15) + '</button></td></tr>'));
      const cmpMode = S.ui.cmpMode || 'prog';
      const sub = M.App.route().sub;
      const head = (sub, acts, o) => UI.head(Object.assign({ sub, acts }, o));
      const what = { a: 'whatIfOpen', t: 'Anteprima tempi con rischi accesi', ic: 'clock' };
      const noIR = canIR() ? '' : ' disabled';
      if (sub === 'baseline') return head('Quale riferimento usa ogni confronto e di quanto si è spostata la fine.', '<button type="button" class="btn" data-a="saveBaseline"' + (canB ? '' : ' disabled') + '>Salva ' + low('baseline') + '</button>') +
        '<div class="row">' + UI.card(L('baseline') + ' per ruolo', bls + '<p class="help">' + fill('A ogni {~variation} approvata si salva una copia nuova nel nodo BASE ({~baseline}): quella contrattuale non si sovrascrive.') + '</p>', { info: 'baselines', style: 'flex:1 1 440px' }) +
        UI.card('Scostamenti sulla fine', UI.table(['Attività', 'Fine ' + L('blShort'), 'Fine', { t: 'Var.', n: 1 }], varRows, { empty: 'Nessun ritardo rispetto a ' + low('baseline') }) + '<div class="acts"><a class="btn" href="#/attivita">Apri nel Gantt</a></div>', { style: 'flex:2 1 480px' }) + '</div>';
      if (sub === 'issue-rischi') return head('Registro unico di problemi, minacce e opportunità, con il valore atteso.', '<button type="button" class="btn" data-a="issAdd"' + noIR + '>' + UI.ic('plus', 16) + esc(newIssue()) + '</button><button type="button" class="btn-p" data-a="riskAdd"' + noIR + '>' + UI.ic('plus', 16) + 'Nuovo rischio</button>', { more: [what, { a: 'irExport', t: 'Esporta in Excel', ic: 'down' }] }) + registry(ctx);
      if (sub === 'risultato') return head('Ricavi, costi e margine: budget iniziale e previsione.', '<button type="button" class="btn" data-a="whatIfOpen">' + UI.ic('clock', 16) + 'Anteprima tempi con rischi accesi</button><button type="button" class="btn" data-a="resExport">' + UI.ic('down', 16) + 'Esporta in Excel</button>') + result(ctx);
      if (sub === 'soglie') return head('Limiti che, superati, aprono ' + (issueF() ? 'una ' : 'un ') + low('issue') + '.', '<button type="button" class="btn-p" data-a="monitorTh">Monitora ora</button>', { info: 'thresholds' }) +
        UI.card('', ths + '<div class="acts"><button type="button" class="btn" data-a="thAdd">' + UI.ic('plus', 16) + 'Aggiungi soglia</button></div>');
      return head('Scostamenti e indici alla ' + low('dataDate') + ' ' + U.fd(p.dataDate) + '. ' + L('baseline') + ': ' + esc(ctx.bl ? ctx.bl.code : 'nessun riferimento') + '.') +
        UI.card('', '<div class="tool flat"><label class="lbl">' + UI.term('wbs') + ' ' + UI.sel('evWbs', [['', 'Tutto il progetto']].concat((p.wbs || []).filter((w) => w.parent).map((w) => [w.id, VH.wbsPath(ctx, w.id) + ' ' + w.name])), wbs) + '</label><span class="chip info">Tecnica: ' + ({ pct: '% di completamento dell\'attività', '0/100': '0/100', '50/50': '50/50' })[S.S().evTechnique] + '</span><span class="chip info">' + L('eac') + ': ' + fill(EAC_F[S.S().eacMethod]) + '</span></div><div class="evg">' + cards + '</div>' + riskRow(p, e)) +
        '<div class="row">' + UI.card('Curve cumulate (k€)', chart + '<p class="help">' + VH.fillT('Valori scritti sulle curve. Alla {~dataDate}: la distanza {pv}-{ev} è lo scostamento di tempo ({sv}), quella {ev}-{ac} lo scostamento di costo ({cv}).') + '</p>', { info: 'EV', style: 'flex:3 1 880px' }) +
        UI.card('Dove siamo', matrix(e) + '<p>' + esc(M.Info.EVI.TCPI.say(e)) + '</p>' + (es ? '<h3 class="h3">Tempo e costo ' + UI.i('es') + '</h3><dl class="kv tc"><dt>' + UI.term('sv') + ' in euro</dt><dd class="' + UI.dayCls(e.SV) + '">' + U.keur(e.SV) + '</dd><dt>' + UI.term('sv') + ' in giorni (' + L('es', 'esteso') + ')</dt><dd class="' + UI.dayCls(es.SVt) + '">' + U.signed(es.SVt) + ' g lavorativi' + (es.SVt < 0 ? ', ritardo' : es.SVt > 0 ? ', anticipo' : '') + '</dd><dt>' + UI.term('spi') + '(t)</dt><dd>' + U.num(es.SPIt) + '</dd><dt>Fine prevista da ' + UI.term('es') + '</dt><dd>' + U.fd(es.forecastFinish) + '</dd><dt>Fine da CPM</dt><dd>' + U.fd(ctx.s.finishDay) + ' (' + U.vsBase(ctx.bls ? M.Cal.between(ctx.pcal, ctx.s.finish, ctx.bls.finish) : 0) + ')</dd><dt>' + UI.term('cv') + ' in euro</dt><dd class="' + UI.dayCls(e.CV) + '">' + U.keur(e.CV) + '</dd></dl><p class="help">' + fill('L\'indicatore {es|esteso} misura il ritardo come tempo: è il momento in cui il piano approvato ({~baseline}) prevedeva il valore oggi prodotto (') + U.fd(es.esDay) + ').</p>' : ''), { info: 'matrix', style: 'flex:1 1 340px' }) + '</div>' +
        UI.card('Andamento di ' + L('spi') + ' e ' + L('cpi') + ' per periodo', trend + UI.legend([[L('spi'), 'var(--c-1)'], [L('cpi'), 'var(--c-3)'], ['Fascia di riferimento 0,95 - 1,05', 'var(--ok-bg)']]), { style: 'flex:1 1 460px' }) +
        UI.card('Confronti', '<div class="seg mb"><button type="button" class="btn sm' + (cmpMode === 'prog' ? ' on' : '') + '" data-a="cmpMode" data-k="prog">Programma contro programma</button><button type="button" class="btn sm' + (cmpMode === 'per' ? ' on' : '') + '" data-a="cmpMode" data-k="per">Periodo contro periodo</button></div>' + (cmpMode === 'prog' ? compareTable(ctx) : periodTable(ctx)), { info: 'compare' });
    }
  };

  /* calcolo delle soglie e generazione degli issue */
  /* issue da soglia senza thresholdId (dati dimostrativi e progetti esistenti): abbinati alla soglia con lo stesso parametro e la stessa WBS letti dal titolo */
  const PARAM_WORDS = { SPI: ['spi'], CPI: ['cpi'], TF: ['tf', 'total float', 'float totale'], VarFine: ['variazione fine'] };
  const LEX_KEY = { SPI: 'spi', CPI: 'cpi', TF: 'tf' };
  function paramWords(param) {
    const t = M.Lex.TERMS[LEX_KEY[param]];
    return (PARAM_WORDS[param] || []).concat(t ? [t.pm[0], t.pm[1], t.cos[0], t.cos[1]].map((x) => String(x).toLowerCase()) : []);
  }
  function linkLegacy(c, ctx) {
    (c.issues || []).forEach((i) => {
      if (i.source !== 'soglia' || i.thresholdId) return;
      if (i.thId) { i.thresholdId = i.thId; delete i.thId; return; }
      const title = String(i.title || '').toLowerCase();
      const k = title.lastIndexOf(' su '); const where = k >= 0 ? title.slice(k + 4).trim() : '';
      const t = (c.thresholds || []).find((th) => {
        const w = ctx.wbsMap.get(th.wbsId) || {};
        const okW = where && [w.code, VH.wbsPath(ctx, th.wbsId)].filter(Boolean).some((x) => String(x).toLowerCase() === where);
        return okW && paramWords(th.param).some((x) => title.indexOf(x) === 0 || title.indexOf(' ' + x + ' ') >= 0);
      });
      if (t) i.thresholdId = t.id;
    });
  }
  function monitor() {
    const c = S.confirmed(); const ctx = VH.ctx(c);
    linkLegacy(c, ctx);
    const out = [];
    (c.thresholds || []).forEach((t) => {
      let v = null, where = (ctx.wbsMap.get(t.wbsId) || {}).code || '';
      if (t.param === 'SPI' || t.param === 'CPI') { const e = M.Costs.ev(c, ctx.s, ctx.bl, ctx.bls, S.db, { wbs: t.wbsId }); v = e[t.param]; }
      else if (t.param === 'TF') { const f = M.Costs.wbsFilter(c, t.wbsId); const tfs = c.activities.filter(f).map((a) => (ctx.s.acts[a.id] || {}).tf).filter((x) => x !== null && x !== undefined); v = tfs.length ? Math.min.apply(null, tfs) : null; }
      else if (t.param === 'VarFine') { v = ctx.bls ? M.Cal.between(ctx.pcal, ctx.s.finish, ctx.bls.finish) : null; }
      if (v === null) return;
      const hit = t.op === '<' ? v < t.value : v > t.value;
      if (hit) out.push({ t, v, where });
    });
    let n = 0;
    out.forEach(({ t, v, where }) => {
      const title = ({ SPI: L('spi'), CPI: L('cpi'), TF: L('tf'), VarFine: 'Variazione fine' })[t.param] + ' ' + (['SPI', 'CPI'].includes(t.param) ? U.num(v) : v + ' g') + (t.op === '<' ? ' sotto' : ' sopra') + ' soglia ' + (['SPI', 'CPI'].includes(t.param) ? U.num(t.value) : t.value) + ' su ' + where;
      const same = (c.issues || []).filter((i) => i.source === 'soglia' && (i.thresholdId || i.thId) === t.id);
      /* già aperto: niente doppioni; chiuso: si ricrea solo con una nuova data date */
      if (same.some(isOpen) || same.some((i) => !isOpen(i) && (i.closedDataDate || c.dataDate) === c.dataDate)) return;
      c.issues = c.issues || [];
      c.issues.push({ id: nextId(c.issues, 'I', 100, 3), title, prio: t.prio, status: 'Aperto', owner: t.owner, source: 'soglia', created: c.dataDate, thresholdId: t.id, on: false, impact: { days: 0, cost: 0, actId: '' } });
      n++;
    });
    S.save();
    return { hits: out.length, created: n };
  }

  /* finestra di modifica di un issue o di un rischio con tutti i campi */
  M.Views.controllo.resultData = resultData;
  M.Views.controllo.waterfall = waterfall;
  M.Views.controllo.editIR = function (kind, id) {
    const p = S.P(); const x = (kind === 'iss' ? p.issues : p.risks || []).find((y) => y.id === id); if (!x) return;
    const acts = [['', '-']].concat(p.activities.filter((a) => a.type !== 'wbs').map((a) => [a.id, a.code + ' ' + a.name]));
    const F = (lab, html) => '<label class="fld">' + lab + html + '</label>';
    const inp = (k, v, t) => '<input class="inp" id="ir-' + k + '"' + (t ? ' type="' + t + '"' : '') + ' value="' + esc(v === undefined || v === null ? '' : v) + '">';
    const body = kind === 'iss'
      ? F('Titolo', inp('title', x.title)) + '<div class="grid3">' + F('Priorità', UI.sel('noop', ['Alta', 'Media', 'Bassa'], x.prio, 'id="ir-prio"')) + F('Stato', UI.sel('noop', ['Aperto', 'In corso', 'Chiuso'], x.status, 'id="ir-status"')) + F('Responsabile', inp('owner', x.owner)) + '</div>' + F('Attività', UI.sel('noop', acts, x.actId || '', 'id="ir-act"')) + F('Note', '<textarea class="inp" id="ir-note" rows="3">' + esc(x.note || '') + '</textarea>')
      : F('Titolo', inp('title', x.title)) + '<div class="grid3">' + F('Tipo', UI.sel('noop', ['minaccia', 'opportunità'], x.type, 'id="ir-type"')) + F('Probabilità (1-5)', inp('p', x.p, 'number')) + F('Impatto (1-5)', inp('i', x.i, 'number')) + '</div><div class="grid3">' + F('Risposta', UI.sel('noop', VH.RESPONSES(), x.response, 'id="ir-resp"')) + F('Stato', UI.sel('noop', ['Aperto', 'Chiuso'], x.status || 'Aperto', 'id="ir-status"')) + F('Responsabile', inp('owner', x.owner)) + '</div>' + F('Attività interessate (ID separati da virgola)', inp('acts', (x.acts || []).map((a) => (p.activities.find((y) => y.id === a) || {}).code || a).join(', '))) + F('Note', '<textarea class="inp" id="ir-note" rows="3">' + esc(x.note || '') + '</textarea>');
    const im = x.impact || {};
    const quant = '<h3 class="h3">Quantificazione</h3><label class="sw"><input type="checkbox" id="ir-on"' + (x.on ? ' checked' : '') + '> Acceso: conta per ' + low('contingency') + ' e per l\'anteprima dei tempi</label>' +
      '<div class="grid3">' + F('Impatto sui tempi (giorni lavorativi)', inp('days', im.days || 0, 'number')) + F('Attività interessata', UI.sel('noop', acts, im.actId || '', 'id="ir-iact"')) + F('Impatto economico (€)', inp('cost', im.cost || 0, 'number')) + '</div>' +
      (kind === 'risk' ? '<div class="grid3">' + F('Probabilità (%)', inp('prob', x.prob === undefined ? 50 : x.prob, 'number')) + '</div>' : '') +
      '<p class="help">' + (kind === 'risk' ? 'Valore atteso = impatto economico × probabilità. Per le opportunità giorni ed euro sono risparmi.' : L('issue') + ': evento già certo, il valore atteso è l\'impatto economico.') + ' Senza impatti l\'elemento resta "Solo formalizzato".</p>';
    UI.modal({ title: 'Modifica ' + irName(kind).toLowerCase() + ' ' + id, info: kind === 'iss' ? 'issues' : 'risks', body: body + quant, foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="irEditOk" data-k="' + kind + '" data-id="' + esc(id) + '">Salva</button>' });
  };
  M.Views.controllo.saveIR = function (kind, id) {
    const v = (k) => { const e = U.$('#ir-' + k); return e ? e.value : undefined; };
    const title = String(v('title') || '').trim(); if (!title) { UI.toast('Il titolo è obbligatorio.', 'warn'); return; }
    const p = S.P(); const codes = new Map(p.activities.map((a) => [String(a.code).toLowerCase(), a.id]));
    let bad = '';
    const acts = kind === 'risk' ? String(v('acts') || '').split(/[;,\s]+/).filter(Boolean).map((c) => { const a = codes.get(c.toLowerCase()); if (!a) bad = c; return a; }).filter(Boolean) : null;
    if (bad) { UI.toast('Attività ' + bad + ' inesistente.', 'warn'); return; }
    const num = (k) => U.parseNum(String(v(k) === undefined ? '' : v(k)) || '0');
    const days = num('days'), cost = num('cost'), prob = kind === 'risk' ? num('prob') : null;
    if ([days, cost].some((n) => Number.isNaN(n) || n < 0)) { UI.toast('Impatti non validi: giorni ed euro sono numeri positivi (per le opportunità sono risparmi).', 'warn'); return; }
    if (prob !== null && (Number.isNaN(prob) || prob < 0 || prob > 100)) { UI.toast('Probabilità tra 0 e 100.', 'warn'); return; }
    const on = !!(U.$('#ir-on') || {}).checked, iact = v('iact') || '';
    /* tutti i valori si leggono prima di chiudere la finestra */
    const val = {}; ['owner', 'note', 'status', 'prio', 'act', 'type', 'p', 'i', 'resp'].forEach((k) => { val[k] = v(k); });
    UI.closeModal();
    irSet(kind, id, (x, w) => {
      x.title = title; x.owner = val.owner || ''; x.note = val.note || '';
      const st = val.status; if (st === 'Chiuso' && isOpen(x)) { x.closedAt = U.isoOf(U.todayDn()); x.closedDataDate = w.dataDate; } if (st !== 'Chiuso') { delete x.closedAt; delete x.closedDataDate; } x.status = st;
      x.on = on; x.impact = { days: Math.round(days), cost: Math.round(cost * 100) / 100, actId: iact }; if (prob !== null) x.prob = Math.round(prob * 100) / 100;
      if (kind === 'iss') { x.prio = val.prio; x.actId = val.act || ''; }
      else { x.type = val.type; x.p = U.clamp(Math.round(Number(val.p) || 3), 1, 5); x.i = U.clamp(Math.round(Number(val.i) || 3), 1, 5); x.response = val.resp; x.acts = acts; }
    }, 'Modifica ' + irName(kind).toLowerCase() + ' ' + id);
  };

  /* ---------- anteprima what-if dei tempi: finestra a parte, il programma corrente non cambia ---------- */
  M.Views.controllo.whatIf = function () {
    const c = S.confirmed();
    const r = M.Risk.whatIf(c); M.Views.controllo.lastWhatIf = r;
    if (r.error) { UI.toast('Il calcolo con i rischi accesi segnala errori: controlla il log della schedulazione.', 'bad'); return; }
    const pc = S.cal(c.calId) || M.CPM.DEFAULT_CAL; void pc;
    const all = M.Risk.active(c), timed = M.Risk.timed(c);
    const items = r.items.map((x) => '<tr><td class="mono">' + esc(x.id) + '</td><td>' + esc(x.title) + '</td><td class="n ' + UI.dayCls(-(x.delta || 0)) + '">' + (x.delta === null ? '-' : U.vsPrev(x.delta)) + '</td></tr>');
    const moved = r.moved.slice(0, 40).map((m) => '<tr data-ctx="act" data-id="' + esc(m.id) + '"><td class="mono">' + esc(m.code) + '</td><td>' + esc(m.name) + '</td><td>' + U.fd(m.f1) + '</td><td>' + U.fd(m.f2) + '</td><td class="n ' + UI.dayCls(-m.df) + '">' + U.vsPrev(m.df) + '</td></tr>');
    const body = '<div class="kpis sm"><div class="kpi"><p class="ey">Fine di oggi</p><div class="v">' + U.fd(r.finishBase) + '</div></div><div class="kpi"><p class="ey">Fine con rischi accesi</p><div class="v ' + (r.delta > 0 ? 'neg' : r.delta < 0 ? 'pos' : '') + '">' + U.fd(r.finishRisk) + '</div></div><div class="kpi"><p class="ey">Scostamento</p><div class="v ' + (r.delta > 0 ? 'neg' : r.delta < 0 ? 'pos' : '') + '">' + U.vsPrev(r.delta) + '</div><p>giorni lavorativi</p></div><div class="kpi"><p class="ey">Percorso critico</p><div class="v">' + (r.critChanged ? 'cambiato' : 'invariato') + '</div></div></div>' +
      (timed.length ? '' : '<p class="warnbox">' + UI.ic('alert', 16) + ' Nessun elemento acceso con giorni e attività' + (all.length ? ' (' + U.cnt(all.length, 'acceso', 'accesi') + ' senza impatto sui tempi)' : '') + ': accendi un elemento (rischi o ' + low('issue') + ') e indica i giorni nella finestra Modifica.</p>') +
      '<h3 class="h3">Elementi applicati</h3>' + UI.table(['ID', 'Titolo', { t: 'Effetto da solo', n: 1 }], items, { empty: 'Nessuno', cls: 'compact' }) + (r.items.length > 20 ? '<p class="help">Oltre 20 elementi: solo l\'effetto totale.</p>' : '') +
      '<h3 class="h3">Attività spostate (' + r.moved.length + ')</h3>' + UI.table(['ID', 'Attività', 'Fine oggi', 'Fine con rischi', { t: 'Var. fine', n: 1 }], moved, { empty: 'Nessuna attività spostata', cls: 'compact' }) +
      '<label class="fld">Altre assunzioni (per il progetto di studio)<textarea class="inp" id="wi-extra" rows="2" placeholder="Es. squadre e turni invariati, nessuna sospensione invernale"></textarea></label>' +
      '<p class="help">Calcolato su una copia del programma confermato il ' + U.fts(r.at) + ': il programma corrente non cambia. Non iniziata: la durata cresce dei giorni dell\'elemento; iniziata: cresce la durata rimanente; le opportunità tolgono giorni (mai sotto 1).</p>';
    UI.modal({ title: 'Anteprima tempi con rischi accesi', info: 'risks', xwide: true, body, foot: '<button type="button" class="btn" data-a="whatIfExport">' + UI.ic('down', 16) + 'Esporta il confronto</button><button type="button" class="btn" data-a="closeModal">Chiudi</button><button type="button" class="btn-p" data-a="whatIfStudy"' + (timed.length ? '' : ' disabled') + '>Crea progetto di studio</button>' });
  };

  Object.assign(M.A, {
    cmpMode(el) { S.ui.cmpMode = el.getAttribute('data-k'); S.saveUi(); M.App.render(true); },
    monitorTh() { const r = monitor(); UI.toast(U.cnt(r.hits, 'soglia superata', 'soglie superate') + ', ' + U.cnt(r.created, 'nuova voce', 'nuove voci') + ' in ' + L('issue') + '.', r.hits ? 'warn' : 'ok'); M.App.render(true); },
    saveBaseline() {
      const c = S.confirmed();
      const n = S.projects((x) => x.status === 'BASE' && x.work === c.work).length + 1;
      UI.modal({ title: 'Salva ' + low('baseline'), info: 'baselines', body: '<label class="fld">Nome<input class="inp" id="bl-code" value="' + esc(c.work + '_BL' + String(n).padStart(2, '0')) + '"></label><label class="fld">Motivo (es. variante approvata)<input class="inp" id="bl-note"></label><label class="sw"><input type="checkbox" id="bl-assign"> Assegnala al ruolo &quot;' + esc(L('blPrimary')) + '&quot;</label><p class="help">' + fill('{baseline}: copia del programma alla data di oggi nel nodo BASE.') + ' Prima di salvarla controlla i controlli di qualità in Schedulazione.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="saveBaselineOk">Salva</button>' });
    },
    saveBaselineOk() {
      const c = S.confirmed(); const code = U.$('#bl-code').value.trim(); if (!code) return;
      const note = U.$('#bl-note').value; const asg = U.$('#bl-assign').checked;
      const b = S.copyProject(S.P(), { code, name: (c.workName || '') + ' - ' + low('baseline') + ' ' + code + (note ? ' (' + note + ')' : ''), status: 'BASE', epsId: S.epsNodeFor(c.work, 'BASE') || c.epsId, savedAt: U.isoOf(U.todayDn()) });
      if (asg) { c.baselines = c.baselines || {}; c.baselines.primary = b.id; S.save(); }
      UI.closeModal(); UI.toast(L('baseline') + ' ' + code + ': copia salvata nel nodo BASE.', 'ok'); M.App.render(true);
    },
    ctrlExport() {
      const ctx = VH.ctx(); const A = S.proj(S.ui.ctrlA) || ctx.bl || ctx.p, B = S.proj(S.ui.ctrlB) || ctx.p;
      const ca = VH.ctx(A), cb = VH.ctx(B);
      const rows = [['ID', 'Attività', 'Inizio A', 'Inizio B', 'Var. inizio (g)', 'Fine A', 'Fine B', 'Var. fine (g)', L('tf') + ' A', L('tf') + ' B', 'Budget A', 'Budget B', L('ev') + ' A', L('ev') + ' B'].map((h) => ({ v: h, s: 1 }))];
      cb.p.activities.forEach((b) => { const a = A.activities.find((x) => x.id === b.id); if (!a) return; const da = VH.dates(ca, a), dbb = VH.dates(cb, b); rows.push([b.code, b.name, da.start !== null ? { v: da.start, t: 'd' } : '', dbb.start !== null ? { v: dbb.start, t: 'd' } : '', da.start !== null && dbb.start !== null ? M.Cal.between(ctx.pcal, dbb.start, da.start) : '', da.finish !== null ? { v: da.finish, t: 'd' } : '', dbb.finish !== null ? { v: dbb.finish, t: 'd' } : '', da.finish !== null && dbb.finish !== null ? M.Cal.between(ctx.pcal, dbb.finish + 1, da.finish + 1) : '', (ca.s.acts[a.id] || {}).tf, (cb.s.acts[b.id] || {}).tf, (ca.ev.per[a.id] || {}).bud || 0, (cb.ev.per[b.id] || {}).bud || 0, (ca.ev.per[a.id] || {}).ev || 0, (cb.ev.per[b.id] || {}).ev || 0]); });
      U.download('Confronto_' + U.slug(A.code) + '_vs_' + U.slug(B.code) + '.xlsx', M.Zip.xlsx([{ name: 'Confronto', rows, freeze: 1, autoFilter: true, cols: [10, 32, 11, 11, 9, 11, 11, 9, 7, 7, 13, 13, 13, 13] }]));
    },
    issAdd() { UI.prompt(newIssue(), 'Descrizione del problema', '', (t) => { if (!t) return; S.mutate((w) => { w.issues = w.issues || []; w.issues.push({ id: nextId(w.issues, 'I', 100, 3), title: t, prio: 'Media', status: 'Aperto', owner: S.user().name, source: 'manuale', created: U.isoOf(U.todayDn()), on: false, impact: { days: 0, cost: 0, actId: '' } }); }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'cost' }); }); },
    riskAdd() { UI.modal({ title: 'Nuovo rischio', info: 'risks', body: '<label class="fld">Titolo<input class="inp" id="rk-t"></label><div class="grid3"><label class="fld">Tipo' + UI.sel('noop', ['minaccia', 'opportunità'], 'minaccia', 'id="rk-k"') + '</label><label class="fld">Probabilità (1-5)<input class="inp" type="number" min="1" max="5" value="3" id="rk-p"></label><label class="fld">Impatto (1-5)<input class="inp" type="number" min="1" max="5" value="3" id="rk-i"></label></div><label class="fld">Risposta' + UI.sel('noop', VH.RESPONSES(), 'Mitigate', 'id="rk-r"') + '</label>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="riskAddOk">Aggiungi</button>' }); },
    riskAddOk() { const t = U.$('#rk-t').value; if (!t) return; const r = { id: nextId(S.P().risks, 'R', 9, 2), created: U.isoOf(U.todayDn()), status: 'Aperto', on: false, prob: 50, impact: { days: 0, cost: 0, actId: '' }, acts: [], title: t, type: U.$('#rk-k').value, p: U.clamp(Number(U.$('#rk-p').value) || 3, 1, 5), i: U.clamp(Number(U.$('#rk-i').value) || 3, 1, 5), response: U.$('#rk-r').value, owner: S.user().name }; UI.closeModal(); S.mutate((w) => { w.risks = w.risks || []; w.risks.push(r); }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'cost' }); },
    irCell(el) { S.ui.irCell = el.getAttribute('data-k') || ''; S.saveUi(); M.App.render(true); },
    irExport() {
      const p = S.P(); const list = irItems(p);
      const codeOf = (id) => ((p.activities || []).find((a) => a.id === id) || {}).code || '';
      const rows = [['ID', 'Tipo', 'Titolo', 'Responsabile', 'Stato', 'Acceso', 'Probabilità %', 'Giorni', 'Euro', L('expected'), 'Attività', 'Risposta o azione', 'Creato', 'Chiuso'].map((h) => ({ v: h, s: 1 }))];
      list.forEach(({ x, kind }) => { const im = x.impact || {}; rows.push([x.id, irTypeLabel(x), x.title, x.owner || '', x.status || 'Aperto', x.on ? 'sì' : 'no', kind === 'risk' ? Number(x.prob) || 0 : '', Number(im.days) || 0, Number(im.cost) || 0, Math.round(M.Risk.expected(x) * 100) / 100, codeOf(im.actId || x.actId || (x.acts || [])[0]), kind === 'risk' ? VH.responseLabel(x.response) : x.note || '', x.created ? { v: U.dnOf(x.created), t: 'd' } : '', x.closedAt ? { v: U.dnOf(x.closedAt), t: 'd' } : '']); });
      U.download('Issue_e_rischi_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Issue e rischi', rows, freeze: 1, autoFilter: true, cols: [8, 12, 40, 18, 10, 8, 12, 8, 12, 14, 10, 24, 11, 11] }]));
    },
    resGo(el) { M.App.go('costi', el.getAttribute('data-v') || 'sintesi'); },
    resRisk(el) { const t = el.getAttribute('data-v'); S.ui.irf = { on: true, type: t || 'tutti' }; S.ui.irFilter = 'aperti'; S.ui.irCell = ''; S.ui.irQ = ''; S.saveUi(); M.App.go('controllo', 'issue-rischi'); },
    resItem(el) { S.ui.irf = {}; S.ui.irFilter = 'tutti'; S.ui.irCell = ''; S.ui.irQ = el.getAttribute('data-v'); S.saveUi(); M.App.go('controllo', 'issue-rischi'); },
    resCalc() { const c = S.confirmed(); const r = M.Risk.whatIf(c); r.pid = c.id; M.Views.controllo.lastWhatIf = r; if (r.error) UI.toast('Il calcolo con i rischi accesi segnala errori.', 'bad'); M.App.render(true); },
    resExport() {
      const ctx = VH.ctx(); const d = resultData(ctx); const p = ctx.p;
      const n = (v) => Math.round(v * 100) / 100;
      const rows = [['Voce', 'Budget iniziale', 'Previsione attuale', 'Variazione'].map((h) => ({ v: h, s: 1 })), [L('revTotal'), n(d.rev0), n(d.rev1), n(d.rev1 - d.rev0)], ['Costi totali', n(d.cost0), n(d.cost1), n(d.cost1 - d.cost0)], ['Risultato', n(d.res0), n(d.res1), n(d.res1 - d.res0)], ['Opportunità accese', '', n(d.opp), ''], ['Rischi accesi', '', n(-d.thr), ''], [L('issue') + ' (voci accese)', '', n(-d.iss), ''], ['Risultato con opportunità e rischi', n(d.fin0), n(d.fin1), n(d.fin1 - d.fin0)], [], ['Tempi', 'Data'].map((h) => ({ v: h, s: 1 })), [L('mustFinish'), p.mustFinish ? { v: U.dnOf(p.mustFinish), t: 'd' } : ''], ['Fine prevista', { v: ctx.s.finishDay, t: 'd' }]];
      const wi = M.Views.controllo.lastWhatIf; if (wi && wi.pid === p.id && !wi.error) rows.push(['Fine con rischi accesi', { v: wi.finishRisk, t: 'd' }]);
      U.download('Risultato_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Risultato', rows, freeze: 1, cols: [36, 16, 18, 14] }]));
    },
    whatIfOpen() { M.Views.controllo.whatIf(); if (M.Views.controllo.lastWhatIf) M.Views.controllo.lastWhatIf.pid = S.confirmed().id; },
    whatIfExport() {
      const c = S.confirmed(); const r = M.Views.controllo.lastWhatIf || M.Risk.whatIf(c); if (!r || r.error) return;
      const base = U.clone(c); base.sched = M.CPM.schedule(base, S.db, S.schedOpt());
      const w = Object.assign(r.work, { code: c.code + ' con rischi accesi' });
      U.download('What-if_' + U.slug(c.code) + '.xlsx', M.Zip.xlsx([M.Risk.compareSheet(base, w)]));
    },
    whatIfStudy() {
      const c = S.confirmed(); const extra = (U.$('#wi-extra') || {}).value || '';
      if (!S.canGlobal('schedule') && !S.canGlobal('baseline')) { UI.toast(S.lockText(S.lock('schedule', null, { global: true })), 'warn'); return; }
      const st = M.Risk.createStudy(c, extra); UI.closeModal();
      UI.toast('Progetto di studio ' + st.code + ' creato nel nodo BKG con ' + st.assumptions.length + (st.assumptions.length === 1 ? ' assunzione.' : ' assunzioni.'), 'ok', { action: { label: 'Apri', run: () => { S.setActive(st.id); M.App.go('programma', 'gantt'); } } });
      M.App.render(true);
    },
    irFilter(el) { S.ui.irFilter = el.getAttribute('data-k'); S.saveUi(); M.App.render(true); },
    irClose(el) { const k = el.getAttribute('data-k'), id = el.getAttribute('data-id'); if (irSet(k, id, (x, w) => { x.status = 'Chiuso'; x.closedAt = U.isoOf(U.todayDn()); x.closedDataDate = w.dataDate; }, 'Chiudi ' + irName(k).toLowerCase() + ' ' + id)) UI.toast(irName(k) + ' ' + id + ' chiuso: lo trovi con il filtro Chiusi.', 'ok'); },
    irReopen(el) { const k = el.getAttribute('data-k'), id = el.getAttribute('data-id'); irSet(k, id, (x) => { x.status = 'Aperto'; delete x.closedAt; delete x.closedDataDate; }, 'Riapri ' + irName(k).toLowerCase() + ' ' + id); },
    irDel(el) {
      const k = el.getAttribute('data-k'), id = el.getAttribute('data-id');
      if (S.mutate((w) => { const l = irList(w, k); const i = l.findIndex((y) => y.id === id); if (i >= 0) l.splice(i, 1); }, { affects: false, cap: capIR(), label: 'Elimina ' + irName(k).toLowerCase() + ' ' + id }))
        UI.toast('Eliminato ' + id + '.', 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } });
    },
    irEdit(el) { M.Views.controllo.editIR(el.getAttribute('data-k'), el.getAttribute('data-id')); },
    irEditOk(el) { M.Views.controllo.saveIR(el.getAttribute('data-k'), el.getAttribute('data-id')); },
    thAdd() { S.mutate((w) => { w.thresholds = w.thresholds || []; w.thresholds.push({ id: U.uid('th'), param: 'SPI', wbsId: (w.wbs.find((x) => !x.parent) || {}).id, op: '<', value: 0.9, prio: 'Media', owner: S.user().name }); }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'cost' }); },
    thDel(el) { const i = Number(el.getAttribute('data-i')); const t = (S.P().thresholds || [])[i]; if (!t) return; if (S.mutate((w) => { w.thresholds.splice(i, 1); }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'cost', label: 'Elimina soglia ' + t.param })) UI.toast('Soglia ' + t.param + ' eliminata.', 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } }); }
  });
  Object.assign(M.C, {
    blAssign(el) { const k = el.getAttribute('data-k'); S.mutate((w) => { w.baselines = w.baselines || {}; w.baselines[k] = el.value; }, { affects: false, cap: 'baseline' }); },
    evWbs(el) { S.ui.evWbs = el.value; S.saveUi(); M.App.render(true); },
    ctrlA(el) { S.ui.ctrlA = el.value; S.saveUi(); M.App.render(true); },
    ctrlB(el) { S.ui.ctrlB = el.value; S.saveUi(); M.App.render(true); },
    ctrlWbs(el) { S.ui.ctrlWbs = el.value; S.saveUi(); M.App.render(true); },
    ctrlAll(el) { S.ui.ctrlAll = el.checked; S.saveUi(); M.App.render(true); },
    irOn(el) { const k = el.getAttribute('data-k'), id = el.getAttribute('data-id'), on = el.checked; irSet(k, id, (x) => { x.on = on; }, (on ? 'Accendi ' : 'Spegni ') + id); },
    resRev(el) { S.ui.resRev = el.checked; S.saveUi(); M.App.render(true); },
    irfOn(el) { S.ui.irf = Object.assign({}, S.ui.irf, { on: el.checked }); S.saveUi(); M.App.render(true); },
    irfType(el) { S.ui.irf = Object.assign({}, S.ui.irf, { type: el.value }); S.saveUi(); M.App.render(true); },
    thF(el) { const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'), v = k === 'value' ? UI.numOf(el) : el.value; if (v === null) return; S.mutate((w) => { w.thresholds[i][k] = v; }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'cost' }); }
  });
  /* ricerca nel testo del registro */
  M.I.irQ = function (el) { S.ui.irQ = el.value; S.saveUi(); M.App.render(true); const i = U.$('[data-i="irQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
  /* menu contestuale delle righe del registro: comandi propri più "Apri in..." del registro dei collegamenti */
  ['iss', 'risk'].forEach((kind) => {
    const base = M.Ctx.get(kind);
    M.Ctx.register(kind, (el, ev) => {
      const more = base ? base(el, ev) : [];
      if (!el.closest('.irreg')) return more;
      const id = el.getAttribute('data-id'); const x = (kind === 'iss' ? S.P().issues : S.P().risks || []).find((y) => y.id === id); if (!x) return more;
      const b = (a) => { const e = document.createElement('button'); e.setAttribute('data-k', kind); e.setAttribute('data-id', id); return () => M.A[a](e); };
      const deny = (it) => (canIR() ? it : Object.assign({}, it, { disabled: true, reason: 'Il tuo ruolo non lo permette' }));
      return [deny({ label: 'Modifica', icon: 'edit', run: b('irEdit') }), deny({ label: x.on ? 'Spegni' : 'Accendi', run: () => irSet(kind, id, (y) => { y.on = !y.on; }, (x.on ? 'Spegni ' : 'Accendi ') + id) }), deny({ label: isOpen(x) ? 'Chiudi' : 'Riapri', run: b(isOpen(x) ? 'irClose' : 'irReopen') }), deny({ label: 'Elimina', icon: 'trash', run: b('irDel') }), { sep: true }].concat(more);
    });
  });
})(window.M = window.M || {});
