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
        action: 'Premi + Nodo e scrivi il nome al posto di Nuovo nodo. Prima di ogni voce nuova premi il codice della radice, così le voci restano allo stesso livello. Scrivine da 3 a 5, per esempio le fasi del lavoro.',
        hint: 'Apri Struttura › {project} e {wbs}: il riquadro {wbs} è a destra.',
        route: 'struttura/wbs',
        target: () => { const b = q('[data-a="wbsAdd"]'); return b ? b.closest('.card') : null; },
        term: 'wbs',
        check() { return wbsDone(plan()) >= 3; }
      },
      {
        title: 'Scrivi le attività',
        concept: 'Le attività sono il lavoro da fare, ognuna dentro una voce della {wbs}. Basta un nome chiaro, con un verbo e un oggetto: per esempio Getto fondazioni.',
        action: 'In fondo a ogni gruppo fai clic sulla riga + Nuova attività, scrivi il nome, premi Tab, scrivi la durata in giorni e premi Invio. Ne servono almeno 5. Un elenco copiato da Excel si incolla con la cella attiva nella riga rapida.',
        hint: 'Apri Programma › Gantt: le righe + Nuova attività stanno in fondo a ogni gruppo.',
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
        check() { const a = mine(plan()); return a.length > 0 && a.every((x) => Number(x.od) > 0); }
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
        '<p>' + (next ? 'Prossimo percorso: <b>Aggiornamento mensile</b>, il ciclo di fine mese sul piano aperto o su una copia.' : 'Prossimo percorso: <b>Aggiornamento mensile</b>, il ciclo di fine mese (in arrivo).') + '</p>',
      foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button>' + (next ? '<button type="button" class="btn-p" data-a="learnStart" data-id="aggiornamento-mensile">Avvia Aggiornamento mensile</button>' : '')
    });
  }

  /* ---------- benvenuto al primo avvio (learn.offered falso) ---------- */
  function welcomeBody() {
    const lx = (S.P() && S.P().lexicon) || { base: S.S().defaultLexicon || 'pm' };
    const pal = S.pref('palette') || 'meridiana';
    const seg = (act, opts, val) => '<span class="seg" role="radiogroup">' + opts.map(([v, t]) => '<button type="button" role="radio" aria-checked="' + (v === val) + '" class="' + (v === val ? 'on' : '') + '" data-a="' + act + '" data-v="' + esc(v) + '">' + esc(t) + '</button>').join('') + '</span>';
    const ch = (k, t, d) => '<button type="button" class="wch" data-a="welcomePick" data-k="' + k + '"><b>' + esc(t) + '</b><span>' + esc(d) + '</span></button>';
    const demo = S.proj(S.db.activeProject);
    return '<p>meridian pianifica e controlla i lavori direttamente nel browser. Come vuoi cominciare?</p>' +
      '<div class="welc">' +
      ch('plan', 'Crea il tuo primo piano', 'Percorso guidato di circa 15 minuti: un piano vero da zero, un concetto a ogni passo.') +
      ch('demo', 'Esplora il progetto di esempio', 'Apri il Gantt di ' + (demo ? demo.code : 'ED-A') + ', con avanzamento, costi e rischi già inseriti.') +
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
    learnStart(el) { UI.closeModal(); M.Learn.start(el.getAttribute('data-id') || 'primo-piano'); },
    welcomePick(el) {
      const k = el.getAttribute('data-k');
      UI.closeModal();
      if (k === 'plan') M.Learn.start('primo-piano');
      else if (k === 'demo') M.App.go('programma', 'gantt');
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
