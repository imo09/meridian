/* meridian - telefono: quattro schede (Sintesi, Programma, Avanzamento, Altro) */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);

  /* riga di elenco: testo principale chiuso con i puntini (completo nel suggerimento), nota sotto, valore o segno a destra */
  const row = (main, sub, right, title) => '<li><span class="mt"><span class="m1"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + main + '</span>' + (sub ? '<span class="m2">' + sub + '</span>' : '') + '</span>' + (right ? '<span class="mr">' + right + '</span>' : '') + '</li>';
  const actName = (a) => '<span class="mono">' + esc(a.code) + '</span> ' + esc(a.name);
  const empty = (t) => '<li class="mempty">' + esc(t) + '</li>';
  /* riquadro con un dato principale: etichetta, valore grande, confronto sotto */
  const kpi = (label, value, cls, note, extra) => '<div class="mk"><p class="ey">' + label + '</p><b class="' + (cls || '') + '">' + value + '</b><small>' + note + '</small>' + (extra || '') + '</div>';

  function sintesi(ctx) {
    const p = ctx.p, s = ctx.s, e = ctx.ev;
    const dBL = ctx.bls ? M.Cal.between(ctx.pcal, s.finish, ctx.bls.finish) : null;
    const DD = U.dnOf(p.dataDate);
    const act = p.activities.filter((a) => a.as && !a.af && a.type !== 'loe' && a.type !== 'wbs');
    const next = p.activities.filter((a) => !a.as && a.type !== 'wbs' && (s.acts[a.id] || {}).crit).sort((a, b) => s.acts[a.id].es - s.acts[b.id].es).slice(0, 3);
    const late = dBL !== null && dBL < 0;
    const fine = '<section class="mcd mfin"><p class="ey">Fine prevista</p><div class="big' + (late ? ' neg' : '') + '">' + U.fd(s.finishDay) + '</div><p>' + (dBL !== null ? '<b class="' + UI.dayCls(dBL) + '">' + U.signed(dBL) + ' g</b> sulla ' + low('baseline') + ' (' + U.fd(ctx.bls.finishDay) + '): ' + (dBL < 0 ? 'in ritardo' : dBL > 0 ? 'in anticipo' : 'in linea') : 'Nessuna ' + low('baseline') + ' per il confronto') + '</p></section>';
    const ind = '<div class="mkg">' +
      kpi(UI.term('spi'), U.num(e.SPI), e.SPI < 0.95 ? 'neg' : e.SPI < 1 ? 'wrn' : 'pos', e.SPI < 0.95 ? 'In ritardo' : e.SPI < 1 ? 'Poco in ritardo' : 'In linea con il piano') +
      kpi(UI.term('cpi'), U.num(e.CPI), e.CPI < 0.95 ? 'neg' : e.CPI < 1 ? 'wrn' : 'pos', e.CPI < 0.95 ? 'Sopra il budget' : e.CPI < 1 ? 'Poco sopra il budget' : 'Nel budget') + '</div>';
    const li = (a, chip) => { const d = VH.dates(ctx, a); return row(actName(a), a.as ? 'Fine prevista ' + U.fd(d.finish) : 'Inizio ' + U.fd(d.start), chip, a.code + ' ' + a.name); };
    const lists = '<section class="mcd"><h2 class="mh">In corso</h2><ul class="mli">' + (act.length ? act.map((a) => li(a, '<b class="mn">' + U.pct(M.Costs.actPct(a, s.acts[a.id], S.db)) + '</b>')).join('') : empty('Nessuna attività in corso alla ' + low('dataDate') + '.')) + '</ul></section>' +
      '<section class="mcd"><h2 class="mh">Prossime critiche</h2><ul class="mli">' + (next.length ? next.map((a) => { const tf = (s.acts[a.id] || {}).tf; return li(a, UI.chip(tf < 0 ? 'Critica, ' + L('tf') + ' ' + tf + ' g' : 'Critica', 'bad')); }).join('') : empty('Nessuna attività critica da iniziare.')) + '</ul></section>';
    const iss = (p.issues || []).filter((i) => i.status !== 'Chiuso').length;
    const stato = '<section class="mcd"><h2 class="mh">Stato del programma</h2><ul class="mli">' +
      row('Ultima schedulazione', s.ranAt ? U.fts(s.ranAt) : '', p.dirty ? UI.chip('Da ricalcolare', 'warn') : UI.chip('Aggiornato', 'ok')) +
      row('Avvisi della schedulazione', '', '<b class="mn' + (s.warnings ? ' wrn' : '') + '">' + (s.warnings || 0) + '</b>') +
      row(L('issue') + ' aperti', '', '<b class="mn' + (iss ? ' neg' : '') + '">' + iss + '</b>') +
      row('Prossimo ' + low('cutoff'), '', '<b class="mn">' + U.fd(p.nextCutoff) + '</b>') + '</ul></section>';
    return fine + ind + lists + stato;
  }

  function programma(ctx) {
    const f = S.ui.mFilter || 'all'; const s = ctx.s;
    const acts = ctx.p.activities.filter((a) => a.type !== 'wbs').filter((a) => f === 'crit' ? M.Focus.match(M.Focus.get('crit'), ctx, a) : f === 'act' ? M.Focus.match(M.Focus.get('active'), ctx, a) : true).sort((a, b) => { const da = VH.dates(ctx, a), db = VH.dates(ctx, b); return (da.start !== null ? da.start : da.finish) - (db.start !== null ? db.start : db.finish); });
    return '<div class="mseg" role="group" aria-label="Filtro">' + [['all', 'Tutte'], ['crit', 'Critiche'], ['act', 'In corso']].map(([k, l]) => '<button type="button" class="' + (f === k ? 'on' : '') + '" aria-pressed="' + (f === k) + '" data-a="mFilter" data-k="' + k + '">' + l + '</button>').join('') + '</div><ul class="mlist">' + acts.map((a) => {
      const r = s.acts[a.id] || {}; const d = VH.dates(ctx, a); const open = S.ui.mOpen === a.id;
      const col = r.crit ? VH.pathColor(r.path) : r.sub ? VH.SUBCOLOR : a.af ? 'var(--g-actual)' : 'var(--g-remaining)';
      return '<li><button type="button" class="mrow" data-a="mOpen" data-id="' + esc(a.id) + '" aria-expanded="' + open + '"><i style="background:' + col + '"></i><span class="mt"><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + '<br><span class="small muted">' + (d.start !== null ? U.fd(d.start) + (d.sA ? ' A' : '') : '') + (d.start !== null && d.finish !== null ? ' - ' : '') + (d.finish !== null ? U.fd(d.finish) + (d.fA ? ' A' : '') : '') + '</span></span><span class="mr">' + (a.af ? '<span class="chip ok">Fatta</span>' : a.as ? '<span class="chip info">' + U.num(M.Costs.actPct(a, r, S.db), 0) + '%</span>' : r.tf !== null && r.tf !== undefined ? '<span class="chip ' + (r.tf < 0 ? 'bad' : r.crit ? 'bad' : 'neutral') + '">TF ' + r.tf + '</span>' : '') + '</span></button>' + (open ? '<div class="mdet"><p>' + esc(r.why || '') + '</p><dl class="kv"><dt>Durata</dt><dd>' + (a.od || 0) + ' g' + (a.as && !a.af ? ', rimanente ' + (a.rd || 0) + ' g' : '') + '</dd><dt>' + L('tf', 'esteso') + '</dt><dd>' + (r.tf === null || r.tf === undefined ? '-' : r.tf + ' g') + '</dd><dt>' + L('baseline') + '</dt><dd>' + U.fd(VH.blDates(ctx, a).finish) + '</dd><dt>Tavole</dt><dd>' + (VH.fieldsAll().drawings.get(ctx, a) || '-') + '</dd></dl></div>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  function controllo(ctx) {
    const e = ctx.ev; M.VH.lastEV = e;
    const k = ['SPI', 'CPI', 'SV', 'CV', 'EAC', 'VAC', 'TCPI', 'BAC'];
    const rows = M.Costs.curves(ctx.p, ctx.s, ctx.bl, ctx.bls, S.db, e);
    const ddi = rows.findIndex((r) => r.key === U.monthKey(U.dnOf(ctx.p.dataDate)));
    const chart = UI.lineChart({ w: 360, h: 220, ml: 40, mr: 64, maxLabels: 5, labels: rows.map((r) => U.monthLabel(r.key, true)), yFmt: (v) => U.num(v / 1e6, 1) + 'M', series: [{ name: L('pv'), color: 'var(--c-4)', pts: rows.map((r, i) => [i, r.pv]), endFmt: () => '' }, { name: L('ev'), color: 'var(--c-2)', pts: rows.map((r, i) => (r.ev !== undefined ? [i, r.ev] : null)), label: false }, { name: L('ac'), color: 'var(--c-3)', pts: rows.map((r, i) => (r.ac !== undefined ? [i, r.ac] : null)), label: false }, { name: L('eac'), color: 'var(--c-3)', dash: '3 3', pts: rows.map((r, i) => (r.fc !== undefined ? [i, r.fc] : null)), endFmt: () => '' }], vline: ddi, vlabel: '', marks: ddi >= 0 ? [{ x: ddi, y: e.EV, color: 'var(--c-2)', label: L('ev'), dy: 14 }, { x: ddi, y: e.AC, color: 'var(--c-3)', label: L('ac') }] : [] });
    const fld = VH.fieldsAll();
    const vr = ctx.p.activities.map((a) => ({ a, v: fld.varFinish.get(ctx, a) })).filter((x) => x.v !== null && x.v < 0).sort((x, y) => x.v - y.v).slice(0, 5);
    return '<div class="mkg">' + k.map((x) => { const ev = M.Info.EVI[x]; const l = ev.light(e); return '<div class="mk ' + (l || '') + '"><p class="ey">' + UI.term(ev.lx, ev.short) + ' ' + UI.i(x, true) + '</p><b class="' + (l === 'bad' ? 'neg' : '') + '">' + (['SPI', 'CPI', 'TCPI'].includes(x) ? U.num(e[x]) : U.keur(e[x])) + '</b><small>' + esc(ev.say(e)) + '</small></div>'; }).join('') + '</div><section class="mcd"><p class="ey">Curve cumulate</p>' + chart + UI.legend([[L('pv'), 'var(--c-4)'], [L('ev'), 'var(--c-2)'], [L('ac'), 'var(--c-3)']]) + '</section><section class="mcd"><p class="ey">Scostamenti sulla fine</p><ul class="mli">' + vr.map((x) => '<li><span><span class="mono">' + esc(x.a.code) + '</span> ' + esc(x.a.name) + '</span><b class="neg">' + U.signed(x.v) + ' g</b></li>').join('') + '</ul></section><section class="mcd"><p class="ey">' + L('issue') + ' aperti</p><ul class="mli">' + (ctx.p.issues || []).filter((i) => i.status !== 'Chiuso').map((i) => '<li><span><span class="mono">' + esc(i.id) + '</span> ' + esc(i.title) + '</span><span class="chip ' + (i.prio === 'Alta' ? 'bad' : i.prio === 'Media' ? 'warn' : 'info') + '">' + esc(i.prio) + '</span></li>').join('') + '</ul></section>';
  }

  /* scheda Altro: cambio di progetto, Controllo in sola lettura */
  function altro(ctx) {
    const projs = S.projects((p) => p.status === 'CURR');
    return '<section class="mcd"><label class="mlab">Progetto<select class="mps" data-c="mProject">' + projs.map((p) => '<option value="' + p.id + '"' + (p.id === S.db.activeProject ? ' selected' : '') + '>' + esc(p.code + ' - ' + (p.workName || p.name || '')) + '</option>').join('') + '</select></label></section>' + controllo(ctx);
  }
  function avanzamento() { return '<section class="mcd"><p>Aggiornamento da campo.</p></section>'; }

  const TABS = [['sintesi', 'Sintesi', 'grid'], ['programma', 'Programma', 'bars'], ['avanzamento', 'Avanzamento', 'edit'], ['altro', 'Altro', 'more']];
  M.Views.mobile = {
    tab() { const t = S.ui.mTab; return TABS.some((x) => x[0] === t) ? t : 'sintesi'; },
    render() {
      const tab = M.Views.mobile.tab();
      const c = S.confirmed();
      const ctx = VH.ctx(c);
      const body = { sintesi, programma, avanzamento, altro }[tab](ctx);
      return '<div class="ph"><header class="mhd"><span class="mpj"><b class="mono">' + esc(c.code) + '</b><small>' + L('dataDate') + ' ' + U.fd(c.dataDate) + '</small></span>' + M.App.topBell() + '</header>' +
        '<main class="mct" id="main" tabindex="-1">' + body + (S.ui.forcePhone ? '<p class="mnt">' + UI.ic('monitor') + '<span>Vista da telefono aperta dal computer. <button type="button" class="lnk" data-a="exitPhone">Torna alla vista completa</button></span></p>' : '') + '</main>' +
        '<nav class="mtb" aria-label="Sezioni">' + TABS.map(([k, l, ic]) => '<button type="button" class="' + (k === tab ? 'on' : '') + '"' + (k === tab ? ' aria-current="page"' : '') + ' data-a="mTab" data-k="' + k + '">' + UI.ic(ic, 22) + '<span>' + l + '</span></button>').join('') + '</nav></div>';
    }
  };
  Object.assign(M.A, {
    mTab(el) { S.ui.mTab = el.getAttribute('data-k'); S.saveUi(); M.App.render(); window.scrollTo(0, 0); },
    mFilter(el) { S.ui.mFilter = el.getAttribute('data-k'); S.saveUi(); M.App.render(); },
    mOpen(el) { const id = el.getAttribute('data-id'); S.ui.mOpen = S.ui.mOpen === id ? null : id; S.saveUi(); M.App.render(); }
  });
  M.C.mProject = function (el) { if (S.preview) { UI.toast('C\'è un\'anteprima aperta su computer: viene mostrata la versione confermata.', 'info'); } S.db.activeProject = el.value; S.save(); M.App.render(); };
})(window.M = window.M || {});
