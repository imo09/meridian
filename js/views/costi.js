/* meridian - Costi e ricavi: sintesi, ricavi e SIL, curve economiche, curve dei materiali, cash flow in entrata e in uscita, contratto e varianti */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);
  /* sottopagina dell'indirizzo -> sezione dei costi */
  const SUBS = { sintesi: 'sintesi', ricavi: 'ricavi', curve: 'curve', materiali: 'mat', cashflow: 'cash', contratto: 'contr' };
  const dims = () => [['wbs', L('wbs')], ['company', 'Impresa'], ['mat', 'Materiale'], ['cbs', 'Conto (CBS)'], ['kind', 'Natura']];

  /* riquadro a tre fasce come quelli di Earned Value: etichetta su due righe al massimo, valore, riga breve */
  const kpiT = (labelHtml, val, sub, cls, info) => '<div class="kpi"><p class="ey"><span class="two">' + labelHtml + '</span>' + (info ? UI.i(info) : '') + '</p><div class="v ' + (cls || '') + '">' + val + '</div><p>' + (sub || '') + '</p></div>';
  const kpi = (label, val, sub, cls, info) => kpiT(esc(label), val, sub, cls, info);

  function tabSintesi(ctx) {
    const dim = S.ui.costDim || 'wbs';
    const rows = M.Costs.aggregate(ctx.p, S.db, ctx.s, ctx.ev, dim);
    /* dal CPI: ordine per CPI crescente (le righe senza consuntivo in fondo) */
    const byCpi = S.ui.costSort === 'cpi';
    if (byCpi) rows.sort((a, b) => (a.act ? a.ev / a.act : 99) - (b.act ? b.ev / b.act : 99));
    const cbsName = (k) => { const c = (S.db.costAccounts || []).find((x) => x.id === k); return c ? c.code + ' ' + c.name : k; };
    const tot = rows.reduce((a, r) => ({ bud: a.bud + r.bud, act: a.act + r.act, rem: a.rem + r.rem, ev: a.ev + r.ev }), { bud: 0, act: 0, rem: 0, ev: 0 });
    const body = rows.map((r) => { const atc = r.act + r.rem; const cpi = r.act ? r.ev / r.act : null; return '<tr' + (dim === 'wbs' && r.k ? ' data-ctx="wbs" data-id="' + esc(r.k) + '"' : '') + '><td>' + M.Links.num(esc(dim === 'cbs' ? cbsName(r.label) : r.label), 'agg', dim + '|' + r.k) + '</td><td class="n">' + U.num(r.bud) + '</td><td class="n">' + U.num(r.ev) + '</td><td class="n">' + U.num(r.act) + '</td><td class="n">' + U.num(r.rem) + '</td><td class="n ' + (atc > r.bud + 1 ? 'neg' : '') + '">' + U.num(atc) + '</td><td class="n ' + (atc > r.bud + 1 ? 'neg' : 'pos') + '">' + U.num(r.bud - atc) + '</td><td class="n ' + (cpi !== null && cpi < 0.95 ? 'neg' : '') + '">' + (cpi === null ? '' : U.num(cpi)) + '</td></tr>'; });
    body.push('<tr class="tot"><td><b>Totale</b></td><td class="n"><b>' + U.num(tot.bud) + '</b></td><td class="n"><b>' + U.num(tot.ev) + '</b></td><td class="n"><b>' + U.num(tot.act) + '</b></td><td class="n"><b>' + U.num(tot.rem) + '</b></td><td class="n"><b>' + U.num(tot.act + tot.rem) + '</b></td><td class="n"><b>' + U.num(tot.bud - tot.act - tot.rem) + '</b></td><td class="n"><b>' + (tot.act ? U.num(tot.ev / tot.act) : '') + '</b></td></tr>');
    const dc = M.Costs.doubleCount(ctx.p, S.db);
    const rv = M.Revenue.project(ctx.p, ctx);
    const go = (html, sub) => '<button type="button" class="klink" data-a="revGo" data-v="' + sub + '" title="Mostra l\'elenco">' + html + '</button>';
    const kpis = '<div class="kpis k3">' + kpi(L('revTotal', 'esteso'), go(U.keur(rv.total), 'ricavi'), rv.estimated ? 'dal valore contrattuale e dalle varianti approvate' : rv.open ? 'righe ' + U.keur(rv.fromLines) + ', da ripartire ' + U.keur(rv.open) + ', varianti ' + U.keur(rv.variants) : 'dalle righe di ricavo e dalle varianti approvate', '', 'contract') +
      kpi(L('prod', 'esteso'), go(U.keur(rv.prod), 'ricavi'), (rv.estimated ? 'stima da ' + UI.term('ev') + ' / ' + UI.term('bac') + ', ' : rv.open ? 'in parte stimata, ' : '') + 'programmata ' + U.keur(rv.prodPlan)) +
      kpi(L('ac', 'esteso'), Links().num(U.keur(ctx.ev.AC), 'eac'), 'alla ' + low('dataDate'), '', 'AC') +
      kpi(L('eac', 'esteso'), Links().num(U.keur(ctx.ev.EAC), 'eac'), 'metodo ' + VH.fillT(({ cpi: '{bac} / {cpi}', rem: '{ac} + rimanente', cpispi: '{ac} + ({bac} - {ev}) / ({cpi} x {spi})', pf1: '{ac} + {bac} - {ev}' })[S.S().eacMethod]), ctx.ev.EAC > ctx.ev.BAC ? 'neg' : '', 'EAC') +
      kpi(L('margin') + ' previsto', go(U.keur(rv.margin), 'ricavi'), rv.marginPct === null ? '' : U.pct(rv.marginPct) + ' dei ricavi', rv.margin < 0 ? 'neg' : 'pos') + '</div>' +
      '<div class="kpis k3">' + kpi(L('contingency'), Links().num(U.keur(M.Risk.reserve(ctx.p)), 'iss'), 'valore atteso di ' + esc(low('issue')) + ' e rischi accesi') + kpi(L('eac', 'esteso') + ' con rischi', U.keur(M.Risk.eacWithRisk(ctx.p, ctx)), esc(L('margin')) + ' con rischi ' + U.keur(rv.total - M.Risk.eacWithRisk(ctx.p, ctx))) + '</div>' +
      (rv.warning ? '<p class="warnbox">' + UI.ic('alert', 16) + ' Le righe di ricavo (' + U.eur(rv.fromLines) + ') superano il valore contrattuale (' + U.eur(rv.contract) + ') di ' + U.eur(rv.warning.diff) + ' (' + U.pct(rv.warning.pct) + '): valgono le righe. Controlla il computo o il contratto.</p>' : '');
    const revW = dim === 'wbs' && !rv.estimated ? new Map(M.Revenue.aggregate(ctx.p, ctx, 'wbs').map((r) => [r.k, r])) : null;
    const rc = (r) => { if (!revW) return ''; const x = revW.get(r.k) || { amount: 0, prod: 0 }; const m = x.amount - r.act - r.rem; return '<td class="n">' + U.num(x.amount) + '</td><td class="n">' + U.num(x.prod) + '</td><td class="n ' + (m < 0 ? 'neg' : '') + '">' + U.num(m) + '</td>'; };
    if (revW) { body.forEach((h, i) => { if (i < rows.length) body[i] = h.replace(/<\/tr>$/, rc(rows[i]) + '</tr>'); }); const ta = U.sum([...revW.values()], (x) => x.amount) + rv.open, tp = U.sum([...revW.values()], (x) => x.prod) + rv.openProd; if (rv.open) body.splice(body.length - 1, 0, '<tr><td>Da ripartire</td>' + '<td></td>'.repeat(7) + '<td class="n">' + U.num(rv.open) + '</td><td class="n">' + U.num(rv.openProd) + '</td><td class="n">' + U.num(rv.open) + '</td></tr>'); body[body.length - 1] = body[body.length - 1].replace(/<\/tr>$/, '<td class="n"><b>' + U.num(ta) + '</b></td><td class="n"><b>' + U.num(tp) + '</b></td><td class="n"><b>' + U.num(ta - tot.act - tot.rem) + '</b></td></tr>'); }
    const heads = [dim === 'wbs' ? UI.term('wbs') : dims().find((d) => d[0] === dim)[1], { t: 'Budget', n: 1 }, { t: UI.term('ev'), n: 1 }, { t: 'Consuntivo', n: 1 }, { t: 'Rimanente', n: 1 }, { t: 'A finire', n: 1 }, { t: 'Budget - A finire', n: 1 }, { t: UI.term('cpi'), n: 1 }].concat(revW ? [{ t: L('revenue'), n: 1 }, { t: L('prod'), n: 1 }, { t: L('margin'), n: 1 }] : []);
    return kpis +
      UI.card('Aggregazione dei costi', '<div class="seg mb">' + dims().map(([k, l]) => '<button type="button" class="btn sm' + (dim === k ? ' on' : '') + '" aria-pressed="' + (dim === k) + '" data-a="costDim" data-k="' + k + '">' + l + '</button>').join('') + (byCpi ? '<span class="chip info">Ordinato per ' + UI.term('cpi') + ' crescente <button type="button" class="ibx" data-a="costSortOff" aria-label="Togli l\'ordinamento per CPI">' + UI.ic('x', 13) + '</button></span>' : '') + '</div>' + UI.table(heads, body) + '<p class="help">A finire = consuntivo + rimanente a budget; la stima ' + UI.term('eac') + ' del progetto usa invece il metodo scelto in Amministrazione. Importi in euro.' + (revW ? ' ' + L('margin') + ' = ' + M.Lex.low(L('revenue')) + ' meno a finire (colonne dei ricavi solo per ' + UI.term('wbs') + ').' : '') + '</p>', { info: 'costs' }) +
      UI.card('Regola anti doppio conteggio', (dc.length ? '<p class="warnbox">' + UI.ic('alert', 16) + ' ' + U.cnt(dc.length, 'caso', 'casi') + ' da verificare:</p>' + UI.table(['Attività', 'Risorsa con prezzo', 'Subappalto con manodopera'], dc.map((x) => '<tr data-ctx="act" data-id="' + esc(x.act.id) + '"><td><button type="button" class="lnk" data-a="selAct" data-id="' + esc(x.act.id) + '" data-r="attivita">' + esc(x.act.code + ' ' + x.act.name) + '</button></td><td>' + esc(x.res.name) + '</td><td>' + x.lines.map((l) => esc(l.company)).join(', ') + '</td></tr>')) : '<p class="pos">' + UI.ic('check', 16) + ' Nessun caso: le risorse a tempo con prezzo non si sovrappongono a subappalti che comprendono manodopera.</p>') + '<p class="help">Regola: le risorse a tempo (manodopera, mezzi) sono costi interni; le righe a quantità sono costi esterni. Se un subappalto comprende la manodopera, le ore del subappaltatore si tracciano al più come risorsa con prezzo zero.</p>', { info: 'doubleCount' });
  }

  const Links = () => M.Links;

  /* periodo contabile del mese (se definito) */
  const fp = (k) => (S.db.periods || []).find((x) => U.monthKey(U.dnOf(x.start)) === k);
  const perName = (k) => { const f = fp(k); return f ? f.name : U.monthLabel(k, true); };

  /* Ricavi e SIL: voci con quantità e importi (anche per WBS), produzione per periodo */
  function tabRicavi(ctx) {
    const p = ctx.p, rv = M.Revenue.project(p, ctx);
    const byWbs = S.ui.revGroup === 'wbs';
    const itemRow = (r) => '<tr data-ctx="item" data-id="' + esc(r.k) + '"><td class="mono">' + esc(r.code) + '</td><td>' + esc(r.label) + '</td><td>' + esc(r.um) + '</td><td class="n">' + U.num(r.qty) + '</td><td class="n">' + U.num(r.qtyDone) + '</td><td class="n">' + U.pct(r.pct) + '</td><td class="n">' + U.num(r.amount) + '</td><td class="n">' + U.num(r.prod) + '</td></tr>';
    const totRow = (lab, list, cls) => '<tr class="' + (cls || 'tot') + '"><td colspan="6"><b>' + esc(lab) + '</b></td><td class="n"><b>' + U.num(U.sum(list, (x) => x.amount)) + '</b></td><td class="n"><b>' + U.num(U.sum(list, (x) => x.prod)) + '</b></td></tr>';
    let rows = [];
    const all = M.Revenue.aggregate(p, ctx, 'voce');
    if (byWbs) {
      const wbsName = new Map((p.wbs || []).map((w) => [w.id, w.code + ' ' + w.name]));
      const groups = new Map();
      p.activities.forEach((a) => { if (a.type === 'wbs' || !(a.rev || []).length) return; if (!groups.has(a.wbsId)) groups.set(a.wbsId, []); groups.get(a.wbsId).push(a); });
      groups.forEach((acts, wid) => {
        const sub = M.Revenue.aggregate(Object.assign({}, p, { activities: acts }), ctx, 'voce');
        rows.push('<tr class="grp" data-ctx="wbs" data-id="' + esc(wid) + '"><td colspan="8"><b>' + esc(wbsName.get(wid) || wid) + '</b></td></tr>');
        rows = rows.concat(sub.map(itemRow));
        rows.push(totRow('Totale ' + (wbsName.get(wid) || ''), sub, 'sub'));
      });
    } else rows = all.map(itemRow);
    if (all.length) rows.push(totRow('Totale righe di ricavo', all));
    if (rv.open) rows.push(totRow('Da ripartire: contratto ancora senza righe (stima)', [{ amount: rv.open, prod: rv.openProd }], 'sub'), totRow('Totale del contratto', all.concat([{ amount: rv.open, prod: rv.openProd }])));
    const cur = M.Revenue.curve(p, ctx);
    const ddKey = U.monthKey(U.dnOf(p.dataDate));
    const per = cur.filter((r) => r.key <= ddKey || r.plan).map((r) => '<tr class="' + (r.key === ddKey ? 'sel' : '') + '"><td>' + esc(perName(r.key)) + (r.stored ? ' ' + UI.chip('storicizzato', 'ok') : '') + '</td><td class="n">' + (r.prod === null ? '' : U.num(r.prod)) + '</td><td class="n">' + (r.prodCum === null ? '' : U.num(r.prodCum)) + '</td><td class="n">' + U.num(r.planCum) + '</td><td class="n ' + (r.prodCum !== null && r.prodCum < r.planCum - 0.5 ? 'neg' : '') + '">' + (r.prodCum === null ? '' : U.num(r.prodCum - r.planCum)) + '</td></tr>');
    return '<div class="kpis k3">' + kpi(L('revTotal', 'esteso'), U.keur(rv.total), rv.estimated ? 'stima: nessuna riga di ricavo' : 'righe ' + U.keur(rv.fromLines) + (rv.open ? ', da ripartire ' + U.keur(rv.open) : '') + ', varianti ' + U.keur(rv.variants), '', 'contract') + kpi(L('prod', 'esteso'), U.keur(rv.prod), (rv.estimated ? 'stima, ' : rv.open ? 'in parte stimata, ' : '') + U.pct(rv.total ? (rv.prod / rv.total) * 100 : 0) + ' dei ricavi') + kpi(L('prodPlan', 'esteso'), U.keur(rv.prodPlan), 'alla ' + low('dataDate')) + kpi('Scostamento', U.keur(rv.prod - rv.prodPlan), 'prodotta meno programmata', rv.prod < rv.prodPlan ? 'neg' : 'pos') + '</div>' +
      (rv.warning ? '<p class="warnbox">' + UI.ic('alert', 16) + ' Le righe di ricavo superano il valore contrattuale di ' + U.eur(rv.warning.diff) + ' (' + U.pct(rv.warning.pct) + '): valgono le righe.</p>' : '') +
      UI.card(L('revenue') + ' per voce', '<div class="seg mb"><button type="button" class="btn sm' + (byWbs ? '' : ' on') + '" aria-pressed="' + !byWbs + '" data-a="revGroup" data-k="">Per voce</button><button type="button" class="btn sm' + (byWbs ? ' on' : '') + '" aria-pressed="' + byWbs + '" data-a="revGroup" data-k="wbs">Per ' + L('wbs') + '</button></div>' +
        UI.table(['Codice', 'Descrizione', 'UM', { t: 'Q.tà contrattuale', n: 1 }, { t: 'Q.tà eseguita', n: 1 }, { t: '%', n: 1 }, { t: 'Importo', n: 1 }, { t: 'Prodotto', n: 1 }], rows, { emptyHtml: 'Nessuna riga di ricavo: valore stimato dal contratto (' + UI.term('ev') + ' / ' + UI.term('bac') + '). Le righe si aggiungono nel pannello dettagli, scheda Costi e ricavi.', cls: 'compact' }) +
        '<p class="help">' + (rv.open ? 'Da ripartire: valore contrattuale meno le righe di ricavo; il prodotto è stimato con ' + UI.term('ev') + ' / ' + UI.term('bac') + '. ' : '') + 'Quantità eseguita dalle righe di ricavo; dove manca, da ' + low('physPct') + ' dell\'attività. Importi in euro.</p>') +
      UI.card(L('prod') + ' per periodo', UI.table(['Periodo', { t: 'Del periodo', n: 1 }, { t: 'Cumulata', n: 1 }, { t: 'Cumulata ' + low('prodPlan'), n: 1 }, { t: 'Scostamento', n: 1 }], per, { cls: 'compact' }) + '<p class="help">' + fill('I periodi storicizzati ({periodStore}) tengono il valore salvato, anche se poi cambiano le quantità. Programmata: importo delle righe distribuito sulle date del piano approvato ({~baseline}) con la curva di ogni riga.') + '</p>');
  }

  function tabCurve(ctx) {
    const rows = M.Costs.curves(ctx.p, ctx.s, ctx.bl, ctx.bls, S.db, ctx.ev);
    const revK = new Map(M.Revenue.curve(ctx.p, ctx).map((r) => [r.key, r]));
    const labels = rows.map((r) => U.monthLabel(r.key, true));
    const ddKey = U.monthKey(U.dnOf(ctx.p.dataDate));
    const ddi = rows.findIndex((r) => r.key === ddKey);
    const k = (v) => U.num(v / 1000, 0);
    const chart = UI.lineChart({ w: 940, h: 380, mr: 200, labels, yFmt: (v) => U.num(v / 1000, 0) + ' k€', series: [
      { name: 'Budget ' + low('baseline'), color: 'var(--g-baseline)', pts: rows.map((r, i) => [i, r.pv]), endFmt: (v) => k(v) + ' k€' },
      { name: 'Budget corrente', color: 'var(--c-4)', dash: '6 4', pts: rows.map((r, i) => [i, r.plan]), endFmt: (v) => k(v) + ' k€' },
      { name: L('ac', 'esteso'), color: 'var(--c-3)', pts: rows.map((r, i) => (r.ac !== undefined ? [i, r.ac] : null)), w: 3, label: false },
      { name: L('ev'), color: 'var(--c-2)', pts: rows.map((r, i) => (r.ev !== undefined ? [i, r.ev] : null)), w: 3, label: false },
      { name: 'Previsione (' + L('eac') + ')', color: 'var(--c-3)', dash: '3 4', pts: rows.map((r, i) => (r.fc !== undefined ? [i, r.fc] : null)), endFmt: (v) => k(v) + ' k€' },
      { name: L('prodPlan'), color: 'var(--c-5)', dash: '6 4', pts: rows.map((r, i) => (revK.has(r.key) ? [i, revK.get(r.key).planCum] : null)), endFmt: (v) => k(v) + ' k€' },
      { name: L('prod'), color: 'var(--c-5)', pts: rows.map((r, i) => (revK.has(r.key) && revK.get(r.key).prodCum !== null && r.key <= ddKey ? [i, revK.get(r.key).prodCum] : null)), w: 3, label: false }
    ], vline: ddi, vlabel: L('dataDate') + ' ' + U.fd(ctx.p.dataDate), marks: ddi >= 0 ? [{ x: ddi, y: ctx.ev.AC, color: 'var(--c-3)', label: L('ac') + ' ' + k(ctx.ev.AC) }, { x: ddi, y: ctx.ev.EV, color: 'var(--c-2)', label: L('ev') + ' ' + k(ctx.ev.EV) }, { x: ddi, y: ctx.ev.PV, color: 'var(--c-4)', label: L('pv') + ' ' + k(ctx.ev.PV) }] : [], marksCol: true, aria: 'Curva economica cumulata' });
    let pv0 = 0, ac0 = 0, fc0 = 0;
    const per = rows.map((r) => { const o = { key: r.key, pv: r.pv - pv0, ac: r.ac !== undefined ? r.ac - ac0 : null, fc: r.fc !== undefined && r.key >= ddKey ? r.fc - (r.key === ddKey && r.ac !== undefined ? r.ac : fc0) : null }; pv0 = r.pv; if (r.ac !== undefined) ac0 = r.ac; if (r.fc !== undefined) fc0 = r.fc; return o; });
    const bars = UI.barChart({ w: 940, h: 240, labels, stacks: per.map((x) => [x.ac !== null ? x.ac : 0, x.fc !== null ? x.fc : 0]), colors: ['var(--c-3)', 'var(--c-3);fill-opacity:.35'], names: ['Consuntivo del mese', 'Previsione del mese'], line: per.map((x) => x.pv), lineName: 'Budget ' + low('baseline'), yFmt: (v) => U.num(v / 1000, 0) + ' k€', aria: 'Costi per mese' });
    return UI.card('Curva economica cumulata (k€)', chart + '<p class="help">' + VH.fillT('I valori sono scritti sulle curve. Previsione = {ac} alla {~dataDate} più {etc} (') + U.keur(ctx.ev.ETC) + ') distribuito come il lavoro rimanente sul programma corrente. ' + L('prodPlan') + ' e ' + low('prod') + ' sono i ricavi, nella stessa scala.</p>', { info: 'cashflow' }) + UI.card('Costi per mese', bars + UI.legend([['Consuntivo del mese', 'var(--c-3)'], ['Previsione del mese', 'var(--c-3)', 'opacity:.35'], ['Budget ' + low('baseline') + ' del mese', 'var(--top)', 'height:3px']]));
  }

  function tabMat(ctx) {
    const company = S.ui.matCompany || '';
    const comps = [...new Set(ctx.p.activities.flatMap((a) => (a.costs || []).map((l) => l.company)).filter(Boolean))].sort();
    const groups = M.Costs.materialCurves(ctx.p, ctx.s, S.db, company ? { company } : null);
    /* materiali come risorse Material */
    if (!company) S.db.resources.filter((r) => r.type === 'Material').forEach((r) => { const pr = M.Costs.resourceProfile(S.db, r.id, [ctx.p], { [ctx.p.id]: ctx.s }); if (!pr || !pr.rows.length) return; const g = { mat: r.name + ' (risorsa)', um: r.unit, plan: new Map(), done: new Map(), tot: 0, doneTot: 0 }; pr.rows.forEach((m) => g.plan.set(m.key, m.total)); pr.lines.forEach((l) => { g.tot += (l.asg.act || 0) + (l.asg.rem || 0); g.doneTot += l.asg.act || 0; }); groups.push(g); });
    const DD = U.dnOf(ctx.p.dataDate), ddKey = U.monthKey(DD);
    const cards = groups.filter((g) => g.tot > 0 && g.um !== 'a corpo' && g.um !== 'mese').map((g) => {
      const ks = [...new Set([...g.plan.keys(), ...g.done.keys()])].sort((a, b) => a - b);
      if (!ks.length) return '';
      const keys = []; for (let k = ks[0]; k <= ks[ks.length - 1]; k++) keys.push(k);
      let cum = 0;
      const cumPts = keys.map((k) => { cum += g.plan.get(k) || 0; return cum; });
      const chart = UI.barChart({ w: 480, h: 230, labels: keys.map((k) => U.monthLabel(k, true)), stacks: keys.map((k) => [k <= ddKey ? g.done.get(k) || 0 : 0, k > ddKey ? g.plan.get(k) || 0 : 0]), colors: ['var(--c-1)', 'var(--c-1);fill-opacity:.35'], names: ['Eseguito', 'Previsto'], yFmt: (v) => U.num(v, 0), aria: 'Quantità di ' + g.mat + ' per mese' });
      const line = UI.lineChart({ w: 480, h: 200, mr: 24, endAbove: true, labels: keys.map((k) => U.monthLabel(k, true)), series: [{ name: 'Cumulata prevista', color: 'var(--c-1)', pts: cumPts.map((v, i) => [i, v]), endFmt: (v) => U.num(v, 0) + ' ' + g.um }], vline: keys.indexOf(ddKey) >= 0 ? keys.indexOf(ddKey) : null, vlabel: 'DD', yFmt: (v) => U.num(v, 0), aria: 'Cumulata di ' + g.mat });
      return UI.card(g.mat + ' (' + g.um + ')', '<p class="small">Totale <b>' + U.num(g.tot, 2) + ' ' + esc(g.um) + '</b>, eseguito <b>' + U.num(g.doneTot, 2) + ' ' + esc(g.um) + '</b> (' + U.pct(g.tot ? (g.doneTot / g.tot) * 100 : 0) + ')</p>' + chart + line, { style: 'flex:1 1 460px' });
    }).join('');
    return '<div class="tool card"><label class="lbl">Impresa ' + UI.i('materials') + '<select class="inp sm" data-c="matCompany"><option value="">Tutte</option>' + comps.map((c) => '<option' + (c === company ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label><span class="muted small">Quantità fisiche per tipo di materiale e unità di misura: le curve si sommano solo a parità di unità.</span></div><div class="row">' + (cards || '<p class="muted">Nessun materiale con unità di misura per questo filtro.</p>') + '</div>';
  }

  /* cash flow: uscite (consuntivo e previsione dei costi) ed entrate (produzione spostata dei giorni di pagamento), saldo e cumulato */
  function cashRows(ctx) {
    const p = ctx.p;
    const rows = M.Costs.curves(p, ctx.s, ctx.bl, ctx.bls, S.db, ctx.ev);
    const ddKey = U.monthKey(U.dnOf(p.dataDate));
    const out = new Map(); const inn = new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    let ac0 = 0, fc0 = 0;
    rows.forEach((r) => { if (r.key <= ddKey && r.ac !== undefined) { add(out, r.key, r.ac - ac0); ac0 = r.ac; fc0 = r.ac; if (r.key === ddKey && r.fc !== undefined) { add(out, r.key, r.fc - r.ac); fc0 = r.fc; } } else if (r.key > ddKey && r.fc !== undefined) { add(out, r.key, r.fc - fc0); fc0 = r.fc; } });
    /* entrate: produzione dei mesi passati, poi il resto dei ricavi distribuito come la produzione programmata dei mesi futuri */
    const rv = M.Revenue.project(p, ctx), cur = M.Revenue.curve(p, ctx);
    const pay = p.payDays === undefined ? 60 : Number(p.payDays) || 0;
    const shift = (k) => U.monthKey(U.lastOfMonth(U.monthStart(k)) + pay);
    let prev = 0;
    cur.forEach((r) => { if (r.key <= ddKey && r.prodCum !== null) { add(inn, shift(r.key), r.prodCum - prev); prev = r.prodCum; } });
    const fut = cur.filter((r) => r.key > ddKey && r.plan > 0); const F = U.sum(fut, (r) => r.plan); const R = Math.max(0, rv.total - prev);
    if (R) { if (F) fut.forEach((r) => add(inn, shift(r.key), (R * r.plan) / F)); else add(inn, shift(ddKey + 1), R); }
    const keys = [...out.keys(), ...inn.keys()]; if (!keys.length) return { list: [], ddKey, pay, rv };
    const k0 = Math.min(...keys), k1 = Math.max(...keys);
    const list = []; let cum = 0;
    for (let k = k0; k <= k1; k++) { const o = out.get(k) || 0, i = inn.get(k) || 0; cum += i - o; list.push({ key: k, out: o, in: i, bal: i - o, cum }); }
    return { list, ddKey, pay, rv };
  }
  /* barre di entrate e uscite affiancate, saldo cumulato come linea (anche negativo) */
  function cashChart(list) {
    const kf = (v) => U.num(v / 1000, 0) + ' k€';
    let lo = 0, hi = 0; list.forEach((x) => { hi = Math.max(hi, x.in, x.out, x.cum); lo = Math.min(lo, x.cum); });
    if (hi === lo) hi = lo + 1;
    const pad = (hi - lo) * 0.08; hi += pad; if (lo < 0) lo -= pad;
    /* margini dai testi: l'asse e il saldo finale non si tagliano */
    const W = 940, H = 300, mt = 20, mb = 34, n = list.length, ih = H - mt - mb;
    const ml = Math.ceil(Math.max(UI.textW(kf(lo)), UI.textW(kf(hi)))) + 14, mr = Math.ceil(UI.textW('Saldo ' + kf(n ? list[n - 1].cum : 0))) + 4, iw = W - ml - mr;
    const X = (i) => ml + (i + 0.5) * (iw / Math.max(1, n)), Y = (v) => mt + ih - ((v - lo) / (hi - lo)) * ih;
    const bw = Math.min(18, (iw / Math.max(1, n)) * 0.36);
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Entrate, uscite e saldo cumulato per mese">';
    for (let k = 0; k <= 4; k++) { const v = lo + ((hi - lo) * k) / 4; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="cgl"/><text x="' + (ml - 8) + '" y="' + (Y(v) + 4) + '" class="ax" text-anchor="end">' + esc(kf(v)) + '</text>'; }
    if (lo < 0) g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" style="stroke:var(--muted)"/>';
    const step = UI.labStep(list.map((x) => U.monthLabel(x.key, true)), iw / Math.max(1, n));
    list.forEach((x, i) => {
      g += '<rect x="' + (X(i) - bw) + '" y="' + Y(x.in) + '" width="' + bw + '" height="' + Math.max(0, Y(0) - Y(x.in)) + '" style="fill:var(--c-2)"><title>' + esc(U.monthLabel(x.key, true) + ' entrate: ' + U.eur(x.in)) + '</title></rect>';
      g += '<rect x="' + X(i) + '" y="' + Y(x.out) + '" width="' + bw + '" height="' + Math.max(0, Y(0) - Y(x.out)) + '" style="fill:var(--c-3)"><title>' + esc(U.monthLabel(x.key, true) + ' uscite: ' + U.eur(x.out)) + '</title></rect>';
      if (i % step === 0) g += '<text x="' + X(i) + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + esc(U.monthLabel(x.key, true)) + '</text>';
    });
    if (n) { g += '<path d="' + list.map((x, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(x.cum)).join('') + '" fill="none" style="stroke:var(--summary)" stroke-width="2.5"/>'; const l = list[n - 1]; g += '<text x="' + (X(n - 1) + 8) + '" y="' + (Y(l.cum) + 4) + '" class="lbl">Saldo ' + esc(kf(l.cum)) + '</text>'; }
    return g + '</svg>';
  }
  function tabCash(ctx) {
    const c = cashRows(ctx);
    const body = c.list.map((x) => { const f = fp(x.key); return '<tr class="' + (x.key === c.ddKey ? 'sel' : '') + '"><td>' + esc(perName(x.key)) + (f && f.stored ? ' ' + UI.chip('storicizzato', 'ok') : '') + '</td><td class="n">' + U.num(x.out) + '</td><td class="n">' + U.num(x.in) + '</td><td class="n ' + (x.bal < 0 ? 'neg' : '') + '">' + U.num(x.bal) + '</td><td class="n ' + (x.cum < 0 ? 'neg' : '') + '">' + U.num(x.cum) + '</td></tr>'; });
    const minCum = c.list.length ? Math.min(...c.list.map((x) => x.cum)) : 0;
    return '<div class="kpis k3">' + kpi('Uscite totali', U.keur(U.sum(c.list, (x) => x.out)), 'consuntivo e ' + low('etc')) + kpi('Entrate totali', U.keur(U.sum(c.list, (x) => x.in)), 'incassi dopo ' + c.pay + ' g dalla produzione') + kpi('Esposizione massima', U.keur(Math.min(0, minCum)), 'saldo cumulato più basso', minCum < 0 ? 'neg' : '') + '</div>' +
      UI.card('Entrate, uscite e saldo per mese', cashChart(c.list) + UI.legend([['Entrate', 'var(--c-2)'], ['Uscite', 'var(--c-3)'], ['Saldo cumulato', 'var(--summary)', 'height:3px']]), { info: 'cashflow' }) +
      UI.card('Cash flow per periodo contabile (euro)', UI.table(['Periodo', { t: 'Uscite', n: 1 }, { t: 'Entrate', n: 1 }, { t: 'Saldo', n: 1 }, { t: 'Saldo cumulato', n: 1 }], body, { cls: 'compact', empty: 'Nessun importo' }) + '<p class="help">' + VH.fillT('Uscite: consuntivo dei periodi passati dallo storico ({periodStore}) e {etc} distribuito sul rimanente. Entrate: i ricavi maturati in ogni mese ({~prod}), incassati dopo i giorni di pagamento (') + c.pay + ' g, in Struttura › ' + L('project') + ' e ' + UI.term('wbs') + '); per i mesi futuri il resto dei ricavi segue i valori programmati (' + low('prodPlan') + ').</p>', { info: 'cashflow' });
  }

  function tabContr(ctx) {
    const p = ctx.p;
    const appr = U.sum((p.changes || []).filter((c) => c.status === 'Approvata'), (c) => c.amount);
    const prop = U.sum((p.changes || []).filter((c) => c.status === 'Proposta'), (c) => c.amount);
    const cv = (p.contractValue || 0) + appr;
    const mBud = cv - ctx.ev.BAC, mEac = cv - ctx.ev.EAC;
    const can = S.can('cost'); const d = can ? '' : ' disabled';
    const rows = (p.changes || []).map((c, i) => '<tr><td class="mono">' + esc(c.id) + '</td><td>' + UI.sel('chgF', ['Variante', 'Extra'], c.type, 'data-i="' + i + '" data-k="type"' + d, 'sm') + '</td><td><input class="inp sm" value="' + esc(c.title) + '" title="' + esc(c.title) + '" data-c="chgF" data-i="' + i + '" data-k="title"' + d + '></td><td class="n">' + UI.numIn(c.amount, 'data-c="chgF" data-i="' + i + '" data-k="amount" aria-label="Importo"' + d, 2, 'sm') + '</td><td>' + UI.sel('chgF', ['Proposta', 'Approvata', 'Respinta'], c.status, 'data-i="' + i + '" data-k="status"' + d, 'sm') + '</td><td>' + U.fd(c.date) + '</td><td class="ra">' + (can ? '<button type="button" class="ibx" data-a="chgDel" data-i="' + i + '" aria-label="Elimina">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>');
    return '<div class="kpis k3">' + kpi('Valore contrattuale iniziale', U.keur(p.contractValue || 0), '', '', 'contract') + kpi('Varianti ed extra approvati', U.keur(appr), 'proposti ' + U.keur(prop), '', 'changes') + kpi('Valore contrattuale aggiornato', U.keur(cv), '') + kpi('Margine su budget', U.keur(mBud), U.pct(cv ? (mBud / cv) * 100 : 0), mBud < 0 ? 'neg' : 'pos') + kpiT('Margine atteso su ' + UI.term('eac'), U.keur(mEac), U.pct(cv ? (mEac / cv) * 100 : 0), mEac < 0 ? 'neg' : mEac < mBud ? 'warnc' : 'pos') + '</div>' +
      UI.card('Varianti ed extra', UI.table(['ID', 'Tipo', 'Descrizione', { t: 'Importo €', n: 1 }, 'Stato', 'Data', ''], rows, { empty: 'Nessuna variante' }) + (can ? '<div class="acts"><button type="button" class="btn" data-a="chgAdd">' + UI.ic('plus', 16) + 'Aggiungi variante o extra</button></div>' : '') + '<p class="help">Il budget (costo previsto) si confronta con il valore contrattuale aggiornato dalle sole varianti approvate. Una variante approvata che cambia tempi o quantità va riportata anche nel programma e in ' + (L('blNew') === 'Nuova baseline' ? 'una ' : 'un ') + low('blNew') + '.</p>', { info: 'changes' });
  }

  M.Views.costi = {
    title: 'Costi e ricavi',
    render() {
      const ctx = VH.ctx(); M.VH.lastEV = ctx.ev;
      const t = SUBS[M.App.route().sub] || 'sintesi';
      const body = { sintesi: tabSintesi, ricavi: tabRicavi, curve: tabCurve, mat: tabMat, cash: tabCash, contr: tabContr }[t](ctx);
      const SUB = { sintesi: 'Costi e ricavi ' + L('projOf') + ' in un colpo d\'occhio.', ricavi: 'Ricavi per voce e valore prodotto per periodo.', curve: 'Costi e ricavi cumulati nel tempo.', mat: 'Quantità per materiale e per mese.', cash: 'Entrate, uscite e saldo per mese.', contr: 'Valore contrattuale, varianti ed extra.' };
      return UI.head({ info: t === 'sintesi' ? 'costs' : '', sub: SUB[t], acts: '<button type="button" class="btn" data-a="costExport">' + UI.ic('down') + 'Esporta righe di costo</button><a class="btn" href="#/attivita">Righe per attività</a>' }) + body;
    }
  };
  M.Views.costi.cashRows = cashRows;
  M.Views.costi.cashChart = cashChart;

  Object.assign(M.A, {
    revGo(el) { M.App.go('costi', el.getAttribute('data-v') || 'ricavi'); },
    revGroup(el) { S.ui.revGroup = el.getAttribute('data-k'); S.saveUi(); M.App.render(true); },
    costSortOff() { S.ui.costSort = ''; S.saveUi(); M.App.render(true); },
    costDim(el) { S.ui.costDim = el.getAttribute('data-k'); S.saveUi(); M.App.render(true); },
    chgAdd() { S.mutate((w) => { w.changes = w.changes || []; w.changes.push({ id: 'V-' + String(w.changes.length + 1).padStart(2, '0'), type: 'Variante', title: 'Nuova variante', amount: 0, status: 'Proposta', date: U.isoOf(U.todayDn()) }); }, { cap: 'cost', affects: false }); },
    chgDel(el) { const i = Number(el.getAttribute('data-i')); const c = (S.P().changes || [])[i]; if (!c) return; if (S.mutate((w) => { w.changes.splice(i, 1); }, { cap: 'cost', affects: false, label: 'Elimina ' + c.id })) UI.toast('Eliminata ' + c.id + '.', 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } }); },
    costExport() {
      const ctx = VH.ctx(); const p = ctx.p;
      const head = ['ID attività', 'Attività', 'WBS', 'Impresa', 'Descrizione', 'Materiale', 'UM', 'Quantità', 'Costo unitario', 'Importo', 'Q.tà eseguita', 'Consuntivo', 'Distribuzione', 'Natura', 'Conto', 'Con manodopera'];
      const n2 = (v) => ({ v: Number(v) || 0, s: M.Zip.STYLE.num });
      const rows = [head.map((h) => ({ v: h, s: 1 }))];
      p.activities.forEach((a) => (a.costs || []).forEach((l) => rows.push([a.code, a.name, VH.wbsPath(ctx, a.wbsId), l.company, l.desc, l.mat, l.um, n2(l.qty), n2(l.unit), n2(M.Costs.lineAmount(l)), n2(l.qtyDone), n2(l.actual), M.Costs.DIST[l.dist] || l.dist, l.kind, l.cbs, l.withLabor ? 'sì' : 'no'])));
      U.download('Righe_di_costo_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Righe di costo', rows, freeze: 1, autoFilter: true, cols: [10, 28, 14, 24, 36, 18, 8, 10, 12, 14, 10, 12, 12, 12, 10, 10] }]));
      UI.toast('Righe di costo esportate. Puoi aggiornarle e reimportarle da Scambio dati (abbinamento per ID attività e descrizione).', 'ok');
    }
  });
  Object.assign(M.C, {
    matCompany(el) { S.ui.matCompany = el.value; S.saveUi(); M.App.render(true); },
    chgF(el) { const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'), v = k === 'amount' ? UI.numOf(el) : el.value; if (v === null) return; S.mutate((w) => { w.changes[i][k] = v; }, { cap: 'cost', affects: false }); }
  });
})(window.M = window.M || {});
