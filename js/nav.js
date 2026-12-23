/* meridian - barra laterale: riquadri, ordine delle voci, Preferiti e trascinamento */
(function (M) {
  'use strict';
  const S = M.Store;

  /* riquadri della barra laterale: id, titolo e voci (modulo, icona); etichette da M.Router */
  const BOXES = [
    { id: 'lavori', title: 'Lavori', items: [['portafoglio', 'grid']] },
    { id: 'progetto', get title() { return M.L ? M.L('projOpen') : 'Progetto aperto'; }, items: [['programma', 'bars'], ['avanzamento', 'refresh'], ['controllo', 'gauge'], ['costi', 'euro'], ['risorse', 'users'], ['stampe', 'print']] },
    { id: 'config', title: 'Configurazione', items: [['struttura', 'tree'], ['scambio', 'exchange'], ['amministrazione', 'cog']] }
  ];

  const iconOf = (mod) => { for (const b of BOXES) { const it = b.items.find(([m]) => m === mod); if (it) return it[1]; } return 'grid'; };

  /* voci pronte di un riquadro nell'ordine scelto dall'utente: { mod, icon, label }; le voci nuove vanno in fondo */
  function items(box) {
    const order = ((S.pref('sidebar.order') || {})[box.id]) || [];
    const list = box.items.filter(([mod]) => M.Router.ready(mod)).map(([mod, icon]) => ({ mod, icon, label: M.Router.label(mod) }));
    const pos = (m) => { const i = order.indexOf(m); return i < 0 ? 1000 + box.items.findIndex(([x]) => x === m) : i; };
    return list.sort((a, b) => pos(a.mod) - pos(b.mod));
  }

  /* Preferiti: indirizzi 'mod' o 'mod/sub' ancora pronti */
  function favorites() {
    return (S.pref('sidebar.favorites') || []).filter((f) => { const [m, s] = f.split('/'); return M.Router.ready(m, s); });
  }
  function isFav(path) { return (S.pref('sidebar.favorites') || []).includes(path); }
  function toggleFav(path) {
    const list = (S.pref('sidebar.favorites') || []).slice();
    const i = list.indexOf(path);
    if (i >= 0) list.splice(i, 1); else list.push(path);
    S.setPref('sidebar.favorites', list, { render: false });
    return i < 0;
  }
  function addFav(path) { if (!isFav(path)) toggleFav(path); }

  /* sposta una voce dentro il suo riquadro: a una posizione (to) o di un passo (delta) */
  function move(boxId, key, to, delta) {
    if (boxId === 'preferiti') {
      const list = favorites();
      const i = list.indexOf(key); if (i < 0) return false;
      list.splice(i, 1);
      const j = delta !== undefined ? Math.max(0, Math.min(list.length, i + delta)) : Math.max(0, Math.min(list.length, to));
      list.splice(j, 0, key);
      S.setPref('sidebar.favorites', list, { render: false });
      return i !== j;
    }
    const box = BOXES.find((b) => b.id === boxId); if (!box) return false;
    const list = items(box).map((x) => x.mod);
    const i = list.indexOf(key); if (i < 0) return false;
    list.splice(i, 1);
    const j = delta !== undefined ? Math.max(0, Math.min(list.length, i + delta)) : Math.max(0, Math.min(list.length, to));
    list.splice(j, 0, key);
    const order = Object.assign({}, S.pref('sidebar.order') || {});
    order[boxId] = list;
    S.setPref('sidebar.order', order, { render: false });
    return i !== j;
  }

  const redraw = (focusKey) => {
    if (M.App) M.App.renderRegion('rail');
    if (focusKey) { const el = document.querySelector('.rail .nitem[data-key="' + focusKey + '"] .nv'); if (el) el.focus(); }
  };

  /* ---------- trascinamento con la presa (pointer events, soglia 4 px) ---------- */
  let drag = null;
  document.addEventListener('pointerdown', (ev) => {
    const g = ev.target.closest && ev.target.closest('.rail .ngrip');
    if (!g || ev.button !== 0) return;
    const it = g.closest('.nitem');
    drag = { it, box: it.getAttribute('data-box'), key: it.getAttribute('data-key'), x: ev.clientX, y: ev.clientY, on: false, target: null };
    ev.preventDefault();
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (!drag.on) {
      if (Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) < 4) return;
      drag.on = true;
      drag.it.classList.add('drag');
      document.body.classList.add('ndragging');
      const nav = document.querySelector('.rail .nav');
      if (nav && !nav.querySelector('.nbox[data-box="preferiti"]') && drag.box !== 'preferiti') nav.insertAdjacentHTML('afterbegin', '<div class="nbox nfavdrop" data-box="preferiti">' + M.UI.ic('star', 14) + ' Rilascia qui per i Preferiti</div>');
      drag.line = document.createElement('div'); drag.line.className = 'ndropl';
    }
    drag.it.style.transform = 'translate(4px,' + (ev.clientY - drag.y) + 'px)';
    const over = document.elementFromPoint(ev.clientX, ev.clientY);
    const fav = over && over.closest('.nbox[data-box="preferiti"]');
    document.querySelectorAll('.rail .nbox.over').forEach((x) => x.classList.remove('over'));
    if (fav && drag.box !== 'preferiti') { fav.classList.add('over'); drag.target = { fav: true }; if (drag.line.parentNode) drag.line.remove(); return; }
    const box = drag.it.closest('.nbox');
    const sibs = [...box.querySelectorAll(':scope > .nboxb > .nitem')];
    let idx = sibs.length;
    for (let i = 0; i < sibs.length; i++) { const r = sibs[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { idx = i; break; } }
    const cur = sibs.indexOf(drag.it);
    drag.target = { to: idx > cur ? idx - 1 : idx };
    const ref = sibs[idx];
    const body = box.querySelector(':scope > .nboxb');
    if (ref) body.insertBefore(drag.line, ref); else body.appendChild(drag.line);
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null;
    document.body.classList.remove('ndragging');
    if (!d.on) return;
    if (d.target && d.target.fav) addFav(d.key);
    else if (d.target) move(d.box, d.key, d.target.to);
    redraw();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  /* tastiera: Alt+Maiusc+↑ e ↓ con il focus su una voce della barra laterale */
  const focusedItem = () => { const a = document.activeElement; return a && a.closest && a.closest('.rail .nitem'); };
  function keyMove(delta) {
    const it = focusedItem(); if (!it) return;
    const key = it.getAttribute('data-key');
    if (move(it.getAttribute('data-box'), key, null, delta)) redraw(key);
  }
  if (M.Keys) {
    M.Keys.register({ id: 'moveUp', group: 'Programma', label: 'Sposta voce o nodo su', keys: ['Alt+Maiusc+ArrowUp'], when: () => !!focusedItem(), run: () => keyMove(-1) });
    M.Keys.register({ id: 'moveDown', group: 'Programma', label: 'Sposta voce o nodo giù', keys: ['Alt+Maiusc+ArrowDown'], when: () => !!focusedItem(), run: () => keyMove(1) });
  }

  /* menu contestuale delle voci: Preferiti, Sposta su e giù, Apri nella finestra separata */
  if (M.Ctx) M.Ctx.register('nav', (el) => {
    const path = el.getAttribute('data-path'); if (!path) return [];
    const [mod, sub] = path.split('/');
    let box = el.getAttribute('data-box'); const key = el.getAttribute('data-key') || path;
    if (!box && !sub) { const b = BOXES.find((x) => x.items.some(([m]) => m === mod)); box = b ? b.id : ''; }
    const list = box === 'preferiti' ? favorites() : box ? items(BOXES.find((b) => b.id === box)).map((x) => x.mod) : [];
    const i = list.indexOf(key), movable = !!box && i >= 0;
    const fav = isFav(path);
    return [
      { label: fav ? 'Togli dai Preferiti' : 'Aggiungi ai Preferiti', icon: 'star', run: () => { const added = toggleFav(path); redraw(); M.UI.toast(added ? 'Aggiunta ai Preferiti.' : 'Tolta dai Preferiti.', 'info'); } },
      { label: 'Sposta su', action: 'moveUp', disabled: !movable || i === 0, reason: movable ? 'È già la prima' : 'Le sottopagine seguono il loro modulo', run: () => { if (move(box, key, null, -1)) redraw(); } },
      { label: 'Sposta giù', action: 'moveDown', disabled: !movable || i === list.length - 1, reason: movable ? 'È già l\'ultima' : 'Le sottopagine seguono il loro modulo', run: () => { if (move(box, key, null, 1)) redraw(); } },
      { sep: true },
      { label: 'Apri nella finestra separata', icon: 'win', run: () => { const w = window.open(location.pathname + '#/' + path, 'meridian-2'); if (!w) M.UI.toast('Il browser ha bloccato la finestra: consenti le finestre a comparsa per questo sito.', 'warn'); } }
    ];
  });

  M.Nav = { BOXES, items, iconOf, favorites, isFav, toggleFav, addFav, move };
})(window.M = window.M || {});
