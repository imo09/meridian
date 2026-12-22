/* meridian - pagina Impostazioni: preferenze personali (aspetto, interfaccia, scorciatoie) e collegamenti all'Amministrazione */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;

  const ICONS = { aspetto: 'image', interfaccia: 'dockR', scorciatoie: 'grid', gesti: 'edit', guida: 'book', lessico: 'note' };
  const DESC = {
    aspetto: 'La palette cambia barra superiore, pulsanti, marchio, splash e linea della data date. I colori del Gantt con un significato restano uguali.',
    interfaccia: 'Disposizione di barre e pannelli. Quasi tutto si cambia anche trascinando; qui si ritrovano le scelte e si torna al predefinito.',
    scorciatoie: 'Clic su una combinazione per cambiarla. Le combinazioni riservate dal browser non si possono assegnare.',
    gesti: 'Cosa succede trascinando le barre del Gantt. Ogni gesto si può spegnere.',
    guida: 'Le icone i e gli acronimi aprono un riquadro rapido; Approfondisci porta al paragrafo giusto della Guida.',
    lessico: 'Le parole usate da etichette, esportazioni e stampe del progetto aperto. Una voce personalizzata vale solo per questo progetto.'
  };
  /* gruppi nell'ordine di docs/v2/riferimenti/scorciatoie.md */
  const GROUPS = ['Generale', 'Navigazione', 'Modifica', 'Tabella', 'Programma'];
  /* registrazione di una nuova combinazione: { id, combo, other, msg } */
  let rec = null;

  /* elementi ricorrenti: scelta a pulsanti, interruttore, riga di opzione */
  const seg = (k, opts, val, act) => '<span class="seg" role="radiogroup">' + opts.map(([v, t, dis]) => {
    const on = String(v) === String(val);
    return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" data-a="' + (act || 'setChoice') + '" data-k="' + k + '" data-v="' + esc(String(v)) + '"' + (dis ? ' disabled' : '') + '>' + esc(t) + '</button>';
  }).join('') + '</span>';
  const tog = (k, on, label) => '<label class="sw"><input type="checkbox" data-c="setToggle" data-k="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"></label>';
  const opt = (t, d, ctl) => '<div class="opt"><span class="ol">' + esc(t) + (d ? '<small>' + esc(d) + '</small>' : '') + '</span><span class="oc">' + ctl + '</span></div>';
  const box = (t, body, cls) => '<section class="sbox' + (cls ? ' ' + cls : '') + '">' + (t ? '<p class="bt">' + esc(t) + '</p>' : '') + body + '</section>';

  /* ---------- Aspetto ---------- */
  function aspetto() {
    const cur = S.pref('palette') || 'meridiana';
    const L = M.Palettes.list;
    const cards = Object.keys(L).map((k) => {
      const q = L[k];
      const vars = Object.keys(q.vars).map((n) => '--' + n + ':' + q.vars[n]).join(';');
      return '<button type="button" class="palc' + (k === cur ? ' on' : '') + '" data-a="setPalette" data-k="' + k + '" aria-pressed="' + (k === cur) + '" style="' + vars + '">' +
        '<span class="pv"><span class="pvt">' + M.Brand.mark(16, 'dark') + '<i class="pvw"></i><i class="pvb"></i></span><span class="pvd"><i class="pv1"></i><i class="pv2"></i><i class="pvdd"></i></span></span>' +
        '<span class="nm"><b>' + esc(q.name) + (k === 'meridiana' ? ' (predefinita)' : '') + '</b><span>' + esc(q.desc) + '</span></span></button>';
    }).join('');
    return box('Palette', '<div class="palg">' + cards + '</div>') +
      box('', opt('Densità', 'Compatta mostra più righe nel Gantt e nelle tabelle', seg('density', [['comoda', 'Comoda'], ['compatta', 'Compatta']], S.pref('density') || 'comoda')) +
        opt('Tema', 'Il tema scuro è in arrivo', seg('theme', [['chiaro', 'Chiaro'], ['scuro', 'Scuro', true]], 'chiaro')) +
        opt('Schermata di avvio', 'Si chiude da sola quando i dati sono pronti, al massimo dopo 5 secondi, oppure con un tocco. Disattivata, non compare più', tog('splash', S.pref('splash') !== false, 'Schermata di avvio')));
  }

  /* ---------- Interfaccia ---------- */
  function interfaccia() {
    const st = M.Panels.state('detail');
    const dock = st.dock || 'right';
    const order = M.Nav.items(M.Nav.BOXES.find((b) => b.id === 'progetto'));
    const ord = '<ol class="ordl" aria-label="Ordine dei moduli">' + order.map((it, i) => '<li draggable="true" data-key="' + it.mod + '"><span class="og" aria-hidden="true">' + UI.ic('grip', 14) + '</span>' + UI.ic(it.icon, 16) + '<span class="on1">' + esc(it.label) + '</span>' +
      '<button type="button" class="ibx" data-a="ordMove" data-k="' + it.mod + '" data-d="-1" aria-label="Sposta su: ' + esc(it.label) + '"' + (i ? '' : ' disabled') + '>' + UI.ic('up', 14) + '</button>' +
      '<button type="button" class="ibx" data-a="ordMove" data-k="' + it.mod + '" data-d="1" aria-label="Sposta giù: ' + esc(it.label) + '"' + (i < order.length - 1 ? '' : ' disabled') + '>' + UI.ic('down', 14) + '</button></li>').join('') + '</ol>';
    return '<div class="sgrid">' + box('Pannelli e barre',
      opt('Pannello dettagli', 'In basso le schede si affiancano in colonne', seg('dock', [['right', 'A destra'], ['bottom', 'In basso'], ['float', 'Finestra nella pagina']], dock, 'setDock')) +
      opt('Finestra separata del browser', 'Per un secondo monitor, sincronizzata con la selezione', dock === 'window' ? '<button type="button" class="btn sm" data-a="setDockBack">Riporta nella finestra principale</button>' : '<button type="button" class="btn sm" data-a="setDockWin">' + UI.ic('win', 15) + 'Apri il pannello dettagli</button>') +
      opt('Barra laterale', 'Il bordo si trascina; ' + M.Keys.label('toggleSidebar') + ' la chiude a icone', seg('sidebar.collapsed', [['false', 'Espansa'], ['true', 'Solo icone']], String(!!S.pref('sidebar.collapsed')))) +
      opt('Sottopagine a fisarmonica', 'Una sezione aperta alla volta nella barra laterale', tog('sidebar.accordion', S.pref('sidebar.accordion') !== false, 'Sottopagine a fisarmonica')) +
      opt('Livello', 'Base nasconde i campi avanzati: tipo di durata, tipo di percentuale, curve, Leve, colonne e parametri avanzati', seg('expert', [['false', 'Base'], ['true', 'Esperto']], String(!!S.pref('expert')))) +
      opt('Comandi al tocco', 'Automatico li accende quando si usa il dito (tablet); con il mouse restano spenti', seg('interface.touch', [['auto', 'Automatico'], ['on', 'Sempre'], ['off', 'Mai']], S.pref('interface.touch') || 'auto')) +
      opt('Promemoria del backup', 'Nella campanella, se il backup è più vecchio e ci sono modifiche', seg('backup.every', [['7', '7 giorni'], ['14', '14 giorni'], ['30', '30 giorni'], ['0', 'Mai']], String(S.pref('backup.every') === undefined ? 14 : S.pref('backup.every')))) +
      opt('Vista telefono', 'Prova l\'app come sul telefono: consultazione, aggiornamento da campo e approvazioni', '<button type="button" class="btn sm" data-a="phonePreview">' + UI.ic('phone', 15) + 'Vista telefono</button>')) +
      box('Barra di stato', '<p class="help">Riga fissa in fondo alla pagina: con più celle selezionate mostra i calcoli; un clic su una voce la copia. Voci da mostrare per i numeri:</p>' +
        '<div class="ckcol">' + [['conteggio', 'Conteggio'], ['somma', 'Somma'], ['media', 'Media'], ['min', 'Min'], ['max', 'Max'], ['mediana', 'Mediana'], ['diff', 'Differenza (il primo meno gli altri)'], ['prod', 'Prodotto'], ['rapp', 'Rapporto (primo diviso secondo)'], ['var', 'Variazione % (dal primo al secondo)']].map(([k, l]) => '<label class="ck"><input type="checkbox" data-c="sbItemPref" data-k="' + k + '"' + ((S.pref('statusBar.items') || ['conteggio', 'somma', 'media', 'min', 'max']).includes(k) ? ' checked' : '') + '> ' + esc(l) + '</label>').join('') + '</div>' +
        opt('Campo di calcolo', 'Espressioni tra le celle selezionate (A, B, C) e tra date, con ' + esc(M.Keys.label('calc') || '=') + ' o il pulsante fx', tog('statusBar.calc', S.pref('statusBar.calc') !== false, 'Mostra il campo di calcolo'))) +
      box('Ordine dei moduli', ord + '<p class="help">Trascina per riordinare, anche direttamente nella barra laterale.</p><div class="acts"><button type="button" class="btn sm" data-a="resetLayout">Ripristina disposizione predefinita</button></div>') + '</div>';
  }

  /* ---------- Scorciatoie ---------- */
  function keysOf(id) { return (M.Keys.bindings()[id] || []); }
  function keyHtml(id) { const k = keysOf(id); return k.length ? k.map((x) => '<kbd>' + esc(M.Keys.labelOf(x)) + '</kbd>').join(' ') : '<span class="muted">nessuna</span>'; }
  function groups(q) {
    q = (q || '').toLowerCase().trim();
    const all = M.Keys.list().filter((a) => !a.hidden).filter((a) => !q || a.label.toLowerCase().includes(q) || keysOf(a.id).some((k) => k.toLowerCase().includes(q) || M.Keys.labelOf(k).toLowerCase().includes(q)));
    const names = GROUPS.concat(all.map((a) => a.group).filter((g, i, x) => !GROUPS.includes(g) && x.indexOf(g) === i));
    return names.map((g) => [g, all.filter((a) => a.group === g)]).filter(([, l]) => l.length);
  }
  function keyTables(list, edit) {
    return list.map(([g, acts]) => box(g, '<table class="kt"><thead class="sr"><tr><th scope="col">Comando</th><th scope="col">Combinazione</th></tr></thead><tbody>' + acts.map((a) => {
      let k = keyHtml(a.id);
      if (edit) {
        if (rec && rec.id === a.id) k = '<span class="krec" role="status">Premi la combinazione... <small>Esc annulla</small></span>';
        else k = '<button type="button" class="kbtn" data-a="keyRec" data-id="' + a.id + '" title="Cambia la combinazione" aria-label="' + esc(a.label) + ': cambia la combinazione">' + k + '</button>';
      }
      let msg = '';
      if (edit && rec && rec.id === a.id && rec.other) msg = '<tr><td colspan="2"><p class="kwarn">' + esc(M.Keys.labelOf(rec.combo)) + ' è già usata da "' + esc((M.Keys.get(rec.other) || {}).label || rec.other) + '". <button type="button" class="btn sm" data-a="keyForce">Sostituisci</button> <button type="button" class="btn sm" data-a="keyCancel">Annulla</button></p></td></tr>';
      else if (edit && rec && rec.id === a.id && rec.msg) msg = '<tr><td colspan="2"><p class="kwarn">' + esc(rec.msg) + '</p></td></tr>';
      return '<tr><td>' + esc(a.label) + '</td><td class="k">' + k + '</td></tr>' + msg;
    }).join('') + '</tbody></table>', 'kbox')).join('');
  }
  function scorciatoie() {
    const list = groups(S.ui.keyQ);
    return '<div class="acts kbar"><input class="inp" type="search" placeholder="Cerca un comando o una combinazione" value="' + esc(S.ui.keyQ || '') + '" data-i="keyQ" aria-label="Cerca un comando o una combinazione"><button type="button" class="btn sm" data-a="keyPrint">' + UI.ic('print', 15) + 'Stampa elenco</button><button type="button" class="btn sm" data-a="keyReset">Ripristina predefinite</button></div>' +
      '<div class="kgrid">' + (list.length ? keyTables(list, true) : '<p class="muted">Nessun comando trovato.</p>') + '</div>';
  }

  /* ---------- Gesti del Gantt (preferenze in prefs.gestures; il primo valore è il predefinito) ---------- */
  const GESTI = [
    ['onBar', 'Su un\'altra barra', 'Trascinando una barra su un\'altra', [['linkFS', 'Lega fine-inizio (FS)'], ['ask', 'Lega e chiedi il tipo'], ['sides', 'Tipo dai lati di partenza e arrivo'], ['off', 'Disattivato']]],
    ['sameRow', 'Sulla stessa riga', 'Trascinando una barra non iniziata lungo la sua riga', [['moveConstraint', 'Sposta con vincolo "Inizio non prima del"'], ['moveLag', 'Sposta con lag sul legame spingente'], ['ask', 'Chiedi ogni volta'], ['off', 'Disattivato']]],
    ['startedRem', 'Attività iniziata, parte rimanente', 'Trascinando la parte rimanente lungo la riga', [['resume', 'Sospendi e riprendi'], ['off', 'Disattivato']]],
    ['rightEdge', 'Bordo destro', 'Trascinando la fine della barra', [['duration', 'Cambia la durata'], ['off', 'Disattivato']]],
    ['emptyRow', 'Riga vuota', 'Trascinando dove non ci sono barre', [['create', 'Crea un\'attività'], ['off', 'Disattivato']]],
    ['actualPart', 'Parte consuntivata', 'Trascinando dentro la parte già eseguita', [['off', 'Disattivato'], ['pct', 'Imposta la percentuale']]],
    ['alt', 'Alt durante il gesto', 'Tenendo premuto Alt al rilascio', [['ask', 'Chiedi cosa fare'], ['alt', 'Azione alternativa']]],
    ['snap', 'Aggancio', 'Dove si fermano le date trascinando', [['workdays', 'Giorni lavorativi'], ['calendar', 'Giorni di calendario']]]
  ];
  function gesti() {
    const g = S.pref('gestures') || {};
    return '<p class="help">Le modifiche seguono la modalità di ricalcolo: anteprima da confermare oppure Da ricalcolare. Esc annulla sempre il gesto in corso.</p>' +
      box('Gesti del Gantt', GESTI.map(([k, t, d, opts]) => opt(t, d, '<select class="inp" data-c="gestPref" data-k="' + k + '" aria-label="' + esc(t) + '">' + opts.map(([v, l], i) => '<option value="' + v + '"' + ((g[k] || opts[0][0]) === v ? ' selected' : '') + '>' + esc(l + (i ? '' : ' (predefinito)')) + '</option>').join('') + '</select>')).join(''));
  }

  /* ---------- Guida (preferenze in prefs.guide) ---------- */
  function guida() {
    const lv = S.pref('guide.level') || 'essenziale';
    return '<div class="sgrid">' + box('',
      opt('Modalità guida', 'Disattivata: nessuna icona i. Essenziale: solo le icone dei concetti chiave. Completa: tutte, con gli acronimi sottolineati a puntini e cliccabili', seg('guide.level', [['disattivata', 'Disattivata'], ['essenziale', 'Essenziale'], ['completa', 'Completa']], lv)) +
      opt('Approfondisci apre la Guida', 'Vale anche per il pulsante ? e per F1. Il pannello si aggancia come gli altri', seg('guide.deepen', [['panel', 'In un pannello'], ['tab', 'In una nuova scheda']], S.pref('guide.deepen') === 'tab' ? 'tab' : 'panel')) +
      opt('Nome esteso degli acronimi', 'Passandoci sopra compare il nome per esteso anche con la guida essenziale o disattivata', tog('guide.acronymHover', S.pref('guide.acronymHover') !== false, 'Nome esteso degli acronimi al passaggio del mouse')) +
      opt('F1 sull\'elemento attivo', 'Apre l\'info rapida del campo o del pulsante in cui sei; spento, F1 apre la Guida sul paragrafo della pagina', tog('guide.f1', S.pref('guide.f1') !== false, 'F1 sull\'elemento attivo'))) +
      box('Percorsi guidati', percorsi()) +
      box('Anteprima del riquadro rapido', '<div class="gpop gprev">' + UI.quick('CPI', { preview: true }) + '</div>') + '</div>';
  }
  /* percorsi guidati con il loro stato (da fare, in corso, finito) e Avvia o Riprendi */
  function percorsi() {
    const all = M.Learn ? Object.keys(M.Learn.paths).map((k) => M.Learn.paths[k]) : [];
    if (!all.length) return '<p class="muted">Nessun percorso disponibile.</p>';
    return all.map((p) => {
      const s = M.Learn.state(p.id);
      const chip = s.state === 'corso' ? UI.chip('In corso, passo ' + (s.step + 1) + ' di ' + p.steps.length, 'warn') : s.state === 'finito' ? UI.chip('Finito', 'ok') : UI.chip('Da fare', 'info');
      const btn = s.state === 'corso' ? '<button type="button" class="btn-p sm" data-a="learnResume" data-id="' + esc(p.id) + '">Riprendi</button>' : '<button type="button" class="btn sm" data-a="learnStart" data-id="' + esc(p.id) + '">Avvia</button>';
      return opt(p.title, M.Lex.fill(p.desc || ''), chip + ' ' + btn);
    }).join('');
  }

  /* ---------- Lessico (del progetto aperto) ---------- */
  function lessico() {
    const p = S.P(); const lx = p.lexicon || { base: 'pm', custom: {} }; const custom = lx.custom || {};
    const can = S.can('structure'); const dis = can ? '' : ' disabled';
    const def = S.S().defaultLexicon || 'pm';
    const rows = Object.keys(M.Lex.TERMS).map((k) => {
      const t = M.Lex.TERMS[k][lx.base] || M.Lex.TERMS[k].pm;
      const c = custom[k]; const cv = c === undefined || c === null ? '' : Array.isArray(c) ? c[0] : String(c);
      return '<tr><td>' + esc(t[0]) + '</td><td>' + esc(t[1]) + '</td><td><input class="inp sm" value="' + esc(cv) + '" placeholder="' + esc(t[0]) + '" data-c="lexSet" data-k="' + k + '"' + dis + ' aria-label="Personalizza ' + esc(t[0]) + '"></td><td>' + (cv && can ? '<button type="button" class="btn sm" data-a="lexReset" data-k="' + k + '">Ripristina</button>' : '') + '</td></tr>';
    });
    return box('', opt('Lessico del progetto', 'Project management: termini dei manuali di gestione dei progetti. Costruzioni: parole del cantiere.', can ? seg('lexBase', M.Lex.BASES, lx.base, 'lexBase') : esc((M.Lex.BASES.find((b) => b[0] === lx.base) || M.Lex.BASES[0])[1])) +
        '<p class="help">Vale per il progetto ' + esc(p.code) + '.' + (can ? '' : ' Per cambiarlo serve il permesso di modificare la struttura.') + '</p>' +
        (can ? '<div class="acts"><button type="button" class="btn sm" data-a="lexDefault"' + (def === lx.base ? ' disabled' : '') + '>Usa questo lessico per i nuovi progetti</button><span class="help">Per i nuovi progetti: ' + esc((M.Lex.BASES.find((b) => b[0] === def) || M.Lex.BASES[0])[1]) + '.</span></div>' : '')) +
      box('Termini', UI.table(['Forma breve', 'Forma estesa', 'Personalizzata', ''], rows, { cls: 'compact' }) + (can && Object.keys(custom).length ? '<div class="acts"><button type="button" class="btn sm" data-a="lexResetAll">Ripristina tutto</button></div>' : ''));
  }
  const lexSave = (base, custom) => { const p = S.P(); M.Lex.set(p, base || (p.lexicon || {}).base || 'pm', custom); };

  /* ---------- pagina ---------- */
  M.Views.impostazioni = {
    title: 'Impostazioni',
    render() {
      const sub = M.App.route().sub;
      const subs = M.Router.subsReady('impostazioni');
      const sec = subs.includes(sub) ? sub : subs[0];
      const adm = S.role().caps.includes('admin');
      const nav = '<nav class="setnav" aria-label="Sezioni delle impostazioni"><p class="hint">Personali: valgono per te e vanno nel backup.</p>' +
        subs.map((k) => '<a href="#/impostazioni/' + k + '" class="' + (k === sec ? 'on' : '') + '"' + (k === sec ? ' aria-current="page"' : '') + '>' + UI.ic(ICONS[k] || 'cog', 16) + esc(M.Router.label('impostazioni', k)) + '</a>').join('') +
        (adm ? '<p class="sgl">Amministrazione</p>' + [['calcolo', 'clock'], ['utenti', 'users'], ['dati', 'exchange']].map(([k, ic]) => '<a href="#/amministrazione/' + k + '">' + UI.ic(ic, 16) + esc(M.Router.label('amministrazione', k)) + '<span class="ext">' + UI.ic('chevR', 12) + '</span></a>').join('') : '') + '</nav>';
      const body = ({ aspetto, interfaccia, scorciatoie, gesti, guida, lessico }[sec] || aspetto)();
      return '<div class="head"><div><h1>Impostazioni</h1><p class="sub">' + esc(DESC[sec] || '') + '</p></div></div><div class="setw">' + nav + '<div class="setm"><h2 class="h3">' + esc(M.Router.label('impostazioni', sec)) + '</h2>' + body + '</div></div>';
    },
    after() {
      /* ordine dei moduli: trascinamento nell'elenco */
      const ol = document.querySelector('.ordl'); if (!ol) return;
      let drag = null;
      ol.addEventListener('dragstart', (e) => { const li = e.target.closest('li'); if (!li) return; drag = li.getAttribute('data-key'); li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag); } catch (er) { /* */ } });
      ol.addEventListener('dragover', (e) => { if (drag) e.preventDefault(); });
      ol.addEventListener('drop', (e) => {
        e.preventDefault(); const li = e.target.closest('li'); if (!drag || !li) return;
        const keys = [...ol.querySelectorAll('li')].map((x) => x.getAttribute('data-key'));
        const to = keys.indexOf(li.getAttribute('data-key'));
        if (M.Nav.move('progetto', drag, to)) M.App.render(true);
        drag = null;
      });
      ol.addEventListener('dragend', () => { drag = null; ol.querySelectorAll('.drag').forEach((x) => x.classList.remove('drag')); });
    }
  };

  /* elenco in sola lettura (tasto ?) e pagina stampabile */
  function listModal() { UI.modal({ title: 'Scorciatoie', wide: true, body: '<div class="kgrid">' + keyTables(groups(''), false) + '</div>', foot: '<a class="btn" href="#/impostazioni/scorciatoie" data-a="closeModal">Cambia le combinazioni</a><button type="button" class="btn-p" data-a="closeModal">Chiudi</button>' }); }
  function printList() {
    const w = window.open('', '_blank');
    if (!w) { UI.toast('Il browser ha bloccato la finestra: consenti le finestre a comparsa per questo sito.', 'warn'); return; }
    const rows = groups('').map(([g, acts]) => '<h2>' + esc(g) + '</h2><table>' + acts.map((a) => '<tr><td>' + esc(a.label) + '</td><td>' + (keysOf(a.id).map((k) => esc(M.Keys.labelOf(k))).join(', ') || 'nessuna') + '</td></tr>').join('') + '</table>').join('');
    w.document.write('<!doctype html><html lang="it"><head><meta charset="utf-8"><title>meridian - scorciatoie</title><style>body{font:14px/1.4 system-ui,sans-serif;margin:24px}h1{font-size:20px}h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;max-width:640px}td{border-bottom:1px solid;padding:4px 8px}td:last-child{font-family:monospace;width:200px}</style></head><body><h1>meridian - scorciatoie di ' + esc(S.user().name) + '</h1>' + rows + '</body></html>');
    w.document.close();
    setTimeout(() => { try { w.print(); } catch (e) { /* */ } }, 300);
  }

  /* registrazione: il gestore unico dei tasti passa ogni tasto qui finché rec è attivo */
  function onKey(ev) {
    if (!rec || rec.other) return;
    ev.preventDefault();
    if (ev.key === 'Escape') { stop(); M.App.render(true); return; }
    const combo = M.Keys.combo(ev);
    if (!combo) return;
    const r = M.Keys.setBinding(rec.id, combo);
    if (r.ok) { const lab = (M.Keys.get(rec.id) || {}).label; stop(); M.App.render(true); UI.toast(lab + ': ' + M.Keys.labelOf(combo) + '.', 'ok'); return; }
    if (r.reserved) rec = { id: rec.id, msg: M.Keys.labelOf(combo) + ' è riservata dal browser e non si può assegnare. Premi un\'altra combinazione o Esc.' };
    else if (r.conflict) { rec = { id: rec.id, combo, other: r.conflict }; M.Keys.capture(null); }
    M.App.render(true);
  }
  function start(id) { rec = { id }; M.Keys.capture(onKey); window.addEventListener('hashchange', stop, { once: true }); }
  function stop() { rec = null; M.Keys.capture(null); }

  Object.assign(M.A, {
    setPalette(el) { S.setPref('palette', el.getAttribute('data-k')); },
    setChoice(el) {
      const k = el.getAttribute('data-k'); let v = el.getAttribute('data-v');
      if (v === 'true') v = true; else if (v === 'false') v = false;
      S.setPref(k, v);
    },
    setDock(el) { el.setAttribute('data-id', 'detail'); el.setAttribute('data-dock', el.getAttribute('data-v')); if (M.Panels.state('detail').dock === 'window') M.Panels.back('detail', true); M.A.panelDock(el); M.Panels.set('detail', { open: true }, { render: false }); M.App.render(true); },
    setDockWin(el) { el.setAttribute('data-id', 'detail'); M.A.panelWin(el); M.App.render(true); },
    setDockBack() { M.Panels.back('detail', true); M.App.render(true); },
    ordMove(el) { if (M.Nav.move('progetto', el.getAttribute('data-k'), undefined, Number(el.getAttribute('data-d')))) M.App.render(true); },
    resetLayout() {
      UI.confirm('Ripristinare la disposizione predefinita?', 'Barra laterale (larghezza, ordine, Preferiti, sezioni aperte), pannelli e larghezza della tabella del Gantt tornano ai valori iniziali.', 'Ripristina', () => {
        const d = M.Migrate.defaultPrefs(S.S());
        S.setPref('sidebar', U.clone(d.sidebar), { render: false });
        S.setPref('panels', U.clone(d.panels), { render: false });
        S.setPref('tableWidth', d.tableWidth);
        UI.toast('Disposizione predefinita ripristinata.', 'ok');
      });
    },
    keyRec(el) { start(el.getAttribute('data-id')); M.App.render(true); },
    keyForce() { if (!rec || !rec.other) return; const id = rec.id, combo = rec.combo; M.Keys.setBinding(id, combo, { force: true }); stop(); M.App.render(true); UI.toast((M.Keys.get(id) || {}).label + ': ' + M.Keys.labelOf(combo) + '.', 'ok'); },
    keyCancel() { stop(); M.App.render(true); },
    keyReset() { UI.confirm('Ripristinare le combinazioni predefinite?', 'Tutte le combinazioni cambiate tornano a quelle iniziali.', 'Ripristina', () => { M.Keys.reset(); stop(); M.App.render(true); UI.toast('Combinazioni predefinite ripristinate.', 'ok'); }); },
    keyPrint() { printList(); },
    lexBase(el) { lexSave(el.getAttribute('data-v'), (S.P().lexicon || {}).custom); },
    lexReset(el) { const c = Object.assign({}, (S.P().lexicon || {}).custom); delete c[el.getAttribute('data-k')]; lexSave(null, c); },
    lexResetAll() { UI.confirm('Ripristinare tutti i termini?', 'Le voci personalizzate del progetto ' + S.P().code + ' tornano a quelle del lessico scelto.', 'Ripristina', () => lexSave(null, {})); },
    lexDefault() {
      const base = (S.P().lexicon || {}).base || 'pm'; const snap = M.Diff.snapDb(S.db);
      S.db.settings.defaultLexicon = base; S.logDb('Lessico per i nuovi progetti', M.Diff.db(snap, S.db)); S.save();
      UI.toast('I nuovi progetti useranno il lessico ' + (M.Lex.BASES.find((b) => b[0] === base) || [])[1] + '.', 'ok'); M.App.render(true);
    }
  });
  Object.assign(M.C, {
    sbItemPref(el) { const k = el.getAttribute('data-k'); const on = (S.pref('statusBar.items') || ['conteggio', 'somma', 'media', 'min', 'max']).filter((x) => x !== k); if (el.checked) on.push(k); S.setPref('statusBar.items', on, { render: false }); if (M.StatusBar) M.StatusBar.update(); },
    setToggle(el) { S.setPref(el.getAttribute('data-k'), !!el.checked); },
    gestPref(el) { S.setPref('gestures', Object.assign({}, S.pref('gestures') || {}, { [el.getAttribute('data-k')]: el.value })); },
    lexSet(el) { const c = Object.assign({}, (S.P().lexicon || {}).custom); const v = el.value.trim(); if (v) c[el.getAttribute('data-k')] = v; else delete c[el.getAttribute('data-k')]; lexSave(null, c); }
  });
  M.I.keyQ = function (el) { S.ui.keyQ = el.value; S.saveUi(); M.App.render(true); const i = U.$('[data-i="keyQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };

  M.Keys.register({ id: 'settings', group: 'Generale', label: 'Impostazioni', keys: ['Ctrl+,'], inField: true, run: () => M.App.go('impostazioni') });
  M.Keys.register({ id: 'shortcuts', group: 'Generale', label: 'Elenco delle scorciatoie', keys: ['?'], when: () => !M.App.isPhone(), run: () => listModal() });
})(window.M = window.M || {});
