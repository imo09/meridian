/* meridian - pannello dettagli dell'attività, nel gestore dei pannelli (cinque schede) */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, CPM = M.CPM, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f));
  /* schede del pannello; in basso Stato, Legami e Costi e ricavi stanno affiancate */
  const TABS = [['stato', 'Stato'], ['generale', 'Generale'], ['legami', 'Legami'], ['costi', 'Costi e ricavi'], ['note', 'Note e tavole']];
  const COLS = ['stato', 'legami', 'costi'];
  const MODS = ['programma', 'avanzamento', 'costi', 'risorse', 'controllo'];

  const opt = (list, val) => list.map(([k, v]) => '<option value="' + esc(k) + '"' + (String(k) === String(val === undefined || val === null ? '' : val) ? ' selected' : '') + '>' + esc(v) + '</option>').join('');
  const ro = () => !S.can('schedule');
  const dis = (cap) => (S.can(cap || 'schedule') ? '' : ' disabled');

  function cur(p) { return p.activities.find((a) => a.id === S.ui.sel); }

  function tabGenerale(ctx, a) {
    const wbsOpts = (ctx.p.wbs || []).map((w) => [w.id, VH.wbsPath(ctx, w.id) + ' ' + w.name]);
    return '<div class="pane"><div class="grid3">' +
      '<label class="fld">ID attività<input class="inp mono" value="' + esc(a.code) + '" data-c="af" data-k="code"' + dis() + '></label>' +
      '<label class="fld span2">Nome<input class="inp" value="' + esc(a.name) + '" data-c="af" data-k="name"' + dis() + '></label>' +
      '<label class="fld">' + UI.term('wbs') + ' ' + UI.i('wbs') + '<select class="inp" data-c="af" data-k="wbsId"' + dis() + '>' + opt(wbsOpts, a.wbsId) + '</select></label>' +
      '<label class="fld">Tipo attività ' + UI.i('actType') + '<select class="inp" data-c="af" data-k="type"' + dis() + '>' + opt(Object.entries(CPM.TYPES), a.type) + '</select></label>' +
      '<label class="fld">Calendario ' + UI.i('calendar') + '<select class="inp" data-c="af" data-k="calId"' + dis() + '>' + opt([['', 'Del progetto (' + ((S.cal(ctx.p.calId) || {}).name || '') + ')']].concat(S.db.calendars.map((c) => [c.id, c.name])), a.calId || '') + '</select></label>' +
      '<label class="fld">Responsabile (OBS)<select class="inp" data-c="af" data-k="obs"' + dis() + '>' + opt([['', '-']].concat(S.db.obs.map((o) => [o.id, o.name])), a.obs || '') + '</select></label>' +
      '<label class="fld adv">' + L('durType') + ' ' + UI.i('durType') + '<select class="inp" data-c="af" data-k="durType"' + dis() + '>' + opt(VH.DUR_TYPES(), a.durType || 'FDU') + '</select></label>' +
      '<label class="fld adv">Tipo % completamento ' + UI.i('pctType') + '<select class="inp" data-c="af" data-k="pctType"' + dis() + '>' + opt(VH.PCT_TYPES(), a.pctType || 'phys') + '</select></label>' +
      '</div>' + (S.can('schedule') ? '<div class="acts"><button type="button" class="btn sm" data-a="actDup">' + UI.ic('copy', 16) + 'Duplica</button><button type="button" class="btn-d sm" data-a="actDel">' + UI.ic('trash', 16) + 'Elimina attività</button></div>' : '') + '</div>';
  }

  function tabStato(ctx, a) {
    const r = ctx.s.acts[a.id] || {};
    const mile = CPM.isMile(a);
    const actualDur = a.as ? M.Cal.between(S.cal(a.calId || ctx.p.calId) || ctx.pcal, U.dnOf(a.as), a.af ? U.dnOf(a.af) + 1 : U.dnOf(ctx.p.dataDate) + 1) : 0;
    const rem = a.af ? 0 : a.as ? (a.rd !== undefined ? a.rd : a.od) : a.od;
    const byCalc = (a.steps && a.steps.length && a.stepsDrive !== false && (a.pctType || 'phys') === 'phys') || a.pctType === 'qty' || a.pctType === 'dur' || a.pctType === 'units';
    const pct = M.Costs.actPct(a, r, S.db);
    const cstr = a.cstr || {};
    return '<div class="pane flexw">' +
      '<div class="pblk"><p class="ey">Durata (giorni)</p><dl class="kv"><dt>' + L('od') + '</dt><dd>' + (a.type === 'loe' ? U.int(r.odCalc || 0) + ' <span class="muted small">dai legami</span>' : mile ? '0' : '<input class="inp xs" type="number" min="0" value="' + (a.od || 0) + '" data-c="af" data-k="od"' + dis() + ' aria-label="' + L('od') + '">') + '</dd><dt>' + L('ad') + '</dt><dd>' + U.int(actualDur) + '</dd><dt>' + L('rd') + '</dt><dd>' + (a.as && !a.af && !mile && a.type !== 'loe' ? '<input class="inp xs" type="number" min="0" value="' + rem + '" data-c="af" data-k="rd"' + dis('progress') + ' aria-label="' + L('rd') + '">' : U.int(a.type === 'loe' ? r.dur || 0 : rem || 0)) + '</dd><dt>' + L('atc') + '</dt><dd' + (actualDur + (rem || 0) > (a.od || 0) && a.as && !mile ? ' class="neg"' : '') + '>' + U.int(actualDur + (rem || 0)) + '</dd></dl></div>' +
      '<div class="pblk"><p class="ey">Stato ' + UI.i('progressEntry') + '</p><dl class="kv"><dt><label><input type="checkbox" data-c="af" data-k="started"' + (a.as ? ' checked' : '') + dis('progress') + '> ' + L('started') + '</label></dt><dd>' + (a.as ? '<input class="inp sm" type="date" value="' + a.as + '" data-c="af" data-k="as"' + dis('progress') + ' aria-label="' + L('as') + '">' : '<span class="muted">-</span>') + '</dd><dt><label><input type="checkbox" data-c="af" data-k="finished"' + (a.af ? ' checked' : '') + dis('progress') + (a.as ? '' : ' disabled') + '> ' + L('finished') + '</label></dt><dd>' + (a.af ? '<input class="inp sm" type="date" value="' + a.af + '" data-c="af" data-k="af"' + dis('progress') + ' aria-label="' + L('af') + '">' : '<span class="muted">da compilare</span>') + '</dd><dt>' + VH.pctTypeLabel(a.pctType) + '</dt><dd>' + (byCalc ? '<b>' + U.pct(pct) + '</b> <span class="muted small">calcolata</span>' : '<input class="inp xs" type="number" min="0" max="100" step="0.01" value="' + (Number(a.pct) || 0) + '" data-c="af" data-k="pct"' + dis('progress') + ' aria-label="Percentuale">') + '</dd></dl></div>' +
      (a.as && !a.af && !mile ? '<div class="pblk"><p class="ey">' + L('susp') + '</p><dl class="kv"><dt>Sospesa dal</dt><dd><input class="inp sm" type="date" value="' + esc((a.susp && a.susp.from) || '') + '" data-c="af" data-k="suspFrom"' + dis('progress') + ' aria-label="Sospesa dal"></dd><dt>Riprende il</dt><dd><input class="inp sm" type="date" value="' + esc((a.susp && a.susp.to) || '') + '" data-c="af" data-k="suspTo"' + dis('progress') + ' aria-label="Riprende il"></dd></dl>' + (a.susp && !a.susp.to ? '<p class="warnbox">' + UI.ic('alert', 16) + ' Scrivi anche la data di ripresa: finché manca, il calcolo non cambia.</p>' : '') + '<div class="acts">' + (a.susp && S.can('progress') ? '<button type="button" class="btn sm" data-a="suspDel">Togli sospensione</button>' : '') + (S.can('schedule') ? '<button type="button" class="btn sm" data-a="actSplit">Dividi attività</button>' : '') + '</div></div>' : '') +
      '<div class="pblk"><p class="ey">' + L('cstr') + ' e float ' + UI.i('constraint') + '</p><dl class="kv"><dt>' + L('cstr') + ' primario</dt><dd><select class="inp sm" data-c="af" data-k="cstrT"' + dis() + '>' + opt([['', 'nessuno']].concat(Object.entries(CPM.CSTR)), cstr.t || '') + '</select></dd>' + (cstr.t && cstr.t !== 'ALAP' ? '<dt>Data ' + low('cstr') + '</dt><dd><input class="inp sm" type="date" value="' + (cstr.d || '') + '" data-c="af" data-k="cstrD"' + dis() + '></dd>' : '') + '<dt>' + L('tf', 'esteso') + '</dt><dd class="' + (r.tf < 0 ? 'neg' : '') + '">' + (r.tf === null || r.tf === undefined ? '-' : U.int(r.tf)) + '</dd><dt>' + L('ff', 'esteso') + '</dt><dd>' + (r.ff === null || r.ff === undefined ? '-' : U.int(r.ff)) + '</dd><dt>Sul ' + low('longest') + '</dt><dd>' + (r.dist === 0 ? 'sì' : r.dist === null || r.dist === undefined ? '-' : 'no (' + U.int(r.dist) + ' g)') + '</dd><dt>' + L('critPath') + '</dt><dd>' + (r.crit ? '<i class="pdot" style="background:' + VH.pathColor(r.path) + '"></i>P' + r.paths.join(', P') : r.sub ? low('subcrit') : 'no') + '</dd></dl></div>' +
      '<div class="pblk why"><p class="ey">Perché è qui ' + UI.i('driverType') + '</p><p>' + esc(r.why && M.Lex.retell(r.why) || 'Non ancora schedulata: lancia F9.') + '</p>' + (r.margin ? '<p class="small">Margine sul secondo vincolo: <b>' + r.margin.days + ' g</b> (' + esc(r.margin.by) + ').</p>' : '') + '<p class="small muted">Prima la spunta, poi la data. Le date reali devono stare entro la ' + low('dataDate') + ' (' + U.fd(ctx.p.dataDate) + '), le rimanenti dopo.' + (S.ui.trace.on ? ' In Traccia le modifiche vanno in anteprima.' : '') + '</p></div></div>';
  }

  function tabRisorse(ctx, a) {
    const res = S.db.resources.filter((r) => !r.group);
    const xp = !!S.pref('expert');
    const rows = (a.assign || []).map((x, i) => {
      const r = S.res(x.resId) || {}; const pr = Number(x.price !== undefined ? x.price : r.price) || 0;
      const atc = (x.act || 0) + (x.rem || 0);
      return '<tr><td><select class="inp sm" data-c="asg" data-i="' + i + '" data-k="resId"' + dis() + '>' + opt(res.map((y) => [y.id, y.name]), x.resId) + '</select></td><td>' + esc(r.type ? VH.resTypeLabel(r.type) : '') + '</td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + (x.upd || 0) + '" data-c="asg" data-i="' + i + '" data-k="upd"' + dis() + '> ' + esc(r.unit || 'h') + '/g</td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + (x.bud || 0) + '" data-c="asg" data-i="' + i + '" data-k="bud"' + dis() + '></td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + (x.act || 0) + '" data-c="asg" data-i="' + i + '" data-k="act"' + dis('progress') + '></td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + (x.rem || 0) + '" data-c="asg" data-i="' + i + '" data-k="rem"' + dis('progress') + '></td><td class="n ' + (atc > (x.bud || 0) + 0.01 ? 'neg' : '') + '">' + U.num(atc, 0) + '</td><td class="n">' + U.eur(pr) + '</td><td class="n">' + U.eur((x.bud || 0) * pr) + '</td>' + (xp ? '<td>' + curveSel('asg', i, x.curve || 'attivita', dis('cost')) + '</td>' : '') + '<td>' + (S.can('schedule') ? '<button type="button" class="ibx" data-a="asgDel" data-i="' + i + '" aria-label="Rimuovi assegnazione">' + UI.ic('trash', 16) + '</button>' : '') + '</td></tr>';
    });
    return '<div class="pane col">' + UI.table(['Risorsa', 'Tipo', { t: L('upd'), n: 1 }, { t: L('budgeted'), n: 1 }, { t: L('actual'), n: 1 }, { t: L('remaining'), n: 1 }, { t: L('atCompletion'), n: 1 }, { t: 'Prezzo', n: 1 }, { t: 'Costo budget', n: 1 }].concat(xp ? ['Curva'] : []).concat(['']), rows, { empty: 'Nessuna risorsa assegnata' }) + '<div class="acts">' + (S.can('schedule') ? '<button type="button" class="btn sm" data-a="asgAdd">' + UI.ic('plus', 16) + 'Assegna risorsa</button>' : '') + '<a class="btn sm" href="#/risorse">Apri in Risorse</a>' + UI.i('assignments') + '<span class="help">' + L('durType') + ': <b>' + VH.durTypeLabel(a.durType) + '</b>. Cambiando durata, unità o ritmo meridian ricalcola la grandezza non fissa.</span></div></div>';
  }

  function relTable(ctx, a, dir) {
    const list = ctx.p.rels.filter((r) => (dir === 'pred' ? r.succ === a.id : r.pred === a.id));
    const rows = list.map((r) => {
      const o = ctx.byId.get(dir === 'pred' ? r.pred : r.succ) || {};
      const rr = ctx.s.rels && ctx.s.rels[r.id];
      return '<tr><td><button type="button" class="lnk mono" data-a="selRow" data-id="' + esc(o.id) + '">' + esc(o.code) + '</button></td><td>' + esc(o.name) + '</td><td><select class="inp xs" data-c="rel" data-id="' + r.id + '" data-k="type"' + dis() + '>' + opt([['FS', 'FS'], ['SS', 'SS'], ['FF', 'FF'], ['SF', 'SF']], r.type) + '</select></td><td class="n"><input class="inp xs" type="number" value="' + (r.lag || 0) + '" data-c="rel" data-id="' + r.id + '" data-k="lag"' + dis() + ' aria-label="' + L('lag') + '"></td><td class="n">' + (rr && rr.rf !== null && rr.rf !== undefined ? U.int(rr.rf) : '') + '</td><td>' + (rr && rr.driving ? '<span class="chip bad">sì</span>' : 'no') + '</td><td>' + (S.can('schedule') ? '<button type="button" class="ibx" data-a="relDel" data-id="' + r.id + '" aria-label="Elimina legame">' + UI.ic('trash', 16) + '</button>' : '') + '</td></tr>';
    });
    return UI.table(['ID', 'Nome', 'Tipo', { t: L('lag'), n: 1 }, { t: 'Margine', n: 1 }, L('driving'), ''], rows, { empty: dir === 'pred' ? 'Nessun predecessore' : 'Nessun successore' }) + (S.can('schedule') ? '<div class="acts"><input class="inp sm" id="reladd-' + dir + '" placeholder="' + (dir === 'pred' ? 'Es. A1010 FS+2' : 'Es. A1040 SS+5') + '" aria-label="Nuovo ' + (dir === 'pred' ? 'predecessore' : 'successore') + '"><button type="button" class="btn sm" data-a="relAdd" data-dir="' + dir + '">' + UI.ic('plus', 16) + 'Aggiungi</button></div>' : '');
  }
  function tabLegami(ctx, a) { return '<div class="pane"><div class="pblk wide"><p class="ey">Predecessori ' + UI.i('relTypes') + '</p>' + relTable(ctx, a, 'pred') + '</div><div class="pblk wide"><p class="ey">Successori</p>' + relTable(ctx, a, 'succ') + '</div></div>'; }

  /* menu della curva: Come l'attività (non per l'attività), preset, libreria, Personalizzata; più il pulsante Modifica */
  function curveSel(w, i, ref, d) {
    const isObj = ref && typeof ref === 'object';
    const val = isObj ? (ref.kind === 'mano' || ref.points ? '__mano' : ref.id) : ref === 'uniform' || ref === 'linear' ? 'costante' : ref === 'start' ? 'inizio' : ref === 'end' ? 'fine' : ref;
    const opts = (w === 'act' ? [] : [['attivita', 'Come l\'attività']]).concat(M.Curves.PRESETS.map((p) => [p.id, p.name]))
      .concat(Object.keys(M.Curves.LEGACY).filter((k) => k === val).map((k) => [k, M.Curves.LEGACY[k].name]))
      .concat((S.db.curves || []).map((c) => [c.id, c.name + ' (libreria)']))
      .concat(isObj ? [['__mano', (ref.name || 'Personalizzata') + (ref.mode === 'residua' ? ' (sul residuo)' : '')]] : []);
    return '<span class="cvsel"><select class="inp sm" data-c="lcurve" data-w="' + w + '" data-i="' + i + '"' + (d || '') + ' aria-label="Curva">' + opt(opts, val) + '</select><button type="button" class="ibx" data-a="curveEdit" data-w="' + w + '" data-i="' + i + '"' + (d || '') + ' aria-label="Modifica la curva" title="Modifica la curva">' + UI.ic('edit', 15) + '</button></span>';
  }
  function tabCosti(ctx, a) {
    const c = M.Costs.actCost(a, S.db);
    const comps = [...new Set(S.db.projects.flatMap((p) => p.activities.flatMap((x) => (x.costs || []).map((l) => l.company))).filter(Boolean))].sort();
    const mats = [...new Set(S.db.projects.flatMap((p) => p.activities.flatMap((x) => (x.costs || []).map((l) => l.mat))).filter(Boolean))].sort();
    const dc = M.Costs.doubleCount({ activities: [a] }, S.db);
    const cd = dis('cost');
    const rows = (a.costs || []).map((l, i) => {
      const amt = M.Costs.lineAmount(l);
      const I = (k, v, t, w) => '<input class="inp ' + (w || 'sm') + '"' + (t ? ' type="' + t + '" step="0.01"' : '') + ' value="' + esc(v === undefined || v === null ? '' : v) + '" data-c="cl" data-i="' + i + '" data-k="' + k + '"' + (k === 'company' ? ' list="dl-comp"' : k === 'mat' ? ' list="dl-mat"' : '') + cd + ' aria-label="' + k + '">';
      return '<tr><td>' + I('company', l.company) + '</td><td>' + I('desc', l.desc, '', 'md') + '</td><td>' + I('mat', l.mat) + '</td><td>' + I('um', l.um, '', 'xs') + '</td><td class="n">' + I('qty', l.qty, 'number', 'xs') + '</td><td class="n">' + I('unit', l.unit, 'number', 'xs') + '</td><td class="n"><b>' + U.num(amt) + '</b></td><td class="n">' + I('qtyDone', l.qtyDone, 'number', 'xs') + '</td><td class="n">' + I('actual', l.actual, 'number', 'xs') + '</td><td>' + curveSel('cl', i, l.curve !== undefined && l.curve !== null && l.curve !== '' ? l.curve : l.dist === 'linear' ? 'costante' : l.dist || 'attivita', cd) + '</td><td><select class="inp sm" data-c="cl" data-i="' + i + '" data-k="kind"' + cd + '>' + opt(['Materiale', 'Subappalto', 'Nolo', 'Servizio', 'Spesa'].map((x) => [x, x]), l.kind || 'Materiale') + '</select></td><td><select class="inp sm" data-c="cl" data-i="' + i + '" data-k="cbs"' + cd + '>' + opt([['', '-']].concat((S.db.costAccounts || []).map((x) => [x.id, x.code])), l.cbs || '') + '</select></td><td><label class="ck"><input type="checkbox" data-c="cl" data-i="' + i + '" data-k="withLabor"' + (l.withLabor ? ' checked' : '') + cd + '> sì</label></td><td>' + (S.can('cost') ? '<button type="button" class="ibx" data-a="clDel" data-i="' + i + '" aria-label="Elimina riga">' + UI.ic('trash', 16) + '</button>' : '') + '</td></tr>';
    });
    return '<div class="pane col"><datalist id="dl-comp">' + comps.map((x) => '<option value="' + esc(x) + '">').join('') + '</datalist><datalist id="dl-mat">' + mats.map((x) => '<option value="' + esc(x) + '">').join('') + '</datalist>' +
      '<div class="kpis sm"><div class="kpi"><p class="ey">Budget attività</p><div class="v">' + U.eur(c.bud) + '</div><p>risorse ' + U.eur(c.budRes) + ', righe ' + U.eur(c.budLines) + '</p></div><div class="kpi"><p class="ey">Consuntivo</p><div class="v">' + U.eur(c.act) + '</div></div><div class="kpi"><p class="ey">Rimanente</p><div class="v">' + U.eur(c.rem) + '</div></div><div class="kpi"><p class="ey">A finire</p><div class="v ' + (c.atc > c.bud ? 'neg' : '') + '">' + U.eur(c.atc) + '</div></div></div>' +
      UI.table(['Impresa', 'Descrizione lavoro', 'Materiale', 'UM', { t: 'Quantità', n: 1 }, { t: 'Costo unit.', n: 1 }, { t: 'Importo', n: 1 }, { t: 'Q.tà eseguita', n: 1 }, { t: 'Consuntivo €', n: 1 }, 'Curva', 'Natura', 'Conto', 'Con manodopera', ''], rows, { empty: 'Nessuna riga di costo', cls: 'compact' }) +
      (dc.length ? '<p class="warnbox">' + UI.ic('alert', 16) + ' Possibile doppio conteggio: ' + dc.map((x) => esc(x.res.name)).join(', ') + ' con prezzo su un\'attività che ha un subappalto comprensivo di manodopera. ' + UI.i('doubleCount', true) + '</p>' : '') +
      '<div class="acts">' + (S.can('cost') ? '<button type="button" class="btn sm" data-a="clAdd">' + UI.ic('plus', 16) + 'Riga di costo</button><button type="button" class="btn sm" data-a="pasteCosts">' + UI.ic('paste', 16) + 'Incolla righe da Excel</button>' : '') + UI.i('costLines') + '<span class="help">Con tipo % "Quantità" le quantità eseguite danno il valore di ' + low('physPct') + ' dell\'attività.</span></div></div>';
  }

  /* righe di ricavo: voce dell'elenco prezzi, quantità contrattuale ed eseguita; la produzione segue la quantità eseguita o la % fisica */
  function tabRicavi(ctx, a) {
    const p = ctx.p, cd = dis('cost'), pd = dis('progress'), sres = ctx.s.acts[a.id];
    const items = p.priceList || [];
    let tAmt = 0, tProd = 0;
    const rows = (a.rev || []).map((l, i) => {
      const r = VH.revLine(l, p, a, sres); tAmt += r.amount; tProd += r.prod;
      const it = r.item;
      return '<tr><td><input class="inp sm mono" list="dl-voci" value="' + esc(it ? it.code : '') + '" placeholder="codice o descrizione" data-c="rv" data-i="' + i + '" data-k="item"' + cd + ' aria-label="Voce"></td><td>' + esc(it ? it.desc : '') + (it ? '' : ' <span class="chip warn">voce mancante</span>') + '</td><td>' + esc(it ? it.um : '') + '</td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + esc(l.qty === undefined || l.qty === null ? '' : l.qty) + '" data-c="rv" data-i="' + i + '" data-k="qty"' + cd + ' aria-label="Quantità contrattuale"></td><td class="n">' + U.num(r.price) + '</td><td class="n"><b>' + U.num(r.amount) + '</b></td><td class="n"><input class="inp xs" type="number" step="0.01" value="' + esc(r.fromPct ? '' : l.qtyDone) + '" placeholder="-" data-c="rv" data-i="' + i + '" data-k="qtyDone"' + pd + ' aria-label="Quantità eseguita"></td><td class="n">' + U.num(r.prod) + (r.fromPct ? ' <span class="muted small">da % fisica</span>' : '') + '</td><td>' + curveSel('rv', i, l.curve !== undefined && l.curve !== null && l.curve !== '' ? l.curve : 'attivita', cd) + '</td><td>' + (S.can('cost') ? '<button type="button" class="ibx" data-a="rvDel" data-i="' + i + '" aria-label="Elimina riga di ricavo">' + UI.ic('trash', 16) + '</button>' : '') + '</td></tr>';
    });
    if (rows.length > 1) rows.push('<tr class="tot"><td colspan="5"><b>Totale</b></td><td class="n"><b>' + U.num(tAmt) + '</b></td><td></td><td class="n"><b>' + U.num(tProd) + '</b></td><td colspan="2"></td></tr>');
    return '<div class="pane col"><datalist id="dl-voci">' + items.map((x) => '<option value="' + esc(x.code) + '">' + esc(x.desc + (x.um ? ' (' + x.um + ')' : '')) + '</option>').join('') + '</datalist>' +
      UI.table(['Voce', 'Descrizione', 'UM', { t: 'Quantità contrattuale', n: 1 }, { t: 'Prezzo', n: 1 }, { t: 'Importo', n: 1 }, { t: 'Q.tà eseguita', n: 1 }, { t: 'Prodotto', n: 1 }, 'Curva', ''], rows, { empty: items.length ? 'Nessuna riga di ricavo' : 'Nessuna riga di ricavo: prima compila l\'elenco prezzi in Struttura', cls: 'compact' }) +
      '<div class="acts">' + (S.can('cost') ? '<button type="button" class="btn sm" data-a="rvAdd"' + (items.length ? '' : ' disabled') + '>' + UI.ic('plus', 16) + 'Riga di ricavo</button><button type="button" class="btn sm" data-a="pasteRev">' + UI.ic('paste', 16) + 'Incolla righe da Excel</button>' : '') + '<span class="help">Con la quantità eseguita il prodotto è quantità per prezzo; senza, segue ' + low('physPct') + ' dell\'attività.</span></div></div>';
  }

  function tabCodici(ctx, a) {
    return '<div class="pane"><div class="pblk"><p class="ey">Codici attività ' + UI.i('codes') + '</p><dl class="kv">' + (S.db.codeTypes || []).map((t) => '<dt>' + esc(t.id + ' - ' + t.name) + '</dt><dd><select class="inp sm" data-c="acode" data-t="' + t.id + '"' + dis() + '>' + opt([['', '-']].concat(t.values.map((v) => [v.code, v.code + ' ' + v.desc])), (a.codes || {})[t.id] || '') + '</select></dd>').join('') + '</dl></div><div class="pblk"><p class="ey">Campi personalizzati (UDF) ' + UI.i('udf') + '</p><dl class="kv">' + (S.db.udfTypes || []).map((t) => { const v = (a.udf || {})[t.id]; return '<dt>' + esc(t.name) + '</dt><dd>' + (t.type === 'indicator' ? '<select class="inp sm" data-c="audf" data-t="' + t.id + '"' + dis() + '>' + opt([['', '-'], ['Verde', 'Verde'], ['Giallo', 'Giallo'], ['Rosso', 'Rosso']], v || '') + '</select>' + (v ? ' <span class="chip ' + ({ Verde: 'ok', Giallo: 'warn', Rosso: 'bad' })[v] + '">' + esc(v) + '</span>' : '') : '<input class="inp sm" ' + (t.type === 'number' || t.type === 'cost' ? 'type="number" step="0.01"' : t.type === 'date' ? 'type="date"' : '') + ' value="' + esc(v === undefined || v === null ? '' : v) + '" data-c="audf" data-t="' + t.id + '"' + dis() + '>' + (t.unit ? ' ' + esc(t.unit) : '')) + '</dd>'; }).join('') + '</dl></div></div>';
  }

  function tabPassi(ctx, a) {
    const st = a.steps || [];
    const W = U.sum(st, (s) => s.w);
    const rows = st.map((s, i) => '<tr><td><input class="inp md" value="' + esc(s.name) + '" data-c="step" data-i="' + i + '" data-k="name"' + dis() + '></td><td class="n"><input class="inp xs" type="number" value="' + s.w + '" data-c="step" data-i="' + i + '" data-k="w"' + dis() + '></td><td class="n"><input class="inp xs" type="number" min="0" max="100" value="' + (s.pct || 0) + '" data-c="step" data-i="' + i + '" data-k="pct"' + dis('progress') + '></td><td>' + (S.can('schedule') ? '<button type="button" class="ibx" data-a="stepDel" data-i="' + i + '" aria-label="Elimina step">' + UI.ic('trash', 16) + '</button>' : '') + '</td></tr>');
    if (st.length) rows.push('<tr class="tot"><td><b>' + L('physPct') + ' (media pesata)</b></td><td class="n"><b>' + U.int(W) + '</b></td><td class="n"><b>' + U.pct(W ? U.sum(st, (s) => s.w * (s.pct || 0)) / W : 0) + '</b></td><td></td></tr>');
    return '<div class="pane col">' + UI.table(['Step', { t: 'Peso', n: 1 }, { t: '% completato', n: 1 }, ''], rows, { empty: 'Nessuno step' }) + '<div class="acts">' + (S.can('schedule') ? '<button type="button" class="btn sm" data-a="stepAdd">' + UI.ic('plus', 16) + 'Step</button><label class="sw"><input type="checkbox" data-c="af" data-k="stepsDrive"' + (a.stepsDrive !== false ? ' checked' : '') + '> Calcola ' + low('physPct') + ' dagli step</label>' : '') + UI.i('steps') + '</div></div>';
  }

  function tabTavole(ctx, a) {
    const lastF9 = ctx.s.ranAt ? ctx.s.ranAt.slice(0, 10) : '';
    const reg = ctx.p.drawings || [];
    return '<div class="pane col"><p class="help">Tavole di progetto a cui si riferisce l\'attività. Il registro completo è in Struttura, scheda Registro tavole. ' + UI.i('drawings') + '</p>' + UI.table(['', 'Codice', 'Titolo', 'Rev.', 'Data', 'Stato', 'Link'], reg.map((d) => { const on = (a.drawings || []).includes(d.id); const chg = (d.changedAt || d.date) > lastF9; return '<tr><td><input type="checkbox" data-c="adraw" value="' + d.id + '"' + (on ? ' checked' : '') + dis() + ' aria-label="Collega ' + esc(d.code) + '"></td><td class="mono">' + esc(d.code) + '</td><td>' + esc(d.title) + '</td><td class="mono">' + esc(d.rev) + '</td><td>' + U.fd(d.date) + '</td><td>' + (chg ? '<span class="chip warn">Nuova revisione dopo l\'ultimo F9</span>' : '') + '</td><td>' + (d.link ? '<a href="' + esc(d.link) + '" target="_blank" rel="noopener">apri</a>' : '<span class="muted">-</span>') + '</td></tr>'; }), { empty: 'Registro tavole vuoto' }) + '</div>';
  }

  function tabNote(ctx, a) {
    const list = (a.notes || []).slice().reverse();
    return '<div class="pane col"><div class="notes">' + (list.length ? list.map((n) => '<div class="note"><b>' + esc(n.by || '') + '</b> <span class="muted small">' + U.fts(n.at) + (n.period ? ' - periodo ' + esc(((S.db.periods || []).find((p) => p.id === n.period) || {}).name || '') : '') + '</span><p>' + esc(n.text) + '</p></div>').join('') : '<p class="muted">Nessuna nota.</p>') + '</div>' + (S.can('progress') || S.can('schedule') ? '<label class="fld">Nuova nota ' + UI.i('notesAct') + '<textarea class="inp" rows="2" id="note-new" placeholder="Es. getto rinviato per maltempo"></textarea></label><div class="acts"><button type="button" class="btn sm" data-a="noteAdd">Aggiungi nota</button></div>' : '') + '</div>';
  }

  /* contenuto di ogni scheda */
  const PANES = {
    stato: (ctx, a) => tabStato(ctx, a) + '<div class="dsec"><p class="ey">Step</p>' + tabPassi(ctx, a) + '</div>',
    generale: (ctx, a) => tabGenerale(ctx, a) + '<details class="dsec"' + (S.ui.detCodesOpen ? ' open' : '') + ' data-k="detCodesOpen"><summary>Codici e campi personalizzati</summary>' + tabCodici(ctx, a) + '</details>',
    legami: (ctx, a) => tabLegami(ctx, a),
    costi: (ctx, a) => '<div class="dsec acurve"><span class="lbl">Curva dell\'attività</span>' + curveSel('act', -1, a.curve || 'costante', dis('cost')) + '<span class="help">' + (a.as && !a.af ? 'In corso: la curva distribuisce il residuo dopo la ' + low('dataDate') + '.' : 'Distribuisce il budget tra inizio e fine previsti.') + ' Vale per le righe impostate su "Come l\'attività".</span></div><div class="dsec"><p class="ey">Risorse assegnate</p>' + tabRisorse(ctx, a) + '</div><div class="dsec"><p class="ey">Righe di costo</p>' + tabCosti(ctx, a) + '</div><div class="dsec"><p class="ey">' + L('revenue') + '</p>' + tabRicavi(ctx, a) + '</div>',
    note: (ctx, a) => tabNote(ctx, a) + '<div class="dsec"><p class="ey">Tavole</p>' + tabTavole(ctx, a) + '</div>'
  };
  const tabOf = () => { const t = S.pref('panels.detail.tab'); return TABS.some(([k]) => k === t) ? t : 'stato'; };

  M.Views.detail = {
    TABS,
    /* intestazione sempre visibile: codice e nome, stato, criticità, da ricalcolare, perché è qui */
    head(ctx, a) {
      const r = ctx.s.acts[a.id];
      return '<div class="dhead"><h3><span class="mono acc">' + esc(a.code) + '</span> ' + esc(a.name) + '</h3><div class="chips">' + VH.statusChip(a, r) + (r && r.crit ? ' <span class="chip bad">Percorso ' + (r.path || 1) + '</span>' : '') + (S.confirmed().dirty ? ' <span class="chip warn">Da ricalcolare</span>' : '') + '</div>' +
        (r && r.why ? '<p class="dwhy">' + esc(M.Lex.retell(r.why)) + '</p>' : '') + '</div>';
    },
    render(ctx) {
      ctx = ctx || VH.ctx();
      const a = cur(ctx.p);
      if (!a) return '<p class="muted">Seleziona un\'attività per vederne i dettagli.</p>';
      const tab = tabOf();
      const bottom = M.Panels.state('detail').dock === 'bottom';
      const tabBtn = (k, l, on) => '<button type="button" class="tab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + on + '" data-a="detTab" data-t="' + k + '">' + l + cnt(a, k) + '</button>';
      if (bottom) {
        const side = COLS.includes(tab) ? 'cols' : tab;
        const tabs = '<div class="tabs dtabs" role="tablist" aria-label="Dettagli attività">' + tabBtn('stato', 'Stato, legami, costi', side === 'cols') + tabBtn('generale', 'Generale', side === 'generale') + tabBtn('note', 'Note e tavole', side === 'note') + '</div>';
        const body = side === 'cols' ? '<div class="dcols">' + COLS.map((k) => '<div class="dcol"><p class="ct">' + TABS.find((x) => x[0] === k)[1] + '</p>' + PANES[k](ctx, a) + '</div>').join('') + '</div>' : PANES[side](ctx, a);
        return '<div class="detail dpanel bottom"><div class="dtop">' + M.Views.detail.head(ctx, a) + tabs + '</div>' + body + '</div>';
      }
      if (M.Panels.inSheet('detail')) {
        const r = ctx.s.acts[a.id], critica = r && r.crit;
        const seg = TABS.map(([k, l]) => '<button type="button" class="' + (k === tab ? 'on' : '') + '" role="tab" aria-selected="' + (k === tab) + '" data-a="detTab" data-t="' + k + '">' + l + cnt(a, k) + '</button>').join('');
        return '<div class="detail dpanel sheet"><div class="dtop"><h3><span><span class="mono acc">' + esc(a.code) + '</span> ' + esc(a.name) + '</span> ' + (critica ? UI.chip('Critica' + (r.tf < 0 ? ', ' + r.tf + ' g' : ''), 'bad') : VH.statusChip(a, r)) + (S.confirmed().dirty ? ' <span class="chip warn">Da ricalcolare</span>' : '') + '</h3><div class="seg" role="tablist" aria-label="Dettagli attività">' + seg + '</div>' + M.Panels.closeBtn('detail') + '</div>' + PANES[tab](ctx, a) + '</div>';
      }
      return '<div class="detail dpanel">' + M.Views.detail.head(ctx, a) + '<div class="tabs dtabs" role="tablist" aria-label="Dettagli attività">' + TABS.map(([k, l]) => tabBtn(k, l, k === tab)).join('') + '</div>' + PANES[tab](ctx, a) + '</div>';
    }
  };
  function cnt(a, k) {
    const n = k === 'costi' ? (a.assign || []).length + (a.costs || []).length + (a.rev || []).length : k === 'note' ? (a.notes || []).length + (a.drawings || []).length : 0;
    return n ? ' <em class="cnt">' + n + '</em>' : '';
  }

  /* il pannello: disponibile nei moduli con le attività quando ce n'è una selezionata */
  M.Panels.register({
    id: 'detail', title: 'Dettagli', icon: 'info', sheetHead: true,
    def: { dock: 'right', pinned: true, size: 380, open: false },
    when: (r) => MODS.includes(r.mod) && !!S.ui.sel && !!cur(S.P()),
    render: () => M.Views.detail.render(VH.ctx()),
    /* nel pannello stretto ogni riga di tabella diventa una scheda: ogni valore porta il nome della sua colonna (css/app.css) */
    after: (el) => { el.querySelectorAll('.dpanel table.tb').forEach((t) => { const h = [...t.querySelectorAll('thead th')].map((x) => x.textContent.trim()); t.querySelectorAll('tbody tr').forEach((r) => { if (r.children.length === h.length) [...r.children].forEach((c, i) => { if (h[i]) c.setAttribute('data-l', h[i]); }); }); });
      el.querySelectorAll('details[data-k]').forEach((d) => d.addEventListener('toggle', () => { S.ui[d.getAttribute('data-k')] = d.open; S.saveUi(); })); }
  });
  /* aggiorna il pannello dopo un cambio di selezione: solo il contenuto se è già nella pagina */
  M.Views.detail.recalcAssign = recalcAssign;

  /* ---------- Dividi attività: chiude l'attività alla data date e crea la ripresa ---------- */
  function splitPlan(p, a) {
    const DD = U.dnOf(p.dataDate);
    const cal = S.cal(a.calId || p.calId) || CPM.DEFAULT_CAL;
    const rem = a.rd !== undefined && a.rd !== null ? Number(a.rd) : Number(a.od) || 0;
    const gap = a.susp && a.susp.to ? Math.max(0, M.Cal.between(cal, DD + 1, U.dnOf(a.susp.to))) : 0;
    const f = U.clamp(Number(M.Costs.actPct(a, (p.sched && p.sched.acts || {})[a.id], S.db)) || 0, 0, 100) / 100;
    const lines = (a.costs || []).map((l) => { const q = Number(l.qty) || 0; const done = l.qtyDone !== undefined && l.qtyDone !== null && l.qtyDone !== '' ? Math.min(q, Number(l.qtyDone) || 0) : U.round2(q * f); return { done, rest: U.round2(q - done) }; });
    const actDur = M.Cal.between(cal, U.dnOf(a.as), DD + 1);
    return { DD, rem, gap, lines, actDur, code: a.code + '-2', succ: p.rels.filter((r) => r.pred === a.id).length };
  }
  function splitDo(w, id, moveSucc) {
    const a = w.activities.find((x) => x.id === id); if (!a || !a.as || a.af) return;
    const pl = splitPlan(w, a);
    const n = U.clone(a);
    Object.assign(n, { id: U.uid('a'), code: pl.code, name: a.name + ' (ripresa)', od: pl.rem, pct: 0, splitFrom: a.id, steps: [], notes: [] });
    delete n.as; delete n.af; delete n.rd; delete n.susp; delete n.cstr;
    n.assign = (a.assign || []).map((x) => Object.assign({}, x, { bud: U.round2((Number(x.bud) || 0) - (Number(x.act) || 0)), act: 0, rem: Number(x.rem) || 0 }));
    n.costs = (a.costs || []).map((l, i) => Object.assign({}, l, { id: U.uid('c'), qty: pl.lines[i].rest, qtyDone: 0, actual: 0 }));
    (a.assign || []).forEach((x) => { x.bud = Number(x.act) || 0; x.rem = 0; });
    (a.costs || []).forEach((l, i) => { l.qty = pl.lines[i].done; l.qtyDone = pl.lines[i].done; });
    a.af = U.isoOf(pl.DD); a.rd = 0; a.pct = 100; a.od = pl.actDur; delete a.susp;
    w.activities.splice(w.activities.indexOf(a) + 1, 0, n);
    if (moveSucc) w.rels.forEach((r) => { if (r.pred === a.id) r.pred = n.id; });
    w.rels.push({ id: U.uid('r'), pred: a.id, succ: n.id, type: 'FS', lag: pl.gap });
  }
  M.Views.detail.split = function (id) {
    const p = S.P(); const a = p.activities.find((x) => x.id === id);
    if (!a || !a.as || a.af) { UI.toast('Si dividono solo le attività iniziate e non concluse.', 'warn'); return; }
    const pl = splitPlan(p, a);
    const ct = M.Costs.actCost(a, S.db);
    UI.modal({ title: 'Dividi ' + a.code, body: '<input type="hidden" id="sp-id" value="' + esc(a.id) + '"><ul class="plain">' +
      '<li><b>' + esc(a.code) + '</b> si chiude alla ' + esc(low('dataDate')) + ' ' + U.fd(pl.DD) + ' con il consuntivo di oggi (' + U.eur(ct.act) + ', ' + pl.actDur + ' g lavorati).</li>' +
      '<li>Nasce <b>' + esc(pl.code) + '</b> "' + esc(a.name) + ' (ripresa)" nella stessa ' + esc(low('wbs')) + ', con ' + esc(low('rd')) + ' ' + pl.rem + ' g e i costi rimanenti (' + U.eur(ct.rem) + '), legata FS a ' + esc(a.code) + (pl.gap ? ' con ' + esc(low('lag')) + ' ' + pl.gap + ' g (giorni di sospensione)' : '') + '.</li></ul>' +
      '<label class="sw"><input type="checkbox" id="sp-succ" checked> Sposta i successori (' + pl.succ + ') sulla nuova attività</label>' +
      '<p class="warnbox">' + UI.ic('alert', 16) + ' La nuova attività non ha ' + esc(low('baseline')) + ': gli scostamenti si leggono sulla ' + esc(L('wbs')) + '.</p>',
    foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="actSplitOk">Dividi</button>' });
  };
  M.Views.detail.refresh = function () { if (document.querySelector('[data-pbody="detail"]')) M.Panels.refresh('detail'); else M.Panels.refresh(); };

  M.Keys.register({ id: 'toggleDetail', group: 'Navigazione', label: 'Pannello dettagli', keys: ['Ctrl+j'], when: () => !M.App.isPhone(), run: () => M.Panels.toggle('detail') });
  M.Keys.register({ id: 'info', group: 'Programma', label: 'Informazioni attività (pannello dettagli)', keys: ['Maiusc+F2'], when: () => !M.App.isPhone() && !!S.ui.sel, run: () => { S.setPref('panels.detail.tab', 'stato', { render: false }); M.Panels.open('detail'); } });

  /* applica una modifica all'attività selezionata */
  /* messaggio con Annulla dopo un'eliminazione annullabile */
  function undoToast(msg) { UI.toast(msg, 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } }); }
  function edit(fn, o) {
    o = o || {};
    const opts = Object.assign({ preview: !!S.ui.trace.on && o.affects !== false }, o);
    return S.mutate((w) => { const a = w.activities.find((x) => x.id === S.ui.sel); if (a) fn(a, w); }, opts);
  }
  function recalcAssign(a, what, x) {
    const dt = a.durType || 'FDU';
    const dur = a.as && !a.af ? (a.rd !== undefined ? a.rd : a.od) : a.od;
    if (what === 'od') { (a.assign || []).forEach((y) => { if (a.as) return; if (dt === 'FDU' || dt === 'FR') { y.bud = U.round2((y.upd || 0) * (a.od || 0)); y.rem = U.round2(y.bud - (y.act || 0)); } else if (a.od) { y.upd = U.round2((y.bud || 0) / a.od); } }); }
    if (what === 'upd' && x) { if (dt === 'FDU' || dt === 'FDQ') { if (!a.as) { x.bud = U.round2((x.upd || 0) * (a.od || 0)); x.rem = U.round2(x.bud - (x.act || 0)); } else x.rem = U.round2((x.upd || 0) * (dur || 0)); } else if (x.upd) { const d = Math.ceil((a.as ? x.rem : x.bud) / x.upd); if (a.as) a.rd = d; else a.od = d; } }
    if (what === 'bud' && x) { if (dt === 'FDU' || dt === 'FDQ') { if (a.od) x.upd = U.round2(x.bud / a.od); x.rem = U.round2(x.bud - (x.act || 0)); } else if (x.upd) { a.od = Math.ceil(x.bud / x.upd); x.rem = U.round2(x.bud - (x.act || 0)); } }
  }

  /* ---------- regole di modifica dei campi, comuni al pannello e alle celle della tabella ---------- */
  const isoIn = (v) => { const d = U.parseDate(v); return d === null ? '' : U.isoOf(d); };
  /* motivo per cui il valore non si accetta, o null */
  function fieldError(p, a, k, v) {
    const DD = U.dnOf(p.dataDate);
    if (k === 'code') { const c = String(v === undefined || v === null ? '' : v).trim(); if (!c) return 'L\'ID non può essere vuoto.'; if (p.activities.some((x) => x.code === c && x.id !== a.id)) return 'ID ' + c + ' già usato.'; }
    if (k === 'od' || k === 'rd') { const n = U.parseNum(v); if (v === '' || Number.isNaN(n) || n < 0) return 'Durata non valida: un numero di giorni da 0 in su.'; }
    if (k === 'rd' && (!a.as || a.af)) return L('rd') + ': solo per le attività in corso.';
    if (k === 'pct') { const n = U.parseNum(v); if (v === '' || Number.isNaN(n) || n < 0 || n > 100) return 'Percentuale tra 0 e 100.'; }
    if (['as', 'af', 'cstrD', 'suspFrom', 'suspTo'].includes(k) && v && U.parseDate(v) === null) return 'Data non valida (es. 03/03/27).';
    if (k === 'af' && v && !a.as) return 'Serve prima ' + low('as') + '.';
    if (k === 'af' && v && a.as && U.parseDate(v) < U.dnOf(a.as)) return 'La fine reale non può precedere l\'inizio reale.';
    if (k === 'as' && v && a.af && U.parseDate(v) > U.dnOf(a.af)) return 'L\'inizio reale non può seguire la fine reale.';
    if (k === 'suspTo' && v && U.parseDate(v) <= DD) return 'La ripresa deve essere dopo la ' + low('dataDate') + ' ' + U.fd(DD) + '.';
    if (k === 'cstrT' && v && !CPM.CSTR[v]) return 'Vincolo non riconosciuto.';
    return null;
  }
  /* avvisi che non bloccano */
  function fieldWarn(p, k, v) {
    const DD = U.dnOf(p.dataDate);
    if (k === 'as' && v && U.parseDate(v) > DD) UI.toast('Attenzione: ' + low('as') + ' dopo la ' + low('dataDate') + ' ' + U.fd(DD) + '.', 'warn');
    if (k === 'af' && v && U.parseDate(v) > DD) UI.toast('Attenzione: ' + low('af') + ' dopo la ' + low('dataDate') + ' ' + U.fd(DD) + '.', 'warn');
  }
  const fieldCap = (k) => (['started', 'finished', 'as', 'af', 'rd', 'pct', 'suspFrom', 'suspTo'].includes(k) && !S.can('schedule') ? 'progress' : 'schedule');
  const fieldAffects = (k) => !['name', 'obs', 'pctType', 'stepsDrive'].includes(k);
  /* applica il valore all'attività a della copia w (già controllato con fieldError) */
  function applyRaw(w, a, k, v) {
    const DD = U.dnOf(w.dataDate);
    if (k === 'od') { a.od = Math.max(0, U.parseNum(v) || 0); recalcAssign(a, 'od'); }
    else if (k === 'rd') a.rd = Math.max(0, U.parseNum(v) || 0);
    else if (k === 'pct') a.pct = U.clamp(U.parseNum(v) || 0, 0, 100);
    else if (k === 'code') a.code = String(v).trim();
    else if (k === 'started') { if (v) { a.as = a.as || U.isoOf(Math.min(DD, (w.sched && w.sched.acts[a.id] ? w.sched.acts[a.id].es : DD))); if (a.rd === undefined) a.rd = a.od; } else { delete a.as; delete a.af; delete a.rd; } }
    else if (k === 'finished') { if (v) { a.af = a.af || U.isoOf(DD); a.rd = 0; a.pct = 100; } else { delete a.af; if (!a.rd) a.rd = 1; } }
    else if (k === 'as' || k === 'af') { if (v) { a[k] = isoIn(v); if (k === 'as' && a.rd === undefined) a.rd = a.od; } else if (k === 'af') delete a.af; else { delete a.as; delete a.af; delete a.rd; } }
    else if (k === 'cstrT') { if (!v) delete a.cstr; else a.cstr = { t: v, d: (a.cstr && a.cstr.d) || U.isoOf(DD + 1) }; }
    else if (k === 'cstrD') { a.cstr = a.cstr || { t: 'SNET' }; a.cstr.d = isoIn(v); }
    else if (k === 'calId') { if (v) a.calId = v; else delete a.calId; }
    else if (k === 'stepsDrive') a.stepsDrive = !!v;
    else if (k === 'suspFrom' || k === 'suspTo') { const s = Object.assign({ from: w.dataDate, to: '' }, a.susp || {}); s[k === 'suspFrom' ? 'from' : 'to'] = isoIn(v); if (k === 'suspTo' ? !s.to : !s.from && !s.to) delete a.susp; else { if (!s.from) s.from = w.dataDate; a.susp = s; } }
    else if (k === 'type') { a.type = v; if (CPM.isMile(a)) a.od = 0; }
    else a[k] = v;
  }
  /* controllo e applicazione insieme: null se applicato */
  function applyField(a, k, v, w) { const e = fieldError(w, a, k, v); if (e) return e; applyRaw(w, a, k, v); return null; }
  Object.assign(M.Views.detail, { applyField, fieldError, fieldWarn, fieldCap, fieldAffects });

  Object.assign(M.A, {
    detTab(el) { S.setPref('panels.detail.tab', el.getAttribute('data-t'), { render: false }); M.Panels.refresh('detail'); },
    actDel() {
      const a = cur(S.P()); if (!a) return;
      /* annullabile: niente conferma, il messaggio ha Annulla */
      const ok = S.mutate((w) => { w.activities = w.activities.filter((x) => x.id !== a.id); w.rels = w.rels.filter((r) => r.pred !== a.id && r.succ !== a.id); }, { label: 'Elimina ' + a.code, preview: !!S.ui.trace.on });
      if (!ok) return;
      S.ui.sel = null; S.saveUi(); M.App.render(true);
      undoToast('Eliminata ' + a.code);
    },
    actDup() {
      const a = cur(S.P()); if (!a) return;
      S.mutate((w) => { const n = U.clone(w.activities.find((x) => x.id === a.id)); const base = VH.newActivity(w); n.id = U.uid('a'); n.code = base.code; n.name = a.name + ' (copia)'; delete n.as; delete n.af; delete n.rd; n.pct = 0; (n.assign || []).forEach((x) => { x.id = U.uid('as'); x.act = 0; x.rem = x.bud; }); (n.costs || []).forEach((l) => { l.id = U.uid('c'); l.qtyDone = 0; l.actual = 0; }); n.notes = []; w.activities.push(n); S.ui.sel = n.id; });
      UI.toast('Attività duplicata senza avanzamento.', 'ok');
    },
    asgAdd() { edit((a) => { const r = S.db.resources.find((x) => !x.group); a.assign = a.assign || []; const bud = U.round2((r.defUpd || 8) * (a.od || 0)); a.assign.push({ id: U.uid('as'), resId: r.id, upd: r.defUpd || 8, bud, act: 0, rem: bud, curve: 'attivita' }); }, { affects: false }); },
    asgDel(el) { const i = Number(el.getAttribute('data-i')); const a0 = cur(S.P()); const r = a0 && a0.assign[i] && S.res(a0.assign[i].resId); if (edit((a) => { a.assign.splice(i, 1); }, { affects: false, label: 'Elimina assegnazione ' + (r ? r.name : '') + ' da ' + (a0 ? a0.code : '') })) undoToast('Eliminata l\'assegnazione' + (r ? ' di ' + r.name : '')); },
    clAdd() { edit((a) => { a.costs = a.costs || []; a.costs.push({ id: U.uid('c'), company: '', desc: 'Nuova riga', mat: '', um: 'a corpo', qty: 1, unit: 0, qtyDone: 0, actual: 0, curve: 'attivita', kind: 'Materiale', cbs: '' }); }, { affects: false, cap: 'cost' }); },
    clDel(el) { const i = Number(el.getAttribute('data-i')); const a0 = cur(S.P()); const l = a0 && a0.costs[i]; if (edit((a) => { a.costs.splice(i, 1); }, { affects: false, cap: 'cost', label: 'Elimina riga di costo ' + (l ? l.desc : '') + ' da ' + (a0 ? a0.code : '') })) undoToast('Eliminata la riga di costo' + (l && l.desc ? '  + l.desc + ' : '')); },
    pasteCosts() { M.Paste.open('', 'costs'); },
    rvAdd() { const it = (S.P().priceList || [])[0]; if (!it) { UI.toast('L\'elenco prezzi è vuoto: aggiungi prima le voci in Struttura.', 'info'); return; } edit((a) => { a.rev = a.rev || []; a.rev.push({ id: U.uid('rv'), itemId: it.id, qty: 0, curve: 'attivita' }); }, { affects: false, cap: 'cost', label: 'Nuova riga di ricavo ' + it.code + ' su ' + (cur(S.P()) || {}).code }); },
    rvDel(el) { const i = Number(el.getAttribute('data-i')); const p = S.P(); const a0 = cur(p); const l = a0 && (a0.rev || [])[i]; const it = l && (p.priceList || []).find((x) => x.id === l.itemId); if (edit((a) => { a.rev.splice(i, 1); }, { affects: false, cap: 'cost', label: 'Elimina riga di ricavo ' + (it ? it.code : '') + ' da ' + (a0 ? a0.code : '') })) undoToast('Eliminata la riga di ricavo' + (it ? ' ' + it.code : '')); },
    pasteRev() { M.Paste.open('', 'rev'); },
    stepAdd() { edit((a) => { a.steps = a.steps || []; a.steps.push({ name: 'Nuovo step', w: 10, pct: 0 }); }, { affects: false }); },
    stepDel(el) { const i = Number(el.getAttribute('data-i')); const a0 = cur(S.P()); const s = a0 && a0.steps[i]; if (edit((a) => { a.steps.splice(i, 1); }, { affects: false, label: 'Elimina step ' + (s ? s.name : '') + ' da ' + (a0 ? a0.code : '') })) undoToast('Eliminato lo step' + (s ? '  + s.name + ' : '')); },
    relAdd(el) {
      const dir = el.getAttribute('data-dir'); const inp = U.$('#reladd-' + dir); const p = S.P(); const a = cur(p);
      const t = inp.value.trim(); if (!t) return;
      const parsed = VH.parseRels(t, p, a.id);
      if (parsed.errs.length) { UI.toast(parsed.errs.join('; '), 'warn'); return; }
      S.mutate((w) => { parsed.rels.forEach((r) => { const rel = dir === 'pred' ? { id: U.uid('r'), pred: r.pred, succ: a.id, type: r.type, lag: r.lag } : { id: U.uid('r'), pred: a.id, succ: r.pred, type: r.type, lag: r.lag }; if (!w.rels.some((x) => x.pred === rel.pred && x.succ === rel.succ)) w.rels.push(rel); }); }, { preview: !!S.ui.trace.on });
    },
    suspDel() { const a = cur(S.P()); if (!a) return; S.mutate((w) => { const x = w.activities.find((y) => y.id === a.id); if (x) delete x.susp; }, { cap: S.can('schedule') ? 'schedule' : 'progress', label: 'Togli sospensione ' + a.code, preview: !!S.ui.trace.on }); },
    actSplit(el) { const id = el && el.getAttribute('data-id'); M.Views.detail.split(id || S.ui.sel); },
    actSplitOk() {
      const id = U.$('#sp-id').value, move = U.$('#sp-succ').checked; UI.closeModal();
      const a = S.P().activities.find((x) => x.id === id); if (!a) return;
      S.mutate((w) => splitDo(w, id, move), { label: 'Dividi ' + a.code, preview: !!S.ui.trace.on });
      const n = S.P().activities.find((x) => x.splitFrom === id && x.code === a.code + '-2'); if (n) { S.ui.sel = n.id; S.saveUi(); M.App.render(true); }
    },
    curveEdit(el) {
      const w = el.getAttribute('data-w'), i = Number(el.getAttribute('data-i'));
      const p = S.P(); const a = cur(p); if (!a) return;
      const r = p.sched && p.sched.acts[a.id]; if (!r) { UI.toast('Schedula prima il programma (F9): servono le date previste.', 'info'); return; }
      const line = w === 'asg' ? (a.assign || [])[i] : w === 'cl' ? (a.costs || [])[i] : w === 'rv' ? (a.rev || [])[i] : null;
      const DD = U.dnOf(p.dataDate); const started = !!a.as && !a.af;
      const cal = S.cal(a.calId || p.calId) || CPM.DEFAULT_CAL;
      const s0 = started ? Math.max(r.rs !== null && r.rs !== undefined ? r.rs : r.es, DD + 1) : r.es, e0 = started ? Math.max(r.ef, DD + 2) : r.ef;
      const days = []; for (let d = s0; d < e0; d++) if (M.Cal.isWork(cal, d)) days.push(d);
      let amount = 0, actual = 0, label;
      if (w === 'asg') { const res = S.res(line.resId) || {}; const pr = Number(line.price !== undefined ? line.price : res.price) || 0; amount = (started ? (line.rem !== undefined ? line.rem : Math.max(0, (line.bud || 0) - (line.act || 0))) : line.bud || 0) * pr; actual = (line.act || 0) * pr; label = res.name || 'risorsa'; }
      else if (w === 'cl') { const amt = M.Costs.lineAmount(line); const done = (Number(line.qtyDone) || 0) * (Number(line.unit) || 0); amount = started ? Math.max(0, amt - done) : amt; actual = Number(line.actual) || 0; label = line.desc || line.company || 'riga di costo'; }
      else if (w === 'rv') { const rl = VH.revLine(line, p, a, r); amount = started ? Math.max(0, rl.amount - rl.prod) : rl.amount; actual = rl.prod; label = 'ricavo ' + (rl.item ? rl.item.code : ''); }
      else { const c = M.Costs.actCost(a, S.db); amount = started ? c.rem : c.bud; actual = c.act; label = 'attività'; }
      const curve = M.Costs.curveOf(S.db, p, a, line, started ? 'residua' : 'totale');
      const stored = line ? line.curve : a.curve;
      if (stored && typeof stored === 'object' && stored.mode === 'residua' && stored.dataDate !== p.dataDate) UI.toast('La curva era disegnata sul residuo al ' + U.fd(stored.dataDate) + ': ora parte dalla curva sul totale. Applicala per riadattarla.', 'info');
      M.CurveEditor.open({ title: 'Curva ' + label + ' ' + a.code, curve, amount, actual, days, mode: started ? 'residua' : 'totale',
        onApply: (c) => { if (c.mode === 'residua') { const t = line ? M.Costs.totalCurve(S.db, a, line.curve, line.dist) : M.Curves.resolve(a.curve && a.curve.mode !== 'residua' ? a.curve : 'costante', S.db); c.base = t.kind === 'mano' ? { kind: 'mano', name: t.name, start: t.start, end: t.end, points: t.points } : t.id; } setCurve(w, i, c.kind === 'mano' ? c : c.id, c.name); } });
    },
    relDel(el) { const id = el.getAttribute('data-id'); const p = S.P(); const r = p.rels.find((x) => x.id === id); const cd = (x) => (p.activities.find((y) => y.id === x) || {}).code || ''; if (S.mutate((w) => { w.rels = w.rels.filter((x) => x.id !== id); }, { preview: !!S.ui.trace.on, label: r ? 'Elimina legame ' + r.type + ' ' + cd(r.pred) + ' → ' + cd(r.succ) : 'Elimina legame' }) && r) undoToast('Eliminato il legame ' + cd(r.pred) + ' → ' + cd(r.succ)); },
    noteAdd() { const t = (U.$('#note-new') || {}).value; if (!t) return; const per = (S.db.periods || []).find((x) => U.dnOf(x.start) <= U.dnOf(S.P().dataDate) && U.dnOf(x.end) >= U.dnOf(S.P().dataDate)); edit((a) => { a.notes = a.notes || []; a.notes.push({ at: U.nowStamp(), by: S.user().name, text: t, period: per ? per.id : '' }); }, { affects: false, cap: S.can('schedule') ? 'schedule' : 'progress' }); }
  });

  /* salva la curva di attività (w = act), assegnazione (asg) o riga di costo (cl) */
  function setCurve(w, i, val, name) {
    const p = S.P(); const a = cur(p); if (!a) return;
    const line = w === 'asg' ? (a.assign || [])[i] : w === 'cl' ? (a.costs || [])[i] : w === 'rv' ? (a.rev || [])[i] : null;
    const what = w === 'act' ? 'attività' : w === 'asg' ? (S.res((line || {}).resId) || {}).name || 'risorsa' : w === 'rv' ? 'ricavo ' + (((p.priceList || []).find((x) => x.id === (line || {}).itemId) || {}).code || '') : (line || {}).desc || 'riga di costo';
    const nm = name || (val === 'attivita' ? 'Come l\'attività' : M.Curves.resolve(val, S.db).name);
    S.mutate((wp) => { const x = wp.activities.find((y) => y.id === a.id); if (!x) return; if (w === 'act') { if (val === 'costante') delete x.curve; else x.curve = val; return; } const l = w === 'asg' ? (x.assign || [])[i] : w === 'rv' ? (x.rev || [])[i] : (x.costs || [])[i]; if (!l) return; l.curve = val; if (w === 'cl') delete l.dist; }, { cap: 'cost', affects: false, label: 'Curva ' + what + ' ' + a.code + ': ' + nm });
  }
  M.Views.detail.setCurve = setCurve;
  Object.assign(M.C, {
    lcurve(el) { const v = el.value; if (v === '__mano') return; setCurve(el.getAttribute('data-w'), Number(el.getAttribute('data-i')), v); },
    af(el) {
      const k = el.getAttribute('data-k'); const v = el.type === 'checkbox' ? el.checked : el.value;
      const p = S.P(); const a0 = cur(p); if (!a0) return;
      const err = fieldError(p, a0, k, v);
      if (err) { UI.toast(err, k === 'af' || k === 'as' ? 'bad' : 'warn'); M.App.render(true); return; }
      fieldWarn(p, k, v);
      edit((a, w) => { applyRaw(w, a, k, v); }, { cap: fieldCap(k), affects: fieldAffects(k) });
    },
    asg(el) {
      const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'), v = el.value;
      const cap = (k === 'act' || k === 'rem') && !S.can('schedule') ? 'progress' : 'schedule';
      edit((a) => { const x = a.assign[i]; if (!x) return; if (k === 'resId' || k === 'curve') x[k] = v; else { x[k] = Number(v) || 0; if (k === 'upd' || k === 'bud') recalcAssign(a, k, x); if (k === 'act' && !a.as) { /* nessuna data reale: le ore restano a budget */ } } }, { cap, affects: k === 'upd' || k === 'bud' ? ['FR', 'FQ'].includes((cur(S.P()) || {}).durType) : false });
    },
    cl(el) {
      const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k');
      const v = el.type === 'checkbox' ? el.checked : ['qty', 'unit', 'qtyDone', 'actual'].includes(k) ? Number(el.value) || 0 : el.value;
      edit((a) => { const l = a.costs[i]; if (l) l[k] = v; }, { cap: k === 'qtyDone' && !S.can('cost') ? 'progress' : 'cost', affects: false });
    },
    /* riga di ricavo: voce (codice o descrizione), quantità contrattuale (permesso cost), quantità eseguita (permesso progress; vuota = segue la % fisica) */
    rv(el) {
      const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'), p = S.P();
      if (k === 'item') {
        const t = String(el.value || '').trim().toLowerCase(); const items = p.priceList || [];
        const it = items.find((x) => String(x.code).toLowerCase() === t) || items.find((x) => String(x.desc).toLowerCase() === t) || items.find((x) => t && String(x.desc).toLowerCase().includes(t));
        if (!it) { UI.toast('Voce "' + el.value + '" non trovata nell\'elenco prezzi.', 'warn'); M.App.render(true); return; }
        edit((a) => { const l = (a.rev || [])[i]; if (l) l.itemId = it.id; }, { affects: false, cap: 'cost' });
        return;
      }
      const raw = String(el.value).trim(); const n = raw === '' ? null : U.parseNum(raw);
      if (n !== null && (Number.isNaN(n) || n < 0)) { UI.toast('Quantità non valida.', 'warn'); M.App.render(true); return; }
      edit((a) => { const l = (a.rev || [])[i]; if (!l) return; if (k === 'qtyDone' && n === null) delete l.qtyDone; else l[k] = n === null ? 0 : n; }, { affects: false, cap: k === 'qtyDone' ? 'progress' : 'cost' });
    },
    rel(el) {
      const id = el.getAttribute('data-id'), k = el.getAttribute('data-k');
      S.mutate((w) => { const r = w.rels.find((x) => x.id === id); if (r) r[k] = k === 'lag' ? Number(el.value) || 0 : el.value; }, { preview: !!S.ui.trace.on });
    },
    acode(el) { const t = el.getAttribute('data-t'); edit((a) => { a.codes = a.codes || {}; if (el.value) a.codes[t] = el.value; else delete a.codes[t]; }, { affects: false }); },
    audf(el) { const t = el.getAttribute('data-t'); const def = (S.db.udfTypes || []).find((x) => x.id === t) || {}; edit((a) => { a.udf = a.udf || {}; a.udf[t] = def.type === 'number' || def.type === 'cost' ? (el.value === '' ? undefined : Number(el.value)) : el.value; }, { affects: false }); },
    step(el) { const i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-k'); edit((a) => { const s = a.steps[i]; if (s) s[k] = k === 'name' ? el.value : Number(el.value) || 0; }, { affects: false, cap: k === 'pct' && !S.can('schedule') ? 'progress' : 'schedule' }); },
    adraw(el) { const id = el.value; edit((a) => { a.drawings = a.drawings || []; if (el.checked) { if (!a.drawings.includes(id)) a.drawings.push(id); } else a.drawings = a.drawings.filter((x) => x !== id); }, { affects: false }); }
  });
})(window.M = window.M || {});
