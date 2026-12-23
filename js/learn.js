/* meridian - motore dei percorsi guidati: evidenzia un elemento dell'interfaccia vera, spiega il concetto, dice cosa fare e prosegue quando è fatto */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store, esc = U.esc;

  /* percorsi definiti: { id, title, begin, end, steps: [{ id, title, concept, route, target, action, check, hint, term, guide }] }
     begin: chiamata all'avvio dal primo passo; end: chiamata alla fine del percorso (riepilogo) */
  const paths = {};
  /* stato del passo mostrato: elementi del velo, attesa della route, "Fatto" in corso */
  let st = null, raf = 0;

  const WAIT = 2000, DONE_DELAY = 1000, PAD = 6, GAP = 14;

  /* testo con i segnaposto del lessico ({spi}, {~dataDate}, {ev|esteso}); può essere anche una funzione */
  const txt = (v) => { if (typeof v === 'function') { try { v = v(); } catch (e) { v = ''; } } return v ? M.Lex.fill(String(v)) : ''; };
  const cur = () => S.db ? S.pref('learn.current') : null;

  function active() {
    const c = cur();
    const p = c && paths[c.path];
    if (!p) return null;
    const index = Math.max(0, Math.min(p.steps.length - 1, Number(c.step) || 0));
    return { path: p, index, step: p.steps[index] };
  }

  function define(def) {
    if (!def || !def.id || !Array.isArray(def.steps) || !def.steps.length) throw new Error('Percorso non valido: servono id e almeno un passo');
    paths[def.id] = { id: def.id, title: def.title || def.id, desc: def.desc || '', begin: def.begin, end: def.end, steps: def.steps.map((s, i) => Object.assign({ id: 'p' + (i + 1) }, s)) };
    /* un percorso interrotto da un riavvio riprende appena il suo passo è di nuovo definito */
    const c = cur();
    if (c && c.path === def.id && S.db && !st) show();
    return paths[def.id];
  }

  /* percorsi lasciati a metà con Esci (o con l'avvio di un altro percorso): learn.paused { id: passo } */
  function pause(id, step) {
    const m = Object.assign({}, S.pref('learn.paused') || {});
    if (step === null) delete m[id]; else m[id] = step;
    S.setPref('learn.paused', m, { render: false });
  }
  /* stato di un percorso per l'elenco in Impostazioni › Guida: { state: 'fare' | 'corso' | 'finito', step } */
  function state(id) {
    const c = cur();
    if (c && c.path === id) return { state: 'corso', step: Number(c.step) || 0 };
    const m = S.db ? S.pref('learn.paused') || {} : {};
    if (m[id] !== undefined) return { state: 'corso', step: Number(m[id]) || 0 };
    return { state: S.db && (S.pref('learn.done') || []).includes(id) ? 'finito' : 'fare', step: 0 };
  }

  /* avvia un percorso dal primo passo, oppure lo riprende dal passo indicato (senza begin); l'interfaccia passa in modalità Base */
  function start(id, step) {
    const p = paths[id];
    if (!p) { if (M.UI) M.UI.toast('Percorso guidato non disponibile.', 'warn'); return false; }
    const c = cur();
    const expert = c && c.expert !== undefined ? c.expert : !!S.pref('expert');
    if (c && c.path !== id && paths[c.path]) pause(c.path, Number(c.step) || 0);
    pause(id, null);
    if ((step === undefined || step === null) && typeof p.begin === 'function') { try { p.begin(); } catch (e) { console.error(e); } }
    S.setPref('learn.current', { path: id, step: Math.max(0, Math.min(p.steps.length - 1, step || 0)), expert }, { render: false });
    if (S.pref('expert')) S.setPref('expert', false, { render: false });
    if (M.App) M.App.render(true);
    show();
    return true;
  }

  function go(i) {
    const a = active();
    if (!a) return;
    if (i >= a.path.steps.length) { finish(a.path); return; }
    const c = cur();
    S.setPref('learn.current', Object.assign({}, c, { step: Math.max(0, i) }), { render: false });
    show();
  }
  function next() { const a = active(); if (a) go(a.index + 1); }
  function back() { const a = active(); if (a && a.index > 0) go(a.index - 1); }
  function skip() { next(); }

  /* fine del percorso: segnato in learn.done, interfaccia rimessa come prima */
  function finish(p) {
    const done = (S.pref('learn.done') || []).slice();
    if (!done.includes(p.id)) done.push(p.id);
    S.setPref('learn.done', done, { render: false });
    pause(p.id, null);
    close();
    if (M.UI) M.UI.toast('Percorso "' + p.title + '" completato.', 'ok');
    if (typeof p.end === 'function') { try { p.end(); } catch (e) { console.error(e); } }
  }
  /* esce senza segnare il percorso come fatto: resta "in corso" e si riprende da Impostazioni › Guida */
  function exit() { const c = cur(); if (!c) return; if (paths[c.path]) pause(c.path, Number(c.step) || 0); close(); }
  function close() {
    const c = cur() || {};
    S.setPref('learn.current', null, { render: false });
    if (c.expert !== undefined && !!S.pref('expert') !== !!c.expert) S.setPref('expert', !!c.expert, { render: false });
    hide();
    if (M.App) M.App.render(true);
  }

  /* ---------- velo, foro e scheda ---------- */
  function build() {
    if (st && st.root) return st.root;
    const root = document.createElement('div');
    root.className = 'learn';
    root.innerHTML = '<svg class="lveil" aria-hidden="true"><path fill-rule="evenodd"></path></svg><div class="lring" aria-hidden="true"></div><div class="lcard" role="dialog" aria-live="polite" aria-label="Percorso guidato"></div>';
    document.body.appendChild(root);
    return root;
  }

  /* cambia a ogni modifica o calcolo del progetto aperto, non con le preferenze o le pagine */
  function segno() {
    const p = S.P() || {}, lg = p.log || [];
    let i = lg.length - 1;
    /* le viste (Focus) convertite o salvate non sono lavoro sul piano */
    while (i >= 0 && (lg[i].changes || []).length && lg[i].changes.every((c) => c.field === 'focus')) i--;
    return [p.id, (lg[i] || {}).id, (p.versions || []).length].join('|');
  }

  function show() {
    const a = active();
    if (!a || !document.body) return;
    if (M.App && M.App.isSolo && M.App.isSolo()) return;
    const root = (st && st.root) || build();
    if (st && st.timer) clearTimeout(st.timer);
    const el = target(a.step);
    st = { root, key: a.path.id + '/' + a.index, wait: 0, done: false, timer: 0, found: el, rect: '', mode: '', prima: false };
    /* passo già fatto quando si apre: si legge e si va avanti con il pulsante, oppure continuando a lavorare sul piano */
    st.segno = segno();
    if (typeof a.step.check === 'function') { try { st.prima = !!a.step.check(); } catch (e) { st.prima = false; } }
    if (!el) {
      /* elemento assente: prima la route, poi fino a 2 secondi di attesa, poi il suggerimento al centro */
      route(a.step);
      st.wait = Date.now() + WAIT;
    }
    card();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function hide() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (st) { clearTimeout(st.timer); if (st.root) st.root.remove(); }
    st = null;
  }

  function route(step) {
    const r = step.route;
    if (!r) return;
    if (typeof r === 'function') { try { r(); } catch (e) { console.error(e); } return; }
    const h = '#/' + String(r).replace(/^#?\/?/, '');
    if (location.hash !== h) location.hash = h;
  }

  function target(step) {
    let el = null;
    try { el = typeof step.target === 'function' ? step.target() : (step.target ? document.querySelector(step.target) : null); } catch (e) { el = null; }
    if (!el || !el.getBoundingClientRect) return null;
    const r = el.getBoundingClientRect();
    return r.width || r.height ? el : null;
  }

  function anchor(step) { return step.guide || (step.term ? 'g-gl-' + step.term : ''); }

  /* contenuto della scheda: si ridisegna solo quando cambia lo stato (passo, Fatto, suggerimento) */
  function card() {
    const a = active();
    if (!a || !st) return;
    const s = a.step, n = a.path.steps.length;
    const hint = !st.found && st.wait <= Date.now() && txt(s.hint);
    const mode = (st.done ? 'd' : '') + (hint ? 'h' : '');
    st.mode = mode;
    const ank = anchor(s);
    const el = st.root.querySelector('.lcard');
    el.innerHTML = '<p class="ey">Passo ' + (a.index + 1) + ' di ' + n + ' - ' + esc(a.path.title) + '</p>' +
      '<h3 class="h3">' + esc(txt(s.title)) + '</h3>' +
      (s.concept ? '<p class="lcon">' + esc(txt(s.concept)) + '</p>' : '') +
      (s.action ? '<p class="lact"><b>Cosa fare</b> ' + esc(txt(s.action)) + '</p>' : '') +
      (hint ? '<p class="lhint">' + esc(hint) + '</p>' : '') +
      (st.done ? '<p class="ldone" role="status">Fatto</p>' : st.prima ? '<p class="ldone" role="status">Già fatto: premi Avanti.</p>' : '') +
      '<div class="lft">' + (ank ? '<button type="button" class="lnk" data-a="learnDeepen" data-g="' + esc(ank) + '">Approfondisci</button>' : '') + '<span class="sp"></span>' +
      '<button type="button" class="btn sm" data-a="learnBack"' + (a.index ? '' : ' disabled') + '>Indietro</button>' +
      '<button type="button" class="' + (st.prima ? 'btn-p' : 'btn') + ' sm" data-a="learnSkip">' + (s.check && !st.prima ? 'Salta' : 'Avanti') + '</button>' +
      '<button type="button" class="btn sm" data-a="learnExit">Esci</button></div>';
    st.root.classList.toggle('done', st.done);
  }

  /* posizione del foro e della scheda, seguita a ogni fotogramma (la pagina si ridisegna sotto il velo) */
  function loop() {
    raf = 0;
    const a = active();
    if (!a || !st) { hide(); return; }
    if (st.key !== a.path.id + '/' + a.index) { show(); return; }
    const el = target(a.step);
    const vw = window.innerWidth, vh = window.innerHeight;
    const r = el ? el.getBoundingClientRect() : null;
    const gp = document.querySelector('.pnl[data-panel="guide"]');
    const g = gp ? gp.getBoundingClientRect() : null;
    const box = (b) => (b ? [b.left, b.top, b.width, b.height].map(Math.round).join(',') : '-');
    const key = box(r) + '|' + box(g) + '|' + vw + 'x' + vh;
    const was = !!st.found;
    st.found = el;
    const hint = !el && st.wait <= Date.now() && !!txt(a.step.hint);
    const mode = (st.done ? 'd' : '') + (hint ? 'h' : '');
    let moved = false;
    if (!!el !== was || mode !== st.mode) { card(); moved = true; }
    if (moved || key !== st.rect) place(el, r, g, vw, vh);
    st.rect = key;
    raf = requestAnimationFrame(loop);
  }

  function place(el, r, g, vw, vh) {
    const root = st.root;
    const veil = root.querySelector('.lveil'), ring = root.querySelector('.lring'), cd = root.querySelector('.lcard');
    veil.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    veil.setAttribute('width', vw); veil.setAttribute('height', vh);
    let d = 'M0 0H' + vw + 'V' + vh + 'H0Z';
    const holes = [];
    if (r) holes.push({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 });
    /* il pannello Guida aperto da Approfondisci resta leggibile */
    if (g && g.width) holes.push({ x: g.left, y: g.top, w: g.width, h: g.height });
    holes.forEach((h) => { d += 'M' + Math.round(h.x) + ' ' + Math.round(h.y) + 'h' + Math.round(h.w) + 'v' + Math.round(h.h) + 'h' + (-Math.round(h.w)) + 'Z'; });
    veil.querySelector('path').setAttribute('d', d);
    /* dentro una finestra il foro e l'anello salgono sopra il suo fondo */
    root.classList.toggle('inmodal', !!(el && el.closest('.modal-bg')));
    if (r) {
      ring.style.display = 'block';
      ring.style.left = (r.left - PAD) + 'px'; ring.style.top = (r.top - PAD) + 'px';
      ring.style.width = (r.width + PAD * 2) + 'px'; ring.style.height = (r.height + PAD * 2) + 'px';
    } else ring.style.display = 'none';
    /* scheda: a destra dell'elemento (senza coprire il pannello Guida), altrimenti a sinistra, sotto o sopra; senza elemento al centro */
    const cw = cd.offsetWidth, ch = cd.offsetHeight, m = 12;
    const rw = g && g.width && r && g.left > r.right ? g.left : vw;
    let x, y;
    if (!r) { x = (vw - cw) / 2; y = (vh - ch) / 2; }
    else if (r.right + PAD + GAP + cw <= rw - m) { x = r.right + PAD + GAP; y = r.top; }
    else if (r.left - PAD - GAP - cw >= m) { x = r.left - PAD - GAP - cw; y = r.top; }
    else if (r.bottom + PAD + GAP + ch <= vh - m) { x = r.left; y = r.bottom + PAD + GAP; }
    else if (r.top - PAD - GAP - ch >= m) { x = r.left; y = r.top - PAD - GAP - ch; }
    else { x = vw - cw - m; y = vh - ch - m; }
    x = Math.max(m, Math.min(vw - cw - m, x)); y = Math.max(m, Math.min(vh - ch - m, y));
    cd.style.left = Math.round(x) + 'px'; cd.style.top = Math.round(y) + 'px';
    root.classList.toggle('nohole', !r);
  }

  /* dopo ogni modifica, preferenza o cambio di pagina: se il passo è fatto, "Fatto" e dopo un secondo il passo successivo */
  function check() {
    const a = active();
    if (!a) return false;
    if (!st) { show(); return false; }
    if (st.done || (st.prima && st.segno === segno()) || typeof a.step.check !== 'function') return false;
    let ok = false;
    try { ok = !!a.step.check(); } catch (e) { ok = false; }
    if (!ok) return false;
    st.done = true;
    card();
    const k = st.key;
    st.timer = setTimeout(() => { if (st && st.key === k) next(); }, DONE_DELAY);
    return true;
  }

  /* all'avvio dell'app: riprende il percorso salvato, se il suo passo è definito */
  function resume() { if (active() && !st) show(); }

  Object.assign(M.A = M.A || {}, {
    learnBack() { back(); },
    learnSkip() { skip(); },
    learnExit() { exit(); },
    learnDeepen(el) { M.Guide.open(el.getAttribute('data-g')); }
  });

  M.Learn = { define, start, next, back, skip, exit, active, check, resume, state, paths };
})(window.M = window.M || {});
