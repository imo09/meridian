/* meridian - 06 Avanzamento: ciclo di aggiornamento, inserimento con validazione, approvazioni da campo, finestra, offline */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);
  const STEPS = () => ['Copia datata in BKG', 'Nuova ' + low('dataDate'), 'Dati dal cantiere', 'Schedula F9', L('periodStore'), 'Confronto ' + low('baseline')];

  const laborAct = (a) => U.sum((a.assign || []).filter((x) => { const r = S.res(x.resId); return r && r.type === 'Labor'; }), (x) => x.act || 0);
  const laborStored = (a) => U.sum((a.assign || []).filter((x) => { const r = S.res(x.resId); return r && r.type === 'Labor'; }), (x) => x.storedAct || 0);
  function periodOf(dn) { return (S.db.periods || []).find((f) => U.dnOf(f.start) <= dn && U.dnOf(f.end) >= dn); }

  /* controlli prima della conferma di un inserimento */
  function validate(p, a, v, DD) {
    const out = [];
    if (a.type === 'loe') { v = Object.assign({}, v, { rd: v.finished ? 0 : 1, pct: 0 }); }
    const as = v.as ? U.dnOf(v.as) : null, af = v.af ? U.dnOf(v.af) : null;
    if (v.started && !as) out.push({ lvl: 'bad', t: 'Spuntata come iniziata ma senza data di inizio reale' });
    if (as !== null && as > DD) out.push({ lvl: 'bad', t: L('as') + ' ' + U.fd(as) + ' oltre la ' + low('dataDate') + ' ' + U.fd(DD) });
    if (af !== null && af > DD) out.push({ lvl: 'bad', t: L('af') + ' ' + U.fd(af) + ' oltre la ' + low('dataDate') });
    if (af !== null && as !== null && af < as) out.push({ lvl: 'bad', t: L('af') + ' prima dell\'inizio' });
    if (v.finished && !af) out.push({ lvl: 'bad', t: 'Spuntata come finita ma senza data di fine reale' });
    if (v.pct >= 100 && !v.finished) out.push({ lvl: 'warn', t: '% al 100 ma attività non finita' });
    if (v.finished && v.rd > 0) out.push({ lvl: 'warn', t: 'Finita ma con ' + low('rd') + ' ' + v.rd + ' g' });
    if (!v.finished && v.started && v.rd === 0) out.push({ lvl: 'warn', t: 'Rimanente 0 ma non finita' });
    if (v.pct > 0 && !v.started) out.push({ lvl: 'bad', t: '% maggiore di zero su attività non iniziata' });
    if (v.started && as !== null) {
      (p.rels || []).filter((r) => r.succ === a.id).forEach((r) => {
        const pr = p.activities.find((x) => x.id === r.pred); if (!pr) return;
        if (r.type === 'FS' && (!pr.af || U.dnOf(pr.af) >= as) && pr.type !== 'start') out.push({ lvl: 'warn', t: 'Fuori sequenza: ' + pr.code + ' non era finita' });
        if (r.type === 'SS' && (!pr.as || U.dnOf(pr.as) > as)) out.push({ lvl: 'warn', t: 'Fuori sequenza: ' + pr.code + ' non era iniziata' });
      });
    }
    return out;
  }
  const curVals = (a) => ({ started: !!a.as, as: a.as || '', finished: !!a.af, af: a.af || '', pct: Number(a.pct) || 0, rd: a.af ? 0 : a.as ? (a.rd !== undefined ? a.rd : a.od) : a.od });

  /* finestra di inserimento da campo */
  function windowInfo(p, at) {
    const st = S.S().window || { before: 5, after: 3 };
    const t = at ? U.dnOf(at.slice(0, 10)) : U.todayDn();
    const DD = U.dnOf(p.dataDate);
    const next = U.dnOf(p.nextCutoff || U.isoOf(U.lastOfMonth(DD + 1)));
    const cut = Math.abs(t - DD) <= Math.abs(t - next) ? DD : next;
    const from = cut - st.before, to = cut + st.after;
    return { open: t >= from && t <= to, cut, from, to, today: t };
  }

  function stepper(p) {
    const cur = p.cycleStep || 1;
    return '<ol class="stepper" aria-label="Passi del ciclo di aggiornamento">' + STEPS().map((t, i) => { const n = i + 1; return '<li class="' + (n < cur ? 'done' : n === cur ? 'now' : '') + '"' + (n === cur ? ' aria-current="step"' : '') + '><button type="button" data-a="cycleGo" data-n="' + n + '"><span class="dot">' + (n < cur ? UI.ic('check', 14) : n) + '</span>' + esc(t) + '</button></li>'; }).join('') + '</ol>';
  }

  function stepPanel(ctx) {
    const p = ctx.p, cur = p.cycleStep || 1, can = S.can('approve');
    const DD = U.dnOf(p.dataDate);
    const per = periodOf(DD);
    if (cur === 1) return '<div class="stepbox"><p>Prima di aggiornare, salva una copia datata del programma corrente nel nodo BKG: servirà per il confronto cut-off contro cut-off.</p><button type="button" class="btn-p" data-a="cycleCopy"' + (can ? '' : ' disabled') + '>Crea copia ' + esc(p.work + '_' + p.dataDate) + '</button> <button type="button" class="btn" data-a="cycleNext">Già fatta, avanti</button></div>';
    if (cur === 2) { const next = p.nextCutoff || U.isoOf(U.lastOfMonth(DD + 1)); return '<div class="stepbox"><p>Sposta la ' + low('dataDate') + ' alla fine del periodo da aggiornare. ' + L('dataDate') + ' attuale: <b>' + U.fd(DD) + '</b>.</p><label class="lbl">Nuova ' + low('dataDate') + ' <input class="inp sm" type="date" id="cy-dd" value="' + next + '"></label> <button type="button" class="btn-p" data-a="cycleDD"' + (can ? '' : ' disabled') + '>Imposta</button> <button type="button" class="btn" data-a="cycleNext">Mantieni ' + U.fd(DD) + '</button></div>'; }
    if (cur === 3) { const pend = (p.progress || []).filter((x) => x.status === 'Inviato').length; return '<div class="stepbox"><p>Inserisci o approva i dati del cantiere alla ' + low('dataDate') + '. Inserimenti da campo in attesa: <b>' + (pend ? M.Links.num(String(pend), 'pend') : '0') + '</b>.</p><button type="button" class="btn-p" data-a="cycleNext">Dati completi, avanti</button></div>'; }
    if (cur === 4) return '<div class="stepbox"><p>Premi Schedula nella barra in alto (F9) e leggi il log prima di andare avanti.</p><button type="button" class="btn-p" data-a="cycleF9"' + (S.can('schedule') ? '' : ' disabled') + '>Schedulato, avanti</button> <a class="btn" href="#/schedula">Apri il log</a></div>';
    if (cur === 5) { const ok = per && U.dnOf(per.end) === DD && !p.dirty; return '<div class="stepbox"><p>Storicizza il periodo <b>' + esc(per ? per.name : '-') + '</b>: salva ' + UI.term('ev') + ', ' + UI.term('ac') + ', ' + UI.term('pv') + ' e le ore del periodo. ' + (ok ? '' : '<b class="neg">Si attiva dopo F9, quando ' + low('dataDate') + ' e fine periodo coincidono.</b>') + '</p><button type="button" class="btn-p" data-a="storePeriod"' + (ok && can ? '' : ' disabled') + '>Storicizza ' + esc(per ? per.name : '') + '</button> ' + UI.i('storePeriod') + ' <button type="button" class="btn" data-a="cycleNext">Salta</button></div>'; }
    return '<div class="stepbox"><p>' + fill('Confronta il programma aggiornato con la {~baseline} e con la {~cutoff|esteso} precedente, poi monitora le soglie.') + '</p><a class="btn-p" href="#/controllo">Apri Controllo</a> <button type="button" class="btn" data-a="cycleRestart">Nuovo ciclo</button></div>';
  }

  function entryTable(ctx) {
    const p = ctx.p, DD = U.dnOf(p.dataDate);
    const canP = S.can('progress');
    const per = periodOf(DD);
    const pend = new Set((p.progress || []).filter((x) => x.status === 'Inviato').map((x) => x.actId));
    const list = p.activities.filter((a) => {
      if (a.type === 'wbs' || M.CPM.isMile(a) && a.af) return false;
      if (a.as && !a.af) return true;
      if (pend.has(a.id)) return true;
      const r = ctx.s.acts[a.id]; if (!r || a.af) return false;
      return r.es <= DD + 30 && r.es >= DD - 30;
    });
    let errs = 0;
    const rows = list.map((a) => {
      const v = curVals(a);
      const iss = validate(p, a, v, DD);
      const fieldE = (p.progress || []).find((x) => x.actId === a.id && x.status === 'Inviato');
      const fe = fieldE ? validate(p, a, Object.assign(curVals(a), fieldE.values, { finished: !!fieldE.values.af }), DD) : [];
      if (iss.some((x) => x.lvl === 'bad') || fe.some((x) => x.lvl === 'bad')) errs++;
      const loe = a.type === 'loe';
      const d = canP ? '' : ' disabled';
      const thisPer = laborAct(a) - laborStored(a);
      return '<tr data-ctx="act" data-id="' + esc(a.id) + '"><td><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + ((a.rev || []).length ? ' <button type="button" class="lnk small" data-a="revQtyOpen" data-id="' + esc(a.id) + '">Quantità eseguite</button>' : '') + '</td><td><div class="inl"><label class="ck"><input type="checkbox" data-c="pe" data-id="' + esc(a.id) + '" data-k="started"' + (a.as ? ' checked' : '') + d + ' aria-label="' + esc(a.code) + ' iniziata"></label>' + (a.as ? '<input class="inp sm" type="date" value="' + a.as + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="as"' + d + (U.dnOf(a.as) > DD ? ' aria-invalid="true"' : '') + ' aria-label="' + esc(a.code) + ' inizio reale">' : '') + '</div></td><td><div class="inl"><label class="ck"><input type="checkbox" data-c="pe" data-id="' + esc(a.id) + '" data-k="finished"' + (a.af ? ' checked' : '') + (a.as ? d : ' disabled') + ' aria-label="' + esc(a.code) + ' finita"></label>' + (a.af ? '<input class="inp sm" type="date" value="' + a.af + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="af"' + d + '>' : '') + '</div></td><td>' + (loe ? 'da legami' : (a.steps && a.steps.length && a.stepsDrive !== false) || a.pctType === 'qty' ? U.pct(M.Costs.actPct(a, ctx.s.acts[a.id], S.db)) + ' <span class="muted small">calc.</span>' : '<input class="inp xs" type="number" min="0" max="100" step="0.01" value="' + v.pct + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="pct"' + d + ' aria-label="' + esc(a.code) + ' percentuale">') + '</td><td>' + (loe ? 'da legami' : '<input class="inp xs" type="number" min="0" value="' + (v.rd || 0) + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="rd"' + (a.as && !a.af ? d : ' disabled') + ' aria-label="' + esc(a.code) + ' rimanente">') + '</td><td><input class="inp xs" type="number" min="0" value="' + U.round2(laborAct(a)) + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="actH"' + ((a.assign || []).some((x) => (S.res(x.resId) || {}).type === 'Labor') ? d : ' disabled') + ' aria-label="' + esc(a.code) + ' ore effettive"></td><td><input class="inp xs" type="number" value="' + U.round2(thisPer) + '" data-c="pe" data-id="' + esc(a.id) + '" data-k="perH"' + ((a.assign || []).some((x) => (S.res(x.resId) || {}).type === 'Labor') ? d : ' disabled') + ' aria-label="' + esc(a.code) + ' ore del periodo"></td><td>' + (iss.length ? iss.map((x) => UI.chip(x.t, x.lvl)).join(' ') : UI.chip('Coerente', 'ok')) + (fieldE ? ' ' + UI.chip('inserimento da campo in attesa', fe.some((x) => x.lvl === 'bad') ? 'bad' : 'info') : '') + '</td></tr>';
    });
    return { html: UI.table(['Attività', L('started'), L('finished'), L('physPct'), L('rd') + ' (g)', 'Ore ' + M.Lex.low(L('actual')), 'Questo periodo (h)', 'Verifica'], rows, { empty: 'Nessuna attività da aggiornare nel periodo', scroll: true, cls: 'pent' }), errs, per };
  }

  function fieldEntries(ctx) {
    const p = ctx.p, DD = U.dnOf(p.dataDate);
    const can = S.can('approve');
    /* dai contatori: ?stato=Inviato mostra solo gli inserimenti in attesa */
    const only = M.App.route().params.stato || '';
    const list = (p.progress || []).filter((e) => !only || e.status === only).sort((a, b) => (a.at < b.at ? 1 : -1));
    const outbox = S.outbox().filter((x) => x.projectId === p.id);
    const rows = list.map((e) => {
      const a = ctx.byId.get(e.actId); if (!a) return '';
      const v = Object.assign(curVals(a), e.values, { finished: !!e.values.af, started: e.values.started !== undefined ? e.values.started : !!e.values.as });
      const iss = validate(p, a, v, DD);
      const u = S.db.users.find((x) => x.id === e.by) || { name: e.byName || e.by };
      const w = windowInfo(p, e.at);
      return '<tr data-ctx="act" data-id="' + esc(a.id) + '"><td><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + '</td><td>' + esc(u.name) + '<br><span class="small muted">' + U.fts(e.at) + '</span></td><td class="small">' + (v.as ? 'inizio ' + U.fd(v.as) + '<br>' : '') + (v.af ? 'fine ' + U.fd(v.af) + '<br>' : '') + '% ' + U.num(v.pct) + ', rim. ' + (v.rd || 0) + ' g</td><td class="small fnote">' + (e.note ? '<span class="two" title="' + esc(e.note) + '">' + esc(e.note) + '</span>' : '') + (e.photos && e.photos.length ? '<div class="thumbs">' + e.photos.map((ph) => '<img ' + (ph.photoId ? 'data-asset="' + esc(ph.photoId) + '"' : 'src="' + ph.src + '"') + ' alt="Foto del ' + U.fd(ph.date) + '" title="Foto del ' + U.fd(ph.date) + '">').join('') + '</div>' : '') + '</td><td class="fchk">' + (w.open ? '' : UI.chip('fuori finestra: proposta', 'warn') + ' ') + (iss.length ? iss.map((x) => '<span class="chip wrap ' + x.lvl + '">' + esc(x.t) + '</span>').join(' ') : UI.chip('Coerente', 'ok')) + '</td><td>' + UI.chip(e.status, e.status === 'Approvato' ? 'ok' : e.status === 'Respinto' ? 'bad' : e.status === 'Bozza' ? 'neutral' : 'info') + (e.reason ? '<br><span class="small">' + esc(e.reason) + '</span>' : '') + '</td><td class="ra">' + (e.status === 'Inviato' && can ? '<button type="button" class="btn sm" data-a="peApprove" data-id="' + e.id + '"' + (iss.some((x) => x.lvl === 'bad') ? ' disabled title="Correggi gli errori prima di approvare"' : '') + '>Approva</button><button type="button" class="btn sm" data-a="peReject" data-id="' + e.id + '">Respingi</button>' : '') + '</td></tr>';
    });
    const props = (p.proposals || []).map((x) => { const u = S.db.users.find((y) => y.id === x.by) || { name: x.by }; return '<tr><td>' + esc(x.kind) + '</td><td>' + esc(x.text) + '</td><td>' + esc(u.name) + '<br><span class="small muted">' + U.fts(x.at) + '</span></td><td>' + UI.chip(x.status, x.status === 'Approvata' ? 'ok' : x.status === 'Respinta' ? 'bad' : 'info') + '</td><td class="ra">' + (x.status === 'Inviata' && S.can('schedule') ? '<button type="button" class="btn sm" data-a="propApprove" data-id="' + x.id + '">Approva</button><button type="button" class="btn sm" data-a="propReject" data-id="' + x.id + '">Respingi</button>' : '') + '</td></tr>'; });
    return UI.card('Inserimenti da campo', UI.table(['Attività', 'Da', 'Valori', 'Note e foto', 'Controlli', 'Stato', ''], rows, { cls: 'fent', empty: 'Nessun inserimento da campo', scroll: true }) + '<div class="acts">' + (can ? '<button type="button" class="btn-p" data-a="peApproveAll">Approva in blocco i coerenti</button>' : '') + (outbox.length ? '<span class="chip warn">' + outbox.length + ' in coda offline su questo dispositivo</span><button type="button" class="btn" data-a="syncOutbox">Sincronizza</button>' + UI.i('offline') : '') + '</div>', { info: 'approvals' }) +
      UI.card('Proposte di modifica dal campo', UI.table(['Tipo', 'Proposta', 'Da', 'Stato', ''], props, { empty: 'Nessuna proposta' }), { info: 'proposals' });
  }

  /* attività aperte all'inserimento da campo: in corso e prossime (entro 45 giorni dalla data date) */
  function fieldList(ctx) {
    const DD = U.dnOf(ctx.p.dataDate);
    return ctx.p.activities.filter((a) => !a.af && a.type !== 'wbs' && a.type !== 'loe' && !M.CPM.isMile(a)).filter((a) => { const r = ctx.s.acts[a.id]; return a.as || (r && r.es <= DD + 45); });
  }
  /* modulo da tablet per l'inserimento da campo */
  function fieldForm(ctx) {
    const p = ctx.p, DD = U.dnOf(p.dataDate);
    const w = windowInfo(p);
    const list = fieldList(ctx);
    const drafts = (p.progress || []).filter((x) => x.status === 'Bozza' && x.by === S.user().id);
    return '<div class="fieldhead">' + (w.open ? UI.chip('Finestra aperta fino al ' + U.fd(w.to), 'ok') : UI.chip('Finestra chiusa (' + U.fd(w.from) + ' - ' + U.fd(w.to) + '): gli inserimenti diventano proposte da approvare', 'warn')) + UI.i('window') + (navigator.onLine ? '' : UI.chip('Offline: gli inserimenti restano in coda', 'warn')) + '<span class="muted small">' + L('cutoff') + ' ' + U.fd(w.cut) + ' - inserimenti come ' + esc(S.user().name) + '</span><span class="sp"></span><button type="button" class="btn sm" data-a="phonePrepare" title="Scarica il progetto e la finestra di inserimento in un file da aprire sul telefono">' + UI.ic('phone', 15) + 'Prepara per il telefono</button>' + UI.i('fieldFile') + '</div><div class="fcards">' + list.map((a) => {
      const d = drafts.find((x) => x.actId === a.id); const v = Object.assign(curVals(a), d ? d.values : {});
      return '<form class="fcard" data-id="' + esc(a.id) + '" onsubmit="return false"><h3><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + '</h3><p class="small muted">' + (a.as ? 'In corso dal ' + U.fd(a.as) : 'Prevista dal ' + U.fd((ctx.s.acts[a.id] || {}).es)) + (d ? ' - bozza salvata' : '') + '</p>' +
        '<div class="fpair"><div><label class="tgl"><input type="checkbox" name="started"' + (v.started ? ' checked' : '') + '> Iniziata</label><label class="fld">Data inizio reale<input class="inp" type="date" name="as" value="' + esc(v.as || '') + '" max="' + U.isoOf(DD) + '"></label></div>' +
        '<div><label class="tgl"><input type="checkbox" name="finished"' + (v.finished ? ' checked' : '') + '> Finita</label><label class="fld">Data fine reale<input class="inp" type="date" name="af" value="' + esc(v.af || '') + '" max="' + U.isoOf(DD) + '"></label></div></div>' +
        '<div class="grid2"><label class="fld">' + L('physPct') + '<input class="inp" type="number" name="pct" min="0" max="100" step="1" value="' + v.pct + '" inputmode="decimal"></label><label class="fld">Giorni rimanenti<input class="inp" type="number" name="rd" min="0" value="' + (v.rd || 0) + '" inputmode="numeric"></label></div>' +
        '<label class="fld">Nota<textarea class="inp" name="note" rows="2" placeholder="Cosa è successo nel periodo">' + esc(d ? d.note || '' : '') + '</textarea></label><div class="fld"><span>Foto</span>' + UI.file('', { name: 'photo', accept: 'image/*', capture: 'environment', label: 'Scegli una foto' }) + '</div>' +
        '<div class="acts"><button type="button" class="btn" data-a="feDraft">Salva bozza</button><button type="button" class="btn-p" data-a="feCheck">Controlla e invia</button><button type="button" class="btn sm" data-a="fePropose">Proponi modifica</button></div></form>';
    }).join('') + '</div>';
  }

  /* modulo da campo sul telefono: elenco delle attività aperte, poi una scheda per attività con Bozza e Invia */
  function phoneField(ctx) {
    const p = ctx.p, DD = U.dnOf(p.dataDate), w = windowInfo(p);
    const can = S.role().caps.includes('progress');
    const queue = S.outbox().filter((x) => x.projectId === p.id).length;
    const mine = (p.progress || []).filter((x) => x.by === S.user().id);
    const head = '<section class="mcd mfh"><p class="ey">Finestra di inserimento ' + UI.i('window') + '</p><p>' + (w.open ? UI.chip('Aperta', 'ok') + ' fino al ' + U.fd(w.to) : UI.chip('Chiusa', 'warn') + ' (' + U.fd(w.from) + ' - ' + U.fd(w.to) + '): gli inserimenti diventano proposte') + '</p>' +
      '<p class="m2">' + L('cutoff') + ' ' + U.fd(w.cut) + ' - inserimenti come ' + esc(S.user().name) + '</p>' +
      (navigator.onLine ? '' : '<p>' + UI.chip('Senza connessione', 'warn') + ' gli invii restano in coda</p>') + (queue ? '<p class="mq">' + UI.ic('wifiOff', 16) + '<b>' + queue + ' in coda</b>: ' + (navigator.onLine ? '<button type="button" class="lnk" data-a="syncOutbox">invia ora</button>' : 'partono al ritorno della rete') + '</p>' : '') + '</section>';
    if (!can) return head + '<p class="mempty">Il tuo ruolo non permette inserimenti da campo.</p>';
    const list = fieldList(ctx);
    const a = list.find((x) => x.id === S.ui.mAct);
    if (!a) {
      const st = (x) => { const e = mine.filter((y) => y.actId === x.id).sort((y, z) => (y.at < z.at ? 1 : -1))[0]; return e ? UI.chip(e.status === 'Bozza' ? 'Bozza' : e.status, e.status === 'Bozza' ? 'neutral' : e.status === 'Respinto' ? 'bad' : e.status === 'Approvato' ? 'ok' : 'info') : ''; };
      return head + '<h2 class="mh">Attività da aggiornare</h2>' + (list.length ? '<ul class="mlist">' + list.map((x) => { const r = ctx.s.acts[x.id] || {}; return '<li><button type="button" class="mrow" data-a="mFieldOpen" data-id="' + esc(x.id) + '"><i style="background:' + (x.as ? 'var(--g-actual)' : 'var(--g-remaining)') + '" aria-hidden="true"></i><span class="mt"><span class="m1">' + '<span class="mono">' + esc(x.code) + '</span> ' + esc(x.name) + '</span><span class="m2">' + (x.as ? 'In corso dal ' + U.fd(x.as) + ' - ' + U.pct(Number(x.pct) || 0) : 'Prevista dal ' + U.fd(r.es)) + '</span></span><span class="mr">' + st(x) + UI.ic('chevR', 18) + '</span></button></li>'; }).join('') + '</ul>' : '<p class="mempty">Nessuna attività in corso o prossima: niente da aggiornare in questo periodo.</p>');
    }
    const d = mine.find((x) => x.status === 'Bozza' && x.actId === a.id);
    const v = Object.assign(curVals(a), d ? d.values : {});
    const r = ctx.s.acts[a.id] || {};
    return '<button type="button" class="btn mback" data-a="mFieldOpen" data-id="">' + UI.ic('chevL', 18) + 'Tutte le attività</button>' +
      '<form class="mcd mform" data-id="' + esc(a.id) + '" onsubmit="return false"><h2 class="mh"><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + '</h2><p class="m2">' + (a.as ? 'In corso dal ' + U.fd(a.as) : 'Prevista dal ' + U.fd(r.es)) + (d ? ' - bozza salvata' : '') + '</p>' +
      '<div class="mgrid"><label class="fld">' + L('as') + '<input class="inp" type="date" name="as" value="' + esc(v.as || '') + '" max="' + U.isoOf(DD) + '"></label><label class="fld">' + L('af') + '<input class="inp" type="date" name="af" value="' + esc(v.af || '') + '" max="' + U.isoOf(DD) + '"></label></div>' +
      '<div class="fld">' + L('physPct') + '<div class="mpct"><input type="range" name="pctr" min="0" max="100" step="1" value="' + v.pct + '" aria-label="' + esc(L('physPct')) + ' (cursore)"><input class="inp" type="number" name="pct" min="0" max="100" step="1" value="' + v.pct + '" inputmode="decimal" aria-label="' + esc(L('physPct')) + '"></div></div>' +
      '<label class="fld">' + L('rd') + ' (giorni)<input class="inp" type="number" name="rd" min="0" value="' + (v.rd || 0) + '" inputmode="numeric"></label>' +
      '<label class="fld">Nota<textarea class="inp" name="note" rows="3" placeholder="Cosa è successo nel periodo">' + esc(d ? d.note || '' : '') + '</textarea></label>' +
      '<div class="fld"><span>Foto</span>' + UI.file('', { name: 'photo', accept: 'image/*', capture: 'environment', label: 'Scegli una foto' }) + '</div>' +
      '<div class="mact"><button type="button" class="btn" data-a="feDraft">Salva bozza</button><button type="button" class="btn-p" data-a="feCheck">' + UI.ic('check', 18) + 'Invia</button></div></form>';
  }

  /* file del telefono (meridian-campo): controllo riga per riga prima dell'importazione */
  const valText = (v) => [v.as ? 'inizio ' + U.fd(v.as) : '', v.af ? 'fine ' + U.fd(v.af) : '', U.pct(Number(v.pct) || 0), 'rim. ' + (v.rd || 0) + ' g'].filter(Boolean).join(', ');
  function fieldFileCheck(dati) {
    if (!dati || dati.format !== 'meridian-campo') throw new Error('il file non è un avanzamento dal telefono');
    if (dati.version !== 1) throw new Error('versione del file non supportata (' + dati.version + ', attesa 1)');
    const pj = dati.project || {};
    const p = S.proj(pj.id);
    const rows = (dati.entries || []).map((e) => {
      const issues = [];
      const a = p ? p.activities.find((x) => x.id === e.actId) : null;
      if (!p) issues.push({ lvl: 'bad', t: 'progetto diverso: ' + (pj.code || pj.id || '?') + ' non è in questo archivio' });
      else if (!a) issues.push({ lvl: 'bad', t: 'attività mancante' + (e.actCode ? ' (' + e.actCode + ')' : '') });
      else if ((p.progress || []).some((x) => x.id === e.id)) issues.push({ lvl: 'bad', t: 'già importato' });
      let before = '', after = '';
      if (a) {
        const v = Object.assign(curVals(a), e.values || {}, { finished: !!(e.values || {}).af, started: (e.values || {}).started !== undefined ? e.values.started : !!(e.values || {}).as });
        before = valText(curVals(a)); after = valText(v);
        if (!issues.length) {
          if (!windowInfo(p, e.at).open) issues.push({ lvl: 'warn', t: 'fuori finestra: diventa una proposta' });
          validate(p, a, v, U.dnOf(p.dataDate)).forEach((x) => issues.push(x));
        }
      } else after = valText(e.values || {});
      const ok = !issues.some((x) => x.lvl === 'bad');
      return { e, a, code: a ? a.code : e.actCode || e.actId, name: a ? a.name : '', before, after, issues, ok };
    });
    return { p, rows, valid: rows.filter((r) => r.ok).length };
  }
  /* aggiunge gli inserimenti validi come Inviato, con origine campo-file; nessuna modifica al programma prima dell'approvazione */
  function fieldFileImport(dati, name) {
    const chk = fieldFileCheck(dati);
    const p = chk.p; if (!p) return { added: 0, rows: chk.rows };
    const ok = chk.rows.filter((r) => r.ok);
    if (!ok.length) return { added: 0, rows: chk.rows };
    p.progress = p.progress || [];
    ok.forEach((r) => {
      const e = U.clone(r.e); delete e.sentAt; delete e.onPc; delete e.actCode;
      p.progress.push(Object.assign(e, { status: 'Inviato', origin: 'campo-file', importedAt: U.nowStamp(), outOfWindow: !windowInfo(p, e.at).open }));
    });
    S.addLog(p, { label: 'Inserimenti da campo dal file' + (name ? ' ' + name : '') + ': ' + ok.length + ' (' + ok.map((r) => r.code).join(', ') + ')', origin: 'import', changes: ok.map((r) => ({ type: 'act', id: r.a.id, code: r.a.code, field: 'Inserimento da campo', before: r.before, after: r.after })) });
    S.save();
    S.emit('change');
    return { added: ok.length, rows: chk.rows };
  }

  M.Views.avanzamento = {
    title: 'Avanzamento',
    render() {
      const ctx = VH.ctx(); const p = ctx.p;
      const sub = M.App.route().sub;
      const field = S.user().role === 'field' || sub === 'campo';
      const tab = field ? 'campo' : sub;
      const DD = U.dnOf(p.dataDate);
      const et = entryTable(ctx);
      const per = et.per;
      const oos = (ctx.s.log || []).filter((l) => l.code === 'oos');
      const after = (ctx.s.log || []).filter((l) => l.code === 'actdd');
      const pend = (p.progress || []).filter((x) => x.status === 'Inviato').length;
      const bkg = S.projects((x) => x.status === 'BKG' && x.work === p.work && x.dataDate === p.dataDate).length > 0;
      const remBefore = p.activities.filter((a) => !a.af && ctx.s.acts[a.id] && ctx.s.acts[a.id].rs !== null && ctx.s.acts[a.id].rs !== undefined && ctx.s.acts[a.id].rs <= DD && ctx.s.acts[a.id].dur > 0).length;
      const autoOn = S.db.resources.some((r) => r.autoActuals);
      const checks = [[bkg || (p.cycleStep || 1) > 1, fill('Copia datata nel nodo BKG con i riferimenti ({~baseline}) inclusi')], [!after.length, after.length ? '<b>Date reali oltre la ' + low('dataDate') + ':</b> ' + after.map((l) => esc((ctx.byId.get(l.actId) || {}).code)).join(', ') : 'Date reali entro la ' + low('dataDate')], [!remBefore, 'Date rimanenti dopo la ' + low('dataDate')], [p.activities.filter((a) => a.as && !a.af).every((a) => (a.pctType || 'phys') !== 'dur'), 'Percentuali stimate in cantiere, non dal tempo trascorso'], [!autoOn, 'Calcolo automatico delle ore effettive spento: con i ' + low('fperiods') + ' le ore del periodo si inseriscono a mano'], [!pend, pend ? '<b>' + M.Links.num(pend + ' inserimenti da campo', 'pend') + '</b> in attesa di approvazione' : 'Nessun inserimento da campo in attesa']];
      const perH = U.sum(p.activities, (a) => laborAct(a) - laborStored(a));
      const SUB = { ciclo: 'Gli stessi passi a ogni ' + low('cutoff') + ', nello stesso ordine.', inserimento: 'Avanzamento del periodo, inserimenti dal campo e proposte da approvare.', campo: 'L\'inserimento come lo vede chi lavora sul campo.' };
      const head = UI.head({ info: tab === 'ciclo' ? 'cycle' : '', sub: SUB[tab] || SUB.ciclo, acts: '<button type="button" class="btn" data-a="pasteProgress">' + UI.ic('paste') + 'Importa foglio di cantiere</button>' });
      if (tab === 'campo') return head + UI.card('Inserimento da campo', fieldForm(ctx), { info: 'progressEntry' });
      if (tab === 'inserimento') return head + UI.card('Attività da aggiornare nel periodo ' + (per ? U.fd(per.start) + ' - ' + U.fd(per.end) : ''), et.html + '<p class="help">Ordine di inserimento: spunta, data, percentuale, ' + low('rd') + ', ore. Le ore ' + low('actual') + ' e Questo periodo si aggiornano a vicenda. ' + (S.S().recalcMode === 'preview' ? 'In modalità Anteprima ogni inserimento ricalcola subito.' : 'Le date cambiano con F9.') + '</p>', { info: 'progressEntry', tools: UI.chip('In corso o previste entro 30 g dalla ' + low('dataDate'), 'info') + (et.errs ? UI.chip(et.errs + (et.errs === 1 ? ' errore' : ' errori'), 'bad') : UI.chip('nessun errore', 'ok')) }) +
        fieldEntries(ctx);
      return head + stepper(p) + UI.card('Passo ' + (p.cycleStep || 1) + ': ' + STEPS()[(p.cycleStep || 1) - 1], stepPanel(ctx)) +
        '<div class="row eq">' + UI.card('Controlli prima di F9', '<ul class="checks">' + checks.map(([ok, t]) => '<li class="' + (ok ? 'ok' : 'bad') + '">' + UI.ic(ok ? 'check' : 'alert', 16) + '<span>' + t + '</span></li>').join('') + '</ul><div class="acts"><button type="button" class="btn" data-a="storePeriod"' + (per && U.dnOf(per.end) === DD && !p.dirty && S.can('approve') && !per.stored ? '' : ' disabled') + '>Storicizza ' + esc(per ? per.name : '') + '</button></div><p class="help">Storicizza si attiva dopo F9, quando ' + low('dataDate') + ' e fine periodo coincidono.</p>', { style: 'flex:1 1 360px' }) +
        UI.card(L('fperiods'), '<dl class="kv"><dt>Calendario</dt><dd>' + esc(p.periodsCal || 'Mensile') + '</dd><dt>Periodo</dt><dd>' + (per ? esc(per.name) + ' (' + U.fd(per.start) + ' - ' + U.fd(per.end) + ')' : '-') + '</dd><dt>Stato</dt><dd>' + (per ? UI.chip(per.stored ? 'Storicizzato' : 'Da storicizzare', per.stored ? 'ok' : 'warn') : '-') + '</dd><dt>Ore del periodo</dt><dd>' + U.num(perH, 0) + ' h</dd><dt>Coincide con la ' + low('dataDate') + '</dt><dd>' + (per && U.dnOf(per.end) === DD ? 'sì' : 'no') + '</dd></dl><p class="help">' + L('periodStore') + ' salva i parziali e li azzera per il periodo successivo. Un periodo già usato non si può più dividere.</p>', { info: 'storePeriod', style: 'flex:1 1 300px' }) +
        UI.card('Fuori sequenza', (oos.length ? '<ul class="plain">' + oos.map((l) => '<li>' + esc(l.text) + '</li>').join('') + '</ul>' : '<p>Nessuna attività iniziata prima della fine del suo predecessore.</p>') + '<dl class="kv"><dt>Regola di calcolo</dt><dd>' + ({ retained: L('retained'), override: L('override'), actual: 'Date reali' })[S.S().oos] + '</dd></dl><div class="acts"><a class="btn" href="#/schedula">Cambia nelle opzioni</a></div>', { info: 'oos', style: 'flex:1 1 280px' }) +
        UI.card('Note di periodo', (p.notes || []).slice().reverse().map((n) => '<div class="note"><b>' + esc(n.by) + '</b> <span class="small muted">' + U.fts(n.at) + '</span><p>' + esc(n.text) + '</p></div>').join('') + (S.can('progress') ? '<label class="fld">Nuova nota di periodo<textarea class="inp" id="pnote" rows="2"></textarea></label><div class="acts"><button type="button" class="btn" data-a="pNoteAdd">Aggiungi</button></div>' : ''), { style: 'flex:1 1 280px' }) + '</div>';
    },
    /* errori che impediscono di approvare un inserimento (gli stessi controlli della tabella): elenco di testi, vuoto se si può approvare */
    entryErrors(id) {
      const c = S.P(); const e = (c.progress || []).find((x) => x.id === id); if (!e) return [];
      const a = c.activities.find((x) => x.id === e.actId); if (!a) return ['attività inesistente'];
      const v = Object.assign(curVals(a), e.values, { finished: !!e.values.af, started: e.values.started !== undefined ? e.values.started : !!e.values.as });
      return validate(c, a, v, U.dnOf(c.dataDate)).filter((x) => x.lvl === 'bad').map((x) => x.t);
    },
    /* approvazioni usate da questa pagina e dalla campanella: restituiscono true se la modifica è fatta */
    approveEntry(id) {
      const c = S.P(); const e = (c.progress || []).find((x) => x.id === id); if (!e) return false;
      const errs = M.Views.avanzamento.entryErrors(id);
      if (errs.length) { UI.toast('Correggi gli errori prima di approvare: ' + errs.join('; ') + '.', 'warn'); return false; }
      return S.mutate((w) => { const a = w.activities.find((x) => x.id === e.actId); if (a) { applyValues(a, e.values); if (e.note) { a.notes = a.notes || []; a.notes.push({ at: e.at, by: (S.db.users.find((u) => u.id === e.by) || {}).name || e.by, text: e.note }); } } const ee = w.progress.find((x) => x.id === id); ee.status = 'Approvato'; ee.approvedBy = S.user().name; ee.approvedAt = U.nowStamp(); }, { cap: 'approve', origin: 'campo' });
    },
    rejectEntry(id, reason) { return S.mutate((w) => { const e = w.progress.find((x) => x.id === id); e.status = 'Respinto'; e.reason = reason; }, { cap: 'approve', affects: false }); },
    approveProp(id) { return S.mutate((w) => { const x = w.proposals.find((y) => y.id === id); x.status = 'Approvata'; if (x.kind === 'durata' && x.payload) { const a = w.activities.find((y) => y.id === x.actId); if (a) Object.assign(a, x.payload); } }, { origin: 'campo' }); },
    rejectProp(id) { return S.mutate((w) => { const x = w.proposals.find((y) => y.id === id); x.status = 'Respinta'; }, { affects: false }); },
    /* valori di un inserimento da campo in una riga, es. "inizio 02/10/26, % 40,00, rim. 12 g" */
    entryText(e) {
      const v = e.values || {};
      return [v.as ? 'inizio ' + U.fd(v.as) : '', v.af ? 'fine ' + U.fd(v.af) : '', v.pct !== undefined ? '% ' + U.num(v.pct) : '', v.rd !== undefined ? 'rim. ' + v.rd + ' g' : ''].filter(Boolean).join(', ');
    },
    syncOutbox(auto) {
      const ob = S.outbox(); if (!ob.length) return;
      if (!navigator.onLine) { if (!auto) UI.toast('Ancora offline: la coda verrà sincronizzata al ritorno della rete.', 'warn'); return; }
      let n = 0;
      ob.forEach((e) => { const p = S.proj(e.projectId); if (!p) return; const w = windowInfo(p, e.at); p.progress = p.progress || []; p.progress.push(Object.assign({}, e.entry, { outOfWindow: !w.open, synced: U.nowStamp() })); n++; });
      S.setOutbox([]); S.save(); UI.toast(n + ' inserimenti sincronizzati e validati con l\'ora in cui sono stati fatti.', 'ok'); M.App.render(true);
    },
    validate, curVals, windowInfo, fieldList, phoneField, fieldFileCheck, fieldFileImport, valText
  };

  function readForm(form) {
    const f = (n) => form.querySelector('[name="' + n + '"]');
    /* sul telefono non ci sono le caselle Iniziata e Finita: valgono le date */
    const ck = (n, alt) => (f(n) ? f(n).checked : alt);
    const v = { started: ck('started', !!f('as').value), as: f('as').value, finished: ck('finished', !!f('af').value), af: f('af').value, pct: Number(f('pct').value) || 0, rd: Number(f('rd').value) || 0 };
    if (!v.started) { v.as = ''; v.pct = 0; }
    if (v.finished) { v.rd = 0; v.pct = 100; } else v.af = '';
    return { v, note: f('note').value, file: f('photo').files && f('photo').files[0] };
  }
  function shrink(file) {
    return new Promise((res) => {
      if (!file) { res(null); return; }
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); if (M.Storage && S.useIdb && c.toBlob) c.toBlob((b) => res(b ? { blob: b } : { src: c.toDataURL('image/jpeg', 0.6) }), 'image/jpeg', 0.6); else res({ src: c.toDataURL('image/jpeg', 0.6) }); };
      img.onerror = () => res(null); img.src = url;
    });
  }
  function saveEntry(form, status) {
    const id = form.getAttribute('data-id'); const r = readForm(form);
    /* foto nuove nell'archivio delle immagini: nei dati resta solo photoId */
    return shrink(r.file).then((ph) => (ph && ph.blob ? M.Storage.putAsset(ph.blob, { kind: 'foto', actId: id }).then((photoId) => ({ photoId })).catch(() => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res({ src: fr.result }); fr.onerror = () => res(null); fr.readAsDataURL(ph.blob); })) : ph)).then((ph) => {
      const entry = { id: U.uid('pg'), actId: id, by: S.user().id, at: U.nowStamp(), status, values: r.v, note: r.note, photos: ph ? [Object.assign(ph, { date: U.isoOf(U.todayDn()) })] : [] };
      const p = S.confirmed();
      /* sul telefono, dopo l'invio si torna all'elenco */
      if (status === 'Inviato' && M.App.isPhone()) { S.ui.mAct = null; S.saveUi(); }
      if (!navigator.onLine && status === 'Inviato') { const ob = S.outbox(); ob.push({ projectId: p.id, at: entry.at, entry }); S.setOutbox(ob); p.progress = (p.progress || []).filter((x) => !(x.status === 'Bozza' && x.actId === id && x.by === entry.by)); S.save(); UI.toast('Sei offline: inserimento messo in coda. Verrà validato alla sincronizzazione.', 'warn'); M.App.render(true); return; }
      p.progress = (p.progress || []).filter((x) => !(x.status === 'Bozza' && x.actId === id && x.by === entry.by));
      const w = windowInfo(p);
      if (status === 'Inviato' && !w.open) entry.outOfWindow = true;
      p.progress.push(entry); S.save();
      UI.toast(status === 'Bozza' ? 'Bozza salvata.' : 'Inviato al pianificatore' + (entry.outOfWindow ? ' come proposta (fuori finestra).' : '.'), 'ok');
      M.App.render(true);
    });
  }
  function applyValues(a, v) {
    if (v.started) { a.as = v.as || a.as; } else { delete a.as; delete a.af; }
    if (v.finished && v.af) { a.af = v.af; a.rd = 0; a.pct = 100; } else { delete a.af; if (a.as) a.rd = v.rd; }
    if (v.pct !== undefined && !(a.steps && a.steps.length && a.stepsDrive !== false)) a.pct = v.pct;
  }

  Object.assign(M.A, {
    cycleGo(el) { if (!S.can('approve')) return; const n = Number(el.getAttribute('data-n')); S.mutate((w) => { w.cycleStep = n; }, { affects: false, cap: 'approve' }); },
    cycleNext() { S.mutate((w) => { w.cycleStep = Math.min(6, (w.cycleStep || 1) + 1); }, { affects: false, cap: S.can('approve') ? 'approve' : 'progress' }); },
    cycleRestart() { S.mutate((w) => { w.cycleStep = 1; }, { affects: false, cap: 'approve' }); },
    cycleCopy() {
      const c = S.confirmed();
      const code = c.work + '_' + c.dataDate;
      const p = S.copyProject(S.P(), { code, name: (c.workName || '') + ' - cut-off ' + U.fd(c.dataDate), status: 'BKG', epsId: S.epsNodeFor(c.work, 'BKG') || c.epsId, savedAt: U.isoOf(U.todayDn()) });
      S.mutate((w) => { w.cycleStep = 2; w.baselines = w.baselines || {}; w.baselines.secondary = p.id; }, { affects: false, cap: 'approve' });
      UI.toast('Copia ' + p.code + ' salvata in BKG e assegnata nel ruolo "' + L('blSecondary') + '" per il confronto.', 'ok');
    },
    cycleDD() { const v = U.$('#cy-dd').value; if (!v) return; S.mutate((w) => { w.dataDate = v; w.cycleStep = 3; const nx = U.lastOfMonth(U.dnOf(v) + 1); w.nextCutoff = U.isoOf(nx); }); UI.toast(L('dataDate') + ' impostata al ' + U.fd(v) + '.', 'ok'); },
    cycleF9() { const c = S.confirmed(); if (c.dirty || S.inPreview()) { UI.toast('Lancia prima Schedula (F9) dalla barra in alto.', 'warn'); return; } c.cycleStep = 5; S.save(); M.App.render(true); },
    storePeriod() {
      const ctx = VH.ctx(S.confirmed()); const p = ctx.p; const DD = U.dnOf(p.dataDate); const per = periodOf(DD);
      if (!per || U.dnOf(per.end) !== DD) { UI.toast('La ' + low('dataDate') + ' deve coincidere con la fine del periodo.', 'warn'); return; }
      if (p.dirty) { UI.toast('Lancia prima F9.', 'warn'); return; }
      UI.confirm('Storicizzare ' + per.name + '?', 'Si salvano ' + L('ev') + ' ' + U.keur(ctx.ev.EV) + ', ' + L('ac') + ' ' + U.keur(ctx.ev.AC) + ', ' + L('pv') + ' ' + U.keur(ctx.ev.PV) + ', ' + M.Lex.low(L('prod')) + ' ' + U.keur(M.Revenue.project(p, ctx).prod) + ' e le ore del periodo; i parziali ripartono da zero. L\'operazione non si annulla.', 'Storicizza', () => {
        p.periodHistory = (p.periodHistory || []).filter((h) => h.periodId !== per.id);
        p.periodHistory.push({ periodId: per.id, end: per.end, pv: Math.round(ctx.ev.PV), ev: Math.round(ctx.ev.EV), ac: Math.round(ctx.ev.AC), spi: ctx.ev.SPI, cpi: ctx.ev.CPI, prod: Math.round(M.Revenue.project(p, ctx).prod * 100) / 100, storedAt: U.nowStamp(), by: S.user().name });
        p.activities.forEach((a) => (a.assign || []).forEach((x) => { x.storedAct = x.act || 0; }));
        per.stored = true; p.cycleStep = 6; S.save();
        UI.toast(per.name + ' storicizzato.', 'ok'); M.App.render(true);
      });
    },
    /* apre il pannello dettagli sulla scheda Costi e ricavi, dove si scrivono le quantità eseguite delle righe di ricavo */
    revQtyOpen(el) { S.ui.sel = el.getAttribute('data-id'); S.saveUi(); S.setPref('panels.detail.tab', 'costi', { render: false }); M.Panels.open('detail', { render: false }); M.App.render(true); },
    peApprove(el) { if (M.Views.avanzamento.approveEntry(el.getAttribute('data-id'))) UI.toast('Inserimento approvato e applicato al programma.', 'ok'); },
    peReject(el) { const id = el.getAttribute('data-id'); UI.prompt('Respingi inserimento', 'Motivo (obbligatorio)', '', (reason) => { if (!reason) { UI.toast('Il motivo è obbligatorio.', 'warn'); return; } M.Views.avanzamento.rejectEntry(id, reason); }); },
    peApproveAll() {
      const c = S.confirmed(); const DD = U.dnOf(c.dataDate);
      const ok = (c.progress || []).filter((e) => { if (e.status !== 'Inviato') return false; const a = c.activities.find((x) => x.id === e.actId); if (!a) return false; return !validate(c, a, Object.assign(curVals(a), e.values, { finished: !!e.values.af }), DD).some((x) => x.lvl === 'bad'); });
      if (!ok.length) { UI.toast('Nessun inserimento coerente da approvare.', 'info'); return; }
      S.mutate((w) => { ok.forEach((e0) => { const e = w.progress.find((x) => x.id === e0.id); const a = w.activities.find((x) => x.id === e.actId); applyValues(a, e.values); if (e.note) { a.notes = a.notes || []; a.notes.push({ at: e.at, by: (S.db.users.find((u) => u.id === e.by) || {}).name || e.by, text: e.note }); } e.status = 'Approvato'; e.approvedBy = S.user().name; }); }, { cap: 'approve', origin: 'campo' });
      UI.toast(ok.length + ' inserimenti approvati in blocco.', 'ok');
    },
    propApprove(el) { if (M.Views.avanzamento.approveProp(el.getAttribute('data-id'))) UI.toast('Proposta approvata.', 'ok'); },
    propReject(el) { M.Views.avanzamento.rejectProp(el.getAttribute('data-id')); },
    syncOutbox() { M.Views.avanzamento.syncOutbox(false); },
    feDraft(el) { saveEntry(el.closest('form'), 'Bozza'); },
    feCheck(el) {
      const form = el.closest('form'); const p = S.confirmed(); const a = p.activities.find((x) => x.id === form.getAttribute('data-id'));
      const r = readForm(form); const DD = U.dnOf(p.dataDate);
      const iss = validate(p, a, r.v, DD); const w = windowInfo(p);
      const bad = iss.some((x) => x.lvl === 'bad');
      UI.modal({ title: 'Controlla prima di inviare: ' + a.code, info: 'progressEntry', body: '<dl class="kv"><dt>Iniziata</dt><dd>' + (r.v.started ? 'sì, il ' + U.fd(r.v.as) : 'no') + '</dd><dt>Finita</dt><dd>' + (r.v.finished ? 'sì, il ' + U.fd(r.v.af) : 'no') + '</dd><dt>' + L('physPct') + '</dt><dd>' + U.pct(r.v.pct) + '</dd><dt>Giorni rimanenti</dt><dd>' + r.v.rd + '</dd><dt>Nota</dt><dd>' + esc(r.note || '-') + '</dd><dt>Foto</dt><dd>' + (r.file ? esc(r.file.name) : 'nessuna') + '</dd></dl><ul class="checks">' + (iss.length ? iss.map((x) => '<li class="' + (x.lvl === 'bad' ? 'bad' : 'warnl') + '">' + UI.ic('alert', 16) + '<span>' + esc(x.t) + '</span></li>').join('') : '<li class="ok">' + UI.ic('check', 16) + '<span>Tutti i controlli superati</span></li>') + '</ul>' + (w.open ? '' : '<p class="warnbox">Fuori dalla finestra di inserimento (' + U.fd(w.from) + ' - ' + U.fd(w.to) + '): l\'inserimento diventa una proposta da approvare.</p>'), foot: '<button type="button" class="btn" data-a="closeModal">Correggi</button><button type="button" class="btn-p" data-a="feSend"' + (bad ? ' disabled' : '') + '>Confermo e invio</button>', after: () => { M.Views.avanzamento._form = form; } });
    },
    feSend() { UI.closeModal(); const f = M.Views.avanzamento._form; if (f) saveEntry(f, 'Inviato'); },
    fePropose(el) {
      const form = el.closest('form'); const id = form.getAttribute('data-id'); const a = S.confirmed().activities.find((x) => x.id === id);
      UI.modal({ title: 'Proponi una modifica su ' + a.code, info: 'proposals', body: '<label class="fld">Tipo' + UI.sel('noop', [['durata', 'Durata'], ['legame', 'Legame'], ['nuova attività', 'Nuova attività'], ['altro', 'Altro']], 'durata', 'id="pp-k"') + '</label><label class="fld">Nuova durata (se tipo Durata)<input class="inp" type="number" id="pp-d" value="' + (a.od || 0) + '"></label><label class="fld">Descrizione<textarea class="inp" id="pp-t" rows="3" placeholder="Es. serve una seconda squadra per 10 giorni"></textarea></label><p class="help">Le modifiche strutturali dal tablet diventano proposte da approvare da computer.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="feProposeOk" data-id="' + esc(id) + '">Invia proposta</button>' });
    },
    feProposeOk(el) { const id = el.getAttribute('data-id'); const k = U.$('#pp-k').value, t = U.$('#pp-t').value, d = Number(U.$('#pp-d').value); const c = S.confirmed(); c.proposals = c.proposals || []; c.proposals.push({ id: U.uid('pr'), by: S.user().id, at: U.nowStamp(), status: 'Inviata', kind: k, actId: id, text: (c.activities.find((x) => x.id === id) || {}).code + ': ' + (t || (k === 'durata' ? 'durata ' + d + ' g' : k)), payload: k === 'durata' ? { od: d } : null }); S.save(); UI.closeModal(); UI.toast('Proposta inviata al pianificatore.', 'ok'); M.App.render(true); },
    pNoteAdd() { const t = (U.$('#pnote') || {}).value; if (!t) return; const per = periodOf(U.dnOf(S.P().dataDate)); S.mutate((w) => { w.notes = w.notes || []; w.notes.push({ at: U.nowStamp(), by: S.user().name, text: t, period: per ? per.id : '' }); }, { affects: false, cap: 'progress' }); },
    pasteProgress() { M.Paste.open('', 'progress'); },
    /* dal computer al telefono: progetto e finestra di inserimento in un file */
    async phonePrepare() {
      const p = S.confirmed();
      try {
        const dati = await M.Transfer.exportForPhone(p);
        const name = U.slug(p.code) + '_campo_' + U.isoOf(U.todayDn()) + '.json';
        U.download(name, new Blob([JSON.stringify(dati)], { type: 'application/json' }));
        UI.toast('File ' + name + ' pronto: mandalo al telefono e aprilo da Altro › Ricevi progetto.', 'ok');
      } catch (e) { UI.toast('File non preparato: ' + e.message, 'bad'); }
    }
  });

  Object.assign(M.C, {
    pe(el) {
      const id = el.getAttribute('data-id'), k = el.getAttribute('data-k'); const v = el.type === 'checkbox' ? el.checked : el.value;
      const p = S.P(); const DD = U.dnOf(p.dataDate);
      if (k === 'as' && v && U.dnOf(v) > DD) UI.toast(L('as') + ' oltre la ' + low('dataDate') + ' ' + U.fd(DD) + ': correggi prima di F9.', 'warn');
      S.mutate((w) => {
        const a = w.activities.find((x) => x.id === id); if (!a) return;
        if (k === 'started') { if (v) { a.as = a.as || U.isoOf(Math.min(DD, (w.sched && w.sched.acts[a.id] ? w.sched.acts[a.id].es : DD))); if (a.rd === undefined) a.rd = a.od; } else { delete a.as; delete a.af; delete a.rd; } }
        else if (k === 'finished') { if (v) { a.af = U.isoOf(DD); a.rd = 0; a.pct = 100; } else { delete a.af; a.rd = a.rd || 1; } }
        else if (k === 'as' || k === 'af') { if (v) a[k] = v; }
        else if (k === 'pct') a.pct = U.clamp(Number(v) || 0, 0, 100);
        else if (k === 'rd') a.rd = Math.max(0, Number(v) || 0);
        else if (k === 'actH' || k === 'perH') {
          const lab = (a.assign || []).filter((x) => (S.res(x.resId) || {}).type === 'Labor');
          const tot = k === 'actH' ? Number(v) || 0 : laborStored(a) + (Number(v) || 0);
          const cur = U.sum(lab, (x) => x.act || 0) || 1;
          lab.forEach((x, i) => { const share = lab.length === 1 ? 1 : (x.act || 0) / cur; x.act = U.round2(i === lab.length - 1 && lab.length > 1 ? tot - U.sum(lab.slice(0, -1), (y) => y.act) : tot * share); if (a.durType !== 'FQ') x.rem = Math.max(0, U.round2((x.upd || 0) * (a.rd !== undefined ? a.rd : a.od))); });
        }
      }, { cap: 'progress', affects: !['actH', 'perH'].includes(k) });
    }
  });
})(window.M = window.M || {});
