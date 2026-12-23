/* meridian - barra di stato: riga fissa in fondo con lo stato della pagina e i calcoli sulle celle selezionate */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store, esc = U.esc;
  const DEF_ITEMS = ['conteggio', 'somma', 'media', 'min', 'max'];
  const EXTRA = [['conteggio', 'Conteggio'], ['somma', 'Somma'], ['media', 'Media'], ['min', 'Min'], ['max', 'Max'], ['mediana', 'Mediana'], ['diff', 'Differenza'], ['prod', 'Prodotto'], ['rapp', 'Rapporto'], ['var', 'Variazione %']];
  let el = null, calcOpen = false, cur = null, items = [], lastExp = null, timer = null, lastRun = 0, hist = -1;

  const items0 = () => S.pref('statusBar.items') || DEF_ITEMS;
  const cal = () => { const p = S.P(); return (p && S.cal(p.calId)) || M.CPM.DEFAULT_CAL; };

  /* valore da mostrare e da copiare */
  function show(x) {
    if (x.v === null || x.v === undefined) return '';
    if (x.t === 'data') return U.fd(x.v);
    if (x.t === 'eur') return U.num(x.v) + ' €';
    if (x.t === 'pct') return U.num(x.v) + '%';
    if (x.t === 'giorni') return U.int(x.v) + ' g';
    if (x.t === 'int') return U.int(x.v);
    return U.num(x.v);
  }
  const copyOf = (x) => M.CellSel.fmtCopy(x);

  /* valori selezionati: intervallo di celle o, con più righe selezionate, la colonna della cella attiva */
  function selection() {
    const g = M.CellSel.get();
    if (g.cells.length > 1) return { n: g.cells.length, vals: M.CellSel.values() };
    const multi = Array.isArray(S.ui.multi) ? S.ui.multi : [];
    const p = M.CellSel.provider('prog');
    if (multi.length > 1 && S.ui.cell && p && p.live()) {
      const vals = multi.map((id) => Object.assign({ id, k: S.ui.cell.col }, p.cell(id, S.ui.cell.col))).filter((c) => c.v !== null && c.v !== undefined && c.v !== '');
      return { n: multi.length, vals };
    }
    return { n: g.cells.length, vals: [] };
  }

  /* voci da mostrare: [{ key, label, t, v }] e nota */
  function compute(sel) {
    const out = []; let note = '';
    const vals = sel.vals.filter((c) => c.t !== 'testo');
    const add = (key, label, t, v) => { if (v !== null && v !== undefined && !(typeof v === 'number' && !Number.isFinite(v))) out.push({ key, label, t, v }); };
    const types = [...new Set(vals.map((c) => c.t))];
    out.push({ key: 'conteggio', label: 'Conteggio', t: 'int', v: sel.vals.length });
    if (!vals.length) return { out, note };
    if (types.length === 1 && M.Calc.isNum(types[0])) {
      const t = types[0]; const nums = vals.map((c) => c.v); const st = M.Calc.stats(nums);
      const avgT = t === 'int' || t === 'giorni' ? 'num' : t;
      if (t !== 'pct') add('somma', 'Somma', t, st.sum);
      add('media', 'Media', avgT, st.mean); add('min', 'Min', t, st.min); add('max', 'Max', t, st.max); add('mediana', 'Mediana', avgT, st.median);
      if (nums.length >= 2) {
        add('diff', 'Differenza', t, nums[0] - nums.slice(1).reduce((a, b) => a + b, 0));
        add('prod', 'Prodotto', 'num', nums.reduce((a, b) => a * b, 1));
        if (nums[1] !== 0) add('rapp', 'Rapporto', 'num', nums[0] / nums[1]);
        if (nums[0] !== 0) add('var', 'Variazione %', 'pct', ((nums[1] - nums[0]) / Math.abs(nums[0])) * 100);
      }
      const on = items0();
      return { out: out.filter((x) => on.includes(x.key)), note };
    }
    if (types.length === 1 && types[0] === 'data') {
      const d = vals.map((c) => c.v); const a = Math.min(...d), b = Math.max(...d);
      add('prima', 'Prima', 'data', a); add('ultima', 'Ultima', 'data', b);
      add('giorniCal', 'Giorni di calendario', 'int', b - a);
      add('giorniLav', 'Giorni lavorativi', 'int', M.Cal.between(cal(), a, b));
      return { out, note };
    }
    if (vals.length === 2 && types.includes('data') && types.some((x) => M.Calc.isNum(x))) {
      const d = vals.find((c) => c.t === 'data').v, n = Math.round(vals.find((c) => c.t !== 'data').v);
      add('dataPiu', 'Data + ' + n + ' g lav.', 'data', M.Cal.add(cal(), d, n));
      add('dataMeno', 'Data - ' + n + ' g lav.', 'data', M.Cal.add(cal(), d, -n));
      return { out, note };
    }
    return { out, note: 'unità diverse' };
  }

  /* parte sinistra: progetto, righe, Focus, ricalcolo */
  function leftHtml() {
    const p = S.P(); if (!p) return '';
    const r = M.App.route(); const bits = ['<b class="mono">' + esc(p.code) + '</b>'];
    if (r.mod === 'programma' && r.sub !== 'schedulazione' && S.ui.view !== 'net' && M.Views.attivita.rows) {
      const n = M.Views.attivita.rows.filter((x) => x.a).length; const tot = p.activities.filter((a) => a.type !== 'wbs').length;
      bits.push(n === tot ? U.cnt(n, 'riga', 'righe') : U.int(n) + ' di ' + U.int(tot) + ' righe');
      bits.push('Focus ' + esc(M.Focus.effective().name));
    } else {
      const tb = document.querySelector('#main table[data-grid], #main table.tb');
      if (tb && tb.tBodies[0]) { const n = [...tb.tBodies[0].rows].filter((x) => !x.querySelector('td.empty')).length; bits.push(U.cnt(n, 'riga', 'righe')); }
    }
    bits.push(S.S().recalcMode === 'preview' ? 'Ricalcolo in anteprima' : 'Ricalcolo manuale');
    return bits.map((b) => '<span>' + b + '</span>').join('');
  }

  /* parte destra: calcoli, oppure il campo di calcolo */
  function rightHtml() {
    const tools = (S.pref('statusBar.calc') !== false ? '<button type="button" class="sbb" data-a="sbCalc" aria-pressed="' + calcOpen + '" title="Campo di calcolo (' + esc(M.Keys.label('calc') || '=') + ')" aria-label="Campo di calcolo">fx</button>' : '') +
      '<button type="button" class="sbb" data-a="sbMenu" aria-haspopup="menu" aria-label="Voci della barra di stato" title="Voci della barra di stato">' + M.UI.ic('more', 14) + '</button>';
    if (calcOpen) {
      const n = M.CellSel.count();
      return '<span class="sbfx"><label for="sbexp">fx</label><input id="sbexp" autocomplete="off" spellcheck="false" placeholder="' + (n ? 'es. A+B, B-A, SOMMA(), GIORNILAV(A;B)' : 'seleziona le celle: diventano A, B, C...') + '" aria-label="Espressione: le celle selezionate sono A, B, C nell\'ordine di selezione"><span class="sbeq">=</span><span id="sbres" class="sbres"></span></span>' + tools;
    }
    const sel = selection();
    if (sel.n < 2) { items = []; return '<span class="sbhint">Seleziona più celle per vedere i calcoli</span>' + tools; }
    const c = compute(sel); items = c.out;
    if (!cur || !items.some((x) => x.key === cur)) cur = (items.find((x) => x.key === 'somma') || items.find((x) => x.key === 'giorniLav') || items.find((x) => x.key === 'media') || items[0] || {}).key || null;
    return '<span class="sbitems">' + items.map((x) => '<button type="button" class="sbi' + (x.key === cur ? ' cur' : '') + '" data-a="sbCopy" data-k="' + x.key + '" aria-label="' + esc(x.label + ' ' + show(x)) + ', premi per copiare" title="Clic per copiare">' + esc(x.label) + ' <b>' + esc(show(x)) + '</b></button>').join('') + (c.note ? '<span class="sbnote">' + esc(c.note) + '</span>' : '') + '</span>' + tools;
  }

  function ensure() {
    if (el) return el;
    el = document.createElement('footer');
    el.className = 'sbar'; el.id = 'sbar';
    el.setAttribute('aria-label', 'Barra di stato');
    el.innerHTML = '<div class="sbl" id="sbl"></div><div class="sbr" id="sbr" role="status" aria-live="polite"></div>';
    el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); menu(el.querySelector('[data-a="sbMenu"]')); });
    return el;
  }
  /* parte destra aggiornata al massimo una volta ogni 300 ms (anche per chi usa un lettore di schermo) */
  function updateRight(now) {
    if (!el || calcOpen) return;
    const run = () => { lastRun = Date.now(); timer = null; const r = el.querySelector('#sbr'); if (r) r.innerHTML = rightHtml(); };
    if (now || Date.now() - lastRun > 300) { clearTimeout(timer); run(); return; }
    if (!timer) timer = setTimeout(run, 300 - (Date.now() - lastRun));
  }

  /* lettere A, B, C sulle celle selezionate mentre il campo di calcolo è aperto */
  function letters() {
    document.querySelectorAll('[data-letter]').forEach((x) => x.removeAttribute('data-letter'));
    if (!calcOpen) return;
    const g = M.CellSel.get(); const order = new Map(g.cells.map((c, i) => [c.id + '\u0001' + c.k, i]));
    M.CellSel.drawn().forEach((x) => { const i = order.get(x.id + '\u0001' + x.k); if (i !== undefined) x.td.setAttribute('data-letter', M.Calc.letter(i)); });
  }
  M.CellSel.onMark(letters);

  function evalNow() {
    const inp = document.getElementById('sbexp'), out = document.getElementById('sbres'); if (!inp || !out) return null;
    const txt = inp.value.trim();
    if (!txt) { out.textContent = ''; out.className = 'sbres'; lastExp = null; return null; }
    const cells = M.CellSel.get().cells.length ? M.CellSel.get().cells.map((c) => Object.assign({}, M.CellSel.provider(M.CellSel.get().grid).cell(c.id, c.k))) : [];
    const r = M.Calc.evaluate(txt, cells, cal());
    if (r.err) { out.textContent = r.err; out.className = 'sbres err'; lastExp = null; return null; }
    const x = { t: r.t === 'data' ? 'data' : 'num', v: r.v };
    out.textContent = show(x); out.className = 'sbres ok';
    lastExp = { key: 'fx', label: txt, t: x.t, v: x.v };
    return lastExp;
  }

  function copyItem(x, label) {
    if (!x) return;
    const txt = copyOf(x); M.CellSel.writeClip(txt);
    M.UI.toast('Copiato ' + (label ? label + ' ' : '') + show(x) + ': si incolla nelle celle o in Excel.', 'info');
  }
  function openCalc() {
    if (S.pref('statusBar.calc') === false) return;
    calcOpen = true; hist = -1;
    const r = el.querySelector('#sbr'); r.innerHTML = rightHtml(); letters();
    const inp = document.getElementById('sbexp'); if (inp) inp.focus();
  }
  function closeCalc() {
    calcOpen = false; lastExp = null; letters(); updateRight(true);
    const td = document.querySelector('#gl td[data-on]'); if (td) td.focus && td.focus();
  }
  function menu(btn) {
    if (!btn) return;
    if (M.UI.popOpenFor(btn)) { M.UI.closePop(); return; }
    const on = items0();
    M.UI.popover(btn, '<b class="pt">Voci della barra di stato</b><p class="small muted">Per i numeri; con le date si vedono prima e ultima data, giorni di calendario e lavorativi.</p>' +
      EXTRA.map(([k, l]) => '<button type="button" class="menuit' + (on.includes(k) ? ' on' : '') + '" role="menuitemcheckbox" aria-checked="' + on.includes(k) + '" data-a="sbItem" data-k="' + k + '">' + esc(l) + (on.includes(k) ? M.UI.ic('check', 15) : '') + '</button>').join('') +
      '<button type="button" class="menuit" data-a="sbCalc">Campo di calcolo <kbd>' + esc(M.Keys.label('calc') || '=') + '</kbd></button>' +
      '<button type="button" class="menuit" data-a="sbCopyCur">Copia il risultato <kbd>' + esc(M.Keys.label('copyResult') || '') + '</kbd></button>');
  }

  const StatusBar = {
    /* chiamata da App.render: la barra resta lo stesso elemento, in fondo a #app */
    attach(root) {
      if (S.phone || !root) return;
      ensure();
      root.appendChild(el);
      document.documentElement.style.setProperty('--sbh', el.offsetHeight + 'px');
      StatusBar.update();
    },
    update() {
      if (!el || !el.isConnected) return;
      const l = el.querySelector('#sbl'); if (l) l.innerHTML = leftHtml();
      if (!calcOpen) updateRight(true); else letters();
    },
    items: () => items.slice(),
    current: () => (calcOpen && lastExp ? lastExp : items.find((x) => x.key === cur) || null),
    compute, selection, show,
    open: openCalc, close: closeCalc, isOpen: () => calcOpen
  };
  M.CellSel.on(() => { if (calcOpen) letters(); else updateRight(); });

  Object.assign(M.A, {
    sbCopy(b) { const k = b.getAttribute('data-k'); const x = items.find((y) => y.key === k); if (!x) return; cur = k; copyItem(x, x.label); updateRight(true); },
    sbCopyCur() { M.UI.closePop(); const x = StatusBar.current(); if (x) copyItem(x, x.key === 'fx' ? '' : x.label); else M.UI.toast('Nessun risultato da copiare: seleziona più celle.', 'info'); },
    sbCalc() { M.UI.closePop(); if (calcOpen) closeCalc(); else openCalc(); },
    sbMenu(b) { menu(b); },
    sbItem(b) { const k = b.getAttribute('data-k'); const on = items0().slice(); const i = on.indexOf(k); if (i >= 0) on.splice(i, 1); else on.push(k); S.setPref('statusBar.items', on, { render: false }); menu(document.querySelector('[data-a="sbMenu"]')); menu(document.querySelector('[data-a="sbMenu"]')); updateRight(true); }
  });

  /* calcolo mentre si scrive */
  document.addEventListener('input', (ev) => { if (ev.target && ev.target.id === 'sbexp') evalNow(); });
  /* con il campo aperto, un clic su una cella la aggiunge con la lettera successiva */
  document.addEventListener('pointerdown', (ev) => {
    if (!calcOpen || ev.button !== 0) return;
    const td = ev.target.closest && (ev.target.closest('#gl tr.ar td[data-col]') || ev.target.closest('table.tb td'));
    if (!td || ev.target.closest('button, input, select, a')) return;
    let grid, c;
    if (td.closest('#gl')) { grid = 'prog'; c = { id: td.parentNode.getAttribute('data-id'), k: td.getAttribute('data-col') }; }
    else { const tb = td.closest('table'); if (!tb.getAttribute('data-grid')) document.querySelectorAll('table.tb').forEach((t, i) => { if (!t.hasAttribute('data-grid')) t.setAttribute('data-grid', 'tb:' + i); }); grid = tb.getAttribute('data-grid'); c = { id: String([...td.parentNode.parentNode.rows].filter((x) => !x.querySelector('td.empty')).indexOf(td.parentNode)), k: String(td.cellIndex) }; }
    const g = M.CellSel.get();
    if (g.grid === grid && g.cells.some((x) => x.id === c.id && x.k === c.k)) { ev.preventDefault(); ev.stopPropagation(); return; }
    const list = g.grid === grid ? g.cells.slice() : [];
    list.push(c);
    M.CellSel.list(grid, list, list[0]);
    ev.preventDefault(); ev.stopPropagation();
    setTimeout(() => { const inp = document.getElementById('sbexp'); if (inp) { inp.focus(); evalNow(); } }, 0);
  }, true);

  const inExp = () => !!document.activeElement && document.activeElement.id === 'sbexp';
  const where = () => { const r = M.App && M.App.route(); return !!r && !S.phone && !!el && el.isConnected; };
  M.Keys.register({ id: 'calc', group: 'Tabella', label: 'Campo di calcolo nella barra di stato', keys: ['='], when: () => where() && S.pref('statusBar.calc') !== false && !calcOpen, run: openCalc });
  M.Keys.register({ id: 'copyResult', group: 'Tabella', label: 'Copia il risultato della barra di stato', keys: ['Ctrl+Maiusc+c'], when: () => where() && !!StatusBar.current(), run: () => M.A.sbCopyCur() });
  M.Keys.register({ id: 'calcOk', group: 'Tabella', label: 'Copia il risultato del calcolo', keys: ['Enter'], first: true, inField: true, hidden: true, when: inExp, run: () => { const x = evalNow(); if (!x) return; copyItem(x, ''); const h = [x.label].concat((S.pref('statusBar.recent') || []).filter((t) => t !== x.label)).slice(0, 5); S.setPref('statusBar.recent', h, { render: false }); hist = -1; } });
  M.Keys.register({ id: 'calcEsc', group: 'Tabella', label: 'Chiudi il campo di calcolo', keys: ['Escape'], first: true, inField: true, hidden: true, when: inExp, run: closeCalc });
  M.Keys.register({ id: 'calcPrev', group: 'Tabella', label: 'Espressione precedente', keys: ['ArrowUp'], first: true, inField: true, hidden: true, when: inExp, run: () => { const h = S.pref('statusBar.recent') || []; if (!h.length) return; hist = Math.min(h.length - 1, hist + 1); const i = document.getElementById('sbexp'); i.value = h[hist]; evalNow(); } });
  M.Keys.register({ id: 'calcNext', group: 'Tabella', label: 'Espressione successiva', keys: ['ArrowDown'], first: true, inField: true, hidden: true, when: inExp, run: () => { const h = S.pref('statusBar.recent') || []; hist = Math.max(-1, hist - 1); const i = document.getElementById('sbexp'); i.value = hist < 0 ? '' : h[hist]; evalNow(); } });

  M.StatusBar = StatusBar;
})(window.M = window.M || {});
