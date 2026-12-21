/* meridian - menu contestuali: un solo ascoltatore per clic destro, Maiusc+F10 e tocco prolungato */
(function (M) {
  'use strict';
  const reg = {};
  const UI = () => M.UI;
  const isField = (t) => !!(t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || t.isContentEditable));

  const Ctx = {
    /* fn(el, ev) restituisce le voci del menu per l'elemento con data-ctx="tipo" */
    register(type, fn) { reg[type] = fn; },
    has(type) { return !!reg[type]; },
    /* funzione registrata per un tipo (per estendere un menu già registrato) */
    get(type) { return reg[type] || null; },
    /* apre il menu dell'elemento in x, y; false se il tipo non è registrato o non ha voci */
    open(el, x, y, ev) {
      /* sul telefono niente menu contestuali: le modifiche si fanno da tablet o computer */
      if (M.App && M.App.isPhone()) return false;
      const type = el && el.getAttribute('data-ctx');
      if (!type || !reg[type]) return false;
      let items = [];
      try { items = reg[type](el, ev) || []; } catch (e) { console.error(e); return false; }
      if (!items.length) return false;
      UI().contextMenu(x, y, items);
      return true;
    },
    /* voce non permessa dal ruolo: grigia con il motivo */
    deny(item, cap) { if (cap && !M.Store.can(cap)) return Object.assign({}, item, { disabled: true, reason: 'Il tuo ruolo non lo permette' }); return item; }
  };

  document.addEventListener('contextmenu', (ev) => {
    if (isField(ev.target)) return;
    const el = ev.target.closest && ev.target.closest('[data-ctx]');
    if (!el || !reg[el.getAttribute('data-ctx')]) return;
    if (Ctx.open(el, ev.clientX, ev.clientY, ev)) ev.preventDefault();
  });

  /* tocco prolungato: 500 ms senza muovere il dito più di 8 px */
  let press = null;
  document.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch') return;
    const el = ev.target.closest && ev.target.closest('[data-ctx]');
    if (!el || !reg[el.getAttribute('data-ctx')] || isField(ev.target)) return;
    const x = ev.clientX, y = ev.clientY;
    press = { x, y, t: setTimeout(() => { press = null; if (M.Gesture && M.Gesture.active()) M.Gesture.cancel(); if (Ctx.open(el, x, y, ev)) { const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; document.addEventListener('click', stop, { capture: true, once: true }); } }, 500) };
  });
  const cancel = () => { if (press) { clearTimeout(press.t); press = null; } };
  document.addEventListener('pointermove', (ev) => { if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 8) cancel(); });
  document.addEventListener('pointerup', cancel);
  document.addEventListener('pointercancel', cancel);

  /* tastiera */
  const K = M.Keys, open = () => UI().contextOpen();
  /* elemento del menu: quello con il focus, altrimenti la riga selezionata della tabella del Programma */
  const ctxTarget = () => {
    const a = document.activeElement; const f = a && a.closest && a.closest('[data-ctx]'); if (f) return f;
    const sel = M.Store.ui.sel; if (!sel || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName || ''))) return null;
    return document.querySelector('#gl tr[data-ctx][data-id="' + (window.CSS && CSS.escape ? CSS.escape(sel) : sel) + '"]');
  };
  K.register({ id: 'contextMenu', group: 'Tabella', label: 'Menu contestuale', keys: ['Maiusc+F10'], when: () => !!ctxTarget(),
    run: () => { const el = ctxTarget(); const r = el.getBoundingClientRect(); Ctx.open(el, r.left + 8, r.bottom + 2); } });
  K.register({ id: 'ctxDown', hidden: true, first: true, group: 'Menu', label: 'Voce successiva', keys: ['ArrowDown'], inField: true, inModal: true, when: open, run: () => UI().contextKey(1) });
  K.register({ id: 'ctxUp', hidden: true, first: true, group: 'Menu', label: 'Voce precedente', keys: ['ArrowUp'], inField: true, inModal: true, when: open, run: () => UI().contextKey(-1) });
  K.register({ id: 'ctxIn', hidden: true, first: true, group: 'Menu', label: 'Apri il sottomenu', keys: ['ArrowRight'], inField: true, inModal: true, when: open, run: () => UI().contextKey('in') });
  K.register({ id: 'ctxOut', hidden: true, first: true, group: 'Menu', label: 'Chiudi il sottomenu', keys: ['ArrowLeft'], inField: true, inModal: true, when: open, run: () => UI().contextKey('out') });
  K.register({ id: 'ctxGo', hidden: true, first: true, group: 'Menu', label: 'Esegui la voce', keys: ['Enter', ' '], inField: true, inModal: true, when: open, run: () => UI().contextKey('go') });
  K.register({ id: 'ctxClose', hidden: true, first: true, group: 'Menu', label: 'Chiudi il menu', keys: ['Escape'], inField: true, inModal: true, when: open, run: () => UI().closeContext() });

  M.Ctx = Ctx;
})(window.M = window.M || {});
