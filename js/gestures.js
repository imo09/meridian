/* meridian - motore dei gesti del Gantt: trascinamenti con mouse, penna e dito.
   Durante il gesto si aggiorna solo il gruppo sovrapposto <g id="gx"> e il suggerimento .gtip; la modifica si registra al rilascio. */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store;
  const defs = {};
  const MIN = 4; /* pixel di movimento prima che parta il gesto: sotto resta un clic */
  const NS = 'http://www.w3.org/2000/svg';
  let st = null; /* gesto in corso */
  let mute = false; /* clic da ignorare dopo un gesto */
  let tipEl = null;
  let estT = 0, estTimer = null;

  const geom = () => (M.Views.attivita && M.Views.attivita.geom) || null;
  const act = (id) => (S.P().activities || []).find((a) => a.id === id) || null;
  const calOf = (a) => S.cal((a && a.calId) || S.P().calId) || M.CPM.DEFAULT_CAL;

  const G = {
    /* registra un gesto: { start(st), move(st), end(st), cancel(), cap } (cap: permesso, predefinito schedule) */
    define(nome, o) { defs[nome] = o; },
    get(nome) { return defs[nome] || null; },
    active() { return st; },

    /* conversioni dalla geometria del Gantt (M.Views.attivita.geom) */
    dayAt(x) { const g = geom(); return g ? g.t0 + Math.floor(x / g.px) : null; },
    xOf(d) { const g = geom(); return g ? Math.round((d - g.t0) * g.px * 10) / 10 : 0; },
    rowAt(y) { const g = geom(); if (!g) return -1; const i = Math.floor((y - g.HH) / g.ROWH); return i >= 0 && i < g.rowIds.length ? i : -1; },
    yOf(i) { const g = geom(); return g ? g.HH + i * g.ROWH : 0; },
    /* aggancio ai giorni lavorativi del calendario dell'attività (preferenza gestures.snap) */
    snap(d, a, fine) {
      if ((S.pref('gestures') || {}).snap === 'off') return d;
      const cal = calOf(a);
      return fine ? M.Cal.prevWorkEnd(cal, d) : M.Cal.nextWork(cal, d);
    },
    cal: calOf,

    /* gruppo sovrapposto e suggerimento */
    layer() {
      if (!st) return null;
      let gx = st.svg.querySelector('#gx');
      if (!gx) { gx = document.createElementNS(NS, 'g'); gx.setAttribute('id', 'gx'); gx.setAttribute('class', 'gx'); st.svg.appendChild(gx); }
      return gx;
    },
    draw(html) { const gx = G.layer(); if (gx) gx.innerHTML = html; },
    tip(html, ev) {
      if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'gtip'; tipEl.setAttribute('role', 'status'); document.body.appendChild(tipEl); }
      tipEl.innerHTML = html;
      const e = ev || (st && st.ev);
      if (e) {
        const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
        let x = e.clientX + 16, y = e.clientY + 18;
        if (x + w > window.innerWidth - 8) x = e.clientX - w - 12;
        if (y + h > window.innerHeight - 8) y = e.clientY - h - 12;
        tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
      }
    },
    hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } },

    /* effetto sulla fine: applica fn a una copia e ricalcola; delta in giorni lavorativi (positivo = fine più tardi) */
    estimate(fn) {
      const p = S.P();
      if (!st || !st.base) { const b = U.clone(p); const r0 = M.CPM.schedule(b, S.db, S.schedOpt()); if (st) st.base = r0; else return null; }
      const c = U.clone(p);
      fn(c);
      const r = M.CPM.schedule(c, S.db, S.schedOpt());
      if (!r.ok) return { ok: false, loop: (r.log || []).some((l) => l.code === 'loop'), sched: r };
      const b = st.base;
      const cal = S.cal(p.calId) || M.CPM.DEFAULT_CAL;
      return { ok: true, delta: b && b.ok ? M.Cal.between(cal, b.finish, r.finish) : 0, sched: r };
    },
    /* stima con al massimo un calcolo ogni 150 ms: cb(null) subito ("calcolo..."), poi cb(risultato) */
    estimateLater(fn, cb) {
      clearTimeout(estTimer);
      const run = () => { estT = Date.now(); if (st) cb(G.estimate(fn)); };
      const wait = 150 - (Date.now() - estT);
      if (wait <= 0) run(); else { cb(null); estTimer = setTimeout(run, wait); }
    },
    deltaText(r) {
      if (!r) return 'calcolo...';
      if (!r.ok) return r.loop ? 'crea un legame circolare' : 'calcolo non possibile';
      return 'fine progetto ' + (r.delta > 0 ? '+' + r.delta : r.delta < 0 ? String(r.delta) : '±0') + ' g';
    },

    /* registra la modifica come ogni altra: segue la modalità di ricalcolo, in Traccia va in anteprima */
    commit(fn, label, o) { return S.mutate(fn, Object.assign({ origin: 'gesto', label, preview: !!S.ui.trace.on }, o || {})); },

    cancel() {
      if (!st) return;
      const d = defs[st.kind];
      if (st.started && d && d.cancel) { try { d.cancel(st); } catch (e) { console.error(e); } }
      finish();
    },

    attach(svg) {
      if (!svg || svg.getAttribute('data-gx')) return;
      svg.setAttribute('data-gx', '1');
      svg.addEventListener('pointerdown', (ev) => down(svg, ev));
    }
  };

  /* punto nelle coordinate del disegno (il corpo del Gantt parte da HH) */
  function point(svg, ev) {
    const r = svg.getBoundingClientRect(); const g = geom();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top + (g ? g.HH : 0) };
  }

  function down(svg, ev) {
    if (st || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    const g = geom(); if (!g) return;
    const pt = point(svg, ev);
    const partEl = ev.target.closest ? ev.target.closest('[data-part]') : null;
    const barEl = ev.target.closest ? ev.target.closest('g.gb[data-id]') : null;
    const id = barEl ? barEl.getAttribute('data-id') : null;
    st = { svg, id, a: id ? act(id) : null, part: partEl ? partEl.getAttribute('data-part') : null, x0: pt.x, y0: pt.y, x: pt.x, y: pt.y, row0: G.rowAt(pt.y), started: false, kind: null, ev, pointerId: ev.pointerId, alt: ev.altKey };
    st.day0 = G.dayAt(pt.x); st.day = st.day0; st.row = st.row0;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancelEv);
  }

  /* riconoscimento al primo movimento utile */
  function kindOf(s) {
    const g = geom();
    if (s.part === 'edge') return 'duration';
    if (s.id && s.part === 'act') return 'progress';
    if (s.id && s.part && s.part !== 'sum') {
      if (Math.abs(s.y - s.y0) > g.ROWH / 2) return 'link';
      if (s.a && s.a.as && s.part === 'rem') return 'resume';
      return 'move';
    }
    if (s.id && s.part === 'sum') return Math.abs(s.y - s.y0) > g.ROWH / 2 ? 'link' : null;
    if (!s.id && s.row0 >= 0) return 'create';
    return null;
  }

  function move(ev) {
    if (!st || ev.pointerId !== st.pointerId) return;
    const pt = point(st.svg, ev);
    st.x = pt.x; st.y = pt.y; st.ev = ev; st.alt = ev.altKey;
    st.day = G.dayAt(pt.x); st.row = G.rowAt(pt.y);
    if (!st.started) {
      if (Math.hypot(pt.x - st.x0, pt.y - st.y0) < MIN) return;
      st.started = true; mute = true;
      st.kind = kindOf(st);
      const d = defs[st.kind];
      if (!d) { st.kind = null; return; }
      const cap = typeof d.cap === 'function' ? d.cap(st) : d.cap || 'schedule';
      if (!S.can(cap)) { st.denied = true; G.tip('<b>Gesto non disponibile</b><br>Il tuo ruolo non permette questa modifica.', ev); return; }
      if (d.allow) { const why = d.allow(st); if (why !== true && why) { st.denied = true; G.tip('<b>Gesto non disponibile</b><br>' + U.esc(why), ev); return; } }
      document.body.classList.add('gesturing');
      M.Keys.capture((k) => { if (k.key === 'Escape') { k.preventDefault(); G.cancel(); } });
      try { d.start(st); } catch (e) { console.error(e); G.cancel(); return; }
    }
    if (st.denied) { G.tip(tipEl ? tipEl.innerHTML : '', ev); return; }
    const d = defs[st.kind];
    if (!d) return;
    ev.preventDefault();
    try { d.move(st); } catch (e) { console.error(e); }
  }

  function up(ev) {
    if (!st || ev.pointerId !== st.pointerId) return;
    st.ev = ev; st.alt = ev.altKey;
    const d = defs[st.kind];
    const s = st;
    if (s.started && d && !s.denied) {
      finish();
      try { d.end(s); } catch (e) { console.error(e); }
      return;
    }
    finish();
  }
  function cancelEv(ev) { if (st && ev.pointerId === st.pointerId) G.cancel(); }

  function finish() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancelEv);
    if (st) { const gx = st.svg.querySelector('#gx'); if (gx) gx.remove(); if (!st.started) mute = false; }
    clearTimeout(estTimer);
    document.body.classList.remove('gesturing');
    M.Keys.release();
    G.hideTip();
    st = null;
  }

  /* il clic che chiude un gesto non seleziona la riga */
  window.addEventListener('click', (ev) => { if (mute) { mute = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
  window.addEventListener('pointerdown', () => { if (!st) mute = false; }, true);

  M.Gesture = G;
})(window.M = window.M || {});
