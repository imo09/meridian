/* meridian - gestore unico dei pannelli: aggancio a destra, in basso o in finestra nella pagina, puntina, tendina, dimensioni ricordate */
(function (M) {
  'use strict';
  const S = M.Store, U = M.U, esc = U.esc;
  const UI = () => M.UI;
  const reg = {};
  const order = [];
  /* pannello di ogni zona in primo piano e pannello non fissato aperto sopra il contenuto (non si salvano) */
  const active = { right: null, bottom: null };
  let over = null;
  /* contenuto mostrato da ogni pannello all'ultimo disegno: serve a capire se tenere il punto di scorrimento */
  const drawn = {};
  /* foglio dei dettagli (comandi al tocco): si apre solo a richiesta e si chiude al cambio di pagina (non si salva) */
  let sheetOpen = false, sheetAt = null;
  const DEF = { dock: 'right', pinned: true, size: 320, collapsed: false, open: false, pos: null };
  const DOCKS = [['right', 'dockR', 'Aggancia a destra'], ['bottom', 'dockB', 'Aggancia in basso'], ['float', 'float', 'Finestra nella pagina']];

  const Panels = {
    /* p: { id, title, icon, render(), after(), when(route), canClose, def } */
    register(p) {
      const o = Object.assign({ icon: 'layers', canClose: true, when: () => true, render: () => '', def: {} }, p);
      if (!reg[o.id]) order.push(o.id);
      reg[o.id] = o;
      return o;
    },
    get(id) { return reg[id] || null; },
    list() { return order.map((id) => reg[id]); },
    /* stato salvato nelle preferenze, completato con i predefiniti del pannello */
    state(id) {
      const p = reg[id] || {};
      return Object.assign({}, DEF, p.def || {}, S.pref('panels.' + id) || {});
    },
    /* cambia lo stato; o.render false: solo salvataggio */
    set(id, patch, o) {
      const st = Object.assign({}, S.pref('panels.' + id) || {}, patch);
      S.setPref('panels.' + id, st, { render: false });
      if (!o || o.render !== false) Panels.refresh();
      return st;
    },
    open(id, o) {
      if (Panels.inSheet(id)) { sheetOpen = true; sheetAt = null; if (!o || o.render !== false) Panels.refresh(); return; }
      const st = Panels.state(id);
      const z = st.dock === 'bottom' ? 'bottom' : 'right';
      if (st.pinned) active[z] = id;
      Panels.set(id, { open: true, collapsed: false }, { render: false });
      if (!st.pinned && st.dock !== 'float' && st.dock !== 'window') over = id;
      if (!o || o.render !== false) Panels.refresh();
    },
    close(id) { if (Panels.inSheet(id)) { sheetOpen = false; Panels.refresh(); return; } if (over === id) over = null; Panels.set(id, { open: false }); },
    toggle(id) { if (Panels.inSheet(id)) { if (sheetOpen) Panels.close(id); else Panels.open(id); return; } const st = Panels.state(id); if (st.open && !st.collapsed && (st.pinned || over === id || st.dock === 'float')) Panels.close(id); else Panels.open(id); },
    isOpen(id) { return Panels.inSheet(id) ? sheetOpen : !!Panels.state(id).open; },
    /* riaggancia nella finestra principale un pannello che era in una finestra separata */
    back(id, closeWin) {
      const st = Panels.state(id);
      if (st.dock !== 'window') return;
      if (closeWin && M.Storage && M.Storage.channel) { try { M.Storage.channel.postMessage({ type: 'panel-back', id }); } catch (e) { /* */ } }
      Panels.set(id, { dock: st.prev && st.prev !== 'window' ? st.prev : 'right' });
    },

    /* pannelli aperti e disponibili nella pagina, per zona */
    visible(route) {
      route = route || (M.App ? M.App.route() : {});
      const z = { right: [], bottom: [], float: [], window: [] };
      order.forEach((id) => {
        const p = reg[id], st = Panels.state(id);
        if (!st.open) return;
        let ok = true; try { ok = p.when(route); } catch (e) { ok = false; }
        if (ok) (z[st.dock] || z.right).push(id);
      });
      return z;
    },

    /* comandi al tocco: il pannello Dettagli è un foglio che sale dal basso, qualunque sia l'aggancio scelto (la preferenza non cambia) */
    sheet() { return !!(M.App && M.App.isTablet && M.App.isTablet()); },
    closeBtn(id) { return reg[id] && reg[id].canClose ? btn('panelClose', 'x', 'Chiudi' + kb(id), ' data-id="' + id + '"') : ''; },
    inSheet(id) { return id === 'detail' && Panels.sheet() && Panels.state(id).dock !== 'window'; },
    /* HTML delle zone di aggancio: { right, bottom, float } */
    render(route) {
      const z = Panels.visible(route);
      let sh = '';
      if (Panels.sheet()) {
        ['right', 'bottom', 'float'].forEach((k) => { z[k] = z[k].filter((x) => x !== 'detail'); });
        const r = route || (M.App ? M.App.route() : {}), at = r.mod + '/' + (r.sub || '');
        if (sheetAt && sheetAt !== at) sheetOpen = false;
        sheetAt = at;
        let ok = false; try { ok = Panels.inSheet('detail') && sheetOpen && reg.detail.when(r); } catch (e) { /* */ }
        if (ok) sh = sheetHtml('detail');
      }
      if (over && !z.right.concat(z.bottom).includes(over)) over = null;
      const away = z.window.map((id) => '<div class="pwinph" data-panel="' + id + '"><span>' + UI().ic(reg[id].icon, 15) + '<b>' + esc(reg[id].title) + '</b></span><small>In una finestra separata</small><button type="button" class="btn sm" data-a="panelBack" data-id="' + id + '">Riporta qui</button></div>').join('');
      return { right: zone('right', z.right) + away, bottom: zone('bottom', z.bottom), float: z.float.map(floatWin).join('') + sh };
    },
    /* eventi dopo il disegno: after() di ogni pannello mostrato */
    after() {
      document.querySelectorAll('[data-pbody]').forEach((el) => { const id = el.getAttribute('data-pbody'); drawn[id] = Panels.contentKey(id); });
      document.querySelectorAll('[data-pbody]').forEach((el) => { const p = reg[el.getAttribute('data-pbody')]; if (p && p.after) { try { p.after(el); } catch (e) { console.error(e); } } });
    },
    /* ridisegna solo le zone dei pannelli; con un id solo il contenuto di quel pannello */
    refresh(id) { const k = Panels.saveScroll(); const r = M.Fields ? M.Fields.keep(() => Panels.redraw(id)) : Panels.redraw(id); Panels.restoreScroll(k); return r; },
    /* punto di scorrimento di ogni pannello: resta dopo una modifica, riparte dall'alto se cambia il contenuto mostrato (attività o scheda) */
    saveScroll() {
      const o = {};
      document.querySelectorAll('[data-pbody]').forEach((el) => { const id = el.getAttribute('data-pbody'); o[id] = { key: drawn[id], at: [el].concat([...el.querySelectorAll('.pane')]).map((x) => [x.scrollLeft, x.scrollTop]) }; });
      return o;
    },
    restoreScroll(o) {
      document.querySelectorAll('[data-pbody]').forEach((el) => {
        const id = el.getAttribute('data-pbody'), v = o && o[id];
        if (!v) return;
        if (v.key !== Panels.contentKey(id)) { el.scrollTop = 0; return; }
        [el].concat([...el.querySelectorAll('.pane')]).forEach((x, i) => { if (v.at[i]) { x.scrollLeft = v.at[i][0]; x.scrollTop = v.at[i][1]; } });
      });
    },
    contentKey(id) { return id === 'detail' ? [S.db && S.db.activeProject, S.ui.sel, S.pref('panels.detail.tab')].join('|') : id; },
    redraw(id) {
      if (id) {
        const el = document.querySelector('[data-pbody="' + id + '"]');
        if (!el) return;
        const p = reg[id];
        el.innerHTML = p.render();
        drawn[id] = Panels.contentKey(id);
        if (p.after) { try { p.after(el); } catch (e) { console.error(e); } }
        if (M.Storage) M.Storage.fillImages(el);
        return;
      }
      const w = document.querySelector('.work');
      if (!w || !M.App) return;
      const h = Panels.render(M.App.route());
      const put = (sel, html) => { const el = w.querySelector(':scope > ' + sel); if (el) el.innerHTML = html; };
      put('.dock-r', h.right); put('.dock-b', h.bottom); put('.floats', h.float);
      w.classList.toggle('has-r', !!h.right); w.classList.toggle('has-b', !!h.bottom);
      Panels.after();
      if (M.Storage) M.Storage.fillImages(w);
    }
  };

  /* ---------- disegno ---------- */
  function btn(a, ic, title, extra, on) {
    return '<button type="button" class="pbtn' + (on ? ' on' : '') + '" data-a="' + a + '"' + (extra || '') + ' title="' + esc(title) + '" aria-label="' + esc(title) + '"' + (on !== undefined ? ' aria-pressed="' + !!on + '"' : '') + '>' + UI().ic(ic, 14) + '</button>';
  }
  /* pannelli che si aprono e chiudono con una scorciatoia: la combinazione compare nei suggerimenti */
  const KEY = { detail: 'toggleDetail', history: 'history' };
  const kb = (id) => { const k = KEY[id] && M.Keys ? M.Keys.label(KEY[id]) : ''; return k ? ' (' + k + ')' : ''; };
  function head(id, st) {
    const p = reg[id];
    const d = ' data-id="' + id + '"';
    return '<header class="pnlh"' + (st.dock === 'float' ? ' data-pmove="' + id + '"' : '') + '><span class="pnlt">' + UI().ic(p.icon, 15) + '<b>' + esc(p.title) + '</b></span><span class="dockb">' +
      btn('panelPin', 'pin', st.pinned ? 'Sblocca: si apre sopra il contenuto' : 'Fissa: occupa spazio', d, st.pinned) +
      DOCKS.map(([k, ic, t]) => btn('panelDock', ic, t, d + ' data-dock="' + k + '"', st.dock === k)).join('') +
      btn('panelWin', 'win', 'Apri in una finestra separata', d) +
      (st.dock === 'float' ? '' : btn('panelCollapse', 'collapse', 'Chiudi a tendina', d)) +
      (p.canClose ? btn('panelClose', 'x', 'Chiudi' + kb(id), d) : '') + '</span></header>';
  }
  function body(id) {
    const p = reg[id];
    let h = '';
    try { h = p.render(); } catch (e) { console.error(e); h = '<p class="bad">Errore nel pannello: ' + esc(e.message) + '</p>'; }
    return '<div class="pnlb" data-pbody="' + id + '">' + h + '</div>';
  }
  /* linguetta verticale (barra chiusa a tendina o pannello non fissato) */
  function tab(id, z) {
    const p = reg[id];
    return '<button type="button" class="ptab' + (over === id ? ' on' : '') + '" data-a="panelTab" data-id="' + id + '" data-zone="' + z + '" title="' + esc(p.title + kb(id)) + '">' + UI().ic(p.icon, 15) + '<span>' + esc(p.title) + '</span></button>';
  }
  function zone(z, ids) {
    if (!ids.length) return '';
    /* i pannelli fissati e aperti occupano spazio (uno visibile, gli altri come linguette in alto); gli altri restano linguette sul bordo */
    const pinned = ids.filter((id) => { const st = Panels.state(id); return st.pinned && !st.collapsed; });
    const rest = ids.filter((id) => !pinned.includes(id));
    let html = '';
    if (pinned.length) {
      const cur = active[z] && pinned.includes(active[z]) ? active[z] : pinned[0];
      active[z] = cur;
      const st = Panels.state(cur);
      const grip = '<div class="pgrip" data-pgrip="' + z + '" title="Trascina per ridimensionare, doppio clic per chiudere a tendina"><i></i></div>';
      const tabs = pinned.length > 1 ? '<div class="ptabs" role="tablist">' + pinned.map((id) => '<button type="button" class="ptabh' + (id === cur ? ' on' : '') + '" role="tab" aria-selected="' + (id === cur) + '" data-a="panelTab" data-id="' + id + '" data-zone="' + z + '">' + UI().ic(reg[id].icon, 13) + esc(reg[id].title) + '</button>').join('') + '</div>' : '';
      html += '<div class="pzone open" data-zone="' + z + '" style="--psize:' + clampSize(z, st.size) + 'px">' + grip + tabs + '<section class="pnl" data-panel="' + cur + '" data-dock="' + z + '">' + head(cur, st) + body(cur) + '</section></div>';
    }
    if (rest.length) {
      let ov = '';
      if (over && rest.includes(over)) {
        const so = Panels.state(over);
        ov = '<section class="pnl pover" data-panel="' + over + '" data-dock="' + z + '" style="--psize:' + clampSize(z, so.size) + 'px">' + head(over, so) + body(over) + '</section>';
      }
      html += '<div class="pzone tabs" data-zone="' + z + '">' + rest.map((id) => tab(id, z)).join('') + ov + '</div>';
    }
    return html;
  }
  function floatWin(id) {
    const st = Panels.state(id);
    const w = document.querySelector('.work');
    const W = w ? w.clientWidth : 1000, H = window.innerHeight;
    const ps = st.pos || { x: Math.max(0, W - 420), y: 24, w: 380, h: Math.min(460, H - 140) };
    return '<section class="pnl pfloat' + (st.collapsed ? ' min' : '') + '" data-panel="' + id + '" data-dock="float" style="left:' + ps.x + 'px;top:' + ps.y + 'px;width:' + ps.w + 'px;' + (st.collapsed ? '' : 'height:' + ps.h + 'px') + '">' + head(id, st) + body(id) + '<div class="pcorner" data-pcorner="' + id + '" title="Trascina per ridimensionare"></div></section>';
  }
  /* foglio del tablet: maniglia in cima (trascina giù per chiudere), titolo e Chiudi; 46% dell'altezza. Un pannello con sheetHead disegna da sé la riga del titolo (closeBtn è il pulsante Chiudi) */
  function sheetHtml(id) {
    const p = reg[id];
    const close = Panels.closeBtn(id);
    return '<section class="pnl psheet" data-panel="' + id + '" data-dock="sheet" role="dialog" aria-label="' + esc(p.title) + '"><div class="pshg" data-psheet="' + id + '" title="Trascina giù per chiudere"><i></i></div>' +
      (p.sheetHead ? '' : '<header class="pnlh"><span class="pnlt">' + UI().ic(p.icon, 15) + '<b>' + esc(p.title) + '</b></span><span class="dockb">' + close + '</span></header>') + body(id) + '</section>';
  }
  function clampSize(z, v) {
    const max = Math.round((z === 'bottom' ? window.innerHeight : window.innerWidth) / 2);
    return Math.max(240, Math.min(max, Number(v) || 320));
  }

  /* la chiusura della finestra separata non sempre arriva come messaggio: si controlla anche da qui */
  function watchWin(id, w) { const t = setInterval(() => { if (!w.closed) return; clearInterval(t); Panels.back(id); }, 700); }

  /* ---------- azioni ---------- */
  M.A = M.A || {};
  Object.assign(M.A, {
    panelPin(el) { const id = el.getAttribute('data-id'); const st = Panels.state(id); if (st.pinned) { if (over === id) over = null; } else { over = null; const z = st.dock === 'bottom' ? 'bottom' : 'right'; active[z] = id; } Panels.set(id, { pinned: !st.pinned, collapsed: false }); },
    panelDock(el) {
      const id = el.getAttribute('data-id'), dock = el.getAttribute('data-dock');
      if (over === id) over = null;
      if (dock === 'right' || dock === 'bottom') active[dock] = id;
      const st = Panels.state(id);
      Panels.set(id, { dock, collapsed: false, pinned: dock === 'float' ? st.pinned : true });
    },
    panelCollapse(el) { const id = el.getAttribute('data-id'); if (over === id) { over = null; Panels.refresh(); return; } Panels.set(id, { collapsed: true }); },
    panelClose(el) { Panels.close(el.getAttribute('data-id')); },
    /* finestra separata del browser (secondo monitor): una sola per pannello, ritrovata per nome */
    panelWin(el) {
      const id = el.getAttribute('data-id'), st = Panels.state(id);
      if (over === id) over = null;
      const w = window.open(location.pathname + '#/finestra/' + id, 'meridian-' + id, 'popup=yes,width=460,height=860');
      if (!w) { UI().toast('Il browser ha bloccato la finestra: consenti le finestre a comparsa per questo sito.', 'warn'); return; }
      Panels.set(id, { dock: 'window', prev: st.dock === 'window' ? (st.prev || 'right') : st.dock, open: true });
      watchWin(id, w);
    },
    panelBack(el) { Panels.back(el.getAttribute('data-id'), true); },
    panelTab(el) {
      const id = el.getAttribute('data-id'), z = el.getAttribute('data-zone');
      const st = Panels.state(id);
      if (st.pinned) { active[z] = id; over = null; Panels.set(id, { collapsed: false }); return; }
      over = over === id ? null : id;
      Panels.refresh();
    }
  });

  /* il pannello non fissato si richiude al primo pointerdown fuori da lui e dalla sua linguetta */
  document.addEventListener('pointerdown', (ev) => {
    if (!over) return;
    const t = ev.target;
    if (!t.closest) return;
    if (t.closest('.pover') || t.closest('.ptab[data-id="' + over + '"]') || t.closest('.pop') || t.closest('.modal')) return;
    over = null;
    const el = document.querySelector('.pover'); if (el) el.remove();
    const tb = document.querySelector('.ptab.on'); if (tb) tb.classList.remove('on');
  });

  /* foglio del tablet: si chiude trascinando giù la maniglia (oltre 80 px) o con Esc */
  let sg = null;
  document.addEventListener('pointerdown', (ev) => {
    const h = ev.target.closest && ev.target.closest('[data-psheet]'); if (!h) return;
    const el = h.closest('.psheet');
    sg = { id: h.getAttribute('data-psheet'), el, y: ev.clientY, dy: 0 };
    el.classList.add('drag');
    ev.preventDefault();
  });
  document.addEventListener('pointermove', (ev) => { if (!sg) return; sg.dy = Math.max(0, ev.clientY - sg.y); sg.el.style.transform = 'translateY(' + sg.dy + 'px)'; });
  const sgEnd = () => {
    if (!sg) return;
    const d = sg; sg = null;
    d.el.classList.remove('drag');
    if (d.dy > 80) Panels.close(d.id); else d.el.style.transform = '';
  };
  document.addEventListener('pointerup', sgEnd);
  document.addEventListener('pointercancel', sgEnd);
  if (M.Keys) M.Keys.register({ id: 'sheetClose', hidden: true, group: 'Navigazione', label: 'Chiudi il foglio dei dettagli', keys: ['Escape'], inField: false, when: () => !!document.querySelector('.psheet') && !(M.UI && M.UI.modalOpen && M.UI.modalOpen()), run: () => { const el = document.querySelector('.psheet'); if (el) Panels.close(el.getAttribute('data-panel')); } });

  /* ---------- gesti: dimensione delle zone, spostamento e dimensione delle finestre nella pagina ---------- */
  let g = null;
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || !ev.target.closest) return;
    const grip = ev.target.closest('[data-pgrip]');
    const mv = !ev.target.closest('button') && ev.target.closest('[data-pmove]');
    const cor = ev.target.closest('[data-pcorner]');
    if (!grip && !mv && !cor) return;
    if (grip) {
      const z = grip.getAttribute('data-pgrip'), el = grip.closest('.pzone');
      g = { kind: 'size', z, el, id: active[z], x: ev.clientX, y: ev.clientY, s0: el.getBoundingClientRect()[z === 'bottom' ? 'height' : 'width'] };
    } else {
      const el = (mv || cor).closest('.pfloat'), work = document.querySelector('.work');
      const r = el.getBoundingClientRect(), wr = work.getBoundingClientRect();
      g = { kind: mv ? 'move' : 'corner', el, id: el.getAttribute('data-panel'), x: ev.clientX, y: ev.clientY, r: { x: r.left - wr.left, y: r.top - wr.top, w: r.width, h: r.height }, W: work.clientWidth, H: work.clientHeight };
    }
    document.body.classList.add(g.kind === 'size' ? (g.z === 'bottom' ? 'presize-b' : 'presize-r') : 'pmoving');
    ev.preventDefault();
  });
  document.addEventListener('pointermove', (ev) => {
    if (!g) return;
    const dx = ev.clientX - g.x, dy = ev.clientY - g.y;
    if (g.kind === 'size') {
      g.v = clampSize(g.z, g.z === 'bottom' ? g.s0 - dy : g.s0 - dx);
      g.el.style.setProperty('--psize', g.v + 'px');
    } else if (g.kind === 'move') {
      const x = Math.max(0, Math.min(g.W - g.r.w, g.r.x + dx)), y = Math.max(0, Math.min(Math.max(0, g.H - 40), g.r.y + dy));
      g.v = { x: Math.round(x), y: Math.round(y), w: Math.round(g.r.w), h: Math.round(g.r.h) };
      g.el.style.left = g.v.x + 'px'; g.el.style.top = g.v.y + 'px';
    } else {
      const w = Math.max(240, Math.min(g.W - g.r.x, g.r.w + dx)), h = Math.max(160, g.r.h + dy);
      g.v = { x: Math.round(g.r.x), y: Math.round(g.r.y), w: Math.round(w), h: Math.round(h) };
      g.el.style.width = g.v.w + 'px'; g.el.style.height = g.v.h + 'px';
    }
  });
  const gEnd = () => {
    if (!g) return;
    const d = g; g = null;
    document.body.classList.remove('presize-b', 'presize-r', 'pmoving');
    if (d.v === undefined) return;
    if (d.kind === 'size') { if (d.id) Panels.set(d.id, { size: d.v }, { render: false }); }
    else Panels.set(d.id, { pos: d.v }, { render: false });
  };
  document.addEventListener('pointerup', gEnd);
  document.addEventListener('pointercancel', gEnd);
  document.addEventListener('dblclick', (ev) => {
    const grip = ev.target.closest && ev.target.closest('[data-pgrip]');
    if (!grip) return;
    const id = active[grip.getAttribute('data-pgrip')];
    if (id) Panels.set(id, { collapsed: true });
  });

  M.Panels = Panels;
})(window.M = window.M || {});
