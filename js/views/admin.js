/* meridian - Amministrazione (utenti, ruoli, calcolo e regole, dati) e Catalogo delle icone info */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;
  const CAPS = [['schedule', 'Programma: attività, legami, F9'], ['structure', 'Struttura: EPS, calendari, risorse, codici'], ['cost', 'Costi e soglie'], ['progress', 'Inserimento avanzamento'], ['approve', 'Approvazioni e ciclo'], ['baseline', 'Baseline'], ['exchange', 'Import ed export'], ['admin', 'Amministrazione']];

  /* amministratori rimasti senza l'utente di indice dato */
  const adminsLeft = (senza) => S.db.users.filter((u, i) => i !== senza && u.role === 'admin').length;
  const ONE_ADMIN = 'Serve almeno un amministratore: prima dai il ruolo a un altro utente.';

  function tabUsers() {
    const isAdm = S.can('admin');
    const d = isAdm ? '' : ' disabled';
    const rows = S.db.users.map((u, i) => '<tr><td><input class="inp sm" value="' + esc(u.name) + '" data-c="userF" data-i="' + i + '" data-k="name"' + d + '></td><td>' + UI.sel('userF', Object.entries(S.ROLES).map(([k, v]) => [k, v.name]), u.role, 'data-i="' + i + '" data-k="role"' + (u.role === 'admin' && !adminsLeft(i) ? ' disabled' : d), 'sm') + '</td><td>' + UI.sel('userF', S.db.obs.map((o) => [o.id, o.name]), u.obs, 'data-i="' + i + '" data-k="obs"' + d, 'sm') + '<small>Vede: ' + (S.db.projects.filter((p) => p.status === 'CURR' && (u.role === 'admin' || obsOk(u, p))).map((p) => esc(p.work)).join(', ') || 'nessun progetto') + '</small></td><td class="ra">' + (u.id === S.db.currentUser ? UI.chip('attivo', 'ok') : '<button type="button" class="btn sm" data-a="switchUser" data-id="' + u.id + '">Usa</button>') + (isAdm && u.id !== S.db.currentUser ? '<button type="button" class="ibx" data-a="userDel" data-i="' + i + '" aria-label="Elimina utente">' + UI.ic('trash', 15) + '</button>' : '') + '</td></tr>');
    const matrix = '<div class="tw" data-scroll="1"><table class="tb compact"><thead><tr><th>Permesso</th>' + Object.values(S.ROLES).map((r) => '<th>' + esc(r.name) + '</th>').join('') + '</tr></thead><tbody>' + CAPS.map(([k, l]) => '<tr><td>' + esc(l) + '</td>' + Object.values(S.ROLES).map((r) => '<td>' + (r.caps.includes(k) ? UI.ic('check', 16) : '') + '</td>').join('') + '</tr>').join('') + '<tr><td>Vista telefono (sotto 700 px)</td>' + Object.values(S.ROLES).map(() => '<td class="small">sola lettura</td>').join('') + '</tr></tbody></table></div>';
    return '<div class="row">' + UI.card('Utenti', UI.table(['Nome', 'Ruolo', 'Ramo ' + UI.term('obs', 'OBS'), ''], rows, { cls: 't2' }) + (S.db.users.filter((u) => u.role === 'admin').length === 1 ? '<p class="help">' + UI.ic('lock', 14) + ' Il ruolo dell\'unico amministratore non si cambia e l\'utente non si elimina: serve almeno un amministratore.</p>' : '') + (isAdm ? '<div class="acts"><button type="button" class="btn" data-a="userAdd">' + UI.ic('plus', 16) + 'Aggiungi utente</button></div>' : '') + '<p class="help">In questa versione gli utenti servono a provare ruoli e permessi sullo stesso dispositivo. Con più schede del browser aperte, meridian simula più utenti e segnala i conflitti di conferma.</p>', { info: 'roles', style: 'flex:2 1 560px' }) + UI.card('Permessi per ruolo', matrix + '<p class="help">I permessi dipendono dal ruolo e dal ramo OBS, non dal dispositivo. Sul tablet il capocantiere inserisce avanzamento, note e foto; le modifiche strutturali diventano proposte.</p>', { info: 'roles', style: 'flex:1 1 420px' }) + '</div>';
  }
  function obsOk(u, p) { let cur = S.db.obs.find((o) => o.id === p.obsId); while (cur) { if (cur.id === u.obs) return true; cur = S.db.obs.find((o) => o.id === cur.parent); } return !p.obsId; }

  function tabSettings() {
    const st = S.S(); const d = S.can('admin') ? '' : ' disabled';
    const N = (k, v, dec) => (dec ? UI.numIn(v, 'data-c="dcmaF" data-k="' + k + '"' + d, dec) : '<input class="inp n" type="number" step="1" value="' + v + '" data-c="dcmaF" data-k="' + k + '"' + d + '>');
    /* riga del modulo: etichetta collegata al campo, icona i, campo con l'unità accanto */
    const row = (id, lab, info, ctl) => '<dt>' + (id ? '<label for="' + id + '">' + lab + '</label>' : lab) + (info ? ' ' + UI.i(info) : '') + '</dt><dd>' + ctl + '</dd>';
    const sel = (k, opts) => UI.sel('setOpt', opts, st[k], 'id="st-' + k + '" data-k="' + k + '"' + d, 'w3');
    const days = (id, c, k, v) => '<input class="inp n w1" id="' + id + '" type="number"' + (c === 'winF' ? ' min="0"' : '') + ' value="' + v + '" data-c="' + c + '" data-k="' + k + '"' + d + '><span>g</span>';
    const sw = (k) => '<label class="sw"><input type="checkbox" id="st-' + k + '" data-c="setOpt" data-k="' + k + '"' + (st[k] ? ' checked' : '') + d + '></label>';
    const rm = (v, t) => '<label class="ck"><input type="radio" name="rm2" value="' + v + '" data-c="recalcMode"' + ((st.recalcMode === 'preview') === (v === 'preview') ? ' checked' : '') + d + '> ' + t + '</label>';
    const th = st.dcma || {};
    return '<div class="row">' + UI.card('Calcolo e percorso critico', '<dl class="kv wide">' +
        row('st-criticalMode', 'Criterio delle attività critiche', 'critical', sel('criticalMode', [['LP', M.L('longest')], ['TF', M.L('tf', 'esteso') + ' minore o uguale a']])) +
        row('st-tfThreshold', 'Soglia total float (criterio TF)', '', days('st-tfThreshold', 'setOpt', 'tfThreshold', st.tfThreshold)) +
        row('st-subOn', 'Livello sub-critico', '', sw('subOn')) +
        row('st-subThreshold', 'Soglia sub-critico', 'subcrit', days('st-subThreshold', 'setOpt', 'subThreshold', st.subThreshold)) +
        row('', 'Ricalcolo', 'preview', '<div class="col" role="radiogroup" aria-label="Ricalcolo">' + rm('manual', 'Manuale con F9') + rm('preview', 'Anteprima da confermare') + '</div>') +
        row('st-noteRequired', 'Nota obbligatoria alla conferma', '', sw('noteRequired')) + '</dl><p class="help">Con la nota obbligatoria F9 chiede la nota della versione e la conferma dell\'anteprima non procede senza.</p>', { style: 'flex:1 1 440px' }) +
      '<div class="col gap" style="flex:1 1 440px">' + UI.card('Earned Value', '<dl class="kv wide">' +
        row('st-evTechnique', 'Calcolo della % per l\'EV', '', sel('evTechnique', [['pct', '% di completamento dell\'attività'], ['0/100', '0/100'], ['50/50', '50/50']])) +
        row('st-eacMethod', 'Calcolo dell\'EAC', '', sel('eacMethod', [['cpi', 'EAC = BAC / CPI'], ['rem', 'EAC = AC + costo rimanente'], ['cpispi', 'EAC = AC + (BAC - EV) / (CPI x SPI)'], ['pf1', 'EAC = AC + (BAC - EV)']])) + '</dl>') +
      UI.card('Finestre di inserimento da campo', '<p class="help">Dal campo si inserisce da N giorni prima a M giorni dopo il cut-off; fuori finestra l\'inserimento diventa proposta.</p><dl class="kv wide">' +
        row('win-before', 'N giorni prima', '', days('win-before', 'winF', 'before', (st.window || {}).before)) + row('win-after', 'M giorni dopo', '', days('win-after', 'winF', 'after', (st.window || {}).after)) +
        row('st-systemDate', 'Data di sistema per prove', '', '<input class="inp w2" id="st-systemDate" type="date" value="' + esc(st.systemDate || '') + '" data-c="setOpt" data-k="systemDate"' + d + '><span class="small muted nt">vuoto = data reale</span>') + '</dl>', { info: 'window' }) + '</div>' +
      '</div>' +
      UI.card('Soglie dei controlli di qualità (DCMA)', '<div class="grid7"><label class="fld">Logica mancante max % ' + N('logic', th.logic) + '</label><label class="fld">Lead max ' + N('leads', th.leads) + '</label><label class="fld">Lag max % ' + N('lags', th.lags) + '</label><label class="fld">Legami FS min % ' + N('fs', th.fs) + '</label><label class="fld">Vincoli rigidi max % ' + N('hard', th.hard) + '</label><label class="fld">Float elevato oltre (g) ' + N('highFloat', th.highFloat) + '</label><label class="fld">Float elevato max % ' + N('highFloatPct', th.highFloatPct) + '</label><label class="fld">Float negativo max ' + N('negFloat', th.negFloat) + '</label><label class="fld">Durata elevata oltre (g) ' + N('highDur', th.highDur) + '</label><label class="fld">Durate elevate max % ' + N('highDurPct', th.highDurPct) + '</label><label class="fld">Date non valide max ' + N('invalid', th.invalid) + '</label><label class="fld">Senza risorse max % ' + N('resources', th.resources) + '</label><label class="fld">Attività mancate max % ' + N('missed', th.missed) + '</label><label class="fld">CPLI min ' + N('cpli', th.cpli, 2) + '</label><label class="fld">BEI min ' + N('bei', th.bei, 2) + '</label></div>', { info: 'dcma' });
  }

  function tabData() {
    const isAdm = S.can('admin');
    const St = M.Storage || {}; const e = St.estimate;
    if (St.info && !tabData._asked) { tabData._asked = true; St.info().then(() => { if (M.App.route().mod === 'amministrazione') M.App.render(true); tabData._asked = false; }); }
    const prot = St.persisted === true ? '<span class="chip ok">sì</span>' : St.persisted === false ? '<span class="chip warn">no</span> <button type="button" class="btn sm" data-a="protectAgain">Richiedi di nuovo</button><br><small class="muted">Installare l\'app (Installa o Aggiungi a schermata Home) aiuta il browser a concederla.</small>' : '<span class="muted">non disponibile in questo browser</span>';
    const last = S.db.meta.lastBackupAt;
    return '<div class="row">' + UI.card('Dati e backup', '<dl class="kv"><dt>Archivio</dt><dd>nel browser di questo dispositivo (IndexedDB)</dd><dt>Archiviazione protetta</dt><dd>' + prot + '</dd><dt>Spazio usato</dt><dd>' + (e ? U.num(e.usage / 1048576) + ' MB di ' + U.num(e.quota / 1048576) + ' MB disponibili' : '<span class="muted">non disponibile</span>') + '</dd><dt>Ultimo backup</dt><dd>' + (last ? U.fts(last) : '<span class="chip warn">mai</span>') + '</dd><dt>Progetti</dt><dd>' + S.db.projects.length + '</dd><dt>Ultimo salvataggio</dt><dd>' + U.fts(S.db.meta.savedAt) + '</dd><dt>Dati dimostrativi</dt><dd>' + (S.db.meta.demo ? 'sì' : 'no') + '</dd></dl><ul class="actions wide"><li><span><b>Backup completo</b><small>Tutto l\'archivio in un file JSON</small></span><button type="button" class="btn" data-a="backup">' + UI.ic('down', 16) + 'Backup</button></li><li><span><b>Ripristina un backup</b><small>Sostituisce i dati attuali</small></span><label class="btn">' + UI.ic('up', 16) + 'Ripristina<input type="file" accept=".json" id="restore" hidden' + (isAdm ? '' : ' disabled') + '></label></li><li><span><b>Dati dimostrativi</b><small>Riporta i progetti ED-A, PK-B e VA-C come all\'inizio</small></span><button type="button" class="btn-d" data-a="resetDemo"' + (isAdm ? '' : ' disabled') + '>Ripristina demo</button></li>' + (S.pref('expert') ? '<li><span><b>Progetti di collaudo</b>' + (S.db.projects.some((p) => p.collaudo) ? ' ' + UI.chip('caricati', 'ok') : '') + '<small>Riferimento, Polo scolastico, Piattaforma gestionale web, Convegno, 3.000 attività: nel ramo EPS Collaudo</small></span><button type="button" class="btn" data-a="testLoad" aria-label="Carica i progetti di collaudo"' + (isAdm ? '' : ' disabled') + '>Carica</button><button type="button" class="btn" data-a="testRemove" aria-label="Togli i progetti di collaudo"' + (isAdm && S.db.projects.some((p) => p.collaudo) ? '' : ' disabled') + '>Togli</button></li>' : '') + '</ul><p class="help">I dati restano su questo dispositivo: per condividerli tra persone usa il backup o gli export. La sincronizzazione su server è prevista nell\'architettura ma non in questa versione.</p>', { style: 'flex:1 1 420px' }) +
      UI.card('Installazione e versione portable', '<ul class="actions wide"><li><span><b>App installabile (PWA)</b><small>Dal browser scegli "Installa" o "Aggiungi a schermata Home". Funziona anche offline dopo la prima apertura.</small></span></li><li><span><b>Versione portable</b><small>Lo zip contiene tutta l\'app: estrailo e apri index.html, senza installazione né connessione.</small></span><a class="btn" href="download/meridian-portable.zip" download>' + UI.ic('down', 16) + 'Scarica lo zip</a></li></ul>', { info: 'offline', style: 'flex:1 1 360px' }) +
      UI.card('meridian', '<p>' + UI.logo(48, true) + '</p><p><b>meridian 2.0</b> by <b>nautargo</b> - pianificazione e controllo progetti, con funzioni proprie (Anteprima, Traccia con leve, percorsi critici multipli, registro tavole, righe di costo, approvazioni da campo, icone i).</p><p class="help">Nome in attesa di verifica dei marchi.</p>', { style: 'flex:1 1 320px' }) + '</div>';
  }

  /* id delle immagini caricate nei modelli di pagina */
  function assetIds(db) {
    const ids = new Set();
    const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (k === 'assetId') { if (o[k]) ids.add(String(o[k])); } else walk(o[k]); }); };
    walk(db.pageTemplates || []);
    return Array.from(ids);
  }

  M.Views.admin = {
    title: 'Amministrazione', CAPS,
    render() {
      const t = M.App.route().sub;
      const body = ({ utenti: tabUsers, calcolo: tabSettings, dati: tabData }[t] || tabUsers)();
      return UI.head({ sub: { calcolo: 'Regole di calcolo delle date e degli indici, finestre di inserimento e soglie di qualità.', dati: 'Archivio nel browser, backup, ripristino e versione portable.' }[t] || 'Chi può fare cosa: ruolo e ramo OBS di ogni utente.' }) + body;
    },
    after() { const r = document.getElementById('restore'); if (r) r.addEventListener('change', async () => { const f = r.files[0]; if (!f) return; try { const db = JSON.parse(await U.readFile(f, true)); if (!db.projects || !db.settings) throw new Error('file non valido'); const assets = db.assets && typeof db.assets === 'object' ? db.assets : null; delete db.assets; const nImg = assets ? Object.keys(assets).length : 0; UI.confirm('Ripristinare il backup?', 'I dati attuali di questo browser verranno sostituiti da quelli del file (' + db.projects.length + ' progetti' + (nImg ? ', ' + nImg + (nImg === 1 ? ' immagine' : ' immagini') + ' dei modelli' : '') + ').', 'Ripristina', async () => { let imgOk = true; if (assets) { try { await M.Storage.unpackAssets(assets); } catch (e) { imgOk = false; } } M.Migrate.run(db); S.db = db; S.preview = null; S.fixSel(); S.save(); M.Cal.invalidate(); UI.toast(imgOk ? 'Backup ripristinato.' : 'Backup ripristinato senza le immagini dei modelli.', imgOk ? 'ok' : 'warn'); M.App.go('portafoglio'); }, true); } catch (e) { UI.toast('Backup non valido: ' + e.message, 'bad'); } }); }
  };

  M.Views.catalogo = {
    title: 'Catalogo info',
    render() {
      const q = (S.ui.catQ || '').toLowerCase();
      const rows = Object.entries(M.Info.I).filter(([k, e]) => !q || (k + e.t + e.cosa + e.impatta + e.quando).toLowerCase().includes(q)).map(([k, e]) => '<tr><td class="mono">' + esc(k) + '</td><td><b>' + esc(e.t) + '</b>' + (e.ess ? ' ' + UI.chip('essenziale', 'info') : '') + '</td><td>' + esc(e.cosa) + '</td><td>' + esc(e.impatta) + '</td><td>' + esc(e.quando) + '</td><td>' + (e.guida ? '<a href="guida/index.html#' + e.guida + '" target="_blank" rel="noopener">' + e.guida.replace('s', '').replace('-', '.') + '</a>' : '<span class="muted small">meridian</span>') + '</td></tr>');
      const ev = Object.entries(M.Info.EVI).map(([k, e]) => '<tr><td class="mono">' + k + '</td><td><b>' + esc(e.t) + '</b></td><td class="mono">' + esc(e.f) + '</td><td>' + esc(e.act) + '</td></tr>');
      return UI.head({ sub: 'Un unico elenco alimenta tutte le icone i dell\'app e fa da specifica: ID elemento, testi e ancora nella Guida.', acts: '<input class="inp" type="search" placeholder="Cerca" value="' + esc(S.ui.catQ || '') + '" data-i="catQ" aria-label="Cerca nel catalogo"><a class="btn" href="guida/index.html" target="_blank" rel="noopener">' + UI.ic('book') + 'Apri la Guida</a>' }) +
        UI.card('Comandi, sezioni e riquadri (' + rows.length + ')', UI.table(['ID', 'Elemento', 'Cosa fa', 'Cosa impatta', 'Quando usarlo', 'Guida'], rows, { cls: 'compact wrap' })) + UI.card('Indici di Earned Value', UI.table(['Indice', 'Nome', 'Formula', 'Azione suggerita'], ev, { cls: 'compact wrap' }) + '<p class="help">Nei popover degli indici la frase in linguaggio comune e il semaforo usano i valori correnti del progetto aperto.</p>');
    }
  };
  M.I.catQ = function (el) { S.ui.catQ = el.value; S.saveUi(); M.App.render(true); const i = U.$('[data-i="catQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };

  Object.assign(M.A, {
    userAdd() { S.db.users.push({ id: U.uid('u'), name: 'Nuovo utente', role: 'viewer', obs: 'o2' }); S.save(); M.App.render(true); },
    userDel(el) { const i = Number(el.getAttribute('data-i')), u = S.db.users[i]; if (!u) return; if (u.role === 'admin' && !adminsLeft(i)) { UI.toast(ONE_ADMIN, 'warn'); M.App.render(true); return; } UI.confirm('Eliminare l\'utente "' + u.name + '"?', 'Gli utenti sono comuni a tutti i progetti: l\'eliminazione non si annulla con Annulla.', 'Elimina', () => { S.db.users.splice(S.db.users.indexOf(u), 1); S.save(); M.App.render(true); }, true); },
    /* il file comprende le immagini caricate nei modelli di pagina (campo assets); senza archivio delle immagini resta solo il database */
    async backup() {
      UI.closePop();
      S.db.meta.lastBackupAt = U.nowStamp();
      let assets = {};
      try { if (M.Storage && M.Storage.available()) assets = await M.Storage.packAssets(assetIds(S.db)); } catch (e) { UI.toast('Le immagini dei modelli non sono entrate nel backup.', 'warn'); }
      const out = Object.keys(assets).length ? Object.assign({}, S.db, { assets }) : S.db;
      U.download('meridian_backup_' + U.isoOf(U.todayDn()) + '.json', JSON.stringify(out), 'application/json');
      S.save(); M.App.render(true);
    },
    protectAgain() { if (M.Storage && M.Storage.protect) M.Storage.protect(true).then((ok) => { UI.toast(ok ? 'Archiviazione protetta concessa.' : 'Il browser non ha concesso la protezione.', ok ? 'ok' : 'warn'); M.App.render(true); }); },
    /* progetti di collaudo generati da M.Collaudo (solo in modalità Esperto) */
    testLoad() {
      if (!S.can('admin')) return;
      UI.toast('Creazione dei progetti di collaudo in corso...', 'info');
      setTimeout(() => {
        try { const ps = M.Collaudo.install(); S.save(); M.App.render(true); UI.toast(ps.length + ' progetti di collaudo caricati nel ramo EPS Collaudo.', 'ok'); }
        catch (e) { UI.toast('Progetti di collaudo non caricati: ' + e.message, 'bad'); }
      }, 30);
    },
    testRemove() {
      if (!S.can('admin')) return;
      UI.confirm('Togliere i progetti di collaudo?', 'Si tolgono i progetti del ramo EPS Collaudo, con le loro baseline e i progetti di studio. Gli altri progetti non cambiano.', 'Togli', () => { const n = M.Collaudo.remove(); S.save(); M.App.render(true); UI.toast(n + ' progetti di collaudo tolti.', 'ok'); });
    },
    resetDemo() { UI.confirm('Ripristinare i dati dimostrativi?', 'Tutti i dati di questo browser verranno sostituiti dal dataset di esempio. Scarica prima un backup se ti servono.', 'Ripristina demo', () => { S.reset(); M.Cal.invalidate(); UI.toast('Dati dimostrativi ripristinati.', 'ok'); M.App.go('portafoglio'); }, true); }
  });
  Object.assign(M.C, {
    userF(el) { if (!S.can('admin')) return; const i = Number(el.getAttribute('data-i')), u = S.db.users[i], k = el.getAttribute('data-k'); if (k === 'role' && u.role === 'admin' && el.value !== 'admin' && !adminsLeft(i)) { UI.toast(ONE_ADMIN, 'warn'); M.App.render(true); return; } u[k] = el.value; S.save(); M.App.render(true); },
    dcmaF(el) { if (!S.can('admin')) return; const n = UI.numOf(el); if (n === null) return; S.db.settings.dcma[el.getAttribute('data-k')] = n; S.save(); },
    winF(el) { if (!S.can('admin')) return; S.db.settings.window[el.getAttribute('data-k')] = Math.max(0, Number(el.value) || 0); S.save(); },
  });
})(window.M = window.M || {});
