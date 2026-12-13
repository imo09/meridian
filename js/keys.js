/* meridian - gestore unico delle scorciatoie: registro delle azioni, combinazioni personalizzabili, un solo ascoltatore */
(function (M) {
  'use strict';
  const S = M.Store, UI = M.UI;

  /* combinazioni riservate dal browser: non si possono assegnare */
  const RESERVED = ['Ctrl+n', 'Ctrl+t', 'Ctrl+w', 'Ctrl+Tab', 'Ctrl+Maiusc+n', 'Ctrl+Maiusc+t', 'Ctrl+Maiusc+w', 'Ctrl+1', 'Ctrl+2', 'Ctrl+3', 'Ctrl+4', 'Ctrl+5', 'Ctrl+6', 'Ctrl+7', 'Ctrl+8', 'Ctrl+9', 'Alt+F4', 'F5', 'F11', 'F12'];
  const MODS = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'OS'];
  const NAMES = { Delete: 'Canc', Insert: 'Ins', Enter: 'Invio', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ' ': 'Spazio', Spazio: 'Spazio' };
  const actions = [];

  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

  function inField(el) { return !!el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName || '') || el.isContentEditable); }

  const Keys = {
    RESERVED,
    actions,

    /* { id, group, label, keys: ['Ctrl+f'], run(ev), when(), inField: false, inModal: false } */
    register(a) {
      const i = actions.findIndex((x) => x.id === a.id);
      const item = Object.assign({ group: 'Generale', keys: [], inField: false, inModal: false, when: () => true }, a);
      if (i >= 0) actions[i] = item; else actions.push(item);
      return item;
    },
    get(id) { return actions.find((x) => x.id === id) || null; },

    /* stringa della combinazione: Ctrl+Alt+Maiusc+Tasto; Ctrl vale anche per Cmd */
    combo(ev) {
      let k = ev.key;
      if (!k || MODS.includes(k)) return '';
      if (ev.altKey && /^Key[A-Z]$/.test(ev.code || '')) k = ev.code.slice(3);
      else if (ev.altKey && /^Digit[0-9]$/.test(ev.code || '')) k = ev.code.slice(5);
      if (k === ' ') k = 'Spazio';
      const single = k.length === 1;
      const letter = single && /[a-zA-Z]/.test(k);
      if (letter) k = k.toLowerCase();
      const p = [];
      if (ev.ctrlKey || ev.metaKey) p.push('Ctrl');
      if (ev.altKey) p.push('Alt');
      if (ev.shiftKey && !(single && !letter)) p.push('Maiusc');
      p.push(k);
      return p.join('+');
    },

    /* combinazioni attive: predefinite unite a quelle cambiate dall'utente */
    bindings() {
      const own = (S.db && S.pref('shortcuts')) || {};
      const out = {};
      actions.forEach((a) => { out[a.id] = Object.prototype.hasOwnProperty.call(own, a.id) ? list(own[a.id]) : a.keys.slice(); });
      return out;
    },
    find(c) {
      const b = Keys.bindings();
      return actions.find((a) => b[a.id].includes(c) && (!a.when || a.when())) || null;
    },
    owner(c, except) {
      const b = Keys.bindings();
      const a = actions.find((x) => x.id !== except && b[x.id].includes(c));
      return a ? a.id : null;
    },

    /* testo da mostrare: Ctrl+F, Maiusc+F10, Alt+←, Canc, Ins, Invio, Esc */
    pretty(c) {
      return String(c || '').split('+').map((t) => (NAMES[t] || (t.length === 1 ? t.toUpperCase() : t))).join('+');
    },
    label(id) { const b = Keys.bindings()[id] || []; return b.length ? Keys.pretty(b[0]) : ''; },

    setBinding(id, c, o) {
      o = o || {};
      if (!Keys.get(id)) return { ok: false, error: 'azione sconosciuta' };
      if (c && RESERVED.includes(c)) return { ok: false, reserved: true };
      const own = Object.assign({}, S.pref('shortcuts') || {});
      const other = c ? Keys.owner(c, id) : null;
      if (other && !o.force) return { ok: false, conflict: other };
      if (other) { const rest = Keys.bindings()[other].filter((x) => x !== c); own[other] = rest.length > 1 ? rest : rest[0] || ''; }
      own[id] = c || '';
      S.setPref('shortcuts', own, { render: false });
      return { ok: true };
    },
    reset() { S.setPref('shortcuts', {}, { render: false }); }
  };

  /* un solo ascoltatore dei tasti per tutta l'app */
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || !S.db) return;
    const c = Keys.combo(ev);
    if (!c) return;
    const a = Keys.find(c);
    if (!a) return;
    if (inField(ev.target) && !a.inField) return;
    if (UI.modalOpen() && !a.inModal) return;
    ev.preventDefault();
    a.run(ev);
  });

  /* azioni che hanno già una funzione nell'app; le altre le registra il task che le crea */
  const App = () => M.App;
  const onGantt = () => !App().isPhone() && App().route() === 'attivita' && (S.ui.view || 'gantt') !== 'net';
  Keys.register({ id: 'schedule', group: 'Generale', label: 'Schedula o conferma l\'anteprima', keys: ['F9'], inField: true, inModal: true, when: () => !App().isPhone(), run: () => M.A.f9() });
  Keys.register({ id: 'close', group: 'Generale', label: 'Chiudi menu, riquadro o finestra', keys: ['Escape'], inField: true, inModal: true, when: () => !!document.querySelector('.pop') || UI.modalOpen(), run: () => { if (document.querySelector('.pop')) UI.closePop(); else UI.closeModal(); } });
  Keys.register({ id: 'print', group: 'Generale', label: 'Centro stampe con la vista corrente', keys: ['Ctrl+p'], inField: true, when: () => !App().isPhone() && !!M.A.printView, run: () => M.A.printView() });
  Keys.register({ id: 'undo', group: 'Modifica', label: 'Annulla', keys: ['Ctrl+z'], run: () => { S.undoLast(); App().render(true); } });
  Keys.register({ id: 'rowUp', group: 'Tabella', label: 'Riga precedente', keys: ['ArrowUp'], when: onGantt, run: () => M.Views.attivita.moveSel(-1) });
  Keys.register({ id: 'rowDown', group: 'Tabella', label: 'Riga successiva', keys: ['ArrowDown'], when: onGantt, run: () => M.Views.attivita.moveSel(1) });
  Keys.register({ id: 'trace', group: 'Programma', label: 'Traccia dall\'attività', keys: ['t'], when: () => !App().isPhone() && App().route() === 'attivita', run: () => { M.A.traceToggle(); } });

  M.Keys = Keys;
})(window.M = window.M || {});
