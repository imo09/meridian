/* meridian - guscio dell'applicazione: navigazione, barra superiore, banda anteprima, eventi globali */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;
  M.Views = M.Views || {};
  M.A = M.A || {};
  M.C = M.C || {};
  M.I = M.I || {};

  const App = {
    /* indirizzo attuale: { mod, sub, params } */
    route() { return M.Router.parse(location.hash || '#/' + (S.ui.route || 'portafoglio')); },
    /* go('programma', 'gantt', { att: 'A1020' }); accetta anche i vecchi nomi e 'modulo/sottopagina' */
    go(mod, sub, params) {
      const r = M.Router.parse('#/' + String(mod || 'portafoglio') + (sub ? '/' + sub : ''));
      r.params = params || {};
      const h = M.Router.build(r);
      /* stesso indirizzo (es. la stessa attività cercata due volte): i parametri si applicano di nuovo */
      if (location.hash !== h) { App.saveState(); location.hash = h; } else { App._lastHash = null; App.render(); }
    },
    viewName(r) { return M.Router.view(r || App.route()); },
    /* ultime scelte in S.pref('recent.lastChoices'): sub (sottopagina per modulo), focus (Focus per progetto), export (formato di export), printPkg (pacchetto di stampa) */
    recall(kind, key) { const v = (S.pref('recent.lastChoices') || {})[kind]; return key === undefined ? v : (v && typeof v === 'object' ? v[key] : undefined); },
    remember(kind, key, value) {
      const scalar = value === undefined, val = scalar ? key : value;
      if ((scalar ? App.recall(kind) : App.recall(kind, key)) === val) return;
      S.setPref('recent.lastChoices.' + kind + (scalar ? '' : '.' + key), val, { render: false });
    },
    /* sottopagina con cui si apre un modulo: l'ultima vista, altrimenti la prima */
    lastSub(mod) { const subs = M.Router.subsReady(mod); const s = App.recall('sub', mod); return subs.includes(s) ? s : subs[0] || ''; },
    /* voce della barra laterale che corrisponde all'indirizzo: il modulo */
    navKey(r) { return r.mod; },
    /* sezione delle sottopagine aperta (S.pref('sidebar.open')) */
    navOpen(mod, active, open) { open = open || S.pref('sidebar.open') || {}; return !!open[mod]; },
    /* apre la sezione di un modulo; con la fisarmonica (predefinita) chiude le altre */
    openSection(mod) {
      const open = Object.assign({}, S.pref('sidebar.open') || {});
      /* con la fisarmonica le altre si chiudono con false esplicito: le preferenze predefinite riempiono le chiavi mancanti */
      if (S.pref('sidebar.accordion') !== false) Object.keys(M.Router.ROUTES).forEach((m) => { open[m] = false; });
      open[mod] = true;
      S.setPref('sidebar.open', open, { render: false });
    },
    /* titolo di un indirizzo per i suggerimenti di Indietro e Avanti */
    titleOf(r) { return M.Router.label(r.mod) + (r.sub && M.Router.subsReady(r.mod).length > 1 ? ' › ' + M.Router.label(r.mod, r.sub) : ''); },
    /* frecce Indietro e Avanti e percorso cliccabile sopra il titolo: riquadro, modulo e sottopagina */
    crumb(r) {
      const bx = M.Nav.BOXES.find((b) => b.items.some(([m]) => m === r.mod));
      const parts = [];
      if (bx) { const first = M.Nav.items(bx)[0]; parts.push([bx.title, first ? '#/' + first.mod + (M.Router.subsReady(first.mod).length > 1 ? '/' + App.lastSub(first.mod) : '') : '']); }
      if (r.mod === 'impostazioni') parts.push(['Impostazioni', '#/impostazioni']);
      else parts.push([M.Router.label(r.mod), '#/' + r.mod]);
      if (r.sub && M.Router.subsReady(r.mod).length > 1 && r.mod !== 'impostazioni') parts.push([M.Router.label(r.mod, r.sub), '']);
      else if (r.mod === 'impostazioni' && r.sub) parts.push([M.Router.label(r.mod, r.sub), '']);
      /* Gantt e Reticolo non hanno l'intestazione di pagina: il titolo è l'ultima voce del percorso */
      const h1 = r.mod === 'programma' && r.sub !== 'schedulazione';
      const nav = App.navList(), i = App._idx || 0;
      const prev = i > 0 ? nav[i - 1] : null, next = nav[i + 1] || null;
      const kb = (id, d) => M.Keys.label(id) || d;
      const arrow = (dir, e, id, label) => '<button type="button" class="navb" data-a="' + id + '"' + (e ? ' title="' + label + ': ' + esc(e.title) + ' (' + esc(kb(id, '')) + ')" aria-label="' + label + ': ' + esc(e.title) + '"' : ' disabled title="' + label + ': nessuna pagina" aria-label="' + label + '"') + '>' + UI.ic(dir, 15) + '</button>';
      return '<nav class="crumb" aria-label="Percorso">' + arrow('left', prev, 'back', 'Indietro') + arrow('right', next, 'forward', 'Avanti') +
        '<span class="cpath">' + parts.map(([t, h], k) => (k === parts.length - 1 || !h ? (h1 ? '<h1 aria-current="page">' + esc(t) + '</h1>' : '<b aria-current="page">' + esc(t) + '</b>') : '<a href="' + h + '">' + esc(t) + '</a>')).join(' › ') + '</span></nav>';
    },
    /* cronologia della scheda: elenco { idx, title } in sessionStorage, indice corrente in App._idx */
    navList() { try { return JSON.parse(sessionStorage.getItem('meridian.nav') || '[]'); } catch (e) { return []; } },
    setNavList(l) { try { sessionStorage.setItem('meridian.nav', JSON.stringify(l)); } catch (e) { /* */ } },
    /* stato della schermata corrente nella voce della cronologia del browser */
    saveState() {
      if (!S.db || App.isSolo() || !history.replaceState) return;
      const r = App.route();
      try { history.replaceState({ idx: App._idx || 0, sel: S.ui.sel || null, focusId: S.ui.focusId || null, scroll: App.saveScroll(), title: App.titleOf(r) }, '', location.hash); } catch (e) { /* */ }
    },
    /* nuova voce (link, App.go) o voce già vista (Indietro, Avanti): restituisce lo stato da ripristinare */
    navEnter() {
      const st = history.state;
      const r = App.route();
      const list = App.navList();
      if (st && st.idx !== undefined && st.idx !== null) {
        App._idx = st.idx;
        if (!list[st.idx]) { list[st.idx] = { idx: st.idx, title: App.titleOf(r) }; App.setNavList(list); }
        return st;
      }
      const idx = App._idx === undefined ? 0 : App._idx + 1;
      App._idx = idx;
      list.length = Math.min(list.length, idx);
      list[idx] = { idx, title: App.titleOf(r) };
      App.setNavList(list);
      App.saveState();
      return null;
    },
    /* parametri dell'indirizzo, applicati una volta per indirizzo */
    applyParams(r) {
      if (location.hash === App._lastHash) return;
      App._lastHash = location.hash;
      if (r.params.rv && M.Links) M.Links.fromParam(r.params.rv);
      if (r.params.att) {
        const a = S.P().activities.find((x) => x.code === r.params.att || x.id === r.params.att);
        if (a) { S.ui.sel = a.id; if (M.Views.attivita) M.Views.attivita._scrollToSel = true; }
      }
    },
    /* splash di avvio: sfuma in 200 ms dopo il primo disegno, poi esce dal documento */
    hideSplash() {
      const sp = document.getElementById('splash');
      if (!sp) return;
      sp.classList.add('via');
      setTimeout(() => sp.remove(), 200);
    },
    /* stato dell'anteprima per la finestra separata (solo quando cambia) */
    sendPreview(force) {
      const on = S.inPreview();
      if (!force && on === App._sentPreview) return;
      App._sentPreview = on;
      if (M.Storage && M.Storage.channel) { try { M.Storage.channel.postMessage({ type: 'preview', on, projectId: S.db.activeProject }); } catch (e) { /* */ } }
    },
    /* telefono sotto i 700 px di larghezza, anche ruotato (orizzontale con altezza sotto i 500 px) */
    NARROW_MQ: '(max-width: 1180px)',
    PHONE_MQ: '(max-width: 699px), (orientation: landscape) and (max-height: 499px) and (max-width: 999px)',
    isPhone() { return !!S.ui.forcePhone || !!(window.matchMedia && window.matchMedia(App.PHONE_MQ).matches); },
    /* sul telefono il programma è in sola lettura (S.can è sempre falso): l'approvazione degli inserimenti da campo passa dal ruolo */
    phoneCan(cap) { const c = S.confirmed(); return S.role().caps.includes(cap) && !(c && c.status === 'BASE'); },
    phoneDo(fn) { if (!S.phone) return fn(); S.phone = false; try { return fn(); } finally { S.phone = App.isPhone(); } },
    /* comandi al tocco: automatico (solo se il puntatore principale è il dito), sempre o mai; non dipendono dalla larghezza */
    isTouch() { const t = S.pref('interface.touch') || 'auto'; return t === 'on' || (t === 'auto' && !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)); },
    /* comandi al tocco su uno schermo non da telefono */
    /* fino a 1.180 px la barra laterale è sempre una colonna di icone */
    isNarrow() { return !!(window.matchMedia && window.matchMedia(App.NARROW_MQ).matches); },
    isTablet() { return !App.isPhone() && App.isTouch(); },
    /* telefono ruotato: Gantt semplificato nella scheda Programma */
    isLandscape() { return App.isPhone() && !!(window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 499px)').matches); },

    /* con keepScroll (stessa pagina) il cursore resta sul campo in cui era */
    render(keepScroll) { return keepScroll ? M.Fields.keep(() => App.draw(true)) : App.draw(false); },
    draw(keepScroll) {
      UI.closePop(); UI.closeContext();
      if (M.Views.ricerca) M.Views.ricerca.close();
      const phone = App.isPhone();
      S.phone = phone;
      document.body.classList.toggle('phone', phone);
      document.body.classList.toggle('tablet', App.isTablet());
      const root = document.getElementById('app');
      const r = App.route();
      const first = (location.hash || '').replace(/^#\/?/, '').split(/[/?]/)[0];
      if (first && first !== r.mod && history.replaceState) { history.replaceState(history.state, '', M.Router.build(r)); App._lastHash = null; }
      if (r.mod === 'programma' && r.sub !== 'schedulazione') S.ui.view = r.sub === 'reticolo' ? 'net' : 'gantt';
      if (r.mod === 'finestra') { App.renderSolo(root, r.sub); return; }
      App.applyParams(r);
      if (App._lastMod !== r.mod) { if (M.Router.subsReady(r.mod).length > 1 && !App.navOpen(r.mod)) App.openSection(r.mod); App._lastMod = r.mod; }
      S.ui.route = r.mod + (r.sub ? '/' + r.sub : ''); S.saveUi();
      if (r.sub && M.Router.subsReady(r.mod).length > 1) App.remember('sub', r.mod, r.sub);
      App.noteRecent();
      App.sendPreview();
      document.body.classList.toggle('expert', !!S.pref('expert'));
      document.body.classList.toggle('guide-off', S.pref('guide.level') !== 'completa');
      document.body.classList.toggle('compatta', S.pref('density') === 'compatta');
      if (phone) {
        root.innerHTML = M.Views.mobile.render(); if (M.Views.mobile.after) M.Views.mobile.after(); if (M.Storage) M.Storage.fillImages(root);
        if (App._bellKeep) { App._bellKeep = false; const b = root.querySelector('[data-a="bellMenu"]'); if (b) M.A.bellMenu(b, null, true); }
        return;
      }
      const v = M.Views[App.viewName(r)] || M.Views.portafoglio;
      const scr = keepScroll ? App.saveScroll() : null, pscr = M.Panels.saveScroll();
      let main;
      try { main = v.render(); } catch (e) { console.error(e); main = '<div class="card"><h2>Errore nella vista</h2><p>' + esc(e.message) + '</p><pre class="mono small">' + esc(e.stack || '') + '</pre></div>'; }
      const pz = M.Panels.render(r);
      root.innerHTML = '<div class="app">' + App.top() + App.band() + '<div class="body">' + App.rail(App.navKey(r)) +
        '<div class="work' + (pz.right ? ' has-r' : '') + (pz.bottom ? ' has-b' : '') + '"><main class="main" id="main" tabindex="-1" data-region="main">' + App.crumb(r) + main + '</main>' +
        '<aside class="dock-r" aria-label="Pannelli a destra">' + pz.right + '</aside><div class="dock-b">' + pz.bottom + '</div><div class="floats">' + pz.float + '</div></div></div></div>';
      document.title = (v.title ? v.title + ' - ' : '') + 'meridian';
      const topEl = root.querySelector('.top'); if (topEl) document.documentElement.style.setProperty('--toph', topEl.offsetHeight + 'px');
      if (M.StatusBar) M.StatusBar.attach(root);
      if (v.after) { try { v.after(); } catch (e) { console.error(e); } }
      M.Panels.after();
      App.fit();
      /* pannelli in basso aperti, chiusi o ridimensionati */
      if (App._fitRo) App._fitRo.disconnect();
      const dkb = root.querySelector('.dock-b'); if (dkb && window.ResizeObserver) { App._fitRo = new ResizeObserver(() => App.fit()); App._fitRo.observe(dkb); }
      if (M.Storage) M.Storage.fillImages(root);
      if (scr) App.restoreScroll(scr);
      /* pagina nuova: si parte dall'alto (Indietro e Avanti rimettono poi il loro punto) */
      else if (App._page !== S.ui.route) window.scrollTo(0, 0);
      M.Panels.restoreScroll(pscr);
      App._page = S.ui.route;
      App.saveState();
      if (M.Links) M.Links.flush();
      if (App._bellKeep) { App._bellKeep = false; const b = root.querySelector('[data-a="bellMenu"]'); if (b) M.A.bellMenu(b, null, true); }
    },
    /* il Programma riempie la finestra: altezza del Gantt o del Reticolo fino alla barra di stato, così la pagina non scorre */
    fit() {
      /* fasce sotto la barra superiore (anteprima, progetto di studio): barra laterale e pannelli si accorciano */
      document.documentElement.style.setProperty('--bandh', U.sum([...document.querySelectorAll('#app .band')], (b) => b.offsetHeight) + 'px');
      const el = document.getElementById('gw') || document.querySelector('.netw'); if (!el || App.isPhone()) return;
      const sb = document.getElementById('sbar'), db = document.querySelector('.dock-b');
      const sotto = (sb ? sb.offsetHeight : 0) + (db ? db.offsetHeight : 0) + 10;
      el.style.height = Math.max(240, Math.floor(window.innerHeight - el.getBoundingClientRect().top - window.scrollY - sotto)) + 'px';
    },
    /* finestra separata (#/finestra/<id>): solo il pannello, senza barra superiore né barra laterale */
    renderSolo(root, id) {
      const p = M.Panels.get(id);
      document.body.classList.add('solo-win');
      S.phone = false;
      if (!p) { root.innerHTML = '<div class="solo"><p class="muted" style="padding:16px">Pannello non disponibile.</p></div>'; return; }
      document.title = 'meridian - ' + p.title;
      let body = '';
      try { body = p.render(); } catch (e) { console.error(e); body = '<p class="bad">' + esc(e.message) + '</p>'; }
      root.innerHTML = '<div class="solo" data-panel="' + id + '"><header class="pnlh"><span class="pnlt">' + UI.ic(p.icon, 15) + '<b>' + esc(p.title) + '</b></span><span class="dockb"><button type="button" class="btn sm" data-a="soloBack" data-id="' + id + '">Riporta nella finestra principale</button></span></header>' +
        (S.remotePreview ? '<p class="chip warn big ronly">Durante l\'anteprima si modifica dalla finestra principale</p>' : '') +
        '<div class="pnlb" data-pbody="' + id + '">' + body + '</div></div>';
      M.Panels.after();
      if (M.Storage) M.Storage.fillImages(root);
    },
    isSolo() { return /^#\/?finestra\//.test(location.hash); },
    /* ridisegna una sola zona: top, band, rail (di App) o una regione della vista; altrimenti tutta la pagina */
    renderRegion(nome) { return M.Fields.keep(() => App.drawRegion(nome)); },
    drawRegion(nome) {
      const el = document.querySelector('[data-region="' + nome + '"]');
      if (!el || App.isPhone()) { App.render(true); return; }
      if (nome === 'top' || nome === 'band' || nome === 'rail') {
        if (nome === 'band') { const sb = document.querySelector('[data-region="study"]'); if (sb) sb.remove(); }
        const html = nome === 'rail' ? App.rail(App.navKey(App.route())) : App[nome]();
        if (!html) { App.render(true); return; }
        UI.closePop(); el.outerHTML = html; App.fit(); return;
      }
      const v = M.Views[App.viewName()];
      if (!v || !v.regions || !v.regions[nome]) { App.render(true); return; }
      UI.closePop();
      el.innerHTML = v.regions[nome]();
      if (v.afterRegion) { try { v.afterRegion(nome); } catch (e) { console.error(e); } }
      if (M.Storage) M.Storage.fillImages(el);
    },
    saveScroll() { const o = { win: window.scrollY }; U.$$('[data-keep]').forEach((el) => { o[el.getAttribute('data-keep')] = [el.scrollLeft, el.scrollTop]; }); return o; },
    restoreScroll(o) { window.scrollTo(0, o.win); U.$$('[data-keep]').forEach((el) => { const v = o[el.getAttribute('data-keep')]; if (v) { el.scrollLeft = v[0]; el.scrollTop = v[1]; } }); },

    /* ultimo progetto aperto in cima a S.pref('recent.projects') */
    noteRecent() {
      const id = S.db.activeProject;
      const rec = S.pref('recent.projects') || [];
      if (rec[0] === id) return;
      S.setPref('recent.projects', [id].concat(rec.filter((x) => x !== id)).slice(0, 10), { render: false });
    },
    /* elementi della barra superiore dopo lo spazio, nell'ordine: ricerca, Annulla e Ripeti, Cronologia (aggiunti dai task successivi) */
    topTools() { return (M.Views.ricerca ? M.Views.ricerca.field() : '') + App.topUndo(); },
    /* Annulla e Ripeti con il nome dell'immissione */
    topUndo() {
      const u = S.undo[S.undo.length - 1], r = S.redo[S.redo.length - 1];
      const b = (id, ic, e, label) => '<button type="button" class="tib" data-a="' + id + '"' + (e ? ' title="' + label + ': ' + esc(e.label) + ' (' + esc(M.Keys.label(id)) + ')" aria-label="' + label + ': ' + esc(e.label) + '"' : ' disabled title="' + (id === 'undo' ? 'Niente da annullare' : 'Niente da ripetere') + '" aria-label="' + label + '"') + '>' + UI.ic(ic, 17) + '</button>';
      /* la Cronologia resta al suo posto anche dove non serve: spenta, così gli altri comandi non si spostano */
      const off = ['portafoglio', 'impostazioni'].includes(App.route().mod);
      const hist = '<button type="button" class="tib thist' + (!off && M.Panels.isOpen('history') ? ' on' : '') + '" data-a="historyPanel" title="' + (off ? 'Cronologia: apri un progetto' : 'Cronologia delle immissioni (' + esc(M.Keys.label('history')) + ')') + '" aria-label="Cronologia delle immissioni"' + (off ? ' disabled' : '') + '>' + UI.ic('hist', 17) + '</button>';
      return '<span class="tgrp">' + b('undo', 'undo', u, 'Annulla') + b('redo', 'redo', r, 'Ripeti') + hist + '</span>';
    },
    /* pillola di stato: si può modificare o no, e perché (al clic il motivo e il rimedio) */
    lockWhy() { const c = S.confirmed(); return S.phone ? 'phone' : S.remotePreview ? 'remote' : c.status === 'BASE' ? 'baseline' : !S.role().caps.length ? 'role' : null; },
    lockPill() {
      const lk = App.lockWhy();
      const b = (icon, text) => '<button type="button" class="est ro" data-a="lockInfo" aria-haspopup="dialog" aria-label="' + esc(text) + '" title="' + esc(text) + ': perché e come si rimedia">' + UI.ic(icon, 14) + '<span>' + esc(text) + '</span></button>';
      if (lk) return b('lock', 'Sola lettura: ' + { phone: 'vista telefono', remote: 'anteprima altrove', baseline: M.Lex.low(M.L('baseline')), role: 'ruolo' }[lk]);
      if (!S.role().caps.includes('schedule')) return b('edit', 'Modifica parziale');
      return '<span class="est ed" title="Modifica attiva">' + UI.ic('edit', 14) + '<span>Modifica attiva</span></span>';
    },
    top() {
      const c = S.confirmed(), p = S.P();
      const bl = S.baseline(p);
      let status = '';
      if (S.inPreview()) status = '<span class="chip warn big tst" title="Anteprima non confermata">' + UI.ic('alert', 14) + '<span>Anteprima non confermata</span></span>';
      else if (c.dirty) status = '<button type="button" class="chip warn big btnchip tst" data-a="schedPanel" aria-label="Da ricalcolare: apri il pannello Schedulazione" title="Da ricalcolare: apri il pannello Schedulazione">' + UI.ic('refresh', 14) + '<span>Da ricalcolare</span></button>' + UI.i('dirty');
      if (S.S().recalcMode === 'preview') status += '<span class="chip info big tmode">Ricalcolo in anteprima</span>';
      const u = S.user();
      /* termini lunghi (lessico Costruzioni): la riga si abbrevia, il testo intero resta nel suggerimento */
      const corta = (M.L('dataDate') + M.L('baseline')).length > 20, blT = bl ? bl.code : corta ? 'da assegnare' : 'nessuna';
      const proj = '<span class="psw"><button type="button" class="prjb" data-a="projMenu" aria-haspopup="menu" aria-label="' + esc(M.L('projOpen')) + ': ' + esc(c.code) + '. Cambia progetto" title="Cambia progetto">' + '<span>' + esc(c.code) + '</span>' + UI.ic('chevD', 13) + '</button>' +
        '<small title="' + esc(M.L('dataDate') + ' ' + U.fd(p.dataDate) + ' - ' + M.L('baseline') + ' ' + blT) + '"><a href="#/avanzamento/ciclo" title="Apri il ciclo del mese">' + (corta ? 'Agg.' : esc(M.L('dataDate'))) + ' ' + U.fd(p.dataDate) + '</a> - ' + (corta ? 'Rif.' : esc(M.L('baseline'))) + ' ' + esc(blT) + '</small></span>';
      const ini = u.name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
      return '<header class="top" data-region="top"><a class="brand" href="#/portafoglio" aria-label="meridian, torna al portafoglio">' + M.Brand.lockup(17, 'dark', { by: true }) + '</a>' +
        proj + App.lockPill() + status + '<span class="sp"></span>' + App.topTools() +
        '<span class="schedb"><button type="button" class="sbtn" data-a="f9" title="' + (S.inPreview() ? 'Conferma l\'anteprima' : 'Schedula') + ' (' + esc(M.Keys.label('schedule') || 'F9') + ')">' + UI.ic('clock', 16) + (S.inPreview() ? 'Conferma' : 'Schedula') + ' <kbd>' + esc(M.Keys.label('schedule') || 'F9') + '</kbd></button><button type="button" class="sbtn schedarr" data-a="schedPanel" title="Risultato, log e parametri della schedulazione" aria-label="Apri il pannello Schedulazione">' + UI.ic('chevD', 16) + '</button></span>' +
        App.topBell() +
        '<button type="button" class="tib twide' + (M.Panels.isOpen('guide') ? ' on' : '') + '" data-a="guidePage" title="Guida: il paragrafo di questa pagina (' + esc(M.Keys.label('help') || 'F1') + ')" aria-label="Guida: il paragrafo di questa pagina"><b aria-hidden="true">?</b></button>' +
        App.topCog() +
        '<button type="button" class="tib tnarrow" data-a="topMore" aria-haspopup="menu" title="Altri comandi" aria-label="Altri comandi">' + UI.ic('more', 17) + '</button>' +
        '<button type="button" class="tav" data-a="userMenu" aria-label="Utente: ' + esc(u.name) + ', ' + esc(S.role().name) + '" title="' + esc(u.name + ' - ' + S.role().name) + '"><i>' + esc(ini) + '</i><span class="tavn"><b>' + esc(u.name) + '</b><small>' + esc(S.role().name) + '</small></span>' + UI.ic('chevD', 13) + '</button></header>';
    },
    /* campanella (T-31) e Impostazioni (T-32) */
    topBell() {
      const n = App.pending().count;
      return '<button type="button" class="tib" data-a="bellMenu" aria-haspopup="dialog" aria-label="Notifiche e approvazioni' + (n ? ': ' + n + ' in attesa' : '') + '" title="Notifiche e approvazioni">' + UI.ic('bell', 17) + (n ? '<em>' + n + '</em>' : '') + '</button>';
    },
    /* elementi in attesa: inserimenti da campo inviati, proposte inviate, issue nuovi da soglia non ancora visti */
    pending(p) {
      p = p || S.P();
      const seen = ((S.pref('bell.seen') || {})[p.id]) || [];
      const entries = (p.progress || []).filter((x) => x.status === 'Inviato');
      const props = (p.proposals || []).filter((x) => x.status === 'Inviata');
      const issues = (p.issues || []).filter((x) => x.source === 'soglia' && x.status !== 'Chiuso' && !seen.includes(x.id));
      const sys = M.Storage && M.Storage.reminders ? M.Storage.reminders(S.db) : [];
      return { entries, props, issues, sys, count: entries.length + props.length + issues.length + sys.length };
    },
    topCog() { const on = App.route().mod === 'impostazioni'; return '<a class="tib twide' + (on ? ' on' : '') + '" href="#/impostazioni" title="Impostazioni (' + esc(M.Keys.label('settings')) + ')" aria-label="Impostazioni"' + (on ? ' aria-current="page"' : '') + '>' + UI.ic('cog', 17) + '</a>'; },

    /* fascia del progetto di studio (what-if): non è il programma corrente; le assunzioni si aprono */
    studyBand() {
      const p = S.P(); if (!p || p.kind !== 'studio') return '';
      const as = p.assumptions || [];
      return '<div class="band study" role="status" data-region="study">' + UI.ic('info') + '<span><b>Progetto di studio (what-if)</b>: non è il programma corrente.</span><details class="assum"><summary>' + as.length + (as.length === 1 ? ' assunzione' : ' assunzioni') + '</summary><ul class="plain small">' + as.map((x) => '<li>' + esc(x.text) + '</li>').join('') + '</ul></details><span class="sp"></span>' + (p.studyOf && S.proj(p.studyOf) ? '<button type="button" class="btn sm" data-a="studyExport">Esporta il confronto con il corrente</button>' : '') + '</div>';
    },
    band() {
      if (!S.inPreview()) return App.studyBand();
      const d = S.previewDiff();
      let txt;
      if (!d || d.error) txt = '<b>Anteprima non confermata</b>: il calcolo segnala errori (vedi log).';
      else txt = '<b>Anteprima non confermata</b> - ' + U.cnt(d.moved.length, 'attività spostata', 'attività spostate') + ', fine ' + (d.dFinish ? '<b class="' + (d.dFinish > 0 ? 'neg' : 'pos') + '">' + U.vsPrev(d.dFinish) + '</b>' : 'invariata') + ' (' + U.fd(d.finishTo) + ')' + (d.critChanged ? ', <b>percorso critico cambiato</b>' : '') + '.';
      const conflict = S.conflict ? '<span class="chip bad">Conflitto: versione ' + S.conflict.version + ' confermata da ' + esc(S.conflict.by || 'altro utente') + '</span>' + UI.i('conflict') : '';
      return App.studyBand() + '<div class="band" role="status" data-region="band">' + UI.ic('alert') + '<span>' + txt + '</span>' + conflict + UI.i('preview') + '<span class="sp"></span><button type="button" class="btn sm" data-a="previewDetails">Vedi cosa cambia</button><button type="button" class="btn sm" data-a="previewCancel">Annulla</button><button type="button" class="btn-p sm" data-a="previewConfirm">Conferma tutto</button></div>';
    },

    rail(r) {
      const pd = App.pending(); const pendingField = pd.entries.length + pd.props.length;
      const closed = S.pref('sidebar.boxClosed') || {};
      const rt = App.route();
      const open = S.pref('sidebar.open') || {};
      const grip = '<span class="ngrip" title="Trascina per riordinare (Alt+Maiusc+↑ e ↓)" aria-hidden="true">' + UI.ic('grip', 14) + '</span>';
      const star = (path, label) => { const on = M.Nav.isFav(path); return '<button type="button" class="nstar' + (on ? ' on' : '') + '" data-a="navFav" data-path="' + path + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Togli dai Preferiti: ' : 'Aggiungi ai Preferiti: ') + esc(label) + '" title="' + (on ? 'Togli dai Preferiti' : 'Aggiungi ai Preferiti') + '">' + UI.ic('star', 13) + '</button>'; };
      const item = (it, boxId) => {
        const subs = M.Router.subsReady(it.mod);
        const has = subs.length > 1;
        const isOpen = has && App.navOpen(it.mod, r, open);
        const cnt = it.mod === 'avanzamento' && pendingField ? '<em class="cnt">' + pendingField + '</em>' : '';
        const link = '<a href="#/' + it.mod + (has ? '/' + App.lastSub(it.mod) : '') + '" class="nv' + (r === it.mod ? ' on' : '') + (isOpen ? ' open' : '') + '"' + (r === it.mod && !has ? ' aria-current="page"' : '') + (has ? ' data-a="navMod" data-mod="' + it.mod + '"' : '') + '>' + UI.ic(it.icon, 17) + '<span>' + esc(it.label) + '</span>' + cnt + '</a>';
        const arrow = has ? '<button type="button" class="nchv" data-a="navSec" data-mod="' + it.mod + '" aria-expanded="' + isOpen + '" aria-label="' + (isOpen ? 'Chiudi' : 'Apri') + ' ' + esc(it.label) + '">' + UI.ic(isOpen ? 'chevD' : 'chevR', 14) + '</button>' : '';
        const sec = isOpen ? '<div class="nsubs">' + subs.map((sb) => { const on = rt.mod === it.mod && rt.sub === sb; const lab = M.Router.label(it.mod, sb); return '<div class="nsrow" data-ctx="nav" data-path="' + it.mod + '/' + sb + '"><a href="#/' + it.mod + '/' + sb + '" class="nsub' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(lab) + '</a>' + star(it.mod + '/' + sb, lab) + '</div>'; }).join('') + '</div>' : '';
        return '<div class="nitem" data-ctx="nav" data-path="' + it.mod + '" data-box="' + boxId + '" data-key="' + it.mod + '"><div class="nrow">' + grip + link + star(it.mod, it.label) + arrow + '</div>' + sec + '</div>';
      };
      const favItem = (path) => {
        const [mod, sub] = path.split('/');
        const on = rt.mod === mod && (!sub || rt.sub === sub);
        const lab = sub ? M.Router.label(mod, sub) : M.Router.label(mod);
        return '<div class="nitem" data-ctx="nav" data-path="' + path + '" data-box="preferiti" data-key="' + path + '"><div class="nrow">' + grip + '<a href="#/' + path + '" class="nv' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + UI.ic(M.Nav.iconOf(mod), 17) + '<span>' + esc(lab) + '</span>' + (sub ? '<small class="nmod">' + esc(M.Router.label(mod)) + '</small>' : '') + '</a>' + star(path, lab) + '</div></div>';
      };
      const box = (id, title, body) => {
        const shut = !!closed[id];
        return '<div class="nbox' + (shut ? ' shut' : '') + '" data-box="' + id + '"><button type="button" class="nboxh" data-a="navBox" data-box="' + id + '" aria-expanded="' + !shut + '"><span>' + esc(title) + '</span>' + UI.ic(shut ? 'chevR' : 'chevD', 13) + '</button>' +
          (shut ? '' : '<div class="nboxb">' + body + '</div>') + '</div>';
      };
      const favs = M.Nav.favorites();
      const col = !!S.pref('sidebar.collapsed') || App.isNarrow();
      if (col) {
        /* barra chiusa a tendina: solo icone; i moduli con sottopagine e i Preferiti aprono un piccolo menu */
        const ic = (it) => { const has = M.Router.subsReady(it.mod).length > 1; const cnt = it.mod === 'avanzamento' && pendingField ? '<em class="cnt">' + pendingField + '</em>' : ''; return '<a data-ctx="nav" data-path="' + it.mod + '" data-key="' + it.mod + '" class="nv' + (r === it.mod ? ' on' : '') + '"' + (has ? ' data-a="navMenu" data-mod="' + it.mod + '" role="button" aria-haspopup="menu"' : ' href="#/' + it.mod + '"') + (r === it.mod ? ' aria-current="page"' : '') + ' title="' + esc(it.label) + '" aria-label="' + esc(it.label) + '" tabindex="0">' + UI.ic(it.icon, 18) + cnt + '<span class="ntip">' + esc(it.label) + '</span></a>'; };
        const cboxes = (favs.length ? '<div class="nbox" data-box="preferiti"><a class="nv" data-a="navFavMenu" role="button" aria-haspopup="menu" title="Preferiti" aria-label="Preferiti" tabindex="0">' + UI.ic('star', 18) + '<span class="ntip">Preferiti</span></a></div>' : '') +
          M.Nav.BOXES.map((bx) => '<div class="nbox" data-box="' + bx.id + '">' + M.Nav.items(bx).map(ic).join('') + '</div>').join('');
        return '<nav class="rail col" aria-label="Moduli" data-region="rail"><div class="nav">' + cboxes + '</div><div class="railf"><button type="button" class="nv" data-a="toggleSidebar" title="Espandi la barra (' + M.Keys.label('toggleSidebar') + ')" aria-label="Espandi la barra laterale">' + UI.ic('chevR', 18) + '</button></div></nav>';
      }
      const boxes = (favs.length ? box('preferiti', 'Preferiti', favs.map(favItem).join('')) : '') + M.Nav.BOXES.map((bx) => box(bx.id, bx.title, M.Nav.items(bx).map((it) => item(it, bx.id)).join(''))).join('');
      const w = Math.max(180, Math.min(360, Number(S.pref('sidebar.width')) || 232));
      return '<nav class="rail" aria-label="Moduli" data-region="rail" style="--rw:' + w + 'px"><div class="redge" title="Trascina per allargare, doppio clic per chiudere" aria-hidden="true"><i></i></div><div class="nav">' + boxes + '</div>' +
        '<div class="railf"><a class="nv" href="guida/index.html" target="_blank" rel="noopener">' + UI.ic('book', 17) + '<span>Guida</span></a>' +
        '<button type="button" class="lnk ncomp" data-a="toggleSidebar">' + UI.ic('chevL', 15) + ' Comprimi <kbd>' + esc(M.Keys.label('toggleSidebar')) + '</kbd></button><span class="ver">meridian 2.0 - dati nel browser</span></div></nav>';
    }
  };
  M.App = App;

  /* ---------- Guida: pannello con la guida incorporata, riquadro rapido con F1, riferimenti ai paragrafi ---------- */
  let refs = null, refsLoad = null;
  const Guide = {
    anchor: null, cur: null,
    /* punto di lettura della guida nel pannello (scorrimento), ripreso quando il pannello si ridisegna */
    y: null, jump: false,
    base() { const p = S.db && S.P(); return ((p && p.lexicon) || {}).base === 'cos' ? 'cos' : 'pm'; },
    url(anchor, embed) { return 'guida/index.html?' + (embed ? 'embed=1&' : '') + 'lessico=' + Guide.base() + (anchor ? '#' + anchor : ''); },
    /* paragrafo della pagina corrente (tabella in js/info.js) */
    page(r) { return M.Info.page(r || App.route()); },
    /* apre la guida sull'ancora: nel pannello Guida o, con S.pref('guide.deepen') = 'tab', in una nuova scheda */
    open(anchor) {
      UI.closePop();
      anchor = anchor || Guide.page();
      if (S.pref('guide.deepen') === 'tab' || App.isPhone() || App.isSolo()) { window.open(Guide.url(anchor, false), '_blank', 'noopener'); return; }
      Guide.anchor = anchor; Guide.jump = true;
      M.Panels.open('guide');
    },
    /* F1: riquadro rapido dell'elemento con il focus (data-info o data-term), altrimenti il paragrafo della pagina */
    help() {
      const a = document.activeElement;
      let el = null;
      if (S.pref('guide.f1') !== false && a && a !== document.body && a.closest) {
        el = a.closest('[data-info],[data-term]');
        if (!el) { const box = a.closest('label, .fld, .opt, .kpi, .evk, th, .card-h, .ctl'); if (box) el = box.querySelector('[data-info],[data-term]'); }
      }
      if (el) { UI.popInfo(el); return; }
      Guide.open(Guide.page());
    },
    /* "Guida, par. 6.1": numeri letti una volta da guida/index.html; finché non ci sono, "Guida" */
    ref(anchor) {
      if (refs) return refs[anchor] ? 'Guida, ' + refs[anchor] : 'Guida';
      Guide.loadRefs();
      return 'Guida';
    },
    loadRefs() {
      if (refsLoad || !window.fetch || !window.DOMParser) return refsLoad;
      refsLoad = fetch('guida/index.html').then((r) => (r.ok ? r.text() : '')).then((t) => {
        const map = {}, d = new DOMParser().parseFromString(t, 'text/html');
        let ch = '', par = '';
        d.querySelectorAll('section.chapter[id], h3[id], h4[id]').forEach((n) => {
          const num = n.tagName === 'SECTION' ? n.querySelector('h2 .n') : n.querySelector('.n');
          if (n.tagName === 'SECTION') { ch = num ? num.textContent.trim() : ''; par = ''; map[n.id] = 'cap. ' + ch; return; }
          if (/^g-gl-/.test(n.id)) { map[n.id] = 'Glossario'; return; }
          if (n.tagName === 'H3') par = num ? num.textContent.trim() : '';
          map[n.id] = par ? 'par. ' + par : 'cap. ' + ch;
        });
        refs = map;
      }).catch(() => { refs = {}; }).then(() => {
        document.querySelectorAll('[data-gref]').forEach((el) => { el.textContent = Guide.ref(el.getAttribute('data-gref')); });
      });
      return refsLoad;
    }
  };
  M.Guide = Guide;
  M.Panels.register({
    id: 'guide', title: 'Guida', icon: 'book',
    def: { dock: 'right', pinned: false, size: 420 },
    render() {
      /* il punto di lettura si riprende a ogni nuovo disegno, salvo quando si apre su un'ancora nuova */
      if (Guide.jump) { Guide.jump = false; Guide.y = null; }
      Guide.cur = Guide.anchor || Guide.page();
      return '<iframe class="guidefr" title="Guida di meridian" src="' + esc(Guide.url(Guide.cur, true)) + '"></iframe>';
    },
    /* a guida caricata (immagini comprese) si torna al punto di lettura o all'ancora, che le immagini possono aver spostato (scrollIntoView scorrerebbe anche la pagina) */
    after(el) {
      const f = el.querySelector('iframe.guidefr'), y = Guide.y, a = Guide.cur;
      if (f) f.addEventListener('load', () => { try { const w = f.contentWindow; if (y !== null) w.scrollTo({ top: y, behavior: 'instant' }); else { const t = w.document.getElementById(a); if (t) w.scrollTo({ top: t.getBoundingClientRect().top + w.scrollY - 16, behavior: 'instant' }); } w.addEventListener('scroll', () => { Guide.y = w.scrollY; }, { passive: true }); } catch (e) { /* */ } }, { once: true });
    }
  });

  /* ---------- azioni globali ---------- */
  Object.assign(M.A, {
    info(el) { if (UI.popOpenFor(el)) UI.closePop(); else UI.popInfo(el); },
    term(el) { if (UI.popOpenFor(el)) UI.closePop(); else UI.popInfo(el); },
    guideOpen(el) { M.Guide.open(el.getAttribute('data-g')); },
    guidePage() { M.Guide.open(M.Guide.page()); },
    closePop() { UI.closePop(); },
    closeModal() { UI.closeModal(); },
    /* el.note: nota già chiesta (nota obbligatoria) */
    f9(el) {
      if (S.inPreview()) return M.A.previewConfirm();
      const c = S.confirmed();
      if (S.deny('schedule', c)) return;
      if (S.S().noteRequired && !(el && el.note)) {
        UI.prompt('Nota della versione', 'Cosa cambia in questa versione (obbligatoria)', '', (note) => { if (!String(note || '').trim()) { UI.toast('La nota della versione è obbligatoria.', 'warn'); return; } M.A.f9({ note: String(note).trim() }); }, { ok: 'Schedula' });
        return;
      }
      /* progetti grandi: prima l'indicatore di calcolo, poi la schedulazione (risposta entro 100 ms) */
      const n = (c.activities || []).length;
      if (n > 500 && !(el && el.now)) {
        const note = el && el.note;
        document.body.classList.add('busy');
        const sb = document.querySelector('[data-a="f9"]'); if (sb) { sb.disabled = true; sb.setAttribute('aria-busy', 'true'); }
        UI.toast('Calcolo di ' + U.int(n) + ' attività in corso...', 'info');
        setTimeout(() => { document.body.classList.remove('busy'); M.A.f9({ note, now: true }); }, 30);
        return;
      }
      const before = c.sched && c.sched.finishDay;
      const r = S.f9(el && el.note);
      if (!r.ok) { UI.toast('Schedulazione non riuscita: ' + U.cnt(r.sched.errors, 'errore', 'errori') + ' (loop). Apri il log.', 'bad'); App.go('schedula'); return; }
      const d = before ? M.Cal.between(S.cal(c.calId) || M.CPM.DEFAULT_CAL, before + 1, r.sched.finish) : 0;
      UI.toast('Schedulato: fine ' + U.fd(r.sched.finishDay) + (d ? ' (' + U.vsPrev(d) + ')' : '') + ', ' + U.cnt(r.sched.errors, 'errore', 'errori') + ', ' + U.cnt(r.sched.warnings, 'avviso', 'avvisi') + ', ' + U.cnt(r.sched.paths.length, 'percorso critico', 'percorsi critici') + '.', 'ok');
    },
    previewCancel() { UI.confirm('Annullare l\'anteprima?', 'Tutte le modifiche fatte in anteprima verranno scartate e torni al programma confermato.', 'Annulla anteprima', () => { S.cancelPreview(); UI.toast('Anteprima annullata: ripristinato il programma confermato.', 'info'); }, true); },
    previewConfirm() {
      const d = S.previewDiff();
      if (!d || d.error) { UI.toast('L\'anteprima contiene errori di calcolo: correggili o annulla.', 'bad'); return; }
      UI.modal({ title: 'Conferma l\'anteprima', info: 'versions', body: M.Views.previewSummary(d) + '<label class="fld">Nota della versione<input class="inp" id="pv-note" placeholder="Es. accorciata A1020 con seconda squadra"></label><p class="help">La conferma è tutto o niente e crea la versione ' + ((S.confirmed().version || 0) + 1) + ' con autore, data e nota.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Torna all\'anteprima</button><button type="button" class="btn-p" data-a="previewDoConfirm">Conferma tutto</button>' });
    },
    previewDoConfirm(el, ev, force) {
      const noteEl = document.getElementById('pv-note');
      const note = noteEl ? noteEl.value : '';
      if (S.S().noteRequired && !note.trim() && force !== true) { UI.toast('La nota della versione è obbligatoria.', 'warn'); if (noteEl) noteEl.focus(); return; }
      const r = S.confirmPreview(note, force === true);
      if (r.conflict) {
        UI.closeModal();
        UI.modal({ title: 'Conflitto con un altro utente', info: 'conflict', body: '<p>Mentre lavoravi in anteprima, <b>' + esc(r.conflict.by || 'un altro utente') + '</b> ha confermato la versione <b>' + r.conflict.version + '</b> di questo progetto' + (r.conflict.at ? ' (' + U.fts(r.conflict.at) + ')' : '') + '.</p><p>(a) Sovrascrivi: la tua anteprima diventa la versione successiva e le loro modifiche si perdono. (b) Annulla l\'anteprima e riparti dalla versione nuova.</p>', foot: '<button type="button" class="btn" data-a="previewCancelNow">(b) Annulla e ricarica</button><button type="button" class="btn-d" data-a="previewForce">(a) Sovrascrivi</button>' });
        return;
      }
      if (!r.ok) { UI.toast('Conferma non riuscita.', 'bad'); return; }
      UI.closeModal();
      UI.toast('Anteprima confermata: creata la versione ' + S.confirmed().version + '.', 'ok');
    },
    previewForce() { UI.closeModal(); M.A.previewDoConfirm(null, null, true); },
    previewCancelNow() { UI.closeModal(); S.cancelPreview(); },
    previewDetails() { const d = S.previewDiff(); UI.modal({ title: 'Cosa cambia rispetto al programma confermato', wide: true, info: 'preview', body: M.Views.previewSummary(d, true) }); },
    /* selettore del progetto: ultimi tre aperti, poi correnti, copie e baseline */
    projMenu(el) {
      if (UI.popOpenFor(el)) { UI.closePop(); return; }
      const c = S.confirmed();
      const projs = S.projects();
      const it = (x) => '<button type="button" class="menuit' + (x.id === c.id ? ' on' : '') + '" data-a="projPick" data-id="' + x.id + '"><span class="mono">' + esc(x.code) + '</span> <small>' + esc(x.name || '') + '</small></button>';
      const rec = (S.pref('recent.projects') || []).map((id) => projs.find((x) => x.id === id)).filter(Boolean).slice(0, 3);
      const groups = [['CURR', 'Programmi correnti'], ['BKG', 'Copie e scenari (BKG)'], ['BASE', 'Baseline (BASE)']];
      UI.popover(el, (rec.length ? '<b class="pt">Aperti di recente</b>' + rec.map(it).join('') : '') +
        groups.map(([k, l]) => { const list = projs.filter((x) => x.status === k); return list.length ? '<b class="pt">' + l + '</b>' + list.map(it).join('') : ''; }).join('') +
        '<hr><button type="button" class="menuit" data-a="info" data-info="dataDate">Cos\'è la ' + esc(M.Lex.low(M.L('dataDate'))) + '</button>');
    },
    /* sotto i 1.280 px guida e impostazioni (e, sotto i 900, la Cronologia) stanno nel menu con i tre punti */
    headMore(el) { UI.headMore(el); },
    topMore(el) {
      if (UI.popOpenFor(el)) { UI.closePop(); return; }
      const off = ['portafoglio', 'impostazioni'].includes(App.route().mod);
      const key = (id) => ' <small>' + esc(M.Keys.label(id) || '') + '</small>';
      UI.popover(el, '<b class="pt">Altri comandi</b>' +
        (window.innerWidth < 900 ? '<button type="button" class="menuit" data-a="historyPanel"' + (off ? ' disabled title="Cronologia: apri un progetto"' : '') + '>Cronologia' + key('history') + '</button>' : '') +
        '<button type="button" class="menuit" data-a="guidePage">Guida di questa pagina' + key('help') + '</button>' +
        '<a class="menuit" href="#/impostazioni">Impostazioni' + key('settings') + '</a>');
    },
    projPick(el) { UI.closePop(); const id = el.getAttribute('data-id'); if (id !== S.db.activeProject) S.setActive(id); },
    /* campanella: elenco degli elementi in attesa con Approva, Respingi e Apri */
    bellMenu(el, ev, keep) {
      if (!keep && UI.popOpenFor(el)) { UI.closePop(); return; }
      const p = S.P(), d = App.pending(p);
      const AV = M.Views.avanzamento;
      const user = (id) => (S.db.users.find((u) => u.id === id) || { name: id || '' }).name;
      const act = (id) => p.activities.find((a) => a.id === id);
      /* sul telefono si approvano solo gli inserimenti da campo; proposte di modifica dal computer */
      const ph = App.isPhone();
      const canA = ph ? App.phoneCan('approve') : S.can('approve'), canS = ph ? false : S.can('schedule');
      const btns = (kind, id, can, code, why, aid) => '<div class="bact">' + (can ? '<button type="button" class="btn sm" data-a="bellDo" data-k="' + kind + '" data-v="ok" data-id="' + id + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>Approva</button><button type="button" class="btn sm" data-a="bellDo" data-k="' + kind + '" data-v="no" data-id="' + id + '">Respingi</button>' : '') +
        '<button type="button" class="btn sm" data-a="bellOpen" data-att="' + esc(code || '') + '" data-id="' + esc(aid || '') + '">Apri</button></div>' + (ph && can && why ? '<span class="neg">' + esc(why) + '</span>' : '');
      const ent = d.entries.map((e) => { const a = act(e.actId) || { code: '', name: '' }; const before = a.id ? AV.entryText({ values: AV.curVals(a) }) : ''; return '<div class="bit"><span><span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) + '</span><span class="muted">' + esc(user(e.by)) + ' - ' + U.fts(e.at) + '</span>' + (before ? '<span class="bva"><span class="muted">Prima</span> ' + esc(before) + '</span>' : '') + '<span class="bva"><span class="muted">Dopo</span> <b>' + esc(AV.entryText(e)) + '</b></span>' + btns('e', e.id, canA, a.code, (() => { const er = AV.entryErrors(e.id); return er.length ? 'Correggi gli errori prima di approvare: ' + er.join('; ') : ''; })(), a.id) + '</div>'; }).join('');
      const prp = d.props.map((x) => { const a = act(x.actId); return '<div class="bit"><span>' + (a ? '<span class="mono">' + esc(a.code) + '</span> ' + esc(a.name) : esc(x.kind)) + '</span><span class="muted">' + esc(user(x.by)) + ' - ' + U.fts(x.at) + '</span><span>' + esc(x.text) + '</span>' + (ph ? '<span class="muted">Le proposte si approvano dal computer.</span>' : btns('p', x.id, canS, a ? a.code : '', '', a ? a.id : '')) + '</div>'; }).join('');
      const iss = d.issues.map((i) => '<div class="bit"><span><span class="mono">' + esc(i.id) + '</span> ' + esc(i.title) + '</span><span class="muted">Issue da soglia - ' + U.fd(i.created) + '</span><div class="bact">' + (ph ? '<button type="button" class="btn sm" data-a="mTab" data-k="altro">Apri</button>' : '<a class="btn sm" href="#/controllo/issue-rischi">Apri</a>') + '</div></div>').join('');
      const sys = (d.sys || []).map((x) => '<div class="bit"><span><b>' + esc(x.title) + '</b></span><span class="muted">' + esc(x.text) + '</span><div class="bact">' + (x.kind === 'backup' ? '<button type="button" class="btn sm" data-a="backup">Esporta ora</button>' : '') + (ph ? '' : '<a class="btn sm" href="#/amministrazione/dati">Dati e backup</a>') + '</div></div>').join('');
      UI.popover(el, '<b class="pt">Notifiche e approvazioni</b><div class="bell">' +
        (d.count ? (sys ? '<h3>Dati</h3>' + sys : '') + (ent ? '<h3>Inserimenti da campo</h3>' + ent : '') + (prp ? '<h3>Proposte di modifica</h3>' + prp : '') + (iss ? '<h3>Nuovi issue da soglia</h3>' + iss : '') : '<p class="muted">Niente in attesa.</p>') + '</div>');
      /* gli issue mostrati contano come visti: il contatore scende al prossimo disegno */
      if (d.issues.length) { const seen = Object.assign({}, S.pref('bell.seen') || {}); seen[p.id] = (seen[p.id] || []).concat(d.issues.map((i) => i.id)); S.setPref('bell.seen', seen, { render: false }); }
    },
    bellDo(el) {
      if (App.isPhone()) { if (App.phoneCan('approve') && el.getAttribute('data-k') === 'e') App.phoneDo(() => M.A.bellAct(el)); return; }
      M.A.bellAct(el);
    },
    bellAct(el) {
      const k = el.getAttribute('data-k'), ok = el.getAttribute('data-v') === 'ok', id = el.getAttribute('data-id');
      const AV = M.Views.avanzamento;
      const undo = { label: 'Annulla', run: () => { S.undoLast(); App.render(true); } };
      const done = (msg) => UI.toast(msg, 'ok', { action: undo });
      if (k === 'e' && ok) { App._bellKeep = true; if (AV.approveEntry(id)) done('Inserimento approvato e applicato al programma.'); else App._bellKeep = false; return; }
      if (k === 'p' && ok) { App._bellKeep = true; if (AV.approveProp(id)) done('Proposta approvata.'); else App._bellKeep = false; return; }
      if (k === 'p') { App._bellKeep = true; if (AV.rejectProp(id)) done('Proposta respinta.'); else App._bellKeep = false; return; }
      UI.prompt('Respingi inserimento', 'Motivo (obbligatorio)', '', (reason) => {
        if (!reason) { UI.toast('Il motivo è obbligatorio.', 'warn'); return; }
        App._bellKeep = true; if (App.phoneDo(() => AV.rejectEntry(id, reason))) done('Inserimento respinto.'); else App._bellKeep = false;
      });
    },
    bellOpen(el) {
      UI.closePop();
      if (App.isPhone()) { S.ui.mTab = 'programma'; S.ui.mOpen = el.getAttribute('data-id') || null; S.saveUi(); App.render(); return; }
      App.go('avanzamento', 'inserimento', { att: el.getAttribute('data-att') });
    },
    /* clic sulla pillola di stato: motivo della sola lettura e rimedio */
    lockInfo(el) {
      if (UI.popOpenFor(el)) { UI.closePop(); return; }
      const lk = App.lockWhy(), c = S.confirmed();
      const pop = (title, text, acts) => UI.popover(el, '<b class="pt">' + esc(title) + '</b>' + text + '<div class="acts">' + (acts || '') + '<button type="button" class="btn sm" data-a="closePop">Chiudi</button></div>');
      if (lk === 'phone') { pop('Finestra stretta: vista telefono', '<p>Sotto i 700 px di larghezza meridian mostra la vista da telefono, che consulta e aggiorna l\'avanzamento ma non modifica il programma. Allarga la finestra per tornare a lavorare.</p>'); return; }
      if (lk === 'remote') { pop('Anteprima aperta in un\'altra finestra', '<p>' + esc(S.lockText('remote')) + '</p>'); return; }
      if (lk === 'baseline') {
        const cur = S.projects((p) => p.status === 'CURR' && p.work === c.work)[0];
        pop('Questo progetto è in sola lettura: ' + M.Lex.low(M.L('baseline')), '<p>' + esc(c.code) + ' è un riferimento salvato: non si modifica, per non cambiare i confronti.' + (cur ? ' Per lavorare apri il programma corrente.' : '') + '</p>', cur ? '<button type="button" class="btn-p sm" data-a="projPick" data-id="' + esc(cur.id) + '">Apri ' + esc(cur.code) + '</button>' : '');
        return;
      }
      const caps = M.Views.admin.CAPS.filter(([k]) => S.role().caps.includes(k));
      pop(caps.length ? 'Modifica parziale' : 'Ruolo in sola lettura', '<p>Il ruolo ' + esc(S.role().name) + (caps.length ? ' permette solo:</p><ul class="plain">' + caps.map(([, l]) => '<li>' + esc(M.Lex.fill(l)) + '</li>').join('') + '</ul>' : ' consulta senza modificare.</p>'), '<button type="button" class="btn-p sm" data-a="lockUser">Cambia utente</button>');
    },
    lockUser() { UI.closePop(); const b = document.querySelector('.top [data-a="userMenu"]'); if (b) M.A.userMenu(b); },
    userMenu(el) {
      const u = S.user();
      const html = '<b class="pt">Utente attivo: ' + esc(u.name + ' - ' + S.role().name) + '</b><p class="small">I permessi dipendono dal ruolo e dal ' + esc(M.Lex.low(M.L('obsBranch'))) + '. Cambia utente per provare i ruoli.</p>' + S.db.users.map((x) => '<button type="button" class="menuit' + (x.id === u.id ? ' on' : '') + '" data-a="switchUser" data-id="' + x.id + '">' + esc(x.name) + ' <small>' + esc((S.ROLES[x.role] || {}).name || x.role) + '</small></button>').join('') + '<hr>' +
        '<a class="menuit" href="#/impostazioni">Impostazioni <small>' + esc(M.Keys.label('settings')) + '</small></a><a class="menuit" href="#/amministrazione">Amministrazione</a>';
      UI.popover(el, html);
    },
    switchUser(el) {
      if (S.inPreview()) { UI.toast('Conferma o annulla l\'anteprima prima di cambiare utente.', 'warn'); return; }
      S.db.currentUser = el.getAttribute('data-id'); S.save(); UI.closePop();
      if (!S.obsAllows(S.confirmed())) { const first = S.projects((p) => p.status === 'CURR')[0]; if (first) S.db.activeProject = first.id; }
      M.Palettes.apply(S.pref('palette'));
      UI.toast('Ora sei ' + S.user().name + ' (' + S.role().name + ').', 'info');
      App.render();
    },
    phonePreview() { S.ui.forcePhone = true; S.saveUi(); App.render(); },
    exitPhone() { S.ui.forcePhone = false; S.saveUi(); App.render(); },
    go(el) { App.go(el.getAttribute('data-r')); },
    undo() { S.undoLast(); },
    redo() { S.redoLast(); },
    back() { App.saveState(); if ((App._idx || 0) > 0) history.back(); },
    forward() { App.saveState(); if (App.navList()[(App._idx || 0) + 1]) history.forward(); },
    /* clic sul nome di un modulo con sottopagine: apre la sua sezione (con la fisarmonica chiude le altre), il collegamento porta alla prima sottopagina */
    navMod(el) {
      App.openSection(el.getAttribute('data-mod'));
      if (location.hash === el.getAttribute('href')) App.renderRegion('rail');
    },
    /* clic sulla freccia: apre o chiude la sezione */
    navSec(el) {
      const mod = el.getAttribute('data-mod');
      if (App.navOpen(mod)) { const open = Object.assign({}, S.pref('sidebar.open') || {}); open[mod] = false; S.setPref('sidebar.open', open, { render: false }); }
      else App.openSection(mod);
      App.renderRegion('rail');
    },
    navFav(el) { const added = M.Nav.toggleFav(el.getAttribute('data-path')); App.renderRegion('rail'); UI.toast(added ? 'Aggiunta ai Preferiti.' : 'Tolta dai Preferiti.', 'info'); },
    soloBack(el) { const id = el.getAttribute('data-id'); try { M.Storage.channel.postMessage({ type: 'panel-closed', id }); } catch (e) { /* */ } App._closedSent = true; window.close(); },
    toggleSidebar() { UI.closePop(); S.setPref('sidebar.collapsed', !S.pref('sidebar.collapsed'), { render: false }); App.renderRegion('rail'); },
    navMenu(el) {
      const mod = el.getAttribute('data-mod'), rt = App.route();
      if (UI.popOpenFor && UI.popOpenFor(el)) { UI.closePop(); return; }
      UI.popover(el, '<b class="pt">' + esc(M.Router.label(mod)) + '</b>' + M.Router.subsReady(mod).map((sb) => '<a class="menuit' + (rt.mod === mod && rt.sub === sb ? ' on' : '') + '" href="#/' + mod + '/' + sb + '">' + esc(M.Router.label(mod, sb)) + '</a>').join(''));
    },
    navFavMenu(el) {
      if (UI.popOpenFor && UI.popOpenFor(el)) { UI.closePop(); return; }
      UI.popover(el, '<b class="pt">Preferiti</b>' + M.Nav.favorites().map((f) => { const [m, sb] = f.split('/'); return '<a class="menuit" href="#/' + f + '">' + esc(sb ? M.Router.label(m, sb) : M.Router.label(m)) + (sb ? ' <small>' + esc(M.Router.label(m)) + '</small>' : '') + '</a>'; }).join(''));
    },
    navBox(el) { const id = el.getAttribute('data-box'); const cl = Object.assign({}, S.pref('sidebar.boxClosed') || {}); cl[id] = !cl[id]; S.setPref('sidebar.boxClosed', cl, { render: false }); App.renderRegion('rail'); },
    /* collegamento a un'attività: con data-r apre il Gantt con l'attività al centro ed evidenziata */
    studyExport() { const p = S.P(); const src = p && S.proj(p.studyOf); if (!src) return; const base = U.clone(src); base.sched = M.CPM.schedule(base, S.db, S.schedOpt()); const w = U.clone(p); w.sched = M.CPM.schedule(w, S.db, S.schedOpt()); U.download('Confronto_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([M.Risk.compareSheet(base, w)])); },
    selAct(el) { const id = el.getAttribute('data-id'); if (el.getAttribute('data-r') && M.Links) { M.Links.open('act', id, 'gantt'); return; } S.ui.sel = id; S.saveUi(); App.render(true); }
  });

  /* riepilogo dell'anteprima (usato da banda e conferma) */
  M.Views.previewSummary = function (d, full) {
    if (!d) return '<p>Nessuna anteprima aperta.</p>';
    const rows = d.moved.slice(0, full ? 500 : 12).map((m) => '<tr><td class="mono">' + esc(m.act.code) + '</td><td>' + esc(m.act.name) + '</td><td class="n ' + UI.dayCls(-(m.ds || 0)) + '">' + (m.isNew ? 'nuova' : U.vsPrev(m.ds || 0)) + '</td><td class="n ' + UI.dayCls(-(m.df || 0)) + '">' + (m.isNew ? '' : U.vsPrev(m.df || 0)) + '</td><td>' + (m.isNew ? '' : m.critFrom === m.critTo ? (m.critTo ? 'critica' : '') : m.critTo ? '<b class="neg">diventa critica</b>' : '<b class="pos">non più critica</b>') + '</td></tr>');
    return '<div class="kpis"><div class="kpi"><p class="ey">Fine progetto</p><div class="v ' + UI.dayCls(-d.dFinish) + '">' + U.fd(d.finishTo) + '</div><p>' + (d.dFinish ? U.vsPrev(d.dFinish) + ', rispetto a ' + U.fd(d.finishFrom) : 'invariata') + '</p></div><div class="kpi"><p class="ey">Attività spostate</p><div class="v">' + d.moved.length + '</div><p>' + U.cnt(d.changes, 'modifica', 'modifiche') + ' in anteprima</p></div><div class="kpi"><p class="ey">Percorsi critici</p><div class="v">' + d.pathsTo + '</div><p>' + (d.critChanged ? 'cambiato (prima ' + d.pathsFrom + ')' : 'invariato') + '</p></div></div>' +
      UI.table(['ID', 'Attività', { t: 'Delta inizio', n: 1 }, { t: 'Delta fine', n: 1 }, 'Criticità'], rows, { empty: 'Nessuna attività spostata' }) + (!full && d.moved.length > 12 ? '<p class="help">Altre ' + (d.moved.length - 12) + ' attività: usa "Vedi cosa cambia".</p>' : '');
  };

  /* ---------- eventi globali ---------- */
  function dispatch(map, name, el, ev) {
    const f = map[name];
    if (!f) { console.warn('azione mancante', name); return; }
    try { f(el, ev); } catch (e) { console.error(e); UI.toast('Errore: ' + e.message, 'bad'); }
  }
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (el && !el.disabled) {
      if (el.tagName === 'A' && !el.getAttribute('href')) ev.preventDefault();
      if (el.tagName === 'TR' && ev.target.closest('input, select, button, a, textarea, label')) return;
      dispatch(M.A, el.getAttribute('data-a'), el, ev);
      if (S.db) App.saveState();
      return;
    }
    if (!ev.target.closest('.pop') && !ev.target.closest('[data-a="info"]') && !ev.target.closest('[data-a="term"]')) UI.closePop();
  });
  /* nome del file scelto accanto al pulsante di UI.file */
  document.addEventListener('change', (ev) => { const w = ev.target.type === 'file' && ev.target.closest('.filew'); if (w) w.querySelector('.fname').textContent = [...ev.target.files].map((f) => f.name).join(', ') || 'Nessun file scelto'; });
  /* cambi dei campi: date, menu e ordine tra modifica e cursore in js/fields.js */
  M.Fields.onChange((el, ev) => dispatch(M.C, el.getAttribute('data-c'), el, ev));
  const inputDeb = U.debounce((el, ev) => dispatch(M.I, el.getAttribute('data-i'), el, ev), 220);
  document.addEventListener('input', (ev) => { const el = ev.target.closest('[data-i]'); if (el) inputDeb(el, ev); });
  document.addEventListener('paste', (ev) => {
    const inField = /INPUT|TEXTAREA|SELECT/.test((ev.target.tagName || ''));
    if (inField || UI.modalOpen()) return;
    const v = M.Views[App.viewName()];
    if (v && v.paste) { const t = ev.clipboardData && ev.clipboardData.getData('text/plain'); if (t) { ev.preventDefault(); v.paste(t); } }
  });
  window.addEventListener('hashchange', () => {
    if (!S.db || App.isSolo()) { App.render(); return; }
    const st = App.navEnter();
    if (!st) { App.render(); return; }
    /* Indietro o Avanti: selezione, Focus e scorrimento della schermata, senza riapplicare i parametri dell'indirizzo */
    App._lastHash = location.hash;
    S.ui.sel = st.sel; if (st.focusId !== undefined) S.ui.focusId = st.focusId; S.saveUi();
    App.render();
    if (st.scroll) { App.restoreScroll(st.scroll); requestAnimationFrame(() => App.restoreScroll(st.scroll)); }
  });
  /* percorso guidato: dopo il cambio di pagina (e il suo disegno) si controlla se il passo è fatto */
  window.addEventListener('hashchange', () => { if (M.Learn && S.db && !App.isSolo()) M.Learn.check(); });
  /* lo stato si aggiorna mentre si lavora: scorrimento, clic, prima di lasciare la pagina */
  document.addEventListener('scroll', U.debounce(() => App.saveState(), 150), true);
  document.addEventListener('pointerdown', (ev) => { if (ev.target.closest && ev.target.closest('a[href^="#"]')) App.saveState(); }, true);
  M.Keys.register({ id: 'redo', group: 'Modifica', label: 'Ripeti', keys: ['Ctrl+y', 'Ctrl+Maiusc+z'], run: () => S.redoLast() });
  M.Keys.register({ id: 'back', group: 'Navigazione', label: 'Indietro', keys: ['Alt+ArrowLeft'], inField: true, when: () => !App.isPhone(), run: () => M.A.back() });
  M.Keys.register({ id: 'forward', group: 'Navigazione', label: 'Avanti', keys: ['Alt+ArrowRight'], inField: true, when: () => !App.isPhone(), run: () => M.A.forward() });

  /* bordo della barra laterale: trascinando cambia la larghezza (180-360 px) senza ridisegnare; doppio clic chiude a tendina */
  let edge = null;
  document.addEventListener('pointerdown', (ev) => {
    const e = ev.target.closest && ev.target.closest('.rail .redge');
    if (!e || ev.button !== 0) return;
    const rail = e.closest('.rail');
    edge = { rail, x: ev.clientX, w: rail.getBoundingClientRect().width };
    document.body.classList.add('resizing');
    ev.preventDefault();
  });
  document.addEventListener('pointermove', (ev) => {
    if (!edge) return;
    edge.cur = Math.round(Math.max(180, Math.min(360, edge.w + ev.clientX - edge.x)));
    edge.rail.style.setProperty('--rw', edge.cur + 'px');
  });
  const edgeEnd = () => {
    if (!edge) return;
    const e = edge; edge = null;
    document.body.classList.remove('resizing');
    if (e.cur) S.setPref('sidebar.width', e.cur, { render: false });
  };
  document.addEventListener('pointerup', edgeEnd);
  document.addEventListener('pointercancel', edgeEnd);
  document.addEventListener('dblclick', (ev) => { if (ev.target.closest && ev.target.closest('.rail .redge')) M.A.toggleSidebar(); });
  M.Keys.register({ id: 'toggleSidebar', group: 'Navigazione', label: 'Barra laterale', keys: ['Ctrl+b'], when: () => !App.isPhone() && !App.isNarrow(), run: () => M.A.toggleSidebar() });
  window.addEventListener('beforeunload', (ev) => { if (S.saveTimer) S.flush(); if (S.inPreview()) { ev.preventDefault(); ev.returnValue = 'Anteprima non confermata'; return 'Anteprima non confermata'; } });
  let lastPhone = null;
  let lastLand = null;
  window.addEventListener('resize', () => App.fit());
  if (window.matchMedia) window.matchMedia(App.NARROW_MQ).addEventListener('change', () => { if (App.isPhone() || !document.querySelector('.rail')) return; UI.closePop(); App.renderRegion('rail'); });
  window.addEventListener('resize', U.debounce(() => {
    const ph = App.isPhone(), ld = App.isLandscape();
    document.body.classList.toggle('tablet', App.isTablet());
    if (ph !== lastPhone || ld !== lastLand) { lastPhone = ph; lastLand = ld; App.render(); }
  }, 200));
  window.addEventListener('online', () => { if (M.Views.avanzamento && M.Views.avanzamento.syncOutbox) M.Views.avanzamento.syncOutbox(true); });

  S.on((why) => {
    if (why === 'preview-block') { UI.modal({ title: 'Anteprima aperta', info: 'preview', body: '<p>Hai un\'anteprima non confermata su <b>' + esc(S.confirmed().code) + '</b>. Confermala o annullala prima di cambiare progetto.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Resta qui</button><button type="button" class="btn" data-a="previewCancel">Annulla anteprima</button><button type="button" class="btn-p" data-a="previewConfirm">Conferma</button>' }); App.render(true); return; }
    if (why === 'prefs') { M.Palettes.apply(S.pref('palette')); App.render(true); return; }
    if (why === 'remote') { if (!UI.modalOpen()) App.render(true); if (S.conflict) UI.toast('Un altro utente ha confermato una nuova versione di questo progetto.', 'warn'); return; }
    App.render(true);
  });
  /* percorso guidato: dopo modifiche, preferenze, schedulazione e cambio di progetto si controlla se il passo è fatto */
  S.on((why) => { if (M.Learn && /^(change|prefs|sched|project|preview-end)$/.test(why)) M.Learn.check(); });

  /* finestra separata: selezione, anteprima e chiusura passano dal canale delle schede; i dati dal salvataggio (db-saved) */
  if (M.Storage && M.Storage.channel) {
    M.Storage.channel.addEventListener('message', (ev) => {
      const m = ev.data || {};
      if (!S.db) return;
      const solo = App.isSolo();
      if (m.type === 'sel') {
        if (m.projectId !== S.db.activeProject || m.id === S.ui.sel) return;
        S.ui.sel = m.id; S.sentSel = m.id; S.saveUi();
        if (solo) { App.render(true); return; }
        const r = App.route();
        if (m.id && r.mod === 'programma' && r.sub === 'gantt' && M.Views.attivita) M.Views.attivita.select(m.id); else App.render(true);
      } else if (m.type === 'hello' && !solo) { S.sendSel(); App.sendPreview(true); }
      else if (m.type === 'preview' && solo) { S.remotePreview = !!m.on; App.render(true); }
      else if (m.type === 'panel-closed' && !solo) M.Panels.back(m.id);
      else if (m.type === 'panel-back' && solo && App.route().sub === m.id) { App._closedSent = true; window.close(); }
    });
  }
  window.addEventListener('beforeunload', () => {
    if (App.isSolo() && !App._closedSent && M.Storage && M.Storage.channel) { try { M.Storage.channel.postMessage({ type: 'panel-closed', id: App.route().sub }); } catch (e) { /* */ } }
  });

  /* avvio */
  window.addEventListener('DOMContentLoaded', async () => {
    await S.init();
    M.Palettes.apply(S.pref('palette'));
    lastPhone = App.isPhone(); lastLand = App.isLandscape();
    if (!location.hash) history.replaceState(null, '', '#/' + (S.ui.route || 'portafoglio'));
    const st0 = App.isSolo() ? null : App.navEnter();
    if (st0) { App._lastHash = location.hash; S.ui.sel = st0.sel; S.saveUi(); }
    App.render();
    if (st0 && st0.scroll) App.restoreScroll(st0.scroll);
    App.hideSplash();
    if (M.Learn && !App.isSolo()) M.Learn.resume();
    /* primo avvio: finestra di benvenuto (alla chiusura learn.offered diventa vero) */
    if (M.Learn && M.Learn.welcome && !App.isSolo() && !App.isPhone() && !S.pref('learn.offered') && !M.Learn.active()) M.Learn.welcome();
    if (App.isSolo() && M.Storage && M.Storage.channel) { try { M.Storage.channel.postMessage({ type: 'hello' }); } catch (e) { /* */ } }
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})(window.M = window.M || {});
