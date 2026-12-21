/* meridian - intervalli di celle nelle tabelle: selezione, copia verso Excel, incolla sulle celle modificabili */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store;
  const SEP = '\u0001';
  const key = (id, k) => id + SEP + k;

  /* tabelle con un fornitore di dati (il Programma) e tabelle qualsiasi con data-grid (letta dal DOM) */
  const grids = {};
  const listeners = [];
  let cache = null; /* { sig, cells, set } */

  /* formato dei valori copiati, uguale in tutta l'app: virgola e due decimali senza migliaia, interi per giorni e conteggi, date gg/mm/aaaa */
  function fmtCopy(c) {
    if (!c || c.v === null || c.v === undefined || c.v === '') return '';
    const t = c.t || 'testo';
    if (t === 'num' || t === 'eur' || t === 'pct') return typeof c.v === 'number' && Number.isFinite(c.v) ? c.v.toFixed(2).replace('.', ',') : '';
    if (t === 'int' || t === 'giorni') return typeof c.v === 'number' && Number.isFinite(c.v) ? String(Math.round(c.v)) : '';
    if (t === 'data') return U.fdl(c.v);
    return String(c.v).replace(/[\t\r\n]+/g, ' ').trim();
  }
  /* valore non formattato per data-v: numero con il punto, data ISO, testo */
  function rawOf(c) {
    if (!c || c.v === null || c.v === undefined || c.v === '') return '';
    if (c.t === 'data') return U.isoOf(c.v);
    return String(c.v);
  }

  /* ---------- tabelle lette dal DOM (UI.table) ---------- */
  function domGrid(name) {
    const tb = document.querySelector('table[data-grid="' + (window.CSS && CSS.escape ? CSS.escape(name) : name) + '"]');
    if (!tb) return null;
    const trs = [...tb.tBodies[0] ? tb.tBodies[0].rows : []].filter((tr) => !tr.querySelector('td.empty'));
    const ths = [...(tb.tHead ? tb.tHead.rows[0].cells : [])];
    const td = (id, k) => { const tr = trs[Number(id)]; return tr ? tr.cells[Number(k)] : null; };
    return {
      dom: true,
      rows: () => trs.map((x, i) => String(i)),
      cols: () => ths.map((x, i) => String(i)),
      head: (k) => (ths[Number(k)] ? ths[Number(k)].textContent.trim() : ''),
      td,
      cell(id, k) {
        const c = td(id, k); if (!c) return { t: 'testo', v: '' };
        if (c.hasAttribute('data-v')) { const t = c.getAttribute('data-t') || 'testo'; const v = c.getAttribute('data-v'); return { t, v: t === 'data' ? U.dnOf(v) : t === 'testo' ? v : (v === '' ? null : Number(v)) }; }
        const inp = c.querySelector('input:not([type="checkbox"]):not([type="radio"]), select');
        const txt = (inp ? (inp.tagName === 'SELECT' ? (inp.selectedOptions[0] || {}).textContent || '' : inp.value) : c.textContent).replace(/\s+/g, ' ').trim();
        const th = ths[Number(k)]; const tt = th && th.getAttribute('data-t');
        if (tt === 'data' || (!tt && /^\d{1,2}\/\d{1,2}\/\d{2,4}( A)?$/.test(txt))) { const d = U.parseDate(txt); if (d !== null) return { t: 'data', v: d }; }
        if (tt && tt !== 'testo') { const n = U.parseNum(txt.replace(/[^\d,.\-]/g, '')); return { t: tt, v: Number.isNaN(n) ? null : n }; }
        return { t: 'testo', v: txt };
      }
    };
  }
  function prov(name) { return grids[name] || (name && name.indexOf('tb:') === 0 ? domGrid(name) : null); }

  /* ---------- stato: S.ui.range = { grid, anchor, focus, mode: 'rect' | 'list', list } ---------- */
  function sig(r) { return r ? JSON.stringify([r.grid, r.anchor, r.focus, r.mode, (r.list || []).length, r.v || 0]) : ''; }
  function compute() {
    const r = S.ui.range;
    if (!r || !r.grid) return { cells: [], set: new Set() };
    const s = sig(r) + '|' + (grids[r.grid] && grids[r.grid].version ? grids[r.grid].version() : '');
    if (cache && cache.sig === s) return cache;
    const p = prov(r.grid);
    let cells = [];
    if (p && r.mode === 'list') cells = (r.list || []).slice();
    else if (p && r.anchor) {
      const rows = p.rows(), cols = p.cols();
      const f = r.focus || r.anchor;
      const i0 = rows.indexOf(r.anchor.id), i1 = rows.indexOf(f.id), j0 = cols.indexOf(r.anchor.k), j1 = cols.indexOf(f.k);
      if (i0 >= 0 && i1 >= 0 && j0 >= 0 && j1 >= 0) {
        const ri = [Math.min(i0, i1), Math.max(i0, i1)], ci = [Math.min(j0, j1), Math.max(j0, j1)];
        for (let i = ri[0]; i <= ri[1]; i++) for (let j = ci[0]; j <= ci[1]; j++) cells.push({ id: rows[i], k: cols[j] });
      }
    }
    cache = { sig: s, cells, set: new Set(cells.map((c) => key(c.id, c.k))) };
    return cache;
  }
  function emit() { cache = null; mark(); listeners.forEach((f) => { try { f(CellSel.get()); } catch (e) { console.error(e); } }); const g = grids[(S.ui.range || {}).grid]; if (g && g.onRange) g.onRange(CellSel.get()); }
  function set(r) { S.ui.range = r; emit(); }

  /* classe selc sulle celle disegnate dell'intervallo (le righe non disegnate la ricevono quando entrano in vista) */
  let mark = function () {
    document.querySelectorAll('.selc').forEach((x) => x.classList.remove('selc'));
    const r = S.ui.range; if (!r) return;
    const { set: st, cells } = compute(); if (cells.length < 2) return;
    const p = prov(r.grid); if (!p) return;
    if (p.dom) { cells.forEach((c) => { const td = p.td(c.id, c.k); if (td) td.classList.add('selc'); }); return; }
    if (p.each) p.each((td, id, k) => { if (st.has(key(id, k))) td.classList.add('selc'); });
  };
  const markHooks = [];
  const mark0 = mark;
  mark = function () { mark0(); markHooks.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); };

  /* testo per gli appunti: rettangolo pieno con tabulazioni e a capo, celle sparse un valore per riga */
  function copyText(o) {
    o = o || {};
    const r = S.ui.range; const p = r && prov(r.grid); if (!p) return '';
    const { cells } = compute(); if (!cells.length) return '';
    const rows = p.rows(), cols = p.cols();
    const ri = [...new Set(cells.map((c) => rows.indexOf(c.id)))].sort((a, b) => a - b);
    const ci = [...new Set(cells.map((c) => cols.indexOf(c.k)))].sort((a, b) => a - b);
    const full = ri.length * ci.length === cells.length && ri[ri.length - 1] - ri[0] + 1 === ri.length && ci[ci.length - 1] - ci[0] + 1 === ci.length;
    if (full) {
      const lines = ri.map((i) => ci.map((j) => fmtCopy(p.cell(rows[i], cols[j]))).join('\t'));
      if (o.heads) lines.unshift(ci.map((j) => String(p.head(cols[j]) || '').replace(/[\t\r\n]+/g, ' ')).join('\t'));
      return lines.join('\n');
    }
    const lines = cells.map((c) => fmtCopy(p.cell(c.id, c.k)));
    if (o.heads) return cells.map((c, n) => p.head(c.k) + '\t' + lines[n]).join('\n');
    return lines.join('\n');
  }
  /* scrive negli appunti fuori dall'evento copy (menu contestuale, barra di stato) */
  function writeClip(txt) {
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).catch(() => { /* senza permesso resta la copia interna */ }); ok = true; } } catch (e) { /* */ }
    CellSel.lastCopy = txt;
    return ok;
  }

  const CellSel = {
    /* registra una tabella con fornitore: { rows(), cols(), cell(id, k) → { t, v }, head(k), each(fn), paste(celle), clear(celle), onRange } */
    define(name, p) { grids[name] = p; },
    fmtCopy, rawOf, writeClip, lastCopy: '',
    on(fn) { listeners.push(fn); },
    /* intervallo corrente: { grid, anchor, cells } */
    get() { const r = S.ui.range; if (!r || !prov(r.grid)) return { grid: null, anchor: null, cells: [] }; return { grid: r.grid, anchor: r.anchor, focus: r.focus || r.anchor, cells: compute().cells }; },
    /* valori delle celle con un dato, nell'ordine di selezione: [{ id, k, t, v }] */
    values() { const r = S.ui.range; const p = r && prov(r.grid); if (!p) return []; return compute().cells.map((c) => Object.assign({ id: c.id, k: c.k }, p.cell(c.id, c.k))).filter((c) => c.v !== null && c.v !== undefined && c.v !== '' && !(typeof c.v === 'number' && !Number.isFinite(c.v))); },
    has(id, k) { return compute().set.has(key(id, k)); },
    count() { return compute().cells.length; },
    clear() { if (S.ui.range) set(null); },
    /* una sola cella (clic), rettangolo da anchor a focus, elenco esplicito */
    one(grid, c) { set({ grid, anchor: c, focus: c, mode: 'rect' }); },
    rect(grid, a, f) { set({ grid, anchor: a, focus: f, mode: 'rect' }); },
    list(grid, list, anchor) { set({ grid, anchor: anchor || list[list.length - 1], focus: anchor || list[list.length - 1], mode: 'list', list }); },
    /* Ctrl+clic: aggiunge o toglie una cella */
    toggle(grid, c) {
      const r = S.ui.range;
      let list = r && r.grid === grid ? compute().cells.slice() : [];
      const i = list.findIndex((x) => x.id === c.id && x.k === c.k);
      if (i >= 0) list.splice(i, 1); else list.push(c);
      if (!list.length) { set(null); return; }
      CellSel.list(grid, list, c);
    },
    /* Maiusc+frecce: sposta l'estremo mobile */
    extend(dr, dc) {
      const r = S.ui.range; const p = r && prov(r.grid); if (!p || !r.anchor) return false;
      const rows = p.rows(), cols = p.cols(); const f = r.mode === 'list' ? r.anchor : (r.focus || r.anchor);
      const i = Math.max(0, rows.indexOf(f.id)), j = Math.max(0, cols.indexOf(f.k));
      const nf = { id: rows[U.clamp(i + dr, 0, rows.length - 1)], k: cols[U.clamp(j + dc, 0, cols.length - 1)] };
      set({ grid: r.grid, anchor: r.anchor, focus: nf, mode: 'rect' });
      if (p.reveal) p.reveal(nf.id, nf.k);
      return true;
    },
    /* tutta la colonna o tutta la riga della cella attiva */
    column() { const r = S.ui.range; const p = r && prov(r.grid); if (!p || !r.anchor) return false; const rows = p.rows(); set({ grid: r.grid, anchor: { id: rows[0], k: r.anchor.k }, focus: { id: rows[rows.length - 1], k: r.anchor.k }, mode: 'rect', home: r.anchor }); return true; },
    row() { const r = S.ui.range; const p = r && prov(r.grid); if (!p || !r.anchor) return false; const cols = p.cols(); set({ grid: r.grid, anchor: { id: r.anchor.id, k: cols[0] }, focus: { id: r.anchor.id, k: cols[cols.length - 1] }, mode: 'rect', home: r.anchor }); return true; },
    /* Esc: torna alla sola cella attiva */
    collapse() { const r = S.ui.range; if (!r) return false; const c = r.home || r.anchor; CellSel.one(r.grid, c); return true; },
    copyText,
    /* incolla: un valore su tutte le celle selezionate, altrimenti righe e colonne dalla cella in alto a sinistra */
    paste(text) {
      const r = S.ui.range; const p = r && prov(r.grid); if (!p || !p.paste) return null;
      const lines = String(text || '').replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map((l) => l.split('\t'));
      if (!lines.length) return null;
      const { cells } = compute();
      const rows = p.rows(), cols = p.cols();
      let targets = [];
      if (lines.length === 1 && lines[0].length === 1 && cells.length > 1) targets = cells.map((c) => ({ id: c.id, k: c.k, v: lines[0][0].trim() }));
      else {
        const base = cells.length ? cells.reduce((m, c) => { const i = rows.indexOf(c.id), j = cols.indexOf(c.k); return !m || i < m.i || (i === m.i && j < m.j) ? { i, j } : m; }, null) : null;
        if (!base || base.i < 0 || base.j < 0) return null;
        lines.forEach((ln, di) => ln.forEach((v, dj) => { const id = rows[base.i + di], k = cols[base.j + dj]; if (id !== undefined && k !== undefined) targets.push({ id, k, v: v.trim() }); }));
      }
      return p.paste(targets);
    },
    /* Canc: svuota le celle modificabili che possono restare vuote */
    clearCells() { const r = S.ui.range; const p = r && prov(r.grid); if (!p || !p.clear) return null; return p.clear(compute().cells); },
    mark: () => mark(),
    /* dopo ogni disegno della selezione (lettere della barra di stato) */
    onMark(fn) { markHooks.push(fn); },
    provider: (name) => prov(name),
    /* celle dell'intervallo già disegnate, nell'ordine di selezione: [{ id, k, td }] */
    drawn() {
      const r = S.ui.range; const p = r && prov(r.grid); if (!p) return [];
      const cells = compute().cells;
      if (p.dom) return cells.map((c) => ({ id: c.id, k: c.k, td: p.td(c.id, c.k) })).filter((x) => x.td);
      const m = new Map(); if (p.each) p.each((td, id, k) => m.set(key(id, k), td));
      return cells.map((c) => ({ id: c.id, k: c.k, td: m.get(key(c.id, c.k)) })).filter((x) => x.td);
    },
    /* tabelle di UI.table: il nome della tabella dal suo posto nella pagina */
    gridOf(el) { const tb = el && el.closest && el.closest('table[data-grid]'); return tb ? tb.getAttribute('data-grid') : null; }
  };

  /* ---------- tabelle qualsiasi (UI.table): nomi tb:n, clic, trascinamento, Maiusc e Ctrl ---------- */
  function nameTables() { document.querySelectorAll('table.tb').forEach((t, i) => { if (!t.hasAttribute('data-grid') || /^tb:/.test(t.getAttribute('data-grid'))) t.setAttribute('data-grid', 'tb:' + i); }); }
  const interactive = (t) => !!(t.closest && t.closest('input, select, textarea, button, a, label, [contenteditable]'));
  let drag = null;
  /* intervalli di celle solo da 700 px in su (fuori dal telefono) */
  const phone = () => !!(M.App && M.App.isPhone());
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || phone()) return;
    const td = ev.target.closest && ev.target.closest('table.tb td');
    if (!td || interactive(ev.target) || td.classList.contains('empty')) return;
    nameTables();
    const name = CellSel.gridOf(td); const p = prov(name); if (!p) return;
    const tr = td.parentNode; const id = String([...tr.parentNode.rows].filter((x) => !x.querySelector('td.empty')).indexOf(tr)); const k = String(td.cellIndex);
    const c = { id, k };
    const r = S.ui.range;
    if ((ev.ctrlKey || ev.metaKey)) { CellSel.toggle(name, c); return; }
    if (ev.shiftKey && r && r.grid === name && r.anchor) { CellSel.rect(name, r.anchor, c); return; }
    CellSel.one(name, c);
    /* al dito il trascinamento scorre la pagina */
    if (ev.pointerType === 'touch') return;
    drag = { name, c, x: ev.clientX, y: ev.clientY, on: false };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (!drag.on && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 4) return;
    drag.on = true;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const td = el && el.closest && el.closest('table.tb td');
    if (!td || CellSel.gridOf(td) !== drag.name) return;
    const tr = td.parentNode; const id = String([...tr.parentNode.rows].filter((x) => !x.querySelector('td.empty')).indexOf(tr));
    const f = { id, k: String(td.cellIndex) };
    const r = S.ui.range; if (r && r.focus && r.focus.id === f.id && r.focus.k === f.k) return;
    CellSel.rect(drag.name, drag.c, f);
  });
  document.addEventListener('pointerup', () => { drag = null; });
  /* cambio di pagina: l'intervallo delle tabelle qualsiasi non vale più */
  window.addEventListener('hashchange', () => { const r = S.ui.range; if (r && /^tb:/.test(r.grid || '')) CellSel.clear(); });

  /* copia: evento copy del browser (funziona anche dalla versione portable) */
  document.addEventListener('copy', (ev) => {
    const t = ev.target || {};
    if (/INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || t.isContentEditable || phone()) return;
    if (String(window.getSelection ? window.getSelection() : '')) return;
    let txt = '';
    const r = S.ui.range; const p = r && prov(r.grid);
    const live = p && (p.dom ? !!document.querySelector('table[data-grid="' + r.grid + '"]') : (!p.live || p.live()));
    if (live && compute().cells.length && !(p.preferFallback && p.preferFallback())) txt = copyText();
    else if (CellSel.fallback) txt = CellSel.fallback() || '';
    if (!txt) return;
    ev.clipboardData.setData('text/plain', txt);
    ev.preventDefault();
    CellSel.lastCopy = txt;
    const n = txt.split('\n').length;
    if (M.UI) M.UI.toast('Copiat' + (n === 1 && !txt.includes('\t') ? 'a 1 cella' : 'e ' + n + (n === 1 ? ' riga' : ' righe')) + ': si incolla in Excel o nelle celle.', 'info');
  });

  M.CellSel = CellSel;
})(window.M = window.M || {});
