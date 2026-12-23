/* meridian - percorsi guidati e finestra di benvenuto: "Il tuo primo piano" crea un piano vero da zero, un concetto a ogni passo */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc, L = M.L, fill = (t) => M.Lex.fill(t);

  /* ---------- il piano costruito nel percorso: learn.plan = { before: [id dei progetti esistenti all'avvio], id } ---------- */
  const rec = () => S.pref('learn.plan') || null;
  function plan() {
    const r = rec(), p = S.P();
    if (!r || !r.id) return p;
    return p && p.id === r.id ? p : (S.proj(r.id) || p);
  }
  /* copia nata durante il percorso (non c'era all'avvio) */
  const fresh = (x) => { const r = rec(); return !r || !(r.before || []).includes(x.id); };
  const isMile = (a) => a.type === 'start' || a.type === 'finish';
  const mine = (p) => (p ? p.activities.filter((a) => !isMile(a)) : []);
  const wbsDone = (p) => (p ? p.wbs.filter((w) => w.parent && String(w.name || '').trim() && w.name !== 'Nuovo nodo').length : 0);
  function linksOf(p) {
    if (!p) return 0;
    const ids = new Set(mine(p).map((a) => a.id));
    return (p.rels || []).filter((r) => ids.has(r.pred) || ids.has(r.succ)).length;
  }
  /* elemento dentro la finestra aperta, se c'è */
  const inModal = (sel) => { const el = document.querySelector('.modal-bg ' + sel); return el ? el.closest('.modal') : null; };
  const q = (sel) => document.querySelector(sel);

  M.Learn.define({
    id: 'primo-piano',
    title: 'Il tuo primo piano',
    desc: 'Un piano vero da zero in otto passi, circa 15 minuti, sull\'interfaccia vera.',
    begin() { S.setPref('learn.plan', { before: S.db.projects.map((p) => p.id), id: null }, { render: false }); },
    end() { summary(); },
    steps: [
      {
        title: 'Crea il piano',
        concept: 'Ogni piano parte da un codice, un nome e una data di inizio. meridian lo mette nel nodo CURR del lavoro scelto, con la {wbs} radice e i punti di inizio e fine lavori già legati.',
        action: 'Premi Nuovo progetto, scrivi codice, nome e data di inizio, lascia il calendario 5x8 Italia 2026-27 e premi Crea progetto.',
        hint: 'Apri il Portafoglio dalla barra laterale e premi Nuovo progetto.',
        route: 'portafoglio',
        target: () => inModal('#np-code') || q('[data-a="newProject"]'),
        term: 'project',
        check() {
          const r = rec(), p = S.confirmed();
          if (!r || !p || p.status !== 'CURR' || (r.before || []).includes(p.id)) return false;
          if (r.id !== p.id) S.setPref('learn.plan', Object.assign({}, r, { id: p.id }), { render: false });
          return true;
        }
      },
      {
        title: 'Controlla il calendario',
        concept: 'Il calendario dice quando si lavora: 5 giorni da 8 ore, le festività nazionali e le chiusure di agosto. Le durate si contano solo nei giorni lavorativi.',
        action: 'Nel campo Calendario resta 5x8 Italia 2026-27, con le festività già pronte. Se il lavoro segue un altro orario sceglilo qui, poi premi Avanti.',
        hint: 'Apri Struttura › {project} e {wbs} nella barra laterale.',
        route: 'struttura/wbs',
        target: 'select[data-c="projF"][data-k="calId"]',
        guide: 'g-struttura-calendari'
      },
      {
        title: 'Scrivi la {wbs}',
        concept: 'La {wbs|esteso} divide il lavoro in parti da controllare una per una: fasi, zone o lotti. Ogni voce prende date e costi dalle attività che contiene.',
        action: 'Premi Aggiungi nodo (il segno più in alto nel riquadro) e scrivi il nome al posto di Nuovo nodo. Prima di ogni voce nuova premi il codice della radice, così le voci restano allo stesso livello. Scrivine da 3 a 5, per esempio le fasi del lavoro.',
        hint: 'Apri Struttura › {project} e {wbs}: il riquadro {wbs} è a destra.',
        route: 'struttura/wbs',
        target: () => { const b = q('[data-a="wbsAdd"]'); return b ? b.closest('.card') : null; },
        term: 'wbs',
        check() { return wbsDone(plan()) >= 3; }
      },
      {
        title: 'Scrivi le attività',
        concept: 'Le attività sono il lavoro da fare, ognuna dentro una voce della {wbs}. Basta un nome chiaro, con un verbo e un oggetto: per esempio Getto fondazioni.',
        action: 'Passa sull\'intestazione di un gruppo e premi il pulsante +: in fondo al gruppo si apre la riga Nuova attività. Scrivi il nome, premi Tab, scrivi la durata in giorni e premi Invio. Ne servono almeno 5. Un elenco copiato da Excel si incolla con la cella attiva nella riga rapida.',
        hint: 'Apri Programma › Gantt: la riga Nuova attività c\'è sempre in fondo all\'ultimo gruppo, negli altri si apre con il pulsante + dell\'intestazione.',
        route: 'programma/gantt',
        target: () => {
          const p = plan(), root = p && p.wbs.find((w) => !w.parent);
          const rows = Array.prototype.slice.call(document.querySelectorAll('#gl tr.qrow'));
          return rows.find((tr) => !root || tr.getAttribute('data-wbs') !== root.id) || rows[0] || null;
        },
        term: 'activity',
        check() { return mine(plan()).length >= 5; }
      },
      {
        title: 'Dai una durata a ogni attività',
        concept: 'La {~od} è il tempo di lavoro in giorni lavorativi del calendario. Meglio una stima ragionevole subito che una precisa mai: si corregge con l\'avanzamento.',
        action: 'Nella colonna Dur. fai clic sulla cella, scrivi i giorni e premi Invio. La riga rapida mette 5 giorni a chi non ne ha: correggi le durate che non tornano. Ogni attività deve avere una durata maggiore di zero.',
        hint: 'Apri Programma › Gantt: la colonna Dur. è la terza della tabella.',
        route: 'programma/gantt',
        target: '#gl th[data-k="od"]',
        term: 'od',
        /* le attività riassuntive e di durata derivata non hanno una durata da scrivere */
        check() { const a = mine(plan()).filter((x) => x.type !== 'loe' && x.type !== 'wbs'); return a.length > 0 && a.every((x) => Number(x.od) > 0); }
      },
      {
        title: 'Lega le attività',
        concept: 'Un legame {relFS|esteso} dice che un\'attività comincia quando la precedente è finita. Con i legami le date si calcolano da sole: se un\'attività slitta, quelle che seguono si spostano.',
        action: 'Le barre delle attività nuove compaiono con il calcolo: se non le vedi premi F9, e se il pannello Dettagli le copre chiudilo. Poi premi sulla barra dell\'attività che viene prima e, senza rilasciare, portala sulla barra di quella che segue. Servono almeno 4 legami tra le tue attività: contano anche quelli creati dalla riga rapida.',
        hint: 'Apri Programma › Gantt: le barre sono a destra della tabella.',
        route: 'programma/gantt',
        target: '#gr',
        term: 'relFS',
        check() { return linksOf(plan()) >= 4; }
      },
      {
        title: 'Schedula con F9',
        concept: 'La schedulazione calcola inizio e fine di ogni attività seguendo legami e calendario. Le attività senza margine formano il {~critPath}: se una ritarda, ritarda la fine del lavoro.',
        action: 'Premi F9 o il pulsante Schedula nella barra superiore. Poi guarda nel Gantt le barre critiche: sono il {~critPath}.',
        hint: 'Premi F9 da una pagina del programma.',
        route: 'programma/gantt',
        target: '[data-a="f9"]',
        guide: 'g-gl-cpm',
        check() { const p = plan(); return !!(p && p.sched && p.sched.ok && !p.dirty && (p.versions || []).length); }
      },
      {
        title: 'Fissa il punto di partenza',
        concept: 'Una copia del piano approvato resta ferma mentre il piano si aggiorna: si chiama {baseline} e ritardi e scostamenti si misurano rispetto a quella copia.',
        action: 'Premi Salva {~baseline} e poi Salva. Nella tabella dei ruoli, accanto a {blProject}, scegli la copia appena salvata.',
        hint: 'Apri Controllo › {baseline}.',
        route: 'controllo/baseline',
        target: () => {
          const m = inModal('#bl-code'); if (m) return m;
          const p = plan();
          const saved = p && S.db.projects.some((x) => x.status === 'BASE' && x.work === p.work && fresh(x));
          return (saved && q('select[data-c="blAssign"][data-k="project"]')) || q('[data-a="saveBaseline"]');
        },
        term: 'baseline',
        check() { const p = plan(), b = p && S.baseline(p, 'project'); return !!(b && fresh(b)); }
      }
    ]
  });

  /* ---------- finale: cosa si è costruito e il percorso successivo ---------- */
  function summary() {
    const p = plan();
    if (!p) return;
    const s = p.sched || {};
    const acts = mine(p), crit = acts.filter((a) => ((s.acts || {})[a.id] || {}).crit).length;
    const bl = S.baseline(p, 'project');
    const next = M.Learn.paths['aggiornamento-mensile'];
    const li = (t) => '<li>' + t + '</li>';
    UI.modal({
      title: 'Il tuo primo piano è pronto',
      body: '<p>Hai costruito <b>' + esc(p.code) + '</b> ' + esc(p.name && p.name !== p.code ? p.name : '') + ':</p><ul>' +
        li(esc(L('wbs')) + ': ' + wbsDone(p) + ' voci') +
        li(acts.length + ' attività con la loro durata, ' + linksOf(p) + ' legami') +
        li('schedulazione riuscita, fine prevista ' + (s.finishDay !== undefined && s.finishDay !== null ? U.fd(s.finishDay) : '-') + ', ' + crit + ' attività sul ' + esc(M.Lex.low(L('critPath')))) +
        li(esc(L('baseline')) + ' ' + esc(bl ? bl.code : '') + ' nel nodo BASE, ruolo "' + esc(L('blProject')) + '"') + '</ul>' +
        '<p>Prossimo percorso: <b>Aggiornamento mensile</b>, il ciclo di fine mese sul piano aperto o su una copia.</p>',
      foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button>' + (next ? '<button type="button" class="btn-p" data-a="learnStart" data-id="aggiornamento-mensile">Avvia Aggiornamento mensile</button>' : '')
    });
  }

  /* ---------- percorso "Aggiornamento mensile": il ciclo di fine mese sul programma aperto o su una copia ----------
     learn.month = { mode: 'aperto' | 'copia', src: programma di partenza, id: programma su cui si lavora, before: [id dei progetti prima dell'avvio],
                     dd: data date all'avvio, v: versione all'avvio, acts: { id: 'as|af|pct' }, hist: [periodi storicizzati del programma], per: [periodi già storicizzati],
                     read: [indici letti con l'info rapida], pdf: nome del report scaricato, tidy: periodi già rimessi a posto } */
  const MONTH = 'aggiornamento-mensile';
  const mrec = () => S.pref('learn.month') || null;
  const setM = (o) => S.setPref('learn.month', Object.assign({}, mrec() || {}, o), { render: false });
  function work() {
    const r = mrec(), p = S.P();
    if (!r || !r.id) return p;
    return p && p.id === r.id ? p : (S.proj(r.id) || null);
  }
  const onMonth = (id) => { const a = M.Learn.active(); return !!(a && a.path.id === MONTH && (!id || a.step.id === id)); };
  /* il programma del percorso è quello aperto; altrimenti il passo lo riapre (route) e il suggerimento lo dice */
  const here = () => { const r = mrec(); return !r || !r.id || S.db.activeProject === r.id; };
  const goto = (h) => () => { const r = mrec(); if (r && r.id && S.db.activeProject !== r.id && S.proj(r.id)) S.setActive(r.id); location.hash = '#/' + h; };
  const away = (t) => () => { const r = mrec(), p = r && S.proj(r.id); return !here() && p ? 'Il percorso lavora su ' + p.code + ': nel Portafoglio, riquadro Copie e scenari o Programmi correnti, premi questo codice per tornarci.' : fill(t); };
  const actKey = (a) => [a.as || '', a.af || '', Number(a.pct) || 0].join('|');
  function snapActs(p) { const o = {}; p.activities.forEach((a) => { o[a.id] = actKey(a); }); return o; }
  function changed(p) { const o = (mrec() || {}).acts || {}; return p ? p.activities.filter((a) => o[a.id] !== undefined && o[a.id] !== actKey(a)).length : 0; }
  /* copia datata nata durante il percorso (non è il programma su cui si lavora) */
  function cutCopy(p) { const r = mrec() || {}; return p ? S.db.projects.filter((x) => x.status === 'BKG' && x.work === p.work && x.id !== r.id && !(r.before || []).includes(x.id)).pop() || null : null; }
  function newHist(p) { const h = (mrec() || {}).hist || []; return p ? (p.periodHistory || []).filter((x) => !h.includes(x.periodId + '@' + x.storedAt)).pop() || null : null; }
  const evCard = (k) => { const b = q('.evk [data-a="info"][data-id="' + k + '"]') || q('.evk [data-term="' + k.toLowerCase() + '"]'); return b ? b.closest('.evk') : null; };

  /* all'avvio: lavoro sul programma aperto oppure su una copia di esercizio nel nodo BKG, aperta subito */
  let pick = 'aperto';
  function setup(mode) {
    const c = S.confirmed(), before = S.db.projects.map((x) => x.id);
    let p = c;
    if (mode === 'copia') {
      p = S.copyProject(c, { code: c.code + ' - esercizio', name: (c.workName || c.name || '') + ' - esercizio di aggiornamento mensile', status: 'BKG', epsId: S.epsNodeFor(c.work, 'BKG') || c.epsId, savedAt: U.isoOf(U.todayDn()), cycleStep: 1, log: [] });
      S.setActive(p.id);
    }
    S.setPref('learn.month', { mode, src: c.id, id: p.id, before, dd: p.dataDate, v: p.version || 0, acts: snapActs(p), hist: (p.periodHistory || []).map((x) => x.periodId + '@' + x.storedAt), per: (S.db.periods || []).filter((f) => f.stored).map((f) => f.id), read: [], pdf: '', tidy: false }, { render: false });
  }
  /* sulla copia di esercizio "Storicizza" segna anche il periodo, che è di tutti i progetti: a percorso chiuso torna da storicizzare,
     se nessun altro progetto lo ha storicizzato */
  function tidy() {
    const r = mrec();
    if (!r || r.mode !== 'copia' || r.tidy || onMonth()) return;
    const had = new Set(r.per || []);
    const others = S.db.projects.filter((x) => (r.before || []).includes(x.id));
    const back = (S.db.periods || []).filter((f) => f.stored && !had.has(f.id) && !others.some((x) => (x.periodHistory || []).some((h) => h.periodId === f.id)));
    setM({ tidy: true });
    if (!back.length) return;
    back.forEach((f) => { f.stored = false; });
    S.save();
  }

  M.Learn.define({
    id: MONTH,
    title: 'Aggiornamento mensile',
    desc: 'Il ciclo di fine mese in sette passi, dalla copia datata al report in PDF, sul programma aperto o su una copia per esercitarsi.',
    begin() { setup(pick); pick = 'aperto'; },
    end() { monthSummary(); },
    steps: [
      {
        id: 'copia',
        title: 'Salva la copia datata',
        concept: 'Prima di aggiornare si salva il programma com\'è alla {~dataDate}: la copia resta ferma nel nodo BKG e serve per confrontare il programma aggiornato con quello alla {~cutoff|esteso} precedente.',
        action: 'In Avanzamento › Ciclo del mese, al passo Copia datata in BKG, premi Crea copia. Se il ciclo è a un altro passo, premi prima Copia datata in BKG nella fila dei passi.',
        hint: away('Apri Avanzamento › Ciclo del mese.'),
        route: goto('avanzamento/ciclo'),
        target: () => here() && (q('[data-a="cycleCopy"]') || q('[data-a="cycleGo"][data-n="1"]')),
        term: 'cutoff',
        check() { return !!cutCopy(work()); }
      },
      {
        id: 'data',
        title: 'Sposta la {~dataDate}',
        concept: 'La {~dataDate} è il giorno fino al quale l\'avanzamento è noto: prima c\'è il fatto, dopo la previsione. A fine mese si porta all\'ultimo giorno del periodo da aggiornare.',
        action: 'Al passo Nuova {~dataDate} controlla la data proposta, la fine del mese, e premi Imposta.',
        hint: away('Apri Avanzamento › Ciclo del mese.'),
        route: goto('avanzamento/ciclo'),
        target: () => { if (!here()) return null; const d = q('#cy-dd'); return d ? d.closest('.stepbox') : q('[data-a="cycleGo"][data-n="2"]'); },
        term: 'dataDate',
        check() { const p = work(), r = mrec(); return !!(p && r && U.dnOf(p.dataDate) > U.dnOf(r.dd)); }
      },
      {
        id: 'dati',
        title: 'Scrivi i dati dal cantiere',
        concept: 'Per ogni attività lavorata nel mese servono le date reali di inizio e di fine e la percentuale stimata in cantiere ({~physPct}). Le date reali non vanno oltre la {~dataDate}: quello che resta si calcola da lì in poi.',
        action: 'In Avanzamento › Inserimento e approvazioni, su almeno due attività spunta {started} o {finished}, controlla la data reale e scrivi la percentuale nella colonna {physPct}. La colonna Verifica dice subito se un dato non torna.',
        hint: away('Apri Avanzamento › Inserimento e approvazioni.'),
        route: goto('avanzamento/inserimento'),
        target: () => { if (!here()) return null; const c = q('[data-c="pe"]'); return c ? c.closest('.tw') || c.closest('.card') : null; },
        term: 'physPct',
        check() { return changed(work()) >= 2; }
      },
      {
        id: 'f9',
        title: 'Schedula con F9',
        concept: 'Con i dati nuovi la schedulazione ricalcola le date di quello che resta, dalla {~dataDate} in poi: si vede subito se la fine slitta e se il {~critPath} è cambiato.',
        action: 'Premi F9 o il pulsante Schedula nella barra superiore. Se lavori in anteprima, premi Conferma: la conferma dell\'anteprima schedula e salva la versione.',
        hint: away('Premi F9 o Schedula nella barra superiore.'),
        route: goto('avanzamento/ciclo'),
        target: () => here() && q('[data-a="f9"]'),
        guide: 'g-gl-cpm',
        check() { const p = S.confirmed(), r = mrec(); return !!(r && p && p.id === r.id && !S.inPreview() && p.sched && p.sched.ok && !p.dirty && (p.version || 0) > (r.v || 0)); }
      },
      {
        id: 'storicizza',
        title: '{periodStore}',
        concept: 'Alla fine del mese si fissano i valori del periodo, {ev}, {ac}, {pv} e ore: diventano la storia da cui nascono le curve e l\'andamento degli indici. Si fa una volta per periodo, dopo F9, quando la {~dataDate} coincide con la fine del periodo.',
        action: 'In Avanzamento › Ciclo del mese premi Storicizza seguito dal nome del periodo, poi conferma con Storicizza.',
        hint: away('Apri Avanzamento › Ciclo del mese.'),
        route: goto('avanzamento/ciclo'),
        target: () => { if (!here()) return null; const m = inModal('[data-a="modalOk"]'); return m || q('[data-a="storePeriod"]'); },
        term: 'periodStore',
        check() { return !!newHist(work()); }
      },
      {
        id: 'indici',
        title: 'Leggi {spi} e {cpi}',
        concept: '{spi} dice se il lavoro avanza come previsto, {cpi} se costa quanto previsto: sotto 1,00 il lavoro è in ritardo o costa più del previsto. L\'info rapida dà il valore, la lettura e cosa fare.',
        action: 'In Controllo › Earned Value premi la i nella scheda di {spi} e leggi valore e Cosa fare; poi fai lo stesso nella scheda di {cpi}.',
        hint: away('Apri Controllo › Earned Value. Se le icone i non ci sono, in Impostazioni › Guida scegli la Modalità guida Essenziale o Completa.'),
        route: goto('controllo/ev'),
        target: () => here() && (evCard(((mrec() || {}).read || []).includes('SPI') ? 'CPI' : 'SPI') || evCard('SPI')),
        term: 'spi',
        check() { const r = (mrec() || {}).read || []; return r.includes('SPI') && r.includes('CPI'); }
      },
      {
        id: 'stampa',
        title: 'Stampa il report del mese',
        concept: 'Il pacchetto Report mensile di avanzamento mette in un unico PDF, con l\'indice, quello che serve alla riunione di fine mese: sintesi, Gantt, {~critPath}, scostamenti, {~ev|esteso}, cash flow, {~issue}, rischi e risultato.',
        action: 'In Stampe, nel riquadro Pacchetti, premi Report mensile di avanzamento e poi Scarica. Il PDF usa i dati del programma aperto.',
        hint: away('Apri Stampe dalla barra laterale.'),
        route: goto('stampe'),
        target: () => { if (!here()) return null; const s = S.ui.print || {}; return s.pkgId === 'pkg-mensile' ? q('[data-a="prDownload"]') : q('[data-a="prPkg"][data-id="pkg-mensile"]'); },
        guide: 'g-stampe-pacchetti',
        check() { return !!(mrec() || {}).pdf; }
      }
    ]
  });

  /* clic durante il percorso (in cattura, prima dei gestori che fermano l'evento): indici letti con l'info rapida (icona i o termine)
     nel passo "Leggi SPI e CPI", e controllo del passo dopo il clic, perché Storicizza salva senza emettere 'change' */
  document.addEventListener('click', (e) => {
    if (!S.db || !onMonth()) return;
    const el = e.target && e.target.closest ? e.target.closest('[data-a="info"],[data-a="term"]') : null;
    if (el && onMonth('indici')) {
      const k = String(el.getAttribute('data-id') || el.getAttribute('data-term') || '').toUpperCase();
      const r = (mrec() || {}).read || [];
      if ((k === 'SPI' || k === 'CPI') && !r.includes(k)) setM({ read: r.concat(k) });
    }
    setTimeout(() => M.Learn.check(), 0);
  }, true);
  /* report scaricato dal Centro stampe con il pacchetto Report mensile di avanzamento */
  const download = U.download;
  U.download = function (name) {
    const out = download.apply(this, arguments);
    if (S.db && onMonth('stampa') && (S.ui.print || {}).pkgId === 'pkg-mensile' && /\.(pdf|zip)$/i.test(String(name))) { setM({ pdf: String(name) }); M.Learn.check(); }
    return out;
  };
  /* periodi rimessi a posto quando il percorso su una copia non è più attivo (fine o Esci) */
  S.on(() => { if (S.db) tidy(); });

  /* ---------- finale dell'aggiornamento: cosa è cambiato e, sulla copia, il ritorno al programma di partenza ---------- */
  function monthSummary() {
    tidy();
    const r = mrec(), p = work();
    if (!r || !p) return;
    const s = p.sched || {}, cut = cutCopy(p), h = newHist(p), src = S.proj(r.src);
    const per = h && (S.db.periods || []).find((f) => f.id === h.periodId);
    const li = (t) => '<li>' + t + '</li>';
    const copy = r.mode === 'copia' && src && src.id !== p.id;
    UI.modal({
      title: 'Aggiornamento di fine mese completato',
      body: '<p>Hai aggiornato <b>' + esc(p.code) + '</b>:</p><ul>' +
        li(cut ? 'copia datata <b>' + esc(cut.code) + '</b> nel nodo BKG' : 'copia datata non salvata') +
        li(esc(L('dataDate')) + (p.dataDate !== r.dd ? ' dal ' + U.fd(r.dd) + ' al ' + U.fd(p.dataDate) : ' ferma al ' + U.fd(p.dataDate))) +
        li(changed(p) + ' attività aggiornate con date reali e percentuali') +
        li((p.version || 0) > (r.v || 0) ? 'schedulazione riuscita, versione ' + p.version + ', fine prevista ' + (s.finishDay !== undefined && s.finishDay !== null ? U.fd(s.finishDay) : '-') : 'nessuna schedulazione durante il percorso') +
        li(h ? 'periodo ' + esc(per ? per.name : '') + ' storicizzato: ' + esc(L('spi')) + ' ' + U.num(h.spi) + ', ' + esc(L('cpi')) + ' ' + U.num(h.cpi) : 'nessun periodo storicizzato') +
        li(r.pdf ? 'report del mese in ' + esc(r.pdf) : 'report del mese non scaricato') + '</ul>' +
        (copy ? '<p>Hai lavorato sulla copia di esercizio nel nodo BKG: il programma <b>' + esc(src.code) + '</b> non è cambiato. La copia resta nel Portafoglio, tra le copie del lavoro.</p>' : '<p>Il mese prossimo si ripete lo stesso ciclo, dal passo Copia datata in BKG di Avanzamento › Ciclo del mese.</p>'),
      foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button>' + (copy ? '<button type="button" class="btn-p" data-a="learnBackTo" data-id="' + esc(src.id) + '">Torna a ' + esc(src.code) + '</button>' : '')
    });
  }
  /* scelta all'avvio dell'aggiornamento mensile */
  function monthChoice() {
    const c = S.confirmed();
    const ch = (k, t, d) => '<button type="button" class="wch" data-a="monthPick" data-k="' + k + '"><b>' + esc(t) + '</b><span>' + esc(d) + '</span></button>';
    UI.modal({
      title: 'Aggiornamento mensile', wide: true,
      body: '<p>Sette passi, dalla copia datata al report in PDF. Su quale programma vuoi lavorare?</p>' +
        '<div class="welc" style="grid-template-columns: repeat(2, minmax(0, 1fr))">' +
        ch('copia', 'Esercitati su una copia', 'Crea ' + c.code + ' - esercizio nel nodo BKG e la apre: ' + c.code + ' resta com\'è.') +
        ch('aperto', 'Lavora sul programma aperto', 'Aggiorna davvero ' + c.code + ': le modifiche restano nel programma.') + '</div>'
    });
  }

  /* ---------- benvenuto al primo avvio (learn.offered falso) ---------- */
  function welcomeBody() {
    const lx = (S.P() && S.P().lexicon) || { base: S.S().defaultLexicon || 'pm' };
    const pal = S.pref('palette') || 'meridiana';
    const seg = (act, opts, val) => '<span class="seg" role="radiogroup">' + opts.map(([v, t]) => '<button type="button" role="radio" aria-checked="' + (v === val) + '" class="' + (v === val ? 'on' : '') + '" data-a="' + act + '" data-v="' + esc(v) + '">' + esc(t) + '</button>').join('') + '</span>';
    const ch = (k, t, d) => '<button type="button" class="wch" data-a="welcomePick" data-k="' + k + '"><b>' + esc(t) + '</b><span>' + esc(d) + '</span></button>';
    return '<p>meridian pianifica e controlla i lavori direttamente nel browser. Come vuoi cominciare?</p>' +
      '<div class="welc">' +
      ch('plan', 'Crea il tuo primo piano', 'Percorso guidato di circa 15 minuti: un piano vero da zero, un concetto a ogni passo.') +
      ch('demo', 'Esplora un progetto di esempio', 'Scegli dalla galleria una villetta, un polo scolastico, un software o un convegno, già pronti da leggere e modificare.') +
      ch('free', 'Inizia libero', 'Vai al Portafoglio. I percorsi guidati restano in Impostazioni › Guida.') + '</div>' +
      '<div class="opt"><span class="ol">Lessico<small>Le parole dei termini tecnici, per i nuovi progetti e per quello aperto</small></span><span class="oc">' + seg('welcomeLex', M.Lex.BASES, lx.base) + '</span></div>' +
      '<div class="opt"><span class="ol">Palette<small>I colori dell\'interfaccia; si cambiano anche in Impostazioni › Aspetto</small></span><span class="oc">' + seg('welcomePal', Object.keys(M.Palettes.list).map((k) => [k, M.Palettes.list[k].name]), pal) + '</span></div>';
  }
  function refresh() { const b = q('.modal-bg .welc'); if (b) b.closest('.modal-b').innerHTML = welcomeBody(); }
  function welcome() {
    if (q('.modal-bg .welc')) return;
    UI.modal({ title: 'Benvenuto in meridian', wide: true, sticky: true, foot: false, body: welcomeBody(), onClose: () => S.setPref('learn.offered', true, { render: false }) });
  }

  Object.assign(M.A, {
    learnStart(el) {
      const id = el.getAttribute('data-id') || 'primo-piano';
      UI.closeModal();
      if (id === MONTH) monthChoice(); else M.Learn.start(id);
    },
    /* riprende un percorso in corso dal passo in cui era */
    learnResume(el) { const id = el.getAttribute('data-id'); M.Learn.start(id, M.Learn.state(id).step); },
    monthPick(el) {
      if (S.inPreview()) { UI.toast('Conferma o annulla prima l\'anteprima aperta.', 'warn'); return; }
      UI.closeModal();
      pick = el.getAttribute('data-k') === 'copia' ? 'copia' : 'aperto';
      M.Learn.start(MONTH);
    },
    learnBackTo(el) { UI.closeModal(); if (S.setActive(el.getAttribute('data-id'))) M.App.go('avanzamento'); },
    welcomePick(el) {
      const k = el.getAttribute('data-k');
      UI.closeModal();
      if (k === 'plan') M.Learn.start('primo-piano');
      else if (k === 'demo') { M.App.go('portafoglio'); M.Views.esempi.open(); }
      else M.App.go('portafoglio');
    },
    welcomeLex(el) {
      const base = el.getAttribute('data-v') === 'cos' ? 'cos' : 'pm';
      const snap = M.Diff.snapDb(S.db);
      S.db.settings.defaultLexicon = base; S.logDb('Lessico per i nuovi progetti', M.Diff.db(snap, S.db)); S.save();
      const p = S.P();
      if (p && (p.lexicon || {}).base !== base && S.can('structure')) M.Lex.set(p, base, (p.lexicon || {}).custom);
      refresh();
    },
    welcomePal(el) { S.setPref('palette', el.getAttribute('data-v')); refresh(); }
  });

  M.Learn.welcome = welcome;
})(window.M = window.M || {});
