/* meridian - gestore unico delle scorciatoie: registro delle azioni, combinazioni personalizzabili, un solo ascoltatore */
(function (M) {
  'use strict';
  const S = M.Store;

  /* combinazioni che il browser tiene per sé: non si assegnano */
  const RESERVED = ['Ctrl+n', 'Ctrl+t', 'Ctrl+w', 'Ctrl+Tab', 'Ctrl+Maiusc+n', 'Ctrl+Maiusc+t', 'Ctrl+Maiusc+w', 'Alt+F4', 'F5', 'F11', 'F12']
    .concat([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => 'Ctrl+' + n));
  const MODIFIERS = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'];
  const NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Delete: 'Canc', Insert: 'Ins', Enter: 'Invio', Escape: 'Esc', Tab: 'Tab', ' ': 'Spazio' };
  const actions = [];

  const Keys = {
    RESERVED,

    register(a) {
      /* hidden: tasto di servizio di un componente (es. frecce della ricerca), non compare negli elenchi */
      const o = Object.assign({ group: 'Generale', keys: [], inField: false, inModal: false, hidden: false, first: false, when: () => true }, a);
      const i = actions.findIndex((x) => x.id === o.id);
      if (i >= 0) actions[i] = o; else actions.push(o);
      return o;
    },
    list() { return actions.slice(); },
    get(id) { return actions.find((x) => x.id === id) || null; },

    /* stringa della combinazione nell'ordine Ctrl+Alt+Maiusc+Tasto; Cmd vale come Ctrl */
    combo(ev) {
      const k = ev.key;
      if (!k || MODIFIERS.includes(k)) return '';
      const single = k.length === 1;
      const letter = single && /\p{L}/u.test(k);
      const parts = [];
      if (ev.ctrlKey || ev.metaKey) parts.push('Ctrl');
      if (ev.altKey) parts.push('Alt');
      if (ev.shiftKey && (!single || letter || k === ' ')) parts.push('Maiusc');
      parts.push(single ? k.toLowerCase() : k);
      return parts.join('+');
    },

    /* combinazioni attuali: predefinite più quelle cambiate dall'utente */
    bindings() {
      const own = (S.db && S.pref('shortcuts')) || {};
      const out = {};
      actions.forEach((a) => {
        const v = own[a.id];
        out[a.id] = v === undefined ? a.keys.slice() : Array.isArray(v) ? v.slice() : v ? [v] : [];
      });
      return out;
    },

    find(combo) {
      if (!combo) return null;
      const b = Keys.bindings();
      return actions.find((a) => b[a.id].includes(combo) && a.when()) || null;
    },

    /* testo da mostrare, es. Ctrl+F, Maiusc+F10, Alt+← */
    label(id) {
      const k = (Keys.bindings()[id] || [])[0];
      return k ? Keys.labelOf(k) : '';
    },
    labelOf(combo) {
      return combo.split('+').map((p, i, all) => {
        if (i < all.length - 1) return p;
        if (NAMES[p]) return NAMES[p];
        return p.length === 1 ? p.toUpperCase() : p;
      }).join('+');
    },

    setBinding(id, combo, o) {
      o = o || {};
      if (!Keys.get(id)) return { ok: false, unknown: true };
      if (RESERVED.includes(combo)) return { ok: false, reserved: true };
      const b = Keys.bindings();
      const other = combo ? actions.find((a) => a.id !== id && b[a.id].includes(combo)) : null;
      if (other && !o.force) return { ok: false, conflict: other.id };
      const own = Object.assign({}, S.pref('shortcuts') || {});
      const store = (aid, list) => {
        const def = Keys.get(aid).keys;
        if (JSON.stringify(list) === JSON.stringify(def)) delete own[aid];
        else own[aid] = list.length === 1 ? list[0] : list.length ? list : '';
      };
      if (other) store(other.id, b[other.id].filter((k) => k !== combo));
      store(id, combo ? [combo] : []);
      S.setPref('shortcuts', own, { render: false });
      return { ok: true };
    },

    reset() { S.setPref('shortcuts', {}, { render: false }); },

    /* registrazione di una nuova combinazione: fn riceve ogni tasto al posto delle azioni; null la toglie */
    capture(fn) { capturer = fn || null; },
    release() { capturer = null; },
    /* tasto scrivibile senza azione: fn(ev) restituisce true se lo usa (es. la cella attiva della tabella) */
    typer(fn) { typer = fn || null; }
  };
  let capturer = null, typer = null;

  /* un solo ascoltatore dei tasti per tutta l'app */
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || !S.db) return;
    if (capturer) { capturer(ev); return; }
    const t = ev.target || {};
    const inField = /INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || !!t.isContentEditable;
    const inModal = !!(M.UI && M.UI.modalOpen());
    const b = Keys.bindings();
    const c = Keys.combo(ev);
    if (!c) return;
    if (M.Fields && M.Fields.lost && !inField && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) return;
    if (typer && !inField && !inModal && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey && typer(ev)) { ev.preventDefault(); return; }
    /* first: tasti di un componente aperto sopra la pagina (menu, ricerca), che vincono sugli altri */
    const cand = actions.filter((x) => b[x.id].includes(c) && (!inField || x.inField) && (!inModal || x.inModal) && x.when());
    const a = cand.find((x) => x.first) || cand[0];
    if (!a) return;
    ev.preventDefault();
    a.run(ev);
  });

  /* azioni che hanno già una funzione nell'app; le altre le registra il task che le crea */
  const UI = () => M.UI;
  const App = () => M.App;
  const onGantt = () => { if (!App()) return false; const r = App().route(); return r.mod === 'programma' && r.sub !== 'schedulazione'; };
  const moveRow = (d) => {
    const V0 = M.Views.attivita; if (S.ui.cell && V0 && V0.cellMove && document.querySelector('#gl td[data-on]')) { V0.cellMove(d, 0); return; }
    const VH = M.VH, V = M.Views.attivita;
    const ctx = VH.ctx(); const rows = V.buildRows(ctx, V.traceInfo(ctx)).filter((r) => !r.g);
    const i = rows.findIndex((r) => r.a.id === S.ui.sel);
    const n = rows[Math.max(0, Math.min(rows.length - 1, i + d))];
    if (n) { S.ui.sel = n.a.id; S.saveUi(); V._scrollToSel = true; App().render(true); }
  };
  Keys.register({ id: 'schedule', group: 'Generale', label: 'Schedula o conferma l\'anteprima', keys: ['F9'], inField: true, inModal: true, when: () => !App().isPhone(), run: () => M.A.f9() });
  Keys.register({ id: 'close', group: 'Generale', label: 'Chiudi menu, riquadro o finestra', keys: ['Escape'], inField: true, inModal: true,
    when: () => !!document.querySelector('.pop') || UI().modalOpen(),
    run: () => { if (document.querySelector('.pop')) UI().closePop(); else UI().closeModal(); } });
  /* Tab resta dentro finestre e menu aperti (T-87) */
  Keys.register({ id: 'trapTab', hidden: true, first: true, group: 'Generale', label: 'Tab dentro la finestra o il menu aperto', keys: ['Tab', 'Maiusc+Tab'], inField: true, inModal: true, when: () => !!(UI() && UI().trapRoot && UI().trapRoot()), run: (ev) => UI().trapTab(!!(ev && ev.shiftKey)) });
  Keys.register({ id: 'help', group: 'Generale', label: 'Guida: info rapida dell\'elemento attivo o paragrafo della pagina', keys: ['F1'], inField: true, inModal: true, when: () => !!M.Guide && !App().isPhone(), run: () => M.Guide.help() });
  Keys.register({ id: 'print', group: 'Generale', label: 'Centro stampe con la vista corrente', keys: ['Ctrl+p'], when: () => !App().isPhone() && !!M.Views.printCurrent, run: () => M.Views.printCurrent() });
  Keys.register({ id: 'undo', group: 'Modifica', label: 'Annulla', keys: ['Ctrl+z'], run: () => { S.undoLast(); App().render(true); } });
  Keys.register({ id: 'rowUp', group: 'Tabella', label: 'Riga precedente', keys: ['ArrowUp'], when: onGantt, run: () => moveRow(-1) });
  Keys.register({ id: 'rowDown', group: 'Tabella', label: 'Riga successiva', keys: ['ArrowDown'], when: onGantt, run: () => moveRow(1) });
  const onCellNav = () => onGantt() && !!S.ui.cell && !!document.querySelector('#gl td[data-on]') && !(M.Views.attivita && M.Views.attivita.editing());
  Keys.register({ id: 'cellLeft', group: 'Tabella', label: 'Cella a sinistra', keys: ['ArrowLeft'], when: onCellNav, run: () => M.Views.attivita.cellMove(0, -1) });
  Keys.register({ id: 'cellRight', group: 'Tabella', label: 'Cella a destra', keys: ['ArrowRight'], when: onCellNav, run: () => M.Views.attivita.cellMove(0, 1) });
  Keys.register({ id: 'trace', group: 'Programma', label: 'Traccia dall\'attività', keys: ['t'], when: onGantt, run: () => M.A.traceToggle() });

  M.Keys = Keys;
})(window.M = window.M || {});
