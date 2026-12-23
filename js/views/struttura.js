/* meridian - 02 Struttura: EPS e OBS, progetto e WBS, calendari, risorse, codici e UDF, curve e conti, financial periods, tavole */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);
  /* sottopagina dell'indirizzo -> sezione della struttura */
  const SUBS = { eps: 'eps', wbs: 'wbs', calendari: 'cal', risorse: 'res', codici: 'codes', curve: 'curves', periodi: 'fp', tavole: 'draw', prezzi: 'prices' };
  /* riga sotto il titolo di ogni sottopagina */
  const SUB = {
    eps: 'I nodi del portafoglio e la catena delle responsabilità.',
    wbs: 'Dati generali, valori predefiniti e scomposizione del lavoro in nodi.',
    cal: 'Giorni lavorativi, festività e ore al giorno usati dal calcolo delle date.',
    res: 'Manodopera, mezzi e materiali comuni a tutti i progetti, con prezzi e disponibilità.',
    codes: 'Codici e campi propri per raggruppare, filtrare ed esportare le attività.',
    curves: 'Come costi e quantità si distribuiscono nel tempo e a quali conti si imputano.',
    fp: 'I mesi in cui si conserva quanto fatto, uguali per tutti i progetti.',
    draw: 'Le tavole collegate alle attività: una nuova revisione segnala le attività da rivedere.',
    prices: 'Voci, unità di misura e prezzi contrattuali usati dalle righe di ricavo.'
  };
  /* EPS, calendari, risorse, codici, curve, conti e periodi sono comuni: non dipendono dal progetto aperto */
  const canG = () => S.canGlobal('structure');
  const dis = () => (canG() ? '' : ' disabled');
  const DAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

  function tabEps() {
    const tree = (list, parent, lvl, render) => list.filter((x) => (x.parent || null) === parent).map((x) => render(x, lvl) + tree(list, x.id, lvl + 1, render)).join('');
    const eps = tree(S.db.eps, null, 0, (e, l) => '<div class="tr l' + l + '">' + (e.kind === 'node' ? '<b class="mono">' + esc(e.code) + '</b> ' + esc(e.name) : '<span class="node n' + e.kind + '">' + e.kind + '</span> ' + S.db.projects.filter((p) => p.epsId === e.id).map((p) => '<span class="mono small" tabindex="0" data-ctx="proj" data-id="' + p.id + '">' + esc(p.code) + '</span>').join(', ')) + (e.obs ? ' <span class="muted small">resp. ' + esc((S.db.obs.find((o) => o.id === e.obs) || {}).name || '') + '</span>' : '') + '</div>');
    const obs = tree(S.db.obs, null, 0, (o, l) => '<div class="tr one l' + l + '"><input class="inp sm" value="' + esc(o.name) + '" title="' + esc(o.name) + '" data-c="obsName" data-id="' + o.id + '"' + dis() + ' aria-label="Nome ' + esc(L('obs')) + '"> <span class="muted small ow">' + S.db.users.filter((u) => u.obs === o.id).map((u) => esc(u.name)).join(', ') + '</span>' + (canG() ? '<button type="button" class="ibx" data-a="obsAdd" data-id="' + o.id + '" aria-label="Aggiungi figlio">' + UI.ic('plus', 15) + '</button>' + (o.parent ? '<button type="button" class="ibx" data-a="obsDel" data-id="' + o.id + '" aria-label="Elimina">' + UI.ic('trash', 15) + '</button>' : '<span class="ibx no" aria-hidden="true"></span>') : '') + '</div>');
    return '<div class="row">' + UI.card(L('eps'), '<div class="tree">' + eps + '</div><div class="acts"><button type="button" class="btn" data-a="newEps">Nuovo ' + esc(M.Lex.low(M.L('epsNode'))) + '</button></div>', { info: 'eps', style: 'flex:1 1 380px' }) + UI.card(L('obs') + ' e responsabili', '<div class="tree">' + obs + '</div><p class="help">I permessi degli utenti seguono il ' + esc(M.Lex.low(M.L('obsBranch'))) + ': un utente vede i progetti del proprio nodo e dei figli.</p>', { info: 'obs', style: 'flex:1 1 380px' }) + '</div>';
  }

  function tabWbs() {
    const ctx = VH.ctx(); const p = ctx.p;
    const canS = S.can('schedule');
    const d2 = canS ? '' : ' disabled';
    const kids = new Map(); (p.wbs || []).forEach((w) => { const k = w.parent || '__'; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(w); });
    const rows = [];
    const walk = (w, l) => {
      const set = M.Costs.wbsFilter(p, w.id);
      const acts = p.activities.filter(set);
      const ds = acts.map((a) => VH.dates(ctx, a));
      const st = ds.map((d) => (d.start !== null ? d.start : d.finish)).filter((x) => x !== null), fi = ds.map((d) => (d.finish !== null ? d.finish : d.start)).filter((x) => x !== null);
      const bud = U.sum(acts, (a) => (ctx.ev.per[a.id] || {}).bud || 0);
      rows.push('<tr class="' + (w.id === S.ui.wbsSel ? 'sel' : '') + '" data-ctx="wbs" data-id="' + esc(w.id) + '"><td style="padding-left:' + (8 + l * 18) + 'px"><div class="inl"><button type="button" class="lnk" data-a="wbsPick" data-id="' + w.id + '"><span class="mono">' + esc(VH.wbsPath(ctx, w.id)) + '</span></button> <input class="inp sm" value="' + esc(w.name) + '" title="' + esc(w.name) + '" data-c="wbsName" data-id="' + w.id + '"' + d2 + ' aria-label="Nome ' + esc(L('wbs')) + '"></div></td><td><input class="inp xs mono" value="' + esc(w.code) + '" data-c="wbsCode" data-id="' + w.id + '"' + d2 + ' aria-label="Codice ' + esc(L('wbs')) + '"></td><td class="n">' + acts.length + '</td><td>' + (st.length ? U.fd(Math.min.apply(null, st)) : '') + '</td><td>' + (fi.length ? U.fd(Math.max.apply(null, fi)) : '') + '</td><td class="n">' + U.keur(bud) + '</td></tr>');
      (kids.get(w.id) || []).forEach((c) => walk(c, l + 1));
    };
    (kids.get('__') || []).forEach((w) => walk(w, 0));
    const def = p.defaults || {};
    const projForm = '<dl class="kv wide"><dt>Codice ' + low('project') + '</dt><dd><input class="inp w3 mono" value="' + esc(p.code) + '" data-c="projF" data-k="code"' + d2 + '></dd><dt>Nome</dt><dd><input class="inp w3" value="' + esc(p.name) + '" title="' + esc(p.name) + '" data-c="projF" data-k="name"' + d2 + '></dd><dt>' + UI.term('eps', L('epsNode')) + '</dt><dd>' + UI.chip(p.status, p.status === 'CURR' ? 'ok' : 'info') + ' sotto ' + esc(p.work || '') + '</dd><dt>Responsabile (' + UI.term('obs') + ')</dt><dd>' + UI.sel('projF', S.db.obs.map((o) => [o.id, o.name]), p.obsId, 'data-k="obsId"' + d2, 'w2') + '</dd><dt>' + L('plannedStart') + '</dt><dd><input class="inp w2" type="date" value="' + esc(p.plannedStart) + '" data-c="projF" data-k="plannedStart"' + d2 + '></dd><dt>' + L('mustFinish') + ' ' + UI.i('mustFinish') + '</dt><dd><input class="inp w2" type="date" value="' + esc(p.mustFinish || '') + '" data-c="projF" data-k="mustFinish"' + d2 + '></dd><dt>' + L('dataDate') + '</dt><dd>' + U.fd(p.dataDate) + ' <span class="muted small nt">(si cambia nel ciclo di aggiornamento)</span></dd><dt>Calendario</dt><dd>' + UI.sel('projF', S.db.calendars.map((c) => [c.id, c.name]), p.calId, 'data-k="calId"' + d2, 'w2') + '</dd><dt>Tipo di tariffa</dt><dd>' + esc(!p.rateType || p.rateType === 'Price/Unit' ? L('unitPrice') : p.rateType) + '</dd><dt>' + L('fperiods') + '</dt><dd>' + esc(p.periodsCal || 'Mensile') + '</dd><dt>Valore contrattuale</dt><dd>' + UI.numIn(p.contractValue || 0, 'data-c="projF" data-k="contractValue"' + (S.can('cost') ? '' : ' disabled'), 2, 'w2') + '<span>€</span></dd><dt>Giorni di pagamento</dt><dd><input class="inp w1 n" type="number" min="0" step="1" value="' + (p.payDays === undefined ? 60 : p.payDays) + '" data-c="projF" data-k="payDays"' + (S.can('cost') ? '' : ' disabled') + '><span>g</span> <span class="muted small nt">(dalla produzione all\'incasso, per il cash flow)</span></dd><dt>' + esc(L('cutoffNext')) + '</dt><dd><input class="inp w2" type="date" value="' + esc(p.nextCutoff || '') + '" data-c="projF" data-k="nextCutoff"' + d2 + '></dd></dl>' +
      '<h3 class="h3">Default per le nuove attività ' + UI.i('projDefaults') + '</h3><div class="grid2"><label class="fld adv">' + L('durType') + UI.sel('projDef', VH.DUR_TYPES(), def.durType || 'FDU', 'data-k="durType"' + d2) + '</label><label class="fld">Tipo di % completamento' + UI.sel('projDef', VH.PCT_TYPES(), def.pctType || 'phys', 'data-k="pctType"' + d2) + '</label><label class="fld">Tipo di attività' + UI.sel('projDef', Object.entries(M.CPM.TYPES), def.actType || 'task', 'data-k="actType"' + d2) + '</label></div>';
    return '<div class="row">' + UI.card(L('project'), projForm, { style: 'flex:1 1 400px' }) + UI.card(L('wbs'), UI.table(['Codice e nome', 'Codice', { t: 'Attività', n: 1 }, 'Inizio', 'Fine', { t: 'Budget', n: 1 }], rows, { scroll: true }) + '<p class="help">Seleziona un nodo per spostarlo. Il codice completo è la catena dei padri; un ' + low('wbsNode') + ' non ha durata propria e prende le date dalle attività che contiene.</p>', { info: 'wbs', style: 'flex:3 1 600px', tools: canS ? '<button type="button" class="ib sm" data-a="wbsAdd" aria-label="Aggiungi nodo" title="Aggiungi nodo">' + UI.ic('plus', 16) + '</button><button type="button" class="ib sm" data-a="wbsMove" data-d="out" aria-label="Sposta a sinistra" title="Sposta a sinistra">←</button><button type="button" class="ib sm" data-a="wbsMove" data-d="in" aria-label="Sposta a destra" title="Sposta a destra">→</button><button type="button" class="ib sm" data-a="wbsMove" data-d="up" aria-label="Sposta su" title="Sposta su">↑</button><button type="button" class="ib sm" data-a="wbsMove" data-d="down" aria-label="Sposta giù" title="Sposta giù">↓</button><button type="button" class="ib sm" data-a="wbsDel" aria-label="Elimina nodo" title="Elimina nodo">' + UI.ic('trash', 15) + '</button>' : '' }) + '</div>';
  }

  function tabCal() {
    const cal = S.cal(S.ui.calSel) || S.db.calendars[0];
    S.ui.calSel = cal.id;
    const mk = S.ui.calMonth || U.monthKey(U.dnOf(S.P().dataDate) + 30);
    const s0 = U.monthStart(mk), e0 = U.lastOfMonth(s0);
    const cells = [];
    for (let i = 0; i < U.weekday(s0); i++) cells.push('<div class="cd e"></div>');
    const iso = (d) => U.isoOf(d);
    for (let d = s0; d <= e0; d++) {
      const wk = (cal.week || [])[U.weekday(d)] > 0;
      const rec = (cal.recurring || []).includes(iso(d).slice(5));
      const hol = !M.Cal.isWork(cal, d) && wk;
      const extra = M.Cal.isWork(cal, d) && !wk;
      cells.push('<button type="button" class="cd' + (!wk ? ' we' : '') + (hol ? ' ho' : '') + (extra ? ' xw' : '') + '" data-a="calDay" data-d="' + iso(d) + '"' + (canG() ? '' : ' disabled') + ' title="' + U.fdl(d) + (hol ? (rec ? ' festività ricorrente' : ' non lavorativo') : extra ? ' lavorativo straordinario' : '') + '">' + U.ymd(d)[2] + '</button>');
    }
    const hpw = U.sum(cal.week || []);
    const yearWork = M.Cal.workDaysIn(cal, U.dnYmd(Math.floor(mk / 12), 0, 1), U.dnYmd(Math.floor(mk / 12), 11, 31));
    return '<div class="row">' + UI.card('Calendari', '<div class="list">' + S.db.calendars.map((c) => '<button type="button" class="li' + (c.id === cal.id ? ' on' : '') + '" data-a="calPick" data-id="' + c.id + '">' + esc(c.name) + ' <small>' + esc(VH.scopeLabel(c.type)) + '</small></button>').join('') + '</div><div class="acts">' + (canG() ? '<button type="button" class="btn sm" data-a="calNew">Nuovo da questo</button>' : '') + '</div>', { info: 'calendar', style: 'flex:1 1 220px' }) +
      UI.card(cal.name, '<div class="grid2"><label class="fld">Nome<input class="inp" value="' + esc(cal.name) + '" data-c="calF" data-k="name"' + dis() + '></label><label class="fld">Tipo' + UI.sel('calF', [['global', 'Comune'], ['project', 'Di progetto'], ['resource', 'Di risorsa']], cal.type, 'data-k="type"' + dis()) + '</label></div><p class="ey">Settimana lavorativa (ore)</p><div class="ww">' + DAYS.map((d, i) => '<label><span>' + d + '</span><input class="inp xs" type="number" min="0" max="24" value="' + ((cal.week || [])[i] || 0) + '" data-c="calWeek" data-i="' + i + '"' + dis() + ' aria-label="Ore ' + d + '"></label>').join('') + '</div>' +
        '<label class="sw"><input type="checkbox" data-c="calRec"' + ((cal.recurring || []).length ? ' checked' : '') + dis() + '> Festività nazionali italiane ricorrenti (1/1, 6/1, 25/4, 1/5, 2/6, 15/8, 1/11, 8/12, 25 e 26/12)</label>' +
        '<div class="calnav"><button type="button" class="btn sm" data-a="calMonth" data-d="-1" aria-label="Mese precedente">' + UI.ic('chevL', 16) + '</button><b>' + U.MONTHS_L[mk % 12] + ' ' + Math.floor(mk / 12) + '</b><button type="button" class="btn sm" data-a="calMonth" data-d="1" aria-label="Mese successivo">' + UI.ic('chevR', 16) + '</button><span class="muted small">Clic su un giorno: lavorativo / non lavorativo</span></div><div class="cal">' + DAYS.map((d) => '<div class="hd">' + d + '</div>').join('') + cells.join('') + '</div>' +
        UI.legend([['Festivo o non lavorativo', 'var(--bad-bg)'], ['Fine settimana', 'var(--line-2)'], ['Lavorativo straordinario', 'var(--ok-bg)']]) +
        '<h3 class="h3">Giorni non lavorativi specifici</h3><div class="tags">' + (cal.holidays || []).map((h, i) => '<span class="tag">' + esc(h.includes('..') ? U.fd(h.split('..')[0]) + ' - ' + U.fd(h.split('..')[1]) : U.fd(h)) + (canG() ? '<button type="button" class="ibx" data-a="calHolDel" data-i="' + i + '" aria-label="Rimuovi">' + UI.ic('x', 12) + '</button>' : '') + '</span>').join('') + '</div>' + (canG() ? '<div class="acts"><input class="inp sm" type="date" id="hol-a" aria-label="Dal"><input class="inp sm" type="date" id="hol-b" aria-label="Al (facoltativo)"><button type="button" class="btn sm" data-a="calHolAdd">Aggiungi periodo non lavorativo</button></div>' : ''), { style: 'flex:2 1 460px' }) +
      UI.card('Conversioni', '<dl class="kv"><dt>Ore al giorno</dt><dd>' + U.num(cal.hoursDay || 8, 2) + '</dd><dt>Ore a settimana</dt><dd>' + U.num(hpw, 2) + '</dd><dt>Ore all\'anno (52 sett.)</dt><dd>' + U.num(hpw * 52, 2) + '</dd><dt>Giorni lavorativi ' + Math.floor(mk / 12) + '</dt><dd>' + yearWork + '</dd><dt>Giorni lavorativi nel mese</dt><dd>' + M.Cal.workDaysIn(cal, s0, e0) + '</dd></dl>' + (cal.note ? '<p>' + UI.chip(cal.note, 'info wrap') + '</p>' : '') + '<p class="help">Ogni calendario ha le sue festività e chiusure: Nuovo da questo le copia nel calendario nuovo, poi ognuno si modifica da solo.</p>', { style: 'flex:1 1 240px' }) + '</div>';
  }

  function tabRes() {
    const rows = S.db.resources.map((r, i) => r.group ? '<tr class="grp"><td colspan="10"><b>' + esc(VH.resTypeLabel(r.name)) + '</b></td></tr>' : '<tr data-ctx="res" data-id="' + esc(r.id) + '"><td><input class="inp xs mono" value="' + esc(r.code) + '" data-c="resF" data-i="' + i + '" data-k="code"' + dis() + '></td><td><input class="inp sm wn" value="' + esc(r.name) + '" title="' + esc(r.name) + '" data-c="resF" data-i="' + i + '" data-k="name"' + dis() + '></td><td>' + UI.sel('resF', VH.RES_TYPES(), r.type, 'data-i="' + i + '" data-k="type"' + dis(), 'sm wt') + '</td><td><input class="inp xs" value="' + esc(r.unit || 'h') + '" data-c="resF" data-i="' + i + '" data-k="unit"' + dis() + '></td><td class="n">' + UI.numIn(r.price || 0, 'data-c="resF" data-i="' + i + '" data-k="price"' + dis(), 2, 'xs wp') + '</td><td class="n">' + UI.numIn(r.defUpd || 0, 'data-c="resF" data-i="' + i + '" data-k="defUpd"' + dis(), 2, 'xs') + '</td><td class="n">' + UI.numIn(r.maxUpd || 0, 'data-c="resF" data-i="' + i + '" data-k="maxUpd"' + dis(), 2, 'xs') + '</td><td>' + UI.sel('resF', S.db.calendars.map((c) => [c.id, c.name]), r.calId, 'data-i="' + i + '" data-k="calId"' + dis(), 'sm wc') + '</td><td><input class="inp sm" value="' + esc(r.company || '') + '" title="' + esc(r.company || '') + '" data-c="resF" data-i="' + i + '" data-k="company"' + dis() + ' placeholder="interna"></td><td class="ra">' + (canG() ? '<button type="button" class="ibx" data-a="resDel" data-i="' + i + '" aria-label="Elimina risorsa">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>');
    return '<div class="row">' + UI.card('Risorse (RBS)', UI.table(['Codice', 'Nome', 'Tipo', 'UM', { t: 'Prezzo €/UM', n: 1 }, { t: 'Default/g', n: 1 }, { t: 'Max/g', n: 1 }, 'Calendario', 'Impresa', ''], rows, { cls: 'compact', scroll: true }) + (canG() ? '<div class="acts"><button type="button" class="btn" data-a="resAdd">' + UI.ic('plus', 16) + 'Aggiungi risorsa</button></div>' : ''), { info: 'resources', style: 'flex:1 1 100%' }) + UI.card('Ruoli', '<ul class="plain">' + (S.db.roles || []).map((r) => '<li>' + esc(r.name) + '</li>').join('') + '</ul><p class="help">I ruoli servono quando non si sa ancora quali persone saranno assegnate.</p>', { style: 'flex:1 1 220px' }) + '</div>';
  }

  function tabCodes() {
    const ct = (S.db.codeTypes || []).map((t, ti) => '<div class="pblk wide"><p class="ey">' + esc(t.id) + ' - ' + esc(t.name) + ' <span class="muted">(' + esc(VH.scopeLabel(t.scope)) + ')</span></p><div class="tags">' + t.values.map((v, vi) => '<span class="tag"><b class="mono">' + esc(v.code) + '</b> ' + esc(v.desc) + (canG() ? '<button type="button" class="ibx" data-a="codeValDel" data-t="' + ti + '" data-i="' + vi + '" aria-label="Rimuovi">' + UI.ic('x', 12) + '</button>' : '') + '</span>').join('') + '</div>' + (canG() ? '<div class="acts"><input class="inp xs mono" id="cv-c-' + ti + '" placeholder="Codice"><input class="inp sm" id="cv-d-' + ti + '" placeholder="Descrizione"><button type="button" class="btn sm" data-a="codeValAdd" data-t="' + ti + '">Aggiungi valore</button></div>' : '') + '</div>').join('');
    const udf = UI.table(['Nome', 'Tipo', 'Unità', ''], (S.db.udfTypes || []).map((u, i) => '<tr><td><input class="inp sm" value="' + esc(u.name) + '" data-c="udfF" data-i="' + i + '" data-k="name"' + dis() + '></td><td>' + UI.sel('udfF', [['text', 'Testo'], ['number', 'Numero'], ['date', 'Data'], ['cost', 'Costo'], ['indicator', 'Semaforo']], u.type, 'data-i="' + i + '" data-k="type"' + dis(), 'sm') + '</td><td><input class="inp xs" value="' + esc(u.unit || '') + '" data-c="udfF" data-i="' + i + '" data-k="unit"' + dis() + '></td><td class="ra">' + (canG() ? '<button type="button" class="ibx" data-a="udfDel" data-i="' + i + '" aria-label="Elimina">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>'), { cls: 'compact' });
    return '<div class="row">' + UI.card('Codici attività', ct + (canG() ? '<div class="acts"><button type="button" class="btn" data-a="codeTypeAdd">' + UI.ic('plus', 16) + 'Aggiungi tipo di codice</button></div>' : ''), { info: 'codes', style: 'flex:2 1 520px' }) + UI.card('Campi personalizzati (UDF)', udf + (canG() ? '<div class="acts"><button type="button" class="btn" data-a="udfAdd">' + UI.ic('plus', 16) + 'Aggiungi campo</button></div>' : '') + '<p class="help">Ogni codice e UDF diventa una colonna disponibile nelle viste ed esportabile in Excel.</p>', { info: 'udf', style: 'flex:1 1 420px' }) + '</div>';
  }

  function tabCurves() {
    /* libreria: preset in sola lettura (si duplicano), curve personalizzate modificabili con l'editor */
    const thumb = (c) => { const pts = []; for (let k = 0; k <= 20; k++) pts.push((2 + k * 4.8).toFixed(1) + ',' + (28 - (M.CurveEditor.lineAt(c, k / 20) / 100) * 26).toFixed(1)); return '<svg class="spark" viewBox="0 0 100 30" aria-hidden="true"><polyline points="' + pts.join(' ') + '" style="fill:none;stroke:var(--primary);stroke-width:2"/></svg>'; };
    const btn = (a, id, t, ic) => '<button type="button" class="ibx" data-a="' + a + '" data-id="' + esc(id) + '" aria-label="' + t + '" title="' + t + '">' + UI.ic(ic, 15) + '</button>';
    const rows = M.Curves.PRESETS.map((pr) => { const c = M.Curves.resolve(pr.id); return '<tr><td>' + esc(c.name) + ' <span class="muted small">predefinita</span><br><span class="small muted">' + esc(pr.descr) + '</span></td><td>' + thumb(c) + '</td><td class="ra">' + (canG() ? btn('curveDup', pr.id, 'Duplica', 'copy') : '') + '</td></tr>'; })
      .concat((S.db.curves || []).map((x) => { const c = M.Curves.resolve(x.id, S.db); return '<tr><td><div class="inl">' + (canG() ? '<input class="inp sm" value="' + esc(c.name) + '" title="' + esc(c.name) + '" data-c="curveName" data-id="' + esc(x.id) + '" aria-label="Nome della curva">' : esc(c.name)) + ' <span class="muted small">personalizzata</span></div></td><td>' + thumb(c) + '</td><td class="ra">' + (canG() ? btn('curveEditLib', x.id, 'Modifica', 'edit') + btn('curveDup', x.id, 'Duplica', 'copy') + btn('curveDel', x.id, 'Elimina', 'trash') : '') + '</td></tr>'; }));
    const curves = UI.table(['Curva', 'Forma', ''], rows);
    const cbs = UI.table(['Codice', 'Nome', ''], (S.db.costAccounts || []).map((c, i) => '<tr><td><input class="inp xs mono" value="' + esc(c.code) + '" data-c="cbsF" data-i="' + i + '" data-k="code"' + dis() + '></td><td><input class="inp sm" value="' + esc(c.name) + '" title="' + esc(c.name) + '" data-c="cbsF" data-i="' + i + '" data-k="name"' + dis() + '></td><td class="ra">' + (canG() ? '<button type="button" class="ibx" data-a="cbsDel" data-i="' + i + '" aria-label="Elimina">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>'));
    return '<div class="row">' + UI.card('Curve di distribuzione', curves + (canG() ? '<div class="acts"><button type="button" class="btn" data-a="curveAdd">' + UI.ic('plus', 16) + 'Aggiungi curva personalizzata</button></div>' : ''), { info: 'curves', style: 'flex:1 1 520px' }) + UI.card('Conti di costo (CBS)', cbs + (canG() ? '<div class="acts"><button type="button" class="btn" data-a="cbsAdd">' + UI.ic('plus', 16) + 'Aggiungi conto</button></div>' : ''), { info: 'cbs', style: 'flex:1 1 380px' }) + '</div>';
  }

  function tabFp() {
    const DD = U.dnOf(S.P().dataDate);
    const rows = (S.db.periods || []).map((f) => '<tr class="' + (U.dnOf(f.start) <= DD && U.dnOf(f.end) >= DD ? 'sel' : '') + '"><td>' + esc(f.name) + '</td><td>' + U.fd(f.start) + '</td><td>' + U.fd(f.end) + '</td><td>' + (f.stored ? UI.chip('Storicizzato', 'ok') : U.dnOf(f.end) <= DD ? UI.chip('Da storicizzare', 'warn') : UI.chip('Aperto', 'neutral')) + '</td></tr>');
    return UI.card('', UI.table(['Periodo', 'Inizio', 'Fine', 'Stato'], rows) + (canG() ? '<div class="acts"><label class="lbl">Crea periodi mensili fino a <input class="inp sm" type="month" id="fp-to"></label><button type="button" class="btn sm" data-a="fpBatch">Crea in serie</button></div>' : '') + '<p class="help">I periodi sono globali e non si modificano dopo l\'uso: un mese già storicizzato non si divide più in settimane.</p>');
  }

  /* elenco prezzi contrattuale del progetto: voci modificabili, quantità e importi dalle righe di ricavo (T-60) */
  function tabPrices() {
    const p = S.P(); const can = S.can('cost'); const d = can ? '' : ' disabled';
    const uses = new Map();
    (p.activities || []).forEach((a) => (a.rev || []).forEach((rv) => { const u = uses.get(rv.itemId) || { qty: 0, done: 0 }; u.qty += Number(rv.qty) || 0; u.done += Number(rv.qtyDone) || 0; uses.set(rv.itemId, u); }));
    const bad = M.Views.struttura._priceErr || {};
    let tq = 0, td = 0;
    const rows = (p.priceList || []).map((x, i) => {
      const u = uses.get(x.id) || { qty: 0, done: 0 }; const pr = Number(x.price) || 0; tq += u.qty * pr; td += u.done * pr;
      const inp = (k, cls, v) => '<input class="inp ' + cls + (bad.i === i && bad.k === k ? ' bad' : '') + '" value="' + esc(v) + '" data-c="priceF" data-i="' + i + '" data-k="' + k + '"' + d + (bad.i === i && bad.k === k ? ' aria-invalid="true" title="' + esc(bad.msg) + '"' : '') + ' aria-label="' + k + ' ' + esc(x.code) + '">';
      return '<tr data-ctx="item" data-id="' + esc(x.id) + '"><td>' + inp('code', 'xs mono', x.code) + (bad.i === i && bad.k === 'code' ? '<span class="cmsg0">' + esc(bad.msg) + '</span>' : '') + '</td><td>' + inp('desc', 'md', x.desc || '') + '</td><td>' + inp('um', 'xxs', x.um || '') + '</td><td class="n">' + inp('price', 'xs n', U.num(pr)) + '</td><td class="n" data-v="' + u.qty + '" data-t="num">' + U.num(u.qty) + '</td><td class="n" data-v="' + (u.qty * pr) + '" data-t="eur">' + U.num(u.qty * pr) + '</td><td class="n" data-v="' + u.done + '" data-t="num">' + U.num(u.done) + '</td><td class="n" data-v="' + (u.done * pr) + '" data-t="eur">' + U.num(u.done * pr) + '</td><td class="ra">' + (can ? '<button type="button" class="ibx" data-a="priceDel" data-i="' + i + '" aria-label="Elimina la voce ' + esc(x.code) + '">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>';
    });
    if (rows.length) rows.push('<tr class="tot"><td colspan="5"><b>Totale</b> (' + rows.length + ' voci)</td><td class="n"><b>' + U.num(tq) + '</b></td><td></td><td class="n"><b>' + U.num(td) + '</b></td><td></td></tr>');
    return UI.card('', UI.table(['Codice', 'Descrizione', 'UM', { t: 'Prezzo unitario', n: 1 }, { t: 'Quantità contrattuale', n: 1 }, { t: 'Importo', n: 1 }, { t: 'Quantità eseguita', n: 1 }, { t: 'Prodotto', n: 1 }, ''], rows, { empty: 'Nessuna voce: aggiungine una o incolla l\'elenco da Excel', cls: 'compact' }) +
      (can ? '<div class="acts"><button type="button" class="btn" data-a="priceAdd">' + UI.ic('plus', 16) + 'Aggiungi voce</button><button type="button" class="btn" data-a="pricePaste">' + UI.ic('paste', 15) + 'Incolla da Excel</button><button type="button" class="btn" data-a="pricesExport">' + UI.ic('down', 15) + 'Esporta Excel</button></div>' : '') +
      '<p class="help">Codici unici. Quantità e importi contrattuali vengono dalle righe di ricavo delle attività che usano la voce.</p>');
  }
  function tabDraw() {
    const ctx = VH.ctx(); const p = ctx.p;
    const lastF9 = ctx.s.ranAt ? ctx.s.ranAt.slice(0, 10) : '';
    const canS = S.can('schedule');
    const rows = (p.drawings || []).map((d, i) => {
      const acts = p.activities.filter((a) => (a.drawings || []).includes(d.id));
      const chg = (d.changedAt || d.date) > lastF9;
      return '<tr data-ctx="dwg" data-id="' + esc(d.id) + '"><td><input class="inp xs mono" value="' + esc(d.code) + '" data-c="drawF" data-i="' + i + '" data-k="code"' + (canS ? '' : ' disabled') + '></td><td><input class="inp sm" value="' + esc(d.title) + '" title="' + esc(d.title) + '" data-c="drawF" data-i="' + i + '" data-k="title"' + (canS ? '' : ' disabled') + '>' + ((d.history || []).length > 1 ? '<small>Revisioni: ' + d.history.map((h) => esc(h.rev) + ' ' + U.fd(h.date)).join(', ') + '</small>' : '') + '</td><td class="mono">' + esc(d.rev) + '</td><td>' + U.fd(d.date) + '</td><td><input class="inp sm" value="' + esc(d.link || '') + '" title="' + esc(d.link || '') + '" placeholder="https://..." data-c="drawF" data-i="' + i + '" data-k="link"' + (canS ? '' : ' disabled') + '></td><td>' + acts.map((a) => '<button type="button" class="lnk mono" data-a="selAct" data-id="' + esc(a.id) + '" data-r="attivita">' + esc(a.code) + '</button>').join(' ') + (chg && acts.length ? ' ' + UI.chip('da rivedere', 'warn') : '') + '</td><td class="ra">' + (canS ? '<button type="button" class="btn sm" data-a="drawRev" data-i="' + i + '">Nuova revisione</button><button type="button" class="ibx" data-a="drawDel" data-i="' + i + '" aria-label="Elimina tavola">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>';
    });
    return UI.card('', UI.table(['Codice', 'Titolo', 'Rev.', 'Data', 'Collegamento al file', 'Attività', ''], rows, { empty: 'Nessuna tavola', cls: 't2 dwg' }) + (canS ? '<div class="acts"><button type="button" class="btn" data-a="drawAdd">' + UI.ic('plus', 16) + 'Aggiungi tavola</button></div>' : '') + '<p class="help">Quando una tavola cambia revisione dopo l\'ultimo F9, le attività collegate sono segnalate "da rivedere" e si filtrano in Attività con il filtro "Con tavole revisionate". Ricerca inversa: filtro Tavola nel Gantt.</p>');
  }

  M.Views.struttura = {
    title: 'Struttura',
    render() {
      const t = SUBS[M.App.route().sub] || 'wbs';
      const body = { eps: tabEps, wbs: tabWbs, cal: tabCal, res: tabRes, codes: tabCodes, curves: tabCurves, fp: tabFp, draw: tabDraw, prices: tabPrices }[t]();
      return UI.head({ info: { fp: 'fperiods', draw: 'drawings' }[t] || '', sub: SUB[t], acts: '<a class="btn" href="#/scambio">Importa XER o XML</a><a class="btn-p" href="#/attivita">Vai alle attività</a>' }) + body;
    }
  };

  /* le modifiche ai dati comuni entrano nel registro del progetto aperto */
  let snap = null;
  const logShared = () => { if (!snap) return; const ch = M.Diff.db(snap, S.db); snap = null; S.logDb(null, ch); };
  const sv = () => { logShared(); S.save(); M.App.render(true); };
  const svq = () => { logShared(); S.save(); };
  /* guard(true) per i dati comuni */
  const guard = (g) => { if (S.deny('structure', null, g ? { global: true } : null)) return false; snap = M.Diff.snapDb(S.db); return true; };
  /* dati comuni: l'eliminazione non entra in Annulla, quindi si conferma (T-85) */
  const askDel = (what, run) => UI.confirm('Eliminare ' + what + '?', 'È un dato comune a tutti i progetti: l\'eliminazione non si annulla con Annulla.', 'Elimina', run, true);
  /* dati del progetto: eliminazione subito, con Annulla nel messaggio */
  const undoToast = (msg) => UI.toast(msg, 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } });
  const touchCal = (id) => { M.Cal.invalidate(id); S.db.projects.forEach((p) => { if (p.status === 'CURR') p.dirty = true; }); };
  Object.assign(M.A, {
    obsAdd(el) { if (!guard(true)) return; S.db.obs.push({ id: U.uid('o'), name: 'Nuovo nodo', parent: el.getAttribute('data-id') }); sv(); },
    obsDel(el) { if (!guard(true)) return; const id = el.getAttribute('data-id'); if (S.db.obs.some((o) => o.parent === id) || S.db.users.some((u) => u.obs === id)) { UI.toast('Il nodo ha figli o utenti: spostali prima.', 'warn'); return; } const o0 = S.db.obs.find((o) => o.id === id); askDel('il ' + low('obsNode') + ' "' + (o0 ? o0.name : '') + '"', () => { if (!guard(true)) return; S.db.obs = S.db.obs.filter((o) => o.id !== id); sv(); }); },
    wbsPick(el) { S.ui.wbsSel = el.getAttribute('data-id'); S.saveUi(); M.App.render(true); },
    wbsAdd() { const sel = S.ui.wbsSel; S.mutate((w) => { const root = w.wbs.find((x) => !x.parent); const parent = sel && w.wbs.some((x) => x.id === sel) ? sel : root.id; const id = U.uid('W'); w.wbs.push({ id, code: 'NEW' + (w.wbs.length + 1), name: 'Nuovo nodo', parent }); S.ui.wbsSel = id; }, { affects: false }); },
    wbsDel() { const id = S.ui.wbsSel; const p = S.P(); const w0 = p.wbs.find((x) => x.id === id); if (!w0 || !w0.parent) { UI.toast('Seleziona un nodo (non la radice).', 'warn'); return; } if (p.activities.some((a) => a.wbsId === id) || p.wbs.some((x) => x.parent === id)) { UI.toast('Il nodo contiene attività o sottonodi: spostali prima.', 'warn'); return; } if (S.mutate((w) => { w.wbs = w.wbs.filter((x) => x.id !== id); }, { affects: false, label: 'Elimina nodo ' + w0.code })) undoToast('Eliminato il nodo ' + w0.code + '.'); },
    wbsMove(el) {
      const d = el.getAttribute('data-d'); const id = S.ui.wbsSel; if (!id) { UI.toast('Seleziona prima un ' + low('wbsNode') + '.', 'info'); return; }
      S.mutate((w) => {
        const n = w.wbs.find((x) => x.id === id); if (!n || !n.parent) return;
        const sib = w.wbs.filter((x) => x.parent === n.parent);
        const i = sib.indexOf(n);
        if (d === 'in' && i > 0) n.parent = sib[i - 1].id;
        else if (d === 'out') { const par = w.wbs.find((x) => x.id === n.parent); if (par && par.parent) n.parent = par.parent; }
        else if (d === 'up' || d === 'down') { const j = d === 'up' ? i - 1 : i + 1; if (j < 0 || j >= sib.length) return; const a = w.wbs.indexOf(n), b = w.wbs.indexOf(sib[j]); w.wbs[a] = sib[j]; w.wbs[b] = n; }
      }, { affects: false });
    },
    calPick(el) { S.ui.calSel = el.getAttribute('data-id'); S.saveUi(); M.App.render(true); },
    calMonth(el) { const mk = S.ui.calMonth || U.monthKey(U.dnOf(S.P().dataDate) + 30); S.ui.calMonth = mk + Number(el.getAttribute('data-d')); S.saveUi(); M.App.render(true); },
    calNew() { if (!guard(true)) return; const c = U.clone(S.cal(S.ui.calSel)); c.id = U.uid('cal'); c.name = c.name + ' (copia)'; S.db.calendars.push(c); S.ui.calSel = c.id; sv(); },
    calDay(el) {
      if (!guard(true)) return;
      const cal = S.cal(S.ui.calSel); const iso = el.getAttribute('data-d'); const d = U.dnOf(iso);
      const wk = (cal.week || [])[U.weekday(d)] > 0;
      cal.holidays = cal.holidays || []; cal.workdays = cal.workdays || [];
      if (wk) { if (M.Cal.isWork(cal, d)) cal.holidays.push(iso); else { cal.holidays = cal.holidays.filter((h) => h !== iso); if (M.Cal.isWork(cal, d) === false && (cal.recurring || []).includes(iso.slice(5))) { cal.workdays.push(iso); } } }
      else { if (cal.workdays.includes(iso)) cal.workdays = cal.workdays.filter((x) => x !== iso); else cal.workdays.push(iso); }
      touchCal(cal.id); sv();
    },
    calHolAdd() { if (!guard(true)) return; const a = U.$('#hol-a').value, b = U.$('#hol-b').value; if (!a) return; const cal = S.cal(S.ui.calSel); cal.holidays = cal.holidays || []; cal.holidays.push(b && b > a ? a + '..' + b : a); touchCal(cal.id); sv(); },
    calHolDel(el) { const cal = S.cal(S.ui.calSel); const i = Number(el.getAttribute('data-i')); const h = cal && cal.holidays[i]; if (!h) return; askDel('il giorno non lavorativo ' + (h.includes('..') ? U.fd(h.split('..')[0]) + ' - ' + U.fd(h.split('..')[1]) : U.fd(h)) + ' dal calendario "' + cal.name + '"', () => { if (!guard(true)) return; cal.holidays.splice(i, 1); touchCal(cal.id); sv(); }); },
    resAdd() { if (!guard(true)) return; S.db.resources.push({ id: U.uid('r'), code: 'NEW', name: 'Nuova risorsa', type: 'Labor', parent: 'g_lab', unit: 'h', price: 0, defUpd: 8, maxUpd: 8, calId: 'cal5' }); sv(); },
    resDel(el) { if (!guard(true)) return; const r = S.db.resources[Number(el.getAttribute('data-i'))]; if (S.db.projects.some((p) => p.activities.some((a) => (a.assign || []).some((x) => x.resId === r.id)))) { UI.toast('La risorsa è assegnata ad attività: rimuovi prima le assegnazioni.', 'warn'); return; } askDel('la risorsa "' + r.name + '"', () => { if (!guard(true)) return; S.db.resources.splice(S.db.resources.indexOf(r), 1); sv(); }); },
    codeValAdd(el) { if (!guard(true)) return; const ti = el.getAttribute('data-t'); const c = U.$('#cv-c-' + ti).value.trim(), d = U.$('#cv-d-' + ti).value.trim(); if (!c) return; const t = S.db.codeTypes[ti]; if (t.values.some((v) => v.code === c)) { UI.toast('Valore già presente.', 'warn'); return; } t.values.push({ code: c, desc: d || c }); sv(); },
    codeValDel(el) { const t = S.db.codeTypes[el.getAttribute('data-t')]; const i = Number(el.getAttribute('data-i')); const v = t && t.values[i]; if (!v) return; askDel('il valore "' + v.code + '" del codice ' + t.name, () => { if (!guard(true)) return; t.values.splice(t.values.indexOf(v), 1); sv(); }); },
    codeTypeAdd() { if (!guard(true)) return; UI.prompt('Nuovo tipo di codice', 'Nome (es. Disciplina)', '', (n) => { if (!n) return; S.db.codeTypes.push({ id: U.slug(n).toUpperCase().slice(0, 8) || U.uid('CT'), name: n, scope: 'global', values: [] }); sv(); }); },
    udfAdd() { if (!guard(true)) return; S.db.udfTypes.push({ id: U.uid('u'), name: 'Nuovo campo', type: 'text' }); sv(); },
    udfDel(el) { const u = S.db.udfTypes[Number(el.getAttribute('data-i'))]; if (!u) return; askDel('il campo "' + u.name + '"', () => { if (!guard(true)) return; S.db.udfTypes.splice(S.db.udfTypes.indexOf(u), 1); sv(); }); },
    priceAdd() {
      const p = S.P(); let n = (p.priceList || []).length + 1; let code = 'EP.' + String(n).padStart(3, '0');
      while ((p.priceList || []).some((x) => x.code === code)) { n++; code = 'EP.' + String(n).padStart(3, '0'); }
      S.mutate((w) => { w.priceList = (w.priceList || []).concat([{ id: U.uid('pz'), code, desc: '', um: '', price: 0 }]); }, { cap: 'cost', affects: false, label: 'Nuova voce di elenco prezzi ' + code });
      setTimeout(() => { const i = U.$$('[data-c="priceF"][data-k="desc"]').pop(); if (i) i.focus(); }, 40);
    },
    pricePaste() { M.Paste.open('', 'prices'); },
    priceDel(el) {
      const i = Number(el.getAttribute('data-i')); const it = (S.P().priceList || [])[i]; if (!it) return;
      if (S.mutate((w) => { w.priceList = (w.priceList || []).filter((x) => x.id !== it.id); }, { cap: 'cost', affects: false, label: 'Elimina voce ' + it.code }))
        UI.toast('Eliminata la voce ' + it.code + '.', 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } });
    },
    curveAdd() { if (!guard(true)) return; S.db.curves = S.db.curves || []; const c = M.Curves.resolve('costante'); const item = { id: U.uid('cv'), name: 'Curva personalizzata ' + (S.db.curves.length + 1), start: 0, end: 0, points: c.points.slice() }; S.db.curves.push(item); sv(); M.A.curveEditLib({ getAttribute: () => item.id }); },
    curveDup(el) { if (!guard(true)) return; const c = M.Curves.resolve(el.getAttribute('data-id'), S.db); S.db.curves = S.db.curves || []; S.db.curves.push({ id: U.uid('cv'), name: c.name + ' (copia)', start: c.start || 0, end: c.end || 0, points: c.points.slice() }); sv(); },
    /* modifica di una curva della libreria con l'editor, su un importo di esempio di 100.000,00 € in 12 mesi */
    curveEditLib(el) {
      const id = el.getAttribute('data-id'); const x = (S.db.curves || []).find((c) => c.id === id); if (!x) return;
      const p = S.P(); const cal = S.cal(p.calId) || M.CPM.DEFAULT_CAL; const s0 = U.dnOf(p.dataDate) + 1; const e0 = U.lastOfMonth(U.monthStart(U.monthKey(s0) + 11)) + 1;
      const days = []; for (let d = s0; d < e0; d++) if (M.Cal.isWork(cal, d)) days.push(d);
      M.CurveEditor.open({ title: 'Curva della libreria: ' + x.name, curve: id, amount: 100000, days, mode: 'totale', onApply: (c) => { if (!guard(true)) return; const r0 = M.Curves.resolve(c.kind === 'mano' ? c : c.id, S.db); x.start = r0.start || 0; x.end = r0.end || 0; x.points = r0.points.slice(); delete x.w; sv(); } });
    },
    curveRen(el) { const x = (S.db.curves || []).find((c) => c.id === el.getAttribute('data-id')); if (!x) return; UI.prompt('Rinomina la curva', 'Nome', x.name, (v) => { v = String(v || '').trim(); if (!v || !guard(true)) return; x.name = v; sv(); }); },
    /* elimina solo se nessuna riga la usa; altrimenti elenca le righe */
    curveDel(el) {
      const id = el.getAttribute('data-id'); const x = (S.db.curves || []).find((c) => c.id === id); if (!x) return;
      const uses = (r) => r === id || (r && typeof r === 'object' && (r.id === id || r.base === id));
      const users = [];
      S.db.projects.forEach((p) => (p.activities || []).forEach((a) => { if (uses(a.curve)) users.push(p.code + ' ' + a.code + ' (attività)'); (a.assign || []).forEach((g) => { if (uses(g.curve)) users.push(p.code + ' ' + a.code + ' ' + ((S.res(g.resId) || {}).name || 'risorsa')); }); (a.costs || []).forEach((l) => { if (uses(l.curve) || l.dist === id) users.push(p.code + ' ' + a.code + ' ' + (l.desc || 'riga di costo')); }); }));
      if (users.length) { UI.modal({ title: 'La curva "' + x.name + '" è in uso', body: '<p>Non si elimina finché queste righe la usano:</p><ul>' + users.slice(0, 40).map((u) => '<li>' + esc(u) + '</li>').join('') + '</ul>' + (users.length > 40 ? '<p class="muted">e altre ' + (users.length - 40) + '</p>' : ''), foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button>' }); return; }
      askDel('la curva "' + x.name + '"', () => { if (!guard(true)) return; S.db.curves = S.db.curves.filter((c) => c.id !== id); sv(); UI.toast('Curva "' + x.name + '" eliminata.', 'ok'); });
    },
    cbsAdd() { if (!guard(true)) return; const n = (S.db.costAccounts || []).length + 1; S.db.costAccounts.push({ id: 'CBS-' + String(n).padStart(2, '0') + U.uid('').slice(-3), code: 'CBS-' + String(n).padStart(2, '0'), name: 'Nuovo conto' }); sv(); },
    cbsDel(el) { const c = S.db.costAccounts[Number(el.getAttribute('data-i'))]; if (!c) return; askDel('il conto ' + c.code, () => { if (!guard(true)) return; S.db.costAccounts.splice(S.db.costAccounts.indexOf(c), 1); sv(); }); },
    fpBatch() { if (!guard(true)) return; const to = U.$('#fp-to').value; if (!to) return; const end = U.monthKey(U.dnOf(to + '-01')); const last = S.db.periods.length ? U.monthKey(U.dnOf(S.db.periods[S.db.periods.length - 1].start)) : U.monthKey(U.todayDn()) - 1; for (let k = last + 1; k <= end; k++) { const s = U.monthStart(k); S.db.periods.push({ id: 'fp' + k, name: U.MONTHS_L[k % 12] + ' ' + Math.floor(k / 12), start: U.isoOf(s), end: U.isoOf(U.lastOfMonth(s)), stored: false }); } sv(); },
    drawAdd() { S.mutate((w) => { w.drawings = w.drawings || []; w.drawings.push({ id: U.uid('T'), code: 'NEW-' + (w.drawings.length + 1), title: 'Nuova tavola', rev: 'A', date: U.isoOf(U.todayDn()), link: '', history: [{ rev: 'A', date: U.isoOf(U.todayDn()) }] }); }, { affects: false }); },
    drawDel(el) { const i = Number(el.getAttribute('data-i')); const d0 = (S.P().drawings || [])[i]; if (!d0) return; if (S.mutate((w) => { const d = w.drawings[i]; w.drawings.splice(i, 1); w.activities.forEach((a) => { a.drawings = (a.drawings || []).filter((x) => x !== d.id); }); }, { affects: false, label: 'Elimina tavola ' + d0.code })) undoToast('Eliminata la tavola ' + d0.code + '.'); },
    drawRev(el) {
      const i = Number(el.getAttribute('data-i')); const d = S.P().drawings[i];
      const next = d.rev.length === 1 && /[A-Y]/i.test(d.rev) ? String.fromCharCode(d.rev.toUpperCase().charCodeAt(0) + 1) : d.rev + '.1';
      UI.prompt('Nuova revisione di ' + d.code, 'Revisione', next, (rev) => {
        if (!rev) return;
        const today = U.isoOf(U.todayDn());
        S.mutate((w) => { const x = w.drawings[i]; x.rev = rev; x.date = today; x.changedAt = U.nowStamp().slice(0, 10) + 'T'; x.history = (x.history || []).concat([{ rev, date: today }]); }, { affects: false });
        const n = S.P().activities.filter((a) => (a.drawings || []).includes(d.id)).length;
        UI.toast('Revisione ' + rev + ' registrata: ' + U.cnt(n, 'attività collegata', 'attività collegate') + ' da rivedere.', 'warn');
      });
    }
  });
  Object.assign(M.C, {
    /* nome della curva modificato sul posto nella tabella */
    curveName(el) { const x = (S.db.curves || []).find((c) => c.id === el.getAttribute('data-id')); const v = String(el.value || '').trim(); if (!x || !v || v === x.name || !guard(true)) return; x.name = v; svq(); },
    /* modifica sul posto di una voce: il codice doppio resta in rosso con il motivo */
    priceF(el) {
      const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'); const p = S.P(); const it = (p.priceList || [])[i]; if (!it) return;
      let v = el.value;
      const fail = (msg) => { M.Views.struttura._priceErr = { i, k, msg }; el.classList.add('bad'); el.title = msg; el.setAttribute('aria-invalid', 'true'); UI.toast(msg, 'warn'); };
      if (k === 'code') { v = String(v).trim(); if (!v) return fail('Il codice non può essere vuoto.'); if (p.priceList.some((x, j) => j !== i && String(x.code).trim().toLowerCase() === v.toLowerCase())) return fail('Codice ' + v + ' già usato da un\'altra voce.'); }
      if (k === 'price') { const n = U.parseNum(v); if (Number.isNaN(n) || n < 0) return fail('Prezzo non valido: un numero da 0 in su.'); v = Math.round(n * 100) / 100; }
      M.Views.struttura._priceErr = null;
      S.mutate((w) => { const x = (w.priceList || []).find((y) => y.id === it.id); if (x) x[k] = v; }, { cap: 'cost', affects: false, label: 'Voce ' + it.code + ': ' + ({ code: 'codice', desc: 'descrizione', um: 'unità di misura', price: 'prezzo' })[k] });
    },
    obsName(el) { if (!guard(true)) return; const o = S.db.obs.find((x) => x.id === el.getAttribute('data-id')); if (o) o.name = el.value; svq(); },
    wbsName(el) { const id = el.getAttribute('data-id'); S.mutate((w) => { const n = w.wbs.find((x) => x.id === id); if (n) n.name = el.value; }, { affects: false }); },
    wbsCode(el) { const id = el.getAttribute('data-id'); S.mutate((w) => { const n = w.wbs.find((x) => x.id === id); if (n) n.code = el.value.trim(); }, { affects: false }); },
    projF(el) { const k = el.getAttribute('data-k'), n = k === 'contractValue' ? UI.numOf(el) : 0; if (n === null) return; const affects = ['plannedStart', 'mustFinish', 'calId'].includes(k); const money = k === 'contractValue' || k === 'payDays'; S.mutate((w) => { w[k] = k === 'contractValue' ? n : k === 'payDays' ? Math.max(0, Math.round(Number(el.value) || 0)) : el.value; }, { affects, cap: money ? 'cost' : 'schedule' }); },
    projDef(el) { const k = el.getAttribute('data-k'); S.mutate((w) => { w.defaults = w.defaults || {}; w.defaults[k] = el.value; }, { affects: false }); },
    calF(el) { if (!guard(true)) return; const c = S.cal(S.ui.calSel); c[el.getAttribute('data-k')] = el.value; svq(); M.App.render(true); },
    calWeek(el) { if (!guard(true)) return; const c = S.cal(S.ui.calSel); c.week = (c.week || [0, 0, 0, 0, 0, 0, 0]).slice(); c.week[Number(el.getAttribute('data-i'))] = U.clamp(Number(el.value) || 0, 0, 24); c.hoursDay = c.week.find((h) => h > 0) || 8; touchCal(c.id); sv(); },
    calRec(el) { if (!guard(true)) return; const c = S.cal(S.ui.calSel); c.recurring = el.checked ? M.Cal.italianRecurring.slice() : []; touchCal(c.id); sv(); },
    resF(el) { if (!guard(true)) return; const r = S.db.resources[Number(el.getAttribute('data-i'))]; const k = el.getAttribute('data-k'), num = ['price', 'defUpd', 'maxUpd'].includes(k), v = num ? UI.numOf(el) : el.value; if (v === null) return; r[k] = v; svq(); M.App.render(true); },
    udfF(el) { if (!guard(true)) return; const u = S.db.udfTypes[Number(el.getAttribute('data-i'))]; u[el.getAttribute('data-k')] = el.value; svq(); },
    curveW(el) { if (!guard(true)) return; const c = S.db.curves.find((x) => x.id === el.getAttribute('data-id')); c.w[Number(el.getAttribute('data-i'))] = Math.max(0, Number(el.value) || 0); sv(); },
    cbsF(el) { if (!guard(true)) return; const c = S.db.costAccounts[Number(el.getAttribute('data-i'))]; c[el.getAttribute('data-k')] = el.value; svq(); },
    drawF(el) { const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'); S.mutate((w) => { w.drawings[i][k] = el.value; }, { affects: false }); }
  });
})(window.M = window.M || {});
