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
      const sn = (S.pref('gestures') || {}).snap; if (sn === 'calendar' || sn === 'off') return d;
      const cal = calOf(a);
      return fine ? M.Cal.prevWorkEnd(cal, d) : M.Cal.nextWork(cal, d);
    },
    cal: calOf,
    /* estremi della barra di un'attività nel disegno: { x1, x2, y } (y al centro della barra) */
    barBox(id) {
      const svg = st ? st.svg : document.querySelector('#gr svg[data-gx]');
      const gb = svg && svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      if (!gb) return null;
      let x1 = Infinity, x2 = -Infinity, y = Number(gb.getAttribute('data-y')) || 0;
      gb.querySelectorAll('[data-part]:not([data-part="edge"])').forEach((e) => { const b = e.getBBox(); x1 = Math.min(x1, b.x); x2 = Math.max(x2, b.x + b.width); });
      return x1 === Infinity ? null : { x1, x2, y: y + 13 };
    },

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
      if (st.started && d && d.cancel && !st.idle && !st.denied) { try { d.cancel(st); } catch (e) { console.error(e); } }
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

  /* panoramica: barra spaziatrice tenuta premuta o tasto centrale, il trascinamento sposta il Gantt */
  let space = 0, spaceT = null, pan = null;
  function panStart(ev) {
    const gr = document.getElementById('gr'); if (!gr) return;
    ev.preventDefault();
    pan = { x: ev.clientX, y: ev.clientY, l: gr.scrollLeft, t: gr.scrollTop, gr };
    /* il tasto centrale non incolla (Linux) e non apre schede */
    if (ev.button === 1) { const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; ['auxclick', 'paste'].forEach((t) => window.addEventListener(t, stop, { capture: true, once: true })); setTimeout(() => ['auxclick', 'paste'].forEach((t) => window.removeEventListener(t, stop, { capture: true })), 800); }
    document.body.classList.add('panning');
    const mv = (e) => { if (!pan) return; pan.gr.scrollLeft = pan.l - (e.clientX - pan.x); pan.gr.scrollTop = pan.t - (e.clientY - pan.y); };
    const upp = () => { pan = null; document.body.classList.remove('panning'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upp); mute = true; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upp);
  }
  /* la barra spaziatrice tenuta premuta ripete il tasto: vale finché arrivano ripetizioni (azione pan in M.Keys) */
  const spaceOn = () => Date.now() - space < 700;
  G.spaceDown = () => { space = Date.now(); document.body.classList.add('panready'); clearTimeout(spaceT); spaceT = setTimeout(() => document.body.classList.remove('panready'), 700); };

  /* dito (tablet): tieni premuto 300 ms e poi muovi = gesto; movimento prima = scorrimento; fermo 500 ms = menu contestuale (ctx.js) */
  const HOLD = 300;
  let hold = null;
  function touchDown(svg, ev) {
    if (hold || st) return;
    const gr = document.getElementById('gr');
    hold = { svg, ev, pid: ev.pointerId, x: ev.clientX, y: ev.clientY, l: gr ? gr.scrollLeft : 0, t: gr ? gr.scrollTop : 0, gr, pan: false, el: null };
    hold.timer = setTimeout(() => {
      if (!hold || hold.pan) return;
      /* sagoma evidenziata e vibrazione breve: il gesto è pronto */
      const bar = ev.target.closest ? ev.target.closest('g.gb[data-id]') : null;
      if (bar) { bar.classList.add('garm'); hold.el = bar; }
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) { /* */ } }
      const h = hold; hold = null; tEnd();
      start(h.svg, h.ev);
      if (st) st.armEl = h.el;
    }, HOLD);
    window.addEventListener('pointermove', tMove);
    window.addEventListener('pointerup', tUp);
    window.addEventListener('pointercancel', tUp);
  }
  function tMove(ev) {
    if (!hold || ev.pointerId !== hold.pid) return;
    const dx = ev.clientX - hold.x, dy = ev.clientY - hold.y;
    if (!hold.pan && Math.hypot(dx, dy) > 8) { hold.pan = true; clearTimeout(hold.timer); mute = true; }
    if (hold.pan && hold.gr) { ev.preventDefault(); hold.gr.scrollLeft = hold.l - dx; hold.gr.scrollTop = hold.t - dy; }
  }
  function tUp(ev) { if (!hold || ev.pointerId !== hold.pid) return; clearTimeout(hold.timer); hold = null; tEnd(); }
  function tEnd() { window.removeEventListener('pointermove', tMove); window.removeEventListener('pointerup', tUp); window.removeEventListener('pointercancel', tUp); }

  function down(svg, ev) {
    /* sul telefono il Gantt è in sola lettura */
    if (M.App && M.App.isPhone()) return;
    if (ev.pointerType === 'touch') { touchDown(svg, ev); return; }
    start(svg, ev);
  }
  function start(svg, ev) {
    if (!st && (ev.button === 1 || (spaceOn() && ev.button === 0))) { panStart(ev); return; }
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
    if (s.id && s.part === 'act' && (S.pref('gestures') || {}).actualPart === 'pct' && Math.abs(s.y - s.y0) <= g.ROWH / 2) return 'progress';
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
      if (!begin(kindOf(st), ev)) return;
    }
    if (st.denied) { G.tip(tipEl ? tipEl.innerHTML : '', ev); return; }
    /* da sposta a lega quando il puntatore lascia la riga */
    if ((st.kind === 'move' || st.kind === 'resume') && defs.link && Math.abs(pt.y - st.y0) > geom().ROWH / 2) {
      const d0 = defs[st.kind]; if (d0 && d0.cancel && !st.idle) { try { d0.cancel(st); } catch (e) { console.error(e); } }
      G.draw('');
      if (!begin('link', ev)) return;
    }
    const d = defs[st.kind];
    if (!d || st.idle) return;
    ev.preventDefault();
    try { d.move(st); } catch (e) { console.error(e); }
  }

  /* avvio di un gesto riconosciuto; senza definizione resta inerte (idle) */
  function begin(kind, ev) {
    st.kind = kind; st.idle = false;
    const d = defs[kind];
    if (!d) { st.idle = true; return false; }
    const cap = typeof d.cap === 'function' ? d.cap(st) : d.cap || 'schedule';
    const lk = S.lock(cap);
    if (lk) { st.denied = true; G.tip('<b>Gesto non disponibile</b><br>' + U.esc(S.lockText(lk)), ev); return false; }
    if (d.allow) { const why = d.allow(st); if (why !== true && why) { st.denied = true; G.tip('<b>Gesto non disponibile</b><br>' + U.esc(why), ev); return false; } }
    document.body.classList.add('gesturing');
    M.Keys.capture((k) => { if (k.key === 'Escape') { k.preventDefault(); G.cancel(); } });
    try { d.start(st); } catch (e) { console.error(e); G.cancel(); return false; }
    return true;
  }

  function up(ev) {
    if (!st || ev.pointerId !== st.pointerId) return;
    st.ev = ev; st.alt = ev.altKey;
    const d = defs[st.kind];
    const s = st;
    if (s.started && d && !s.denied && !s.idle) {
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
    if (st) { const gx = st.svg.querySelector('#gx'); if (gx) gx.remove(); if (!st.started) mute = false; if (st.armEl) st.armEl.classList.remove('garm'); }
    clearTimeout(estTimer);
    document.body.classList.remove('gesturing');
    M.Keys.release();
    G.hideTip();
    st = null;
  }

  /* il clic che chiude un gesto non seleziona la riga */
  window.addEventListener('click', (ev) => { if (mute) { mute = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
  window.addEventListener('pointerdown', () => { if (!st) mute = false; }, true);

  /* ---------- lega: trascinare una barra su un'altra crea il legame ---------- */
  const code = (id) => (act(id) || {}).code || '';
  const relType = (s, toId) => {
    const pref = (S.pref('gestures') || {}).onBar || 'linkFS';
    if (pref !== 'sides') return 'FS';
    const b = G.barBox(toId);
    const toStart = !b || s.x < (b.x1 + b.x2) / 2;
    return (s.fromEnd ? 'F' : 'S') + (toStart ? 'S' : 'F');
  };
  function linkCheck(p, from, to) {
    if (!to) return { why: '' };
    if (to === from) return { why: 'Un\'attività non può essere legata a sé stessa.' };
    const ex = p.rels.find((r) => (r.pred === from && r.succ === to) || (r.pred === to && r.succ === from));
    if (ex) return { why: 'Il legame tra ' + code(ex.pred) + ' e ' + code(ex.succ) + ' esiste già.', ex };
    const t = act(to);
    if (t && t.type === 'wbs') return { why: 'I riassuntivi non hanno legami.' };
    return { ok: true };
  }
  const addRel = (from, to, type) => (w) => { w.rels.push({ id: U.uid('r'), pred: from, succ: to, type, lag: 0 }); };
  function linkDo(from, to, type) {
    const p = S.P();
    const c = U.clone(p); addRel(from, to, type)(c);
    const sc = M.CPM.schedule(c, S.db, S.schedOpt());
    if (!sc.ok && (sc.log || []).some((l) => l.code === 'loop')) { M.UI.toast('Legame rifiutato: ' + code(from) + ' → ' + code(to) + ' crea un legame circolare.', 'warn'); return; }
    G.commit(addRel(from, to, type), 'Legame ' + type + ' ' + code(from) + ' → ' + code(to));
    /* legami nascosti: senza avviso il gesto sembra non aver fatto nulla */
    if (S.ui.view !== 'net' && !(M.Focus.effective().gantt || {}).links) M.UI.toast('Legame ' + type + ' ' + code(from) + ' → ' + code(to) + ' creato. Nel Gantt i legami sono nascosti.', 'ok', { action: { label: 'Mostra i legami', run: () => M.Focus.setDraft({ gantt: { links: true } }) } });
  }
  /* legame da comando (Lega a... del menu contestuale): stessi controlli del gesto */
  G.linkTo = function (from, to, type) {
    const chk = linkCheck(S.P(), from, to);
    if (!chk.ok) { if (chk.why) M.UI.toast(chk.why, 'warn'); return false; }
    linkDo(from, to, type || 'FS'); return true;
  };
  G.define('link', {
    allow(s) { const a = s.a; return (S.pref('gestures') || {}).onBar === 'off' ? 'Il gesto per legare è spento in Impostazioni > Gesti.' : a && a.type === 'wbs' ? 'I riassuntivi non hanno legami.' : true; },
    start(s) { const b = G.barBox(s.id) || { x1: s.x0, x2: s.x0, y: s.y0 }; s.fromEnd = s.x0 >= (b.x1 + b.x2) / 2; s.sx = s.fromEnd ? b.x2 : b.x1; s.sy = b.y; },
    move(s) {
      const g = geom(); const to = s.row >= 0 ? g.rowIds[s.row] : null;
      const chk = linkCheck(S.P(), s.id, to);
      let h = '<line x1="' + s.sx + '" y1="' + s.sy + '" x2="' + s.x + '" y2="' + s.y + '" class="gxl"/>';
      const tb = to && to !== s.id ? G.barBox(to) : null;
      if (tb) h += '<rect x="' + (tb.x1 - 2) + '" y="' + (tb.y - 9) + '" width="' + (tb.x2 - tb.x1 + 4) + '" height="18" rx="2" class="gxt' + (chk.ok ? '' : ' no') + '"/>';
      G.draw(h);
      if (!to) { G.tip('<b>Lega</b><small>porta il puntatore su un\'altra attività</small>'); return; }
      if (!chk.ok) { G.tip('<b>Lega: ' + U.esc(code(s.id)) + ' → ' + U.esc(code(to)) + '</b><small>' + U.esc(chk.why) + '</small>'); return; }
      const type = relType(s, to);
      const head = '<b>Lega ' + type + ': ' + U.esc(code(s.id)) + ' → ' + U.esc(code(to)) + '</b>';
      G.estimateLater(addRel(s.id, to, type), (r) => G.tip(head + '<small>' + G.deltaText(r) + '</small><small>Alt al rilascio: scegli il tipo</small>'));
    },
    end(s) {
      const g = geom(); const to = s.row >= 0 ? g.rowIds[s.row] : null;
      if (!to) return;
      const chk = linkCheck(S.P(), s.id, to);
      if (!chk.ok) {
        if (chk.ex) M.UI.toast(chk.why, 'warn', { action: { label: 'Apri', run: () => { S.ui.sel = chk.ex.succ; S.saveUi(); S.setPref('panels.detail.tab', 'legami', { render: false }); M.Panels.open('detail'); M.App.render(true); } } });
        else if (chk.why) M.UI.toast(chk.why, 'warn');
        return;
      }
      const pref = (S.pref('gestures') || {}).onBar || 'linkFS';
      const altAsk = (S.pref('gestures') || {}).alt !== 'alt';
      if (s.alt && !altAsk) { s.fromEnd = s.fromEnd !== undefined ? s.fromEnd : true; const b = G.barBox(to); const toStart = !b || s.x < (b.x1 + b.x2) / 2; linkDo(s.id, to, pref === 'sides' ? 'FS' : (s.fromEnd ? 'F' : 'S') + (toStart ? 'S' : 'F')); return; }
      if (s.alt || pref === 'ask') {
        M.UI.contextMenu(s.ev.clientX, s.ev.clientY, ['FS', 'SS', 'FF', 'SF'].map((t) => ({ label: M.L('rel' + t, 'esteso'), run: () => linkDo(s.id, to, t) })));
        return;
      }
      linkDo(s.id, to, relType(s, to));
    },
    cancel() {}
  });

  /* ---------- sposta: una barra non iniziata lungo la sua riga ---------- */
  const lo = (k) => M.Lex.low(M.L(k));
  function moveInfo(s) {
    const p = S.P(); const r = (p.sched && p.sched.acts || {})[s.id];
    if (!r) return null;
    const cal = calOf(s.a);
    const from = s.a.type === 'finish' ? r.ef - 1 : r.es;
    const to = G.snap(from + (s.day - s.day0), s.a);
    const DD = U.dnOf(p.dataDate);
    const drv = p.rels.find((x) => x.succ === s.id && p.sched.rels && p.sched.rels[x.id] && p.sched.rels[x.id].driving) || null;
    return { r, cal, from, to, days: M.Cal.between(cal, from, to), before: to <= DD, drv };
  }
  const setCstr = (id, d) => (w) => { const a = w.activities.find((x) => x.id === id); if (a) a.cstr = { t: 'SNET', d: U.isoOf(d) }; };
  const addLag = (relId, n) => (w) => { const r = w.rels.find((x) => x.id === relId); if (r) r.lag = (Number(r.lag) || 0) + n; };
  function moveDo(s, m, how) {
    const a = s.a;
    if (how === 'lag' && m.drv) {
      const pc = (act(m.drv.pred) || {}).code || '';
      G.commit(addLag(m.drv.id, m.days), 'Sposta ' + a.code + ': ' + lo('lag') + ' ' + (m.days > 0 ? '+' : '') + m.days + ' g su ' + pc + ' ' + m.drv.type);
      return;
    }
    if (how === 'lag') M.UI.toast(a.code + ' non ha un legame che la comanda: lo spostamento diventa un vincolo.', 'info');
    G.commit(setCstr(a.id, m.to), 'Sposta ' + a.code + ': ' + M.Lex.low(M.CPM.CSTR.SNET) + ' ' + U.fd(m.to));
  }
  G.define('move', {
    allow(s) {
      const a = s.a; const pref = (S.pref('gestures') || {}).sameRow || 'moveConstraint';
      if (!a) return 'Nessuna attività.';
      if (pref === 'off') return 'Lo spostamento delle barre è spento in Impostazioni > Gesti.';
      if (a.type === 'wbs' || a.type === 'loe') return 'Riassuntivi e attività di supporto prendono le date dalle altre attività.';
      if (a.as) return 'Le date reali si cambiano nel pannello.';
      if (!moveInfo(s)) return 'Lancia F9 prima di spostare le barre.';
      return true;
    },
    start(s) { const gb = s.svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(s.id) : s.id) + '"]'); s.bar = G.barBox(s.id); s.by = gb ? Number(gb.getAttribute('data-y')) : s.y0; },
    move(s) {
      const m = moveInfo(s); if (!m) return;
      const dx = G.xOf(m.to) - G.xOf(m.from);
      const b = s.bar || { x1: G.xOf(m.from), x2: G.xOf(m.from) + 8 };
      const y = s.by;
      const mile = M.CPM.isMile(s.a);
      let h = mile ? '<path d="M' + (b.x1 + (b.x2 - b.x1) / 2 + dx) + ' ' + (y + 6) + 'l7 7 -7 7 -7 -7z" class="gxs"/>' : '<rect x="' + (b.x1 + dx) + '" y="' + (y + 6) + '" width="' + Math.max(2, b.x2 - b.x1) + '" height="13" rx="1" class="gxs"/>';
      if (dx) { const x0 = mile ? b.x1 + (b.x2 - b.x1) / 2 : b.x1, x1 = x0 + dx, yy = y + 24, d = dx > 0 ? -5 : 5; h += '<path d="M' + x0 + ' ' + yy + 'H' + x1 + 'M' + (x1 + d) + ' ' + (yy - 4) + 'L' + x1 + ' ' + yy + 'L' + (x1 + d) + ' ' + (yy + 4) + '" class="gxa"/>'; }
      G.draw(h);
      const pref0 = (S.pref('gestures') || {}).sameRow || 'moveConstraint';
      const head = '<b>Sposta: ' + (pref0 === 'moveLag' && m.drv ? 'inizio il' : U.esc(M.Lex.low(M.CPM.CSTR.SNET))) + ' ' + U.fd(m.to) + '</b>';
      if (m.before) { G.tip(head + '<small>prima della ' + U.esc(lo('dataDate')) + ': il rilascio non cambia nulla</small>'); return; }
      const pref = (S.pref('gestures') || {}).sameRow || 'moveConstraint';
      const what = pref === 'moveLag' ? (m.drv ? lo('lag') + ' ' + (m.days > 0 ? '+' : '') + m.days + ' g sul legame che la comanda' : 'nessun legame che la comanda: crea un vincolo') : pref === 'ask' ? 'al rilascio: vincolo o ' + lo('lag') : 'crea un vincolo';
      const fn = pref === 'moveLag' && m.drv ? addLag(m.drv.id, m.days) : setCstr(s.id, m.to);
      G.estimateLater(fn, (r) => G.tip(head + '<small>' + U.esc(what) + '</small><small>' + G.deltaText(r) + '</small>'));
    },
    end(s) {
      const m = moveInfo(s); if (!m || m.before || m.to === m.from) return;
      const pref = (S.pref('gestures') || {}).sameRow || 'moveConstraint';
      if (s.alt && (S.pref('gestures') || {}).alt === 'alt') { moveDo(s, m, pref === 'moveLag' ? 'cstr' : 'lag'); return; }
      if (pref === 'ask' || s.alt) {
        M.UI.contextMenu(s.ev.clientX, s.ev.clientY, [
          { label: 'Vincolo: ' + M.Lex.low(M.CPM.CSTR.SNET) + ' ' + U.fd(m.to), run: () => moveDo(s, m, 'cstr') },
          { label: M.L('lag') + ' ' + (m.days > 0 ? '+' : '') + m.days + ' g sul legame che la comanda', disabled: !m.drv, reason: 'Nessun legame comanda questa attività', run: () => moveDo(s, m, 'lag') }
        ]);
        return;
      }
      moveDo(s, m, pref === 'moveLag' ? 'lag' : 'cstr');
    },
    cancel() {}
  });

  /* ---------- durata: il bordo destro della barra ---------- */
  function durInfo(s) {
    const p = S.P(); const r = (p.sched && p.sched.acts || {})[s.id]; const a = s.a;
    if (!r || !a) return null;
    const cal = calOf(a);
    const st0 = a.as ? (r.rs !== null && r.rs !== undefined ? r.rs : r.es) : r.es;
    const end = Math.max(M.Cal.add(cal, st0, 1), G.snap(s.day + 1, a, true));
    const n = Math.max(1, M.Cal.between(cal, st0, end));
    const old = a.as ? (a.rd !== undefined ? a.rd : a.od) : a.od;
    return { r, st0, end, n, old: Number(old) || 0, key: a.as ? 'rd' : 'od' };
  }
  G.define('duration', {
    allow(s) {
      const a = s.a;
      if ((S.pref('gestures') || {}).rightEdge === 'off') return 'Il cambio di durata dal bordo è spento in Impostazioni > Gesti.';
      if (!a || M.CPM.isMile(a) || a.type === 'wbs' || a.type === 'loe') return 'Questa attività non ha una durata propria.';
      if (a.af) return 'L\'attività è conclusa.';
      if (!durInfo(s)) return 'Lancia F9 prima di cambiare le durate dal Gantt.';
      return true;
    },
    cap(s) { return s.a && s.a.as && !S.can('schedule') ? 'progress' : 'schedule'; },
    start(s) { s.bar = G.barBox(s.id); const gb = s.svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(s.id) : s.id) + '"]'); s.by = gb ? Number(gb.getAttribute('data-y')) : s.y0; },
    move(s) {
      const m = durInfo(s); if (!m) return;
      const x0 = G.xOf(m.st0), x1 = G.xOf(m.end);
      G.draw('<rect x="' + x0 + '" y="' + (s.by + 6) + '" width="' + Math.max(2, x1 - x0) + '" height="13" rx="1" class="gxs"/>');
      const head = '<b>' + U.esc(m.key === 'rd' ? M.L('rd') : 'Durata') + ' ' + m.old + ' → ' + m.n + ' g, fine ' + U.fd(m.end - 1) + '</b>';
      const id = s.id, n = m.n, key = m.key;
      G.estimateLater((w) => { const a = w.activities.find((x) => x.id === id); if (a) a[key] = n; }, (r) => G.tip(head + '<small>' + G.deltaText(r) + '</small>'));
    },
    end(s) {
      const m = durInfo(s); if (!m || m.n === m.old) return;
      const id = s.id, n = m.n, key = m.key;
      G.commit((w) => { const a = w.activities.find((x) => x.id === id); if (!a) return; a[key] = n; if (key === 'od') M.Views.detail.recalcAssign(a, 'od'); }, (key === 'rd' ? M.L('rd') : 'Durata') + ' ' + s.a.code + ' ' + m.old + ' → ' + n + ' g', { cap: key === 'rd' && !S.can('schedule') ? 'progress' : 'schedule' });
    },
    cancel() {}
  });

  /* ---------- nuova attività: disegno su una riga vuota ---------- */
  function newInfo(s) {
    const g = geom(); const p = S.P();
    let wbsId = null;
    for (let i = s.row0; i >= 0 && !wbsId; i--) wbsId = g.rowWbs ? g.rowWbs[i] : null;
    if (!wbsId) wbsId = ((p.wbs || []).find((w) => !w.parent) || {}).id;
    const cal = S.cal(p.calId) || M.CPM.DEFAULT_CAL;
    const d0 = Math.min(s.day0, s.day), d1 = Math.max(s.day0, s.day);
    const from = M.Cal.nextWork(cal, d0);
    const end = Math.max(M.Cal.add(cal, from, 1), M.Cal.prevWorkEnd(cal, d1 + 1));
    return { wbsId, from, end, n: Math.max(1, M.Cal.between(cal, from, end)) };
  }
  G.define('create', {
    allow(s) { return (S.pref('gestures') || {}).emptyRow === 'off' ? 'La creazione di attività su una riga vuota è spenta in Impostazioni > Gesti.' : s.row0 < 0 ? 'Fuori dalle righe.' : true; },
    start() {},
    move(s) {
      const m = newInfo(s); const y = G.yOf(s.row0);
      G.draw('<rect x="' + G.xOf(m.from) + '" y="' + (y + 6) + '" width="' + Math.max(2, G.xOf(m.end) - G.xOf(m.from)) + '" height="13" rx="1" class="gxs"/>');
      const w = (S.P().wbs || []).find((x) => x.id === m.wbsId);
      G.tip('<b>Nuova attività: ' + m.n + ' g dal ' + U.fd(m.from) + '</b><small>' + U.esc(M.L('wbs')) + ' ' + U.esc(w ? w.code + ' ' + w.name : '') + '</small><small>' + U.esc(M.CPM.CSTR.SNET) + ' ' + U.fd(m.from) + '</small>');
    },
    end(s) {
      const m = newInfo(s); let nid = null;
      const code = M.VH.newActivity(S.P()).code;
      const ok = G.commit((w) => { const a = M.VH.newActivity(w, { wbsId: m.wbsId, od: m.n, cstr: { t: 'SNET', d: U.isoOf(m.from) } }); w.activities.push(a); nid = a.id; }, 'Nuova attività ' + code);
      if (!ok || !nid) return;
      S.ui.sel = nid; S.saveUi();
      S.setPref('panels.detail.tab', 'generale', { render: false });
      M.Panels.open('detail');
      M.App.render(true);
      setTimeout(() => { const f = document.querySelector('[data-pbody="detail"] input[data-k="name"]') || document.querySelector('input[data-c="af"][data-k="name"]'); if (f) { f.focus(); f.select(); } }, 60);
    },
    cancel() {}
  });

  /* ---------- avanzamento: trascinando dentro la barra di un'attività iniziata ---------- */
  function pctInfo(s) {
    const b = s.bar; if (!b || b.x2 <= b.x1) return null;
    return { b, pct: Math.round(U.clamp((s.x - b.x1) / (b.x2 - b.x1) * 100, 0, 100)) };
  }
  G.define('progress', {
    cap() { return S.can('progress') ? 'progress' : 'schedule'; },
    allow(s) {
      const a = s.a;
      if ((S.pref('gestures') || {}).actualPart !== 'pct') return 'L\'impostazione della percentuale dal Gantt è spenta in Impostazioni > Gesti.';
      if (!a || !a.as || a.af) return 'Vale per le attività in corso.';
      if ((a.steps && a.steps.length && a.stepsDrive !== false) || (a.pctType && a.pctType !== 'phys')) return 'La percentuale di questa attività è calcolata: si cambia dal pannello.';
      return true;
    },
    start(s) { s.bar = G.barBox(s.id); const gb = s.svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(s.id) : s.id) + '"]'); s.by = gb ? Number(gb.getAttribute('data-y')) : s.y0; },
    move(s) {
      const m = pctInfo(s); if (!m) return;
      const x = m.b.x1 + (m.b.x2 - m.b.x1) * m.pct / 100;
      G.draw('<path d="M' + x + ' ' + (s.by + 2) + 'V' + (s.by + 24) + '" class="gxa"/>');
      G.tip('<b>' + U.esc(M.L('physPct')) + ' ' + U.pct(Number(s.a.pct) || 0) + ' → ' + U.pct(m.pct) + '</b>');
    },
    end(s) {
      const m = pctInfo(s); if (!m || m.pct === Number(s.a.pct)) return;
      const id = s.id, v = m.pct;
      G.commit((w) => { const a = w.activities.find((x) => x.id === id); if (a) a.pct = v; }, M.L('physPct') + ' ' + s.a.code + ' ' + U.pct(Number(s.a.pct) || 0) + ' → ' + U.pct(v), { cap: S.can('progress') ? 'progress' : 'schedule' });
    },
    cancel() {}
  });

  /* ---------- sospendi e riprendi: la parte rimanente di un'attività iniziata ---------- */
  function resumeInfo(s) {
    const p = S.P(); const r = (p.sched && p.sched.acts || {})[s.id]; if (!r) return null;
    const from = r.rs !== null && r.rs !== undefined ? r.rs : r.es;
    const DD = U.dnOf(p.dataDate);
    const to = G.snap(from + (s.day - s.day0), s.a);
    return { from, to, DD, off: to <= DD + 1 || (to <= from && !s.a.susp) };
  }
  const setSusp = (id, dd, to) => (w) => { const a = w.activities.find((x) => x.id === id); if (!a) return; if (to === null) delete a.susp; else a.susp = { from: U.isoOf(dd), to: U.isoOf(to) }; };
  G.define('resume', {
    cap() { return S.can('schedule') ? 'schedule' : 'progress'; },
    allow(s) {
      if ((S.pref('gestures') || {}).startedRem === 'off') return 'La sospensione dal Gantt è spenta in Impostazioni > Gesti.';
      if (!s.a || s.a.af) return 'L\'attività è conclusa.';
      return resumeInfo(s) ? true : 'Lancia F9 prima di sospendere dal Gantt.';
    },
    start(s) { s.bar = G.barBox(s.id); const gb = s.svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(s.id) : s.id) + '"]'); s.by = gb ? Number(gb.getAttribute('data-y')) : s.y0; const rr = s.svg.querySelector('g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(s.id) : s.id) + '"] [data-part="rem"]'); s.rw = rr ? Number(rr.getAttribute('width')) : 10; },
    move(s) {
      const m = resumeInfo(s); if (!m) return;
      const x = G.xOf(m.to), ax = G.xOf(m.DD + 1);
      let h = '<rect x="' + x + '" y="' + (s.by + 6) + '" width="' + Math.max(2, s.rw) + '" height="13" rx="1" class="gxs"/>';
      if (x > ax) h += '<rect x="' + ax + '" y="' + (s.by + 8) + '" width="' + (x - ax) + '" height="9" class="gsusp"/>';
      G.draw(h);
      if (m.to <= m.DD + 1) { G.tip('<b>' + (s.a.susp ? 'Togli sospensione' : 'Sospendi') + '</b><small>' + (s.a.susp ? 'il rimanente riparte dopo la ' + U.esc(lo('dataDate')) : 'la ripresa deve essere dopo la ' + U.esc(lo('dataDate'))) + '</small>'); return; }
      const head = '<b>Sospendi: riprende il ' + U.fd(m.to) + '</b>';
      G.estimateLater(setSusp(s.id, m.DD, m.to), (r) => G.tip(head + '<small>' + G.deltaText(r) + '</small>'));
    },
    end(s) {
      const m = resumeInfo(s); if (!m || m.to === m.from) return;
      const cap = S.can('schedule') ? 'schedule' : 'progress';
      if (m.to <= m.DD + 1) { if (s.a.susp) G.commit(setSusp(s.id, m.DD, null), 'Togli sospensione ' + s.a.code, { cap }); return; }
      G.commit(setSusp(s.id, m.DD, m.to), 'Sospendi ' + s.a.code + ': riprende il ' + U.fd(m.to), { cap });
    },
    cancel() {}
  });

  M.Gesture = G;
})(window.M = window.M || {});
