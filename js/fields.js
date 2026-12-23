/* meridian - campi modificabili: date scritte con la tastiera applicate intere, cursore conservato dopo ogni nuovo disegno.
   I campi con data-c chiamano M.C.<nome> al cambio, passando da qui (vedi run) */
(function (M) {
  'use strict';
  const U = M.U;
  const FIELD = 'input, select, textarea';
  const isDate = (el) => !!el && el.tagName === 'INPUT' && el.type === 'date';
  const isText = (el) => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|file|button|submit|range|color|date)$/.test(el.type)));

  let run = () => {};          /* esegue l'azione del campo: la registra js/app.js */
  let queue = null;            /* modifica in attesa che il cursore arrivi al campo nuovo: { el, ev } */
  let typed = null;            /* data o menu a tendina che si sta scrivendo con i tasti */
  let selTimer = 0;
  let tabbing = false, pointer = false, held = false;
  const start = new WeakMap(); /* valore del campo all'ingresso */
  const done = new WeakMap();  /* valore già applicato prima che il browser segnalasse il cambio */

  /* ---------- riconoscere lo stesso campo dopo un nuovo disegno ---------- */
  const q = (s) => '"' + String(s).replace(/["\\]/g, '\\$&') + '"';
  const rowOf = (el) => { const r = el.parentElement && el.parentElement.closest('[data-id]'); return r ? r.getAttribute('data-id') : null; };
  function describe(el) {
    if (!el || !el.getAttributeNames || el === document.body) return null;
    const at = el.getAttributeNames().filter((n) => (/^data-/.test(n) && n !== 'data-on') || ['id', 'name', 'type', 'href'].includes(n));
    if (!at.some((n) => n !== 'type')) return null;
    const sel = el.tagName.toLowerCase() + at.map((n) => '[' + n + '=' + q(el.getAttribute(n)) + ']').join('');
    const row = rowOf(el);
    const same = [...document.querySelectorAll(sel)].filter((x) => rowOf(x) === row);
    const d = { sel, row, i: Math.max(0, same.indexOf(el)) };
    if (isText(el)) { try { d.a = el.selectionStart; d.b = el.selectionEnd; } catch (e) { /* i numeri non danno la posizione */ } d.all = d.a === null || d.a === undefined || (d.a === 0 && d.b === el.value.length); }
    return d;
  }
  function find(d) {
    if (!d) return null;
    const same = [...document.querySelectorAll(d.sel)].filter((x) => rowOf(x) === d.row);
    return same[d.i] || same[same.length - 1] || null;
  }
  function focusOn(d) {
    const n = find(d); if (!n || n.disabled) return false;
    n.focus({ preventScroll: true });
    if (isText(n)) { try { if (d.all) n.select(); else n.setSelectionRange(Math.min(d.a, n.value.length), Math.min(d.b, n.value.length)); } catch (e) { /* */ } }
    return document.activeElement === n;
  }

  /* ---------- date ---------- */
  const restore = (el, msg) => { el.value = start.get(el) || ''; if (msg && M.UI) M.UI.toast(msg, 'warn'); };
  /* data scritta: vero se è cambiata e si può applicare; altrimenti torna il valore di prima */
  function dateOk(el) {
    if (el.validity && el.validity.badInput) { restore(el, 'Data incompleta: resta il valore di prima.'); return false; }
    const m = /^(\d+)-(\d\d-\d\d)$/.exec(el.value);
    if (m) {
      let y = Number(m[1]);
      if (y < 100) { y += 2000; el.value = y + '-' + m[2]; }
      if (y < 1950 || y > 2100) { restore(el, 'Anno ' + y + ' non valido: resta il valore di prima.'); return false; }
    }
    return el.value !== (start.get(el) || '');
  }
  /* applica la data o la scelta che si stava scrivendo; o.later: dopo che il cursore è arrivato al campo nuovo */
  function settle(o) {
    clearTimeout(selTimer);
    const el = typed; typed = null;
    if (!el || !el.isConnected) return;
    if (isDate(el) ? !dateOk(el) : el.value === (start.get(el) || '')) return;
    if (!el.hasAttribute('data-c')) return;
    if (o && o.later) later(el, null); else apply(el, null);
  }
  function apply(el, ev) { start.set(el, el.value); run(el, ev || { target: el, type: 'change' }); }
  function later(el, ev) {
    if (queue && queue.el !== el) flush();
    queue = { el, ev };
    if (!pointer) setTimeout(flush, 0);
  }
  function flush() { held = false; const x = queue; queue = null; if (x) apply(x.el, x.ev); }

  /* ---------- eventi ---------- */
  document.addEventListener('focusin', (ev) => { const el = ev.target; if (el.matches && el.matches(FIELD)) { start.set(el, el.value); if (typed && typed !== el) typed = null; } });
  document.addEventListener('focusout', (ev) => { if (ev.target === typed) settle({ later: true }); }, true);

  document.addEventListener('keydown', (ev) => {
    const el = ev.target, k = ev.key;
    if (Fields.lost && (k.length > 1 || ev.ctrlKey || ev.metaKey)) Fields.lost = false;
    const cmd = k === 'Enter' || /^F\d+$/.test(k) || ((ev.ctrlKey || ev.metaKey || ev.altKey) && k.length > 1 && !/^(Control|Shift|Alt|Meta|AltGraph)$/.test(k));
    if (cmd && queue) flush();
    if (isDate(el) || (el.tagName === 'SELECT' && el.hasAttribute('data-c'))) {
      if (k === 'Escape' && typed === el && isDate(el)) { typed = null; el.value = start.get(el) || ''; return; }
      if (cmd) { if (typed === el) settle(); return; }
      if (k.length === 1 || /^(Arrow(Up|Down)|Backspace|Delete|Home|End|Page)/.test(k)) typed = el;
    } else if (cmd && k !== 'Enter' && isText(el) && el.hasAttribute('data-c') && el.value !== el.defaultValue && done.get(el) !== el.value) {
      /* F9 mentre si scrive: il valore nel campo vale già */
      done.set(el, el.value); apply(el, null);
    }
    if (k === 'Tab') { tabbing = true; setTimeout(() => { tabbing = false; }, 0); }
  }, true);

  document.addEventListener('change', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-c]'); if (!el) return;
    if (!ev.isTrusted) { run(el, ev); return; }
    if (typed === el) {
      /* data: si aspetta l'uscita dal campo o Invio; menu a tendina: ci si è fermati */
      if (el.tagName === 'SELECT') { clearTimeout(selTimer); selTimer = setTimeout(() => settle(), 700); }
      return;
    }
    if (done.get(el) === el.value) { done.delete(el); return; }
    if (isDate(el) && !dateOk(el)) return;
    if (tabbing || pointer) { later(el, ev); return; }
    if (queue) flush();
    apply(el, ev);
  });

  document.addEventListener('pointerdown', () => { Fields.lost = false; pointer = true; if (typed) settle({ later: true }); }, true);
  const up = () => setTimeout(() => { pointer = false; if (queue && !held) flush(); }, 0);
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
  document.addEventListener('dragend', up, true);
  /* clic mentre una modifica aspetta: su un menu a tendina o una data si aspetta ancora (il riquadro del browser è aperto), su un pulsante prima si applica la modifica e poi si ripete il clic sul pulsante ridisegnato */
  document.addEventListener('click', (ev) => {
    if (!queue || !ev.isTrusted) return;
    const t = ev.target;
    if (t.closest('select, input[type="date"]')) { held = true; return; }
    if (t.closest(FIELD + ', label')) return;
    const b = t.closest('[data-a], a[href], button'); if (!b) return;
    const d = describe(b);
    flush();
    if (b.isConnected) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const n = find(d); if (n && !n.disabled) n.click();
  }, true);
  document.addEventListener('focusout', () => { if (held && queue) setTimeout(() => { if (held && queue) flush(); }, 0); }, true);
  window.addEventListener('beforeunload', () => { if (typed) settle(); if (queue) flush(); }, true);

  const Fields = {
    /* vero dopo un disegno che ha tolto il campo in cui si scriveva: i caratteri seguenti non vanno alla tabella */
    lost: false,
    onChange(fn) { run = fn; },
    /* applica subito ciò che è in attesa */
    flush() { if (typed) settle(); if (queue) flush(); },
    /* esegue un nuovo disegno e rimette il cursore sullo stesso campo */
    keep(fn) {
      const a = document.activeElement, d = a && a.isConnected ? describe(a) : null;
      const field = !!a && !!a.matches && a.matches('[data-c]');
      const r = fn();
      if (d && !a.isConnected && (!document.activeElement || document.activeElement === document.body)) { if (!focusOn(d) && field) Fields.lost = true; }
      return r;
    }
  };
  M.Fields = Fields;
})(window.M = window.M || {});
