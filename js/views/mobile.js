/* meridian - telefono: quattro schede (Sintesi, Programma, Avanzamento, Altro) */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);

  /* riga di elenco: testo principale chiuso con i puntini (completo nel suggerimento), nota sotto, valore o segno a destra */
  const row = (main, sub, right, title) => '<li><span class="mt"><span class="m1"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + main + '</span>' + (sub ? '<span class="m2">' + sub + '</span>' : '') + '</span>' + (right ? '<span class="mr">' + right + '</span>' : '') + '</li>';
  const actName = (a) => '<span class="mono">' + esc(a.code) + '</span> ' + esc(a.name);
  const empty = (t) => '<li class="mempty">' + esc(t) + '</li>';
  /* riquadro con un dato principale: etichetta, valore grande, confronto sotto */
  const kpi = (label, value, cls, note, extra) => '<div class="mk"><p class="ey">' + label + '</p><b class="' + (cls || '') + (String(value).length > 7 ? ' long' : '') + '">' + value + '</b><small>' + note + '</small>' + (extra || '') + '</div>';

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

  /* Programma in verticale: Focus, ricerca per codice o nome, righe con date, percentuale e segno del percorso critico */
  const qOf = (a) => (a.code + ' ' + a.name).toLowerCase();
  function programma(ctx) {
    if (M.App.isLandscape()) return gantt(ctx);
    const s = ctx.s, list = M.Focus.list(ctx.p);
    const fid = list.some((f) => f.id === S.ui.mFocus) ? S.ui.mFocus : 'full';
    const foc = M.Focus.get(fid, ctx.p);
    const q = String(S.ui.mQ || '').trim().toLowerCase();
    const acts = ctx.p.activities.filter((a) => a.type !== 'wbs').filter((a) => !foc || fid === 'full' || M.Focus.match(foc, ctx, a)).sort((a, b) => { const da = VH.dates(ctx, a), db = VH.dates(ctx, b); return (da.start !== null ? da.start : da.finish) - (db.start !== null ? db.start : db.finish); });
    const tools = '<div class="mtools"><label class="mlab">Focus<select class="mps" data-c="mFocus">' + list.map((f) => '<option value="' + esc(f.id) + '"' + (f.id === fid ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</select></label>' +
      '<label class="mlab">Cerca<input class="mps" type="search" data-i="mSearch" value="' + esc(S.ui.mQ || '') + '" placeholder="Codice o nome" autocomplete="off"></label></div>';
    const rows = acts.map((a) => {
      const r = s.acts[a.id] || {}; const d = VH.dates(ctx, a); const open = S.ui.mOpen === a.id;
      const col = r.crit ? VH.pathColor(r.path) : a.af ? 'var(--g-actual)' : 'var(--g-remaining)';
      const pct = M.Costs.actPct(a, r, S.db);
      const dates = (d.start !== null ? U.fd(d.start) + (d.sA ? ' A' : '') : '') + (d.start !== null && d.finish !== null && !M.CPM.isMile(a) ? ' - ' + U.fd(d.finish) + (d.fA ? ' A' : '') : '');
      const sign = a.af ? UI.chip('Fatta', 'ok') : r.crit ? UI.chip(r.tf < 0 ? 'Critica, ' + r.tf + ' g' : 'Critica', 'bad') : '';
      return '<li data-q="' + esc(qOf(a)) + '"' + (q && !qOf(a).includes(q) ? ' hidden' : '') + '><button type="button" class="mrow" data-a="mOpen" data-id="' + esc(a.id) + '" aria-expanded="' + open + '"><i style="background:' + col + '" aria-hidden="true"></i><span class="mt"><span class="m1">' + actName(a) + '</span><span class="m2">' + dates + '</span></span><span class="mr"><b class="mn">' + U.pct(pct) + '</b>' + sign + '</span></button>' + (open ? detail(ctx, a, r, d) : '') + '</li>';
    }).join('');
    const none = '<p class="mempty" data-none' + (acts.length && (!q || acts.some((a) => qOf(a).includes(q))) ? ' hidden' : '') + '>Nessuna attività: cambia il Focus o la ricerca.</p>';
    const band = '<p class="mband">' + UI.ic('lock', 18) + '<span>Sul telefono il programma si consulta. Per aggiornare l\'avanzamento vai su <button type="button" class="lnk" data-a="mTab" data-k="avanzamento">Avanzamento</button>.</span></p>';
    return tools + band + '<ul class="mlist">' + rows + '</ul>' + none;
  }
  /* dettagli in sola lettura, con Aggiorna che porta al modulo da campo */
  function detail(ctx, a, r, d) {
    const can = !a.af && !M.CPM.isMile(a) && a.type !== 'loe';
    return '<div class="mdet"><dl class="mkv"><dt>Inizio</dt><dd>' + U.fd(d.start) + (d.sA ? ' (reale)' : '') + '</dd><dt>Fine</dt><dd>' + U.fd(d.finish) + (d.fA ? ' (reale)' : '') + '</dd>' +
      '<dt>Durata</dt><dd>' + (a.od || 0) + ' g' + (a.as && !a.af ? ', rimanente ' + (a.rd || 0) + ' g' : '') + '</dd><dt>' + L('tf', 'esteso') + '</dt><dd>' + (r.tf === null || r.tf === undefined ? '-' : r.tf + ' g') + '</dd>' +
      '<dt>Fine ' + low('baseline') + '</dt><dd>' + U.fd(VH.blDates(ctx, a).finish) + '</dd><dt>Tavole</dt><dd>' + esc(VH.fieldsAll().drawings.get(ctx, a) || '-') + '</dd></dl>' + (r.why ? '<p class="m2">' + esc(r.why) + '</p>' : '') +
      (can ? '<button type="button" class="btn-p mbig" data-a="mUpdate" data-id="' + esc(a.id) + '">' + UI.ic('edit', 18) + 'Aggiorna</button>' : '') + '</div>';
  }
  /* Programma in orizzontale: Gantt semplificato in sola lettura; scala cambiata con due dita (settimana, mese, trimestre) */
  const SCALES = [['settimana', 'Settimana', 22], ['mese', 'Mese', 5], ['trimestre', 'Trimestre', 1.8]];
  const ROWH = 32, HEADH = 32;
  function scaleIdx() { const i = SCALES.findIndex((x) => x[0] === S.ui.mScale); return i < 0 ? 1 : i; }
  function gantt(ctx) {
    const s = ctx.s, list = M.Focus.list(ctx.p);
    const fid = list.some((f) => f.id === S.ui.mFocus) ? S.ui.mFocus : 'full';
    const foc = M.Focus.get(fid, ctx.p);
    const DD = U.dnOf(ctx.p.dataDate);
    const rows = ctx.p.activities.filter((a) => a.type !== 'wbs').filter((a) => !foc || fid === 'full' || M.Focus.match(foc, ctx, a)).map((a) => ({ a, d: VH.dates(ctx, a), r: s.acts[a.id] || {} })).filter((x) => x.d.start !== null || x.d.finish !== null)
      .sort((x, y) => (x.d.start !== null ? x.d.start : x.d.finish) - (y.d.start !== null ? y.d.start : y.d.finish));
    const sc = SCALES[scaleIdx()], px = sc[2];
    const lo = Math.min.apply(null, rows.map((x) => (x.d.start !== null ? x.d.start : x.d.finish)).concat([DD])) - 7;
    const hi = Math.max.apply(null, rows.map((x) => (x.d.finish !== null ? x.d.finish : x.d.start)).concat([DD])) + 14;
    const X = (dn) => Math.round((dn - lo) * px * 10) / 10;
    const W = Math.ceil(X(hi)), H = HEADH + rows.length * ROWH;
    /* scala dei tempi: lunedì, primo del mese o del trimestre */
    let head = '', lines = '';
    for (let dn = lo; dn <= hi; dn++) {
      const [y, m, d] = U.ymd(dn);
      const wk = sc[0] === 'settimana' && U.dateOf(dn).getUTCDay() === 1;
      const mo = sc[0] === 'mese' && d === 1;
      const qu = sc[0] === 'trimestre' && d === 1 && m % 3 === 0;
      if (!wk && !mo && !qu) continue;
      const t = wk ? String(d).padStart(2, '0') + '/' + String(m + 1).padStart(2, '0') : mo ? U.monthLabel(y * 12 + m, m === 0) : 'T' + (m / 3 + 1) + ' ' + String(y % 100).padStart(2, '0');
      head += '<line x1="' + X(dn) + '" x2="' + X(dn) + '" y1="0" y2="' + H + '" class="mgl"/><text x="' + (X(dn) + 4) + '" y="21" class="mgt">' + t + '</text>';
      lines += '<line x1="' + X(dn) + '" x2="' + X(dn) + '" y1="' + HEADH + '" y2="' + H + '" class="mgl"/>';
    }
    const bars = rows.map((x, i) => {
      const a = x.a, d = x.d, r = x.r, y = HEADH + i * ROWH;
      const crit = !!r.crit && !a.af;
      const rem = crit ? VH.pathColor(r.path) : a.type === 'loe' ? 'var(--g-loe)' : 'var(--g-remaining)';
      if (M.CPM.isMile(a)) { const dn = d.finish !== null ? d.finish : d.start; const cx = X(dn + (d.finish !== null ? 1 : 0)), cy = y + ROWH / 2; return '<path d="M' + cx + ' ' + (cy - 7) + 'l7 7l-7 7l-7-7z" style="fill:' + (a.af || (d.sA && d.fA) ? 'var(--g-actual)' : rem) + '"/>'; }
      const st = d.start, fi = d.finish !== null ? d.finish : d.start;
      let g = '';
      if (a.as) { const ae = a.af ? fi : Math.min(DD, fi); g += '<rect x="' + X(st) + '" y="' + (y + 8) + '" width="' + Math.max(2, X(ae + 1) - X(st)) + '" height="16" rx="2" style="fill:var(--g-actual)"/>'; if (!a.af) g += '<rect x="' + X(Math.max(DD + 1, st)) + '" y="' + (y + 8) + '" width="' + Math.max(2, X(fi + 1) - X(Math.max(DD + 1, st))) + '" height="16" rx="2" style="fill:' + rem + '"/>'; }
      else g += '<rect x="' + X(st) + '" y="' + (y + 8) + '" width="' + Math.max(2, X(fi + 1) - X(st)) + '" height="16" rx="2" style="fill:' + rem + '"/>';
      return g;
    }).join('');
    const grid = rows.map((x, i) => '<line x1="0" x2="' + W + '" y1="' + (HEADH + (i + 1) * ROWH) + '" y2="' + (HEADH + (i + 1) * ROWH) + '" class="mgr"/>').join('');
    const dd = '<line x1="' + X(DD + 1) + '" x2="' + X(DD + 1) + '" y1="' + HEADH + '" y2="' + H + '" class="mgdd"/>';
    /* scala dei tempi in un disegno a parte che resta in alto durante lo scorrimento */
    const svg = '<div class="mgc"><svg class="mgsh" width="' + W + '" height="' + HEADH + '" viewBox="0 0 ' + W + ' ' + HEADH + '" aria-hidden="true"><rect x="0" y="0" width="' + W + '" height="' + HEADH + '" class="mgh"/>' + head + '</svg>' +
      '<svg class="mgs" width="' + W + '" height="' + (H - HEADH) + '" viewBox="0 ' + HEADH + ' ' + W + ' ' + (H - HEADH) + '" role="img" aria-label="Gantt dalla ' + esc(low('dataDate')) + ' ' + U.fd(DD) + ', scala ' + sc[1].toLowerCase() + '">' + lines + grid + dd + bars + '</svg></div>';
    const names = '<div class="mgn" style="height:' + H + 'px"><div class="mgnh">Attività</div>' + rows.map((x) => '<div class="mgnr' + (x.r.crit && !x.a.af ? ' crit' : '') + '" title="' + esc(x.a.code + ' ' + x.a.name) + '"><span class="mono">' + esc(x.a.code) + '</span> ' + esc(x.a.name) + '</div>').join('') + '</div>';
    const leg = '<p class="mgleg"><span><i style="background:var(--g-actual)"></i>Consuntivo</span><span><i style="background:var(--g-remaining)"></i>Rimanente</span><span><i style="background:var(--g-crit-1)"></i>' + L('crit') + '</span><span><i class="mgddl"></i>' + L('dataDate') + ' ' + U.fd(DD) + '</span><span class="mgsc">Scala: ' + sc[1].toLowerCase() + ' (due dita per cambiarla)</span></p>';
    return leg + (rows.length ? '<div class="mgw" data-dd="' + X(DD + 1) + '">' + names + svg + '</div>' : '<p class="mempty">Nessuna attività nel Focus scelto.</p>');
  }

  /* soglie superate, calcolate senza scrivere nulla (sola lettura) */
  function hits(ctx) {
    const c = ctx.p, out = [];
    (c.thresholds || []).forEach((t) => {
      let v = null;
      if (t.param === 'SPI' || t.param === 'CPI') v = M.Costs.ev(c, ctx.s, ctx.bl, ctx.bls, S.db, { wbs: t.wbsId })[t.param];
      else if (t.param === 'TF') { const f = M.Costs.wbsFilter(c, t.wbsId); const tfs = c.activities.filter(f).map((a) => (ctx.s.acts[a.id] || {}).tf).filter((x) => x !== null && x !== undefined); v = tfs.length ? Math.min.apply(null, tfs) : null; }
      else if (t.param === 'VarFine') v = ctx.bls ? M.Cal.between(ctx.pcal, ctx.s.finish, ctx.bls.finish) : null;
      if (v === null || v === undefined) return;
      if (t.op === '<' ? v < t.value : v > t.value) out.push({ t, v, where: (ctx.wbsMap.get(t.wbsId) || {}).code || '' });
    });
    return out;
  }
  /* Controllo in sola lettura: indici con il giudizio, soglie superate, issue aperti */
  function controllo(ctx) {
    const e = ctx.ev; M.VH.lastEV = e;
    const k = ['SPI', 'CPI', 'SV', 'CV', 'EAC', 'VAC', 'TCPI', 'BAC'];
    const name = { SPI: L('spi'), CPI: L('cpi'), TF: L('tf'), VarFine: 'Variazione fine' };
    const fmt = (t, v) => (['SPI', 'CPI'].includes(t.param) ? U.num(v) : U.signed(v) + ' g');
    const hs = hits(ctx);
    const iss = (ctx.p.issues || []).filter((i) => i.status !== 'Chiuso');
    return '<h2 class="mh">Controllo</h2><div class="mkg">' + k.map((x) => { const ev = M.Info.EVI[x]; const l = ev.light(e); return kpi(UI.term(ev.lx, ev.short) + ' ' + UI.i(x, true), ['SPI', 'CPI', 'TCPI'].includes(x) ? U.num(e[x]) : U.keur(e[x]), l === 'bad' ? 'neg' : l === 'warn' ? 'wrn' : '', esc(ev.say(e))); }).join('') + '</div>' +
      '<section class="mcd"><h2 class="mh">Soglie superate</h2><ul class="mli">' + (hs.length ? hs.map((h) => row(esc(name[h.t.param] + ' ' + fmt(h.t, h.v)), 'Soglia ' + esc(h.t.op + ' ' + fmt(h.t, h.t.value)) + (h.where ? ' su ' + esc(h.where) : ''), UI.chip(h.t.prio, h.t.prio === 'Alta' ? 'bad' : h.t.prio === 'Media' ? 'warn' : 'info'))).join('') : empty('Nessuna soglia superata.')) + '</ul></section>' +
      '<section class="mcd"><h2 class="mh">' + L('issue') + ' aperti</h2><ul class="mli">' + (iss.length ? iss.map((i) => row('<span class="mono">' + esc(i.id) + '</span> ' + esc(i.title), esc(i.status || ''), UI.chip(i.prio, i.prio === 'Alta' ? 'bad' : i.prio === 'Media' ? 'warn' : 'info'), i.id + ' ' + i.title)).join('') : empty('Nessun ' + low('issue') + ' aperto.')) + '</ul></section>';
  }
  /* Assistente IA sul telefono: scelta del prompt, Copia prompt e dati, Condividi */
  function assistente() {
    const st = S.ui.assist || {}; const list = M.Assist.prompts();
    const cur = list.find((x) => x.id === st.promptId) || list[0];
    return '<section class="mcd mfh"><h2 class="mh">Assistente IA</h2><label class="mlab">Cosa vuoi fare<select class="mps" data-c="mAssist">' + list.map((x) => '<option value="' + esc(x.id) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' +
      '<p class="m2">Copia il prompt con i dati del progetto e incollalo nel tuo assistente. La risposta si riporta da computer.</p>' +
      '<div class="' + (navigator.share ? 'mgrid' : 'mfh') + '"><button type="button" class="btn mbig" data-a="asCopyAll">' + UI.ic('copy', 18) + 'Copia prompt e dati</button>' + (navigator.share ? '<button type="button" class="btn mbig" data-a="mShare">' + UI.ic('exchange', 18) + 'Condividi</button>' : '') + '</div></section>';
  }
  /* report mensile in PDF con il pacchetto predefinito */
  function report() {
    const pk = M.PrintPkg && M.PrintPkg.get('pkg-mensile');
    if (!pk) return '';
    return '<section class="mcd mfh"><h2 class="mh">Report mensile in PDF</h2><p class="m2">Pacchetto "' + esc(pk.name) + '": ' + pk.items.length + ' elementi, un solo file.</p>' +
      '<div class="mjob" id="m-job" hidden><div class="mprog"><i id="m-bar"></i></div><p class="m2" id="m-msg" aria-live="polite">Preparazione</p><button type="button" class="btn mbig" data-a="mReportStop">Annulla</button></div>' +
      '<button type="button" class="btn mbig" data-a="mReport" id="m-rep">' + UI.ic('print', 18) + 'Crea il report mensile</button></section>';
  }
  /* inserimenti da mandare al computer: stato Inviato non ancora mandati, anche quelli in coda; con all anche quelli già mandati */
  function toSend(p, all) {
    const own = (p.progress || []).filter((e) => e.status === 'Inviato' && !e.onPc && (all || !e.sentAt));
    const queue = S.outbox().filter((x) => x.projectId === p.id && x.entry && (all || !x.entry.sentAt)).map((x) => x.entry);
    return own.concat(queue.filter((e) => !own.some((y) => y.id === e.id)));
  }
  /* scambio con il computer senza server: un file in arrivo (progetto) e uno in partenza (avanzamento) */
  function scambio(ctx) {
    const p = ctx.p, n = toSend(p).length, sent = toSend(p, true).length;
    return '<section class="mcd mfh"><h2 class="mh">Scambio con il computer ' + UI.i('fieldFile') + '</h2>' +
      '<p class="m2">Il progetto arriva dal computer con un file; l\'avanzamento torna al computer con un altro file.</p>' +
      '<input type="file" id="m-recv" accept=".json,application/json" hidden data-c="mReceive">' +
      '<div class="mgrid"><button type="button" class="btn mbig" data-a="mReceivePick">' + UI.ic('down', 18) + 'Ricevi progetto</button>' +
      '<button type="button" class="btn-p mbig" data-a="mSend"' + (n ? '' : ' disabled') + '>' + UI.ic('up', 18) + 'Invia avanzamento</button></div>' +
      '<p class="m2">' + (n ? n + (n === 1 ? ' inserimento da mandare' : ' inserimenti da mandare') : 'Nessun inserimento nuovo da mandare') + (sent > n ? '. <button type="button" class="lnk" data-a="mSend" data-all="1">Manda di nuovo tutti (' + sent + ')</button>' : '') + '</p></section>';
  }
  /* scheda Altro: cambio di progetto, Controllo in sola lettura */
  function altro(ctx) {
    const projs = S.projects((p) => p.status === 'CURR');
    return '<section class="mcd"><label class="mlab">Progetto<select class="mps" data-c="mProject">' + projs.map((p) => '<option value="' + p.id + '"' + (p.id === S.db.activeProject ? ' selected' : '') + '>' + esc(p.code + ' - ' + (p.workName || p.name || '')) + '</option>').join('') + '</select></label></section>' + scambio(ctx) + controllo(ctx) + assistente() + report();
  }
  function avanzamento(ctx) { return M.Views.avanzamento.phoneField(ctx); }

  let mJob = null;
  const TABS = [['sintesi', 'Sintesi', 'grid'], ['programma', 'Programma', 'bars'], ['avanzamento', 'Avanzamento', 'edit'], ['altro', 'Altro', 'more']];
  M.Views.mobile = {
    tab() { const t = S.ui.mTab; return TABS.some((x) => x[0] === t) ? t : 'sintesi'; },
    render() {
      const tab = M.Views.mobile.tab();
      const c = S.confirmed();
      const ctx = VH.ctx(c);
      const body = { sintesi, programma, avanzamento, altro }[tab](ctx);
      const land = tab === 'programma' && M.App.isLandscape();
      return '<div class="ph' + (land ? ' land' : '') + '"><header class="mhd"><span class="mpj"><b class="mono">' + esc(c.code) + '</b><small>' + L('dataDate') + ' ' + U.fd(c.dataDate) + '</small></span>' + M.App.topBell() + '</header>' +
        '<main class="mct" id="main" tabindex="-1">' + body + (S.ui.forcePhone ? '<p class="mnt">' + UI.ic('monitor') + '<span>Vista da telefono aperta dal computer. <button type="button" class="lnk" data-a="exitPhone">Torna alla vista completa</button></span></p>' : !M.App.isTouch() ? '<p class="mnt">' + UI.ic('monitor') + '<span>Finestra stretta: vista telefono, in sola lettura. Allarga la finestra oltre 700 px per lavorare.</span></p>' : '') + '</main>' +
        '<nav class="mtb" aria-label="Sezioni">' + TABS.map(([k, l, ic]) => '<button type="button" class="' + (k === tab ? 'on' : '') + '"' + (k === tab ? ' aria-current="page"' : '') + ' data-a="mTab" data-k="' + k + '">' + UI.ic(ic, 22) + '<span>' + l + '</span></button>').join('') + '</nav></div>';
    }
  };
  /* dopo il disegno: Gantt posizionato sulla data date; due dita per cambiare scala */
  M.Views.mobile.after = function () {
    /* modulo da campo: cursore e campo numerico della percentuale vanno insieme */
    const fm = document.querySelector('.mform');
    if (fm) { const rg = fm.querySelector('[name="pctr"]'), nu = fm.querySelector('[name="pct"]'); rg.addEventListener('input', () => { nu.value = rg.value; }); nu.addEventListener('input', () => { rg.value = U.clamp(Number(nu.value) || 0, 0, 100); }); }
    const gw = document.querySelector('.mgw'); if (!gw) return;
    gw.scrollLeft = Math.max(0, Number(gw.getAttribute('data-dd')) + 168 - gw.clientWidth / 3);
    let pinch = null;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    gw.addEventListener('touchstart', (ev) => { if (ev.touches.length === 2) pinch = { d: dist(ev.touches), done: false }; }, { passive: true });
    gw.addEventListener('touchmove', (ev) => {
      if (!pinch || ev.touches.length !== 2) return;
      ev.preventDefault();
      if (pinch.done) return;
      const k = dist(ev.touches) / pinch.d;
      if (k > 1.3 || k < 0.77) { pinch.done = true; M.Views.mobile.zoom(k > 1 ? -1 : 1); }
    }, { passive: false });
    gw.addEventListener('touchend', (ev) => { if (ev.touches.length < 2) pinch = null; });
  };
  /* scala del Gantt: -1 più dettagliata (verso la settimana), +1 più ampia (verso il trimestre) */
  M.Views.mobile.zoom = function (dir) {
    const i = U.clamp(scaleIdx() + dir, 0, SCALES.length - 1);
    if (SCALES[i][0] === S.ui.mScale || (i === scaleIdx() && S.ui.mScale)) return;
    S.ui.mScale = SCALES[i][0]; S.saveUi(); M.App.render();
    UI.toast('Scala: ' + SCALES[i][1].toLowerCase() + '.', 'info');
  };
  Object.assign(M.A, {
    mTab(el) { S.ui.mTab = el.getAttribute('data-k'); S.saveUi(); M.App.render(); window.scrollTo(0, 0); },
    mOpen(el) { const id = el.getAttribute('data-id'); S.ui.mOpen = S.ui.mOpen === id ? null : id; S.saveUi(); M.App.render(true); },
    /* condivisione del prompt con i dati (Condividi del telefono); se manca, si copia */
    mShare() {
      const pr = M.Assist.prompts().find((x) => x.id === (S.ui.assist || {}).promptId) || M.Assist.prompts()[0];
      const f = M.Assist.fill(pr, S.P(), Object.assign({ noCosts: false, noNames: false }, S.pref('assist') || {}, { sections: pr.sections, scope: pr.scope || 'tutto' }));
      if (!navigator.share) { M.A.asCopyAll(); return; }
      navigator.share({ title: pr.name, text: f.full }).catch(() => {});
    },
    async mReport() {
      if (mJob) return;
      const pk = M.PrintPkg.get('pkg-mensile'); if (!pk) return;
      const box = document.getElementById('m-job'), bar = document.getElementById('m-bar'), msg = document.getElementById('m-msg'), btn = document.getElementById('m-rep');
      mJob = { signal: { cancelled: false } };
      if (box) box.hidden = false; if (btn) btn.hidden = true;
      try {
        const items = pk.items.map((x, i) => ({ id: 'm' + i, printable: x.printable, title: x.title, paper: x.paper || '', orient: x.orient || '', opts: Object.assign(M.Printables.defaults(x.printable), U.clone(x.opts || {})) }));
        const r = await M.Views.stampe.generate({ items, tplId: pk.pageTemplateId, output: 'unico', toc: pk.toc !== false, pkgName: pk.name, signal: mJob.signal, onProgress: (k, n) => { if (bar) bar.style.width = Math.round((k / n) * 100) + '%'; if (msg) msg.textContent = 'Pagina ' + k + ' di ' + n; } });
        U.download(r.name, new Blob([r.bytes], { type: 'application/pdf' }));
        UI.toast('Report mensile pronto: ' + r.pages + ' pagine.', 'ok');
      } catch (e) {
        UI.toast(mJob.signal.cancelled ? 'Report annullato.' : 'PDF non generato: ' + e.message, mJob.signal.cancelled ? 'info' : 'bad');
      } finally { mJob = null; if (box) box.hidden = true; if (btn) btn.hidden = false; }
    },
    mReportStop() { if (mJob) mJob.signal.cancelled = true; },
    mReceivePick() { const f = document.getElementById('m-recv'); if (f) f.click(); },
    /* Invia avanzamento: file meridian-campo con le foto già ridotte; si condivide o, se manca la condivisione, si scarica */
    async mSend(el) {
      const p = S.confirmed(), all = !!(el && el.getAttribute('data-all'));
      const list = toSend(p, all);
      if (!list.length) { UI.toast('Nessun inserimento da mandare.', 'info'); return; }
      const photo = async (ph) => {
        if (!ph.photoId || !M.Storage) return ph;
        const b = await M.Storage.getAsset(ph.photoId).catch(() => null); if (!b) return { date: ph.date };
        const src = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); });
        return src ? { src, date: ph.date } : { date: ph.date };
      };
      const entries = [];
      for (const e of list) {
        const x = U.clone(e); delete x.sentAt; delete x.onPc;
        x.byName = (S.db.users.find((u) => u.id === e.by) || {}).name || e.by;
        x.actCode = (p.activities.find((a) => a.id === e.actId) || {}).code || '';
        x.photos = await Promise.all((e.photos || []).map(photo));
        entries.push(x);
      }
      const at = U.nowStamp();
      const dati = { format: 'meridian-campo', version: 1, project: { id: p.id, code: p.code }, by: S.user().name, at, entries };
      const name = U.slug(p.code) + '_avanzamento_' + U.isoOf(U.todayDn()) + '.json';
      const blob = new Blob([JSON.stringify(dati)], { type: 'application/json' });
      let file = null; try { file = new File([blob], name, { type: 'application/json' }); } catch (e) { file = null; }
      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Avanzamento ' + p.code }); } catch (e) { if (e && e.name === 'AbortError') { UI.toast('Invio annullato: gli inserimenti restano da mandare.', 'info'); return; } U.download(name, blob); }
      } else U.download(name, blob);
      /* segna come mandati: nel progetto e nella coda */
      const ids = new Set(list.map((e) => e.id));
      (p.progress || []).forEach((e) => { if (ids.has(e.id)) e.sentAt = at; });
      const ob = S.outbox(); ob.forEach((x) => { if (x.entry && ids.has(x.entry.id)) x.entry.sentAt = at; }); S.setOutbox(ob);
      S.save();
      UI.toast(list.length + (list.length === 1 ? ' inserimento mandato' : ' inserimenti mandati') + ' nel file ' + name + '.', 'ok');
      M.App.render(true);
    },
    mFieldOpen(el) { S.ui.mAct = el.getAttribute('data-id') || null; S.saveUi(); M.App.render(); window.scrollTo(0, 0); },
    mUpdate(el) { S.ui.mTab = 'avanzamento'; S.ui.mAct = el.getAttribute('data-id'); S.saveUi(); M.App.render(); window.scrollTo(0, 0); }
  });
  /* Ricevi progetto: sostituisce il progetto con lo stesso id (bozze e coda restano) o lo aggiunge e lo apre */
  M.C.mReceive = async function (el) {
    const f = el.files && el.files[0]; if (!f) return;
    try {
      let dati; try { dati = JSON.parse(await U.readFile(f, true)); } catch (e) { throw new Error('il file non contiene dati leggibili'); }
      const r = await M.Transfer.receiveProject(dati);
      const p = r.project, n = p.activities.filter((a) => a.type !== 'wbs').length;
      S.ui.mAct = null; S.ui.mOpen = null; S.saveUi();
      UI.toast(p.code + ' ricevuto: ' + low('dataDate') + ' ' + U.fd(p.dataDate) + ', ' + n + ' attività.', 'ok');
      M.App.render();
    } catch (e) { UI.toast('Progetto non ricevuto: ' + e.message, 'bad'); }
    el.value = '';
  };
  M.C.mAssist = function (el) { S.ui.assist = Object.assign({}, S.ui.assist, { promptId: el.value }); S.saveUi(); };
  M.C.mFocus = function (el) { S.ui.mFocus = el.value; S.ui.mOpen = null; S.saveUi(); M.App.render(); };
  /* ricerca: filtra le righe già disegnate, senza ridisegnare (il campo tiene il focus) */
  M.I.mSearch = function (el) {
    S.ui.mQ = el.value; S.saveUi();
    const q = String(el.value || '').trim().toLowerCase(); let n = 0;
    document.querySelectorAll('.mlist > li[data-q]').forEach((li) => { const ok = !q || li.getAttribute('data-q').includes(q); li.hidden = !ok; if (ok) n++; });
    const none = document.querySelector('.mempty[data-none]'); if (none) none.hidden = n > 0;
  };
  M.C.mProject = function (el) { if (S.preview) { UI.toast('C\'è un\'anteprima aperta su computer: viene mostrata la versione confermata.', 'info'); } S.db.activeProject = el.value; S.save(); M.App.render(); };
})(window.M = window.M || {});
