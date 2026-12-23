/* meridian - 03 Attività: tabella, Gantt, reticolo, Traccia, pannello dettagli */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, CPM = M.CPM, esc = U.esc;
  /* altezza delle righe: 28 px, 24 px con la densità Compatta */
  let ROWH = 28;
  const ZOOM = { day: { px: 32, label: 'Giorni' }, week: { px: 16, label: 'Settimane' }, month: { px: 3.4, label: 'Mesi' }, quarter: { px: 1.3, label: 'Trimestri' }, year: { px: 0.55, label: 'Anni' } };
  const FILTERS = [['all', 'Tutte le attività'], ['crit', 'Critiche'], ['critsub', 'Critiche e sub-critiche'], ['active', 'In corso'], ['next60', 'Prossimi 60 giorni'], ['todo', 'Non iniziate'], ['done', 'Completate'], ['drawchg', 'Con tavole revisionate dopo l\'ultimo F9']];

  /* vista corrente: il Focus attivo con le modifiche non salvate (per chi legge ancora nome, colonne e gruppo) */
  function layout() { const f = M.Focus.effective(); return { id: f.id, name: f.name, cols: f.cols, group: f.group }; }
  /* colonne nascoste in Base */
  const ADV_COLS = ['driverType', 'drivenCount'];
  function cols() { const c = M.Focus.effective().cols || M.Focus.COLS; const f = VH.fieldsAll(); const xp = !!S.pref('expert'); const out = c.filter((k) => f[k] && (xp || !ADV_COLS.includes(k))); if (S.ui.trace.on && !out.includes('level')) out.unshift('level'); return out; }

  /* traccia corrente */
  function traceInfo(ctx) {
    const t = S.ui.trace;
    if (!t.on || !S.ui.sel || !ctx.byId.has(S.ui.sel) || !ctx.s.rels) return null;
    const r = CPM.trace(ctx.p, ctx.s, S.ui.sel, { depth: Number(t.depth) || 6, near: Number(t.near) || 0, toward: t.toward || null });
    return r;
  }

  /* righe visibili: filtro, ricerca, raggruppamento, ordinamento */
  function buildRows(ctx, tr) {
    const p = ctx.p, fc = M.Focus.effective(), q = '';
    let acts = p.activities.filter((a) => {
      if (q && !(a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))) return false;
      if (tr && S.ui.trace.hide && !tr.levels.has(a.id)) return false;
      return M.Focus.match(fc, ctx, a);
    });
    const fields = VH.fieldsAll();
    const sc = (fc.sort || {}).col, sd = (fc.sort || {}).dir || 1;
    const sorter = (a, b) => {
      if (tr && S.ui.trace.sortLevel) { const la = tr.levels.has(a.id) ? tr.levels.get(a.id) : 99, lb = tr.levels.has(b.id) ? tr.levels.get(b.id) : 99; if (la !== lb) return la - lb; }
      if (sc && fields[sc]) { const va = fields[sc].get(ctx, a), vb = fields[sc].get(ctx, b); if (va !== vb) { if (va === null || va === undefined || va === '') return 1; if (vb === null || vb === undefined || vb === '') return -1; return (va < vb ? -1 : 1) * sd; } }
      const ra = ctx.s.acts[a.id] || {}, rb = ctx.s.acts[b.id] || {};
      const sa = a.as ? U.dnOf(a.as) : ra.es, sb = b.as ? U.dnOf(b.as) : rb.es;
      /* attività nuove, ancora senza date: in fondo, nell'ordine in cui sono state scritte */
      const na = sa === undefined || sa === null, nb = sb === undefined || sb === null;
      if (na || nb) return na && nb ? p.activities.indexOf(a) - p.activities.indexOf(b) : na ? 1 : -1;
      if (sa !== sb) return sa - sb;
      return a.code < b.code ? -1 : 1;
    };
    const g = (tr && S.ui.trace.sortLevel) ? 'none' : (fc.group || 'wbs');
    const rows = [];
    if (g === 'wbs') {
      const kids = new Map(); (p.wbs || []).forEach((w) => { const k = w.parent || '__'; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(w); });
      const byW = U.groupBy(acts, (a) => a.wbsId);
      const count = (wid) => (byW.get(wid) || []).length + (kids.get(wid) || []).reduce((s, c) => s + count(c.id), 0);
      /* senza filtri si vedono anche i nodi ancora vuoti, con la loro riga rapida (piano nuovo) */
      const all = acts.length === p.activities.length;
      const walk = (w, lvl) => {
        if (!count(w.id) && !all) return;
        const col = !!S.ui.collapsed['w:' + w.id];
        const members = [];
        const collect = (wid) => { (byW.get(wid) || []).forEach((a) => members.push(a)); (kids.get(wid) || []).forEach((c) => collect(c.id)); };
        collect(w.id);
        rows.push({ g: true, id: 'w:' + w.id, label: w.code + ' ' + w.name, lvl, members, col });
        if (col) return;
        (byW.get(w.id) || []).slice().sort(sorter).forEach((a) => rows.push({ a, lvl: lvl + 1 }));
        (kids.get(w.id) || []).forEach((c) => walk(c, lvl + 1));
      };
      (kids.get('__') || []).forEach((w) => walk(w, 0));
      const orphan = acts.filter((a) => !ctx.wbsMap.has(a.wbsId));
      if (orphan.length) { rows.push({ g: true, id: 'w:none', label: 'Senza WBS', lvl: 0, members: orphan }); orphan.sort(sorter).forEach((a) => rows.push({ a, lvl: 1 })); }
    } else if (g === 'none') {
      acts.sort(sorter).forEach((a) => rows.push({ a, lvl: 0 }));
    } else {
      const keyOf = (a) => {
        const r = ctx.s.acts[a.id] || {};
        if (g === 'path') return r.crit ? 'Percorso critico ' + r.path : r.sub ? 'Sub-critiche' : 'Non critiche';
        if (g === 'driverType') return VH.driverLabel(r.driverType) || 'Non schedulata';
        if (g === 'status') return VH.status(a);
        if (g.startsWith('code_')) { const t = (S.db.codeTypes || []).find((x) => x.id === g.slice(5)); const v = (a.codes || {})[g.slice(5)]; const d = t && t.values.find((x) => x.code === v); return v ? v + (d ? ' ' + d.desc : '') : '(nessun valore)'; }
        return '';
      };
      const m = U.groupBy(acts, keyOf);
      [...m.keys()].sort().forEach((k) => { const col = !!S.ui.collapsed['g:' + g + ':' + k]; rows.push({ g: true, id: 'g:' + g + ':' + k, label: k, lvl: 0, members: m.get(k), col }); if (!col) m.get(k).sort(sorter).forEach((a) => rows.push({ a, lvl: 1 })); });
    }
    return rows;
  }

  function groupSummary(ctx, members) {
    let s = Infinity, f = -Infinity, tf = Infinity, bud = 0, ev = 0, ac = 0, pv = 0, rem = 0;
    members.forEach((a) => {
      const d = VH.dates(ctx, a); if (d.start !== null && d.start < s) s = d.start; if (d.finish !== null && d.finish > f) f = d.finish; if (d.start === null && d.finish !== null && d.finish < s) s = d.finish;
      const r = ctx.s.acts[a.id]; if (r && r.tf !== null && r.tf !== undefined && r.tf < tf) tf = r.tf;
      const e = ctx.ev.per[a.id]; if (e) { bud += e.bud; ev += e.ev; ac += e.ac; pv += e.pv; rem += e.rem; }
    });
    return { start: s === Infinity ? null : s, finish: f === -Infinity ? null : f, tf: tf === Infinity ? null : tf, bud, ev, ac, pv, rem, pct: bud ? (ev / bud) * 100 : null };
  }

  /* valore tipizzato di una cella: { t, v } con le date in giorni */
  function cellVal(f, ctx, a) {
    let v = f.get(ctx, a); const t = f.type || 'testo';
    if (v === undefined || v === '') v = null;
    if (t === 'data' && typeof v === 'string') v = U.dnOf(v) !== null ? U.dnOf(v) : U.parseDate(v);
    if ((t === 'num' || t === 'eur' || t === 'pct' || t === 'int' || t === 'giorni') && typeof v !== 'number') v = v === null ? null : (Number.isNaN(U.parseNum(v)) ? null : U.parseNum(v));
    if (t === 'testo' && v !== null) v = f.fmt ? f.fmt(v) : String(v);
    return { t, v };
  }
  /* attributi comuni delle celle: colonna, tipo, valore, sola lettura, parte dell'intervallo */
  function cellAttrs(k, f, ctx, a) {
    const c = cellVal(f, ctx, a);
    const ro = !editOf(k, a);
    return ' data-k="' + k + '" data-t="' + c.t + '" data-v="' + esc(M.CellSel.rawOf(c)) + '"' + (ro ? ' data-ro="1"' : '');
  }
  function cellHtml(k, f, ctx, a, tr) {
    if (k === 'level') { const l = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null; return '<td class="n mono ' + (l < 0 ? 'tb-back' : l > 0 ? 'tb-fwd' : l === 0 ? 'tb-sel' : '') + '">' + (l === null ? '' : l > 0 ? '+' + l : l) + '</td>'; }
    const v = f.get(ctx, a);
    let s = f.fmt ? f.fmt(v) : v === null || v === undefined ? '' : String(v);
    if (f.suffix && s) s += f.suffix(ctx, a);
    const cls = [f.num ? 'n' : '', f.mono ? 'mono' : '', f.cls ? f.cls(v) : ''].join(' ').trim();
    const tip = f.tip ? f.tip(ctx, a) : '';
    if (k === 'code') { const r = ctx.s.acts[a.id] || {}; const col = r.crit ? VH.pathColor(r.path) : r.sub ? VH.SUBCOLOR : null; const wn = (ctx.s.log || []).filter((l) => l.actId === a.id && (l.lvl === 'warn' || l.lvl === 'err')); return '<td class="' + cls + '">' + (col ? '<i class="pdot" style="background:' + col + '"></i>' : '<i class="pdot"></i>') + esc(s) + (wn.length ? '<button type="button" class="rwarn' + (wn.some((l) => l.lvl === 'err') ? ' err' : '') + '" data-a="rowWarn" data-id="' + esc(a.id) + '" aria-label="' + wn.length + ' avvisi del calcolo" title="' + esc(wn.map((l) => M.Lex.retell(l.text)).join('\n')) + '">!</button>' : '') + '</td>'; }
    if (k === 'name') return '<td class="nm" title="' + esc(s) + '">' + esc(s) + '</td>';
    return '<td class="' + cls + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + esc(s) + (tip && s ? '<span class="tipdot" aria-hidden="true"></span>' : '') + '</td>';
  }

  /* intestazione di colonna: gli acronimi del lessico (TF, SPI, WBS...) passano da UI.term, i valori delle celle no */
  const TERM_COL = { wbs: 'wbs', tf: 'tf', ff: 'ff', pv: 'pv', ev: 'ev', ac: 'ac', etc: 'etc', spi: 'spi', cpi: 'cpi' };
  const headText = (k, t) => (TERM_COL[k] && t === M.L(TERM_COL[k]) ? VH.termIn(TERM_COL[k], t) : esc(t));

  function tableHtml(ctx, rows, tr, cks, win) {
    const fields = VH.fieldsAll(); fields.level = { label: 'Livello', short: 'Liv.', w: 44, num: 1, type: 'int', ro: VH.FIELD_RO.level, get: (c, a) => (tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null) };
    const fw = M.Focus.effective().widths || {};
    const head = '<tr>' + cks.map((k) => { const f = fields[k]; const srt = M.Focus.effective().sort || {}; const on = srt.col === k; const w = (Number(fw[k]) || f.w || 80) + 'px', wv = k === 'name' && !fw[k] ? 'var(--namew, ' + w + ')' : w; return '<th style="width:' + wv + ';min-width:' + wv + '" class="' + (f.num ? 'n' : '') + '" data-ctx="col" data-k="' + k + '"><span class="thr" data-k="' + k + '" aria-hidden="true"></span><button type="button" class="thb" data-a="sortBy" data-k="' + k + '" title="' + esc(f.label) + '">' + headText(k, f.short || f.label) + (on ? (srt.dir > 0 ? ' ▲' : ' ▼') : '') + '</button>' + (k === 'driverPred' ? UI.i('driverPred') : k === 'driverType' ? UI.i('driverType') : k === 'tf' ? UI.i('tf') : k === 'level' ? UI.i('trace') : '') + '</th>'; }).join('') + '</tr>';
    const rowHtml = (row) => {
      if (row.q) return quickHtml(row, cks.length);
      if (row.g) {
        const sm = groupSummary(ctx, row.members);
        return '<tr class="grp l' + Math.min(row.lvl, 4) + '" data-ctx="grp" data-id="' + esc(row.id) + '"><td colspan="' + Math.min(2, cks.length) + '" style="padding-left:' + (6 + row.lvl * 14) + 'px"><button type="button" class="tg" data-a="toggleGroup" data-id="' + esc(row.id) + '" aria-expanded="' + !row.col + '" aria-label="' + (row.col ? 'Espandi' : 'Comprimi') + ' ' + esc(row.label) + '">' + UI.ic(row.col ? 'chevR' : 'chevD', 13) + '</button>' + esc(row.label) + ' <span class="cntg">' + row.members.length + '</span>' + (quickOn(tr) && String(row.id).indexOf('w:') === 0 && row.id !== 'w:none' ? '<button type="button" class="gadd" data-a="quickGroup" data-id="' + esc(row.id.slice(2)) + '" aria-label="Nuova attività in ' + esc(row.label) + '" title="Nuova attività in ' + esc(row.label) + '">' + UI.ic('plus', 13) + '</button>' : '') + '</td>' + cks.slice(2).map((k) => {
          const f = fields[k];
          let v = '';
          if (k === 'start') v = U.fd(sm.start); else if (k === 'finish') v = U.fd(sm.finish); else if (k === 'tf') v = sm.tf === null ? '' : U.int(sm.tf); else if (k === 'od') v = sm.start !== null && sm.finish !== null ? U.int(M.Cal.between(ctx.pcal, sm.start, sm.finish + 1)) : ''; else if (k === 'pct') v = sm.pct === null ? '' : U.pct(sm.pct); else if (k === 'budget') v = U.num(sm.bud); else if (k === 'ev') v = U.num(sm.ev); else if (k === 'ac') v = U.num(sm.ac); else if (k === 'pv') v = U.num(sm.pv); else if (k === 'etc') v = U.num(sm.rem);
          return '<td class="' + (f.num ? 'n' : '') + (k === 'tf' && sm.tf < 0 ? ' neg' : '') + '">' + esc(v) + '</td>';
        }).join('') + '</tr>';
      }
      const a = row.a;
      const lvl = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null;
      const cls = (a.id === S.ui.sel ? 'sel ' : '') + (Array.isArray(S.ui.multi) && S.ui.multi.includes(a.id) ? 'msel ' : '') + (tr ? (lvl === null ? 'dim' : lvl < 0 ? 'tback' : lvl > 0 ? 'tfwd' : 'tsel') : '');
      return '<tr class="ar ' + cls + '" data-a="selRow" data-ctx="act" data-id="' + esc(a.id) + '" tabindex="-1" aria-selected="' + (a.id === S.ui.sel) + '">' + cks.map((k, i) => { let c = cellHtml(k, fields[k], ctx, a, tr); if (i === 1 && k === 'name') c = c.replace('<td class="nm"', '<td class="nm" style="padding-left:' + (8 + row.lvl * 14) + 'px"'); return c.replace('<td', '<td data-col="' + k + '"' + cellAttrs(k, fields[k], ctx, a) + (k === 'code' ? ' draggable="true" title="Trascina per spostare la riga; Ctrl+clic e Maiusc+clic selezionano le righe"' : '') + (S.ui.cell && S.ui.cell.id === a.id && S.ui.cell.col === k ? ' data-on="1"' : '')); }).join('') + '</tr>';
    };
    M.Views.attivita._tbody = (w) => tbody(rows, w, cks.length, rowHtml);
    return '<table class="gt" data-grid="prog"><thead>' + head + '</thead><tbody>' + tbody(rows, win, cks.length, rowHtml) + '</tbody></table>';
  }
  /* corpo della tabella: solo le righe della finestra, con lo spazio delle altre sopra e sotto */
  function tbody(rows, win, n, rowHtml) {
    win = win || { from: 0, to: rows.length };
    const sp = (k, h) => (h > 0 ? '<tr class="vsp vsp-' + k + '" aria-hidden="true"><td colspan="' + n + '"><div style="height:' + h + 'px"></div></td></tr>' : '');
    return sp('top', win.from * ROWH) + rows.slice(win.from, win.to).map(rowHtml).join('') + sp('bot', (rows.length - win.to) * ROWH);
  }

  /* altezza delle righe di tabella e Gantt */
  /* sul tablet righe da 40 px, adatte al dito */
  const rowHeight = (GO) => (M.App.isTablet() ? 40 : GO.rowH === 'ampia' ? 34 : GO.rowH === 'compatta' || (S.pref('density') === 'compatta' && GO.rowH !== 'normale') ? 22 : 28);
  /* finestra di righe da disegnare: quelle visibili più 20 sopra e 20 sotto */
  const VMARGIN = 20;
  function winFor(top, h, n) { const f = Math.floor(top / ROWH), l = Math.ceil((top + h) / ROWH); return { from: Math.max(0, f - VMARGIN), to: Math.min(n, l + VMARGIN) }; }

  /* ---------- Gantt in SVG ---------- */
  function ganttHtml(ctx, rows, tr, win) {
    win = win || { from: 0, to: rows.length };
    const fg = M.Focus.effective(), FZ = fg.zoom || 'month', GO = fg.gantt || {};
    const p = ctx.p, DD = U.dnOf(p.dataDate);
    let lo = Infinity, hi = -Infinity;
    p.activities.forEach((a) => { const d = VH.dates(ctx, a); [d.start, d.finish].forEach((x) => { if (x !== null && x !== undefined) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); if (GO.baseline) { const b = VH.blDates(ctx, a); [b.start, b.finish].forEach((x) => { if (x !== null && x !== undefined) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); } });
    if (lo === Infinity) { lo = DD - 30; hi = DD + 120; }
    const z = ZOOM[FZ] || ZOOM.month;
    const k0 = U.monthKey(lo) - 1, k1 = U.monthKey(hi) + 1;
    const t0 = U.monthStart(k0), t1 = U.lastOfMonth(U.monthStart(k1)) + 1;
    const X = (d) => Math.round((d - t0) * z.px * 10) / 10;
    ROWH = rowHeight(GO);
    const W = X(t1) + 2, HH = 44, H = HH + rows.length * ROWH;
    let g = '', hd = '';
    /* intestazione temporale (svg separato e fisso in alto) */
    hd += '<rect x="0" y="0" width="' + W + '" height="' + HH + '" class="gh"/>';
    const grid = GO.grid || (FZ === 'week' || FZ === 'day' ? 'settimane' : 'mesi');
    const vl = (x, y1, cls, body) => { hd += '<line x1="' + x + '" x2="' + x + '" y1="' + y1 + '" y2="' + HH + '" class="' + cls + '"/>'; if (body !== false && grid !== 'nessuna') g += '<line x1="' + x + '" x2="' + x + '" y1="' + HH + '" y2="' + H + '" class="' + cls + '"/>'; };
    const MN = (k) => (GO.dateFmt === 'numeri' ? String((k % 12) + 1).padStart(2, '0') : U.MONTHS[k % 12]);
    if (FZ === 'week' || FZ === 'day') {
      for (let k = k0; k <= k1; k++) { const s = U.monthStart(k); hd += '<text x="' + (X(s) + 4) + '" y="15" class="ght">' + MN(k) + ' ' + Math.floor(k / 12) + '</text>'; vl(X(s), 0, 'gml'); }
      for (let d = t0; d < t1; d++) if (FZ === 'day' || U.weekday(d) === 0) { hd += '<text x="' + (X(d) + 2) + '" y="36" class="ghs">' + U.ymd(d)[2] + '</text>'; vl(X(d), 22, 'gwl', false); }
      if (GO.nonWork !== false) for (let d = t0; d < t1; d++) if (!M.Cal.isWork(ctx.pcal, d)) g += '<rect x="' + X(d) + '" y="' + HH + '" width="' + z.px + '" height="' + (H - HH) + '" class="nwd"/>';
    } else {
      let lastY = null;
      for (let k = k0; k <= k1; k++) {
        const s = U.monthStart(k), y = Math.floor(k / 12);
        if (y !== lastY) { hd += '<text x="' + (X(s) + 4) + '" y="15" class="ght">' + y + '</text>'; vl(X(s), 0, 'gyl'); lastY = y; }
        if (FZ === 'month' || (FZ === 'quarter' && k % 3 === 0) || (FZ === 'year' && k % 6 === 0)) { hd += '<text x="' + (X(s) + 3) + '" y="36" class="ghs">' + (FZ === 'quarter' ? 'T' + (Math.floor((k % 12) / 3) + 1) : MN(k)) + '</text>'; vl(X(s), 22, 'gml'); }
      }
    }
    if (grid === 'settimane') for (let d = t0; d < t1; d++) if (U.weekday(d) === 0) g += '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="' + HH + '" y2="' + H + '" class="gwl"/>';
    /* righe: si disegnano solo quelle della finestra [from, to); le posizioni valgono per tutte */
    const ypos = new Map(); rows.forEach((row, i) => { if (row.a) ypos.set(row.a.id, HH + i * ROWH); });
    const selIdx = rows.findIndex((row) => row.a && row.a.id === S.ui.sel);
    g += '<rect id="gsel" x="0" y="' + (selIdx >= 0 ? HH + selIdx * ROWH : -ROWH) + '" width="' + W + '" height="' + ROWH + '" class="gsel"' + (selIdx >= 0 ? '' : ' visibility="hidden"') + '/>';
    const drawRows = (from, to) => {
    let g = '';
    for (let i = Math.max(0, from); i < Math.min(rows.length, to); i++) { const row = rows[i]; (() => {
      const y = HH + i * ROWH;
      if (row.q) return;
      if (row.g) {
        const sm = groupSummary(ctx, row.members);
        g += '<rect x="0" y="' + y + '" width="' + W + '" height="' + ROWH + '" class="ggrp" data-ctx="grp" data-id="' + esc(row.id) + '"/>';
        if (sm.start !== null && sm.finish !== null) g += '<path d="M' + X(sm.start) + ' ' + (y + 10) + 'h' + Math.max(2, X(sm.finish + 1) - X(sm.start)) + 'v8l-4 -4h' + (-(Math.max(2, X(sm.finish + 1) - X(sm.start)) - 8)) + 'l-4 4z" class="gsum"/>';
        return;
      }
      const a = row.a;
      const r = ctx.s.acts[a.id];
      const lvl = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null;
      const dim = tr && lvl === null ? ' op' : '';
      g += '<g class="gb' + dim + (Array.isArray(S.ui.multi) && S.ui.multi.includes(a.id) ? ' msel' : '') + '" data-a="selRow" data-ctx="act" data-id="' + esc(a.id) + '" data-y="' + y + '">';
      const bl = GO.baseline ? VH.blDates(ctx, a) : {};
      const blSt = (GO.styles || {}).bl; const blc = blSt && blSt.color ? ' style="fill:' + blSt.color + '"' : '';
      if (bl.start !== undefined || bl.finish !== undefined) { const bs = bl.start !== null && bl.start !== undefined ? bl.start : bl.finish, bf = bl.finish !== null && bl.finish !== undefined ? bl.finish : bl.start; if (CPM.isMile(a)) g += '<path d="M' + X(bs + (a.type === 'finish' ? 1 : 0)) + ' ' + (y + 19) + 'l4 4 -4 4 -4 -4z" class="gbl"' + blc + '/>'; else g += '<rect x="' + X(bs) + '" y="' + (y + 21) + '" width="' + Math.max(2, X(bf + 1) - X(bs)) + '" height="' + (blSt && blSt.shape === 'sottile' ? 2 : 4) + '" class="gbl"' + blc + '/>'; }
      if (!r) { g += '</g>'; return; }
      const tcol = lvl === null ? null : lvl < 0 ? 'var(--g-trace-back)' : lvl > 0 ? 'var(--g-trace-fwd)' : 'var(--primary)';
      const sty = barStyle(a, r, GO);
      const remCol = tcol || sty.color || (a.type === 'loe' ? 'var(--g-loe)' : r.crit ? VH.pathColor(r.path) : r.sub ? VH.SUBCOLOR : 'var(--g-remaining)');
      const actCol = tcol || (a.af && sty.color) || 'var(--g-actual)';
      /* forma della barra: piena, a contorno, sottile */
      const bx = (col, plain) => (sty.shape === 'sottile' ? ' y="' + (y + 10) + '" height="5" style="fill:' + col + '"' : sty.shape === 'contorno' ? ' y="' + (y + 6) + '" height="13" style="fill:var(--surface);stroke:' + col + ';stroke-width:1.5"' : ' y="' + (y + 6) + '" height="13" style="' + (plain || 'fill:' + col) + '"');
      const lab = sty.label || GO.labels || 'code';
      if (CPM.isMile(a)) {
        const x = a.type === 'start' ? X(a.as ? U.dnOf(a.as) : r.es) : X(a.af ? U.dnOf(a.af) + 1 : r.ef);
        g += '<path data-part="mile" d="M' + x + ' ' + (y + 6) + 'l7 7 -7 7 -7 -7z" style="fill:' + (a.af || (a.type === 'start' && a.as) ? actCol : remCol) + '"/>';
        if (lab !== 'none') g += '<text x="' + (x + 10) + '" y="' + (y + 18) + '" class="gtx">' + esc(lab === 'name' ? a.name : U.fd(a.type === 'start' ? (a.as ? U.dnOf(a.as) : r.es) : (a.af ? U.dnOf(a.af) : r.ef - 1))) + '</text>';
      } else if (a.type === 'wbs') {
        g += '<rect data-part="sum" x="' + X(r.es) + '" y="' + (y + 9) + '" width="' + Math.max(2, X(r.ef) - X(r.es)) + '" height="' + (sty.shape === 'sottile' ? 4 : 8) + '" style="' + (sty.shape === 'contorno' ? 'fill:none;stroke:' + (tcol || sty.color || 'var(--summary)') : 'fill:' + (tcol || sty.color || 'var(--summary)')) + '"/>';
      } else {
        /* sospensione: la parte eseguita si ferma alla data di sospensione, anche se è prima della data date; da lì il vuoto arriva alla ripresa */
        const sFrom = a.as && !a.af && a.susp && a.susp.to && a.susp.from ? Math.max(U.dnOf(a.as), U.dnOf(a.susp.from)) : null;
        const actEnd = a.as ? (a.af ? U.dnOf(a.af) + 1 : Math.max(U.dnOf(a.as), DD + 1)) : null;
        if (a.as) {
          const ae = sFrom !== null ? Math.min(sFrom, actEnd) : actEnd;
          g += '<rect data-part="' + (a.type === 'loe' ? 'sum' : 'act') + '" x="' + X(U.dnOf(a.as)) + '"' + bx(actCol, a.type === 'loe' && !tcol && !sty.color ? 'fill:var(--g-loe);filter:brightness(.85)' : null) + ' width="' + Math.max(2, X(ae) - X(U.dnOf(a.as))) + '" rx="1"/>';
        }
        if (a.as && !a.af && a.susp && a.susp.to) { const ae = sFrom !== null ? Math.min(sFrom, actEnd) : actEnd, rs0 = r.rs !== null && r.rs !== undefined ? r.rs : r.es; if (rs0 > ae) g += '<rect x="' + X(ae) + '" y="' + (y + 8) + '" width="' + (X(rs0) - X(ae)) + '" height="9" class="gsusp"/><text x="' + (X(ae) + 3) + '" y="' + (y + 4) + '" class="gtx gsusp-t">sospesa fino al ' + U.fd(U.dnOf(a.susp.to)).slice(0, 5) + '</text>'; }
        if (!a.af) { const rs = r.rs !== null && r.rs !== undefined ? r.rs : r.es; if (r.ef > rs) { const rw = Math.max(2, X(r.ef) - X(rs)); g += '<rect data-part="' + (a.type === 'loe' ? 'sum' : 'rem') + '" x="' + X(rs) + '"' + bx(remCol) + ' width="' + rw + '" rx="1"/>'; if (a.type !== 'loe') g += '<rect data-part="edge" class="gedge" x="' + (X(rs) + rw - Math.min(6, rw / 2)) + '" y="' + (y + 4) + '" width="' + Math.min(6, rw / 2) + '" height="17"/>'; } }
        const endX = X(a.af ? U.dnOf(a.af) + 1 : r.ef);
        if (FZ !== 'year' && lab !== 'none') { const dd = VH.dates(ctx, a); g += '<text x="' + (endX + 4) + '" y="' + (y + 17) + '" class="gtx">' + esc(lab === 'name' ? a.name : lab === 'dates' ? U.fd(dd.start) + ' - ' + U.fd(dd.finish) : a.code) + '</text>'; }
      }
      g += '</g>';
    })(); }
    /* legami: se almeno una delle due attività è nella finestra */
    if (GO.links) {
      p.rels.forEach((rel) => {
        const yp = ypos.get(rel.pred), ys = ypos.get(rel.succ); if (yp === undefined || ys === undefined) return;
        const y0 = HH + from * ROWH, y9 = HH + to * ROWH; if ((yp < y0 || yp >= y9) && (ys < y0 || ys >= y9)) return;
        const P = ctx.s.acts[rel.pred], Sx = ctx.s.acts[rel.succ]; if (!P || !Sx) return;
        const drv = ctx.s.rels && ctx.s.rels[rel.id] && ctx.s.rels[rel.id].driving;
        const x1 = rel.type === 'SS' || rel.type === 'SF' ? X(P.es) : X(P.ef);
        const x2 = rel.type === 'FF' || rel.type === 'SF' ? X(Sx.ef) : X(Sx.rs !== null && Sx.rs !== undefined ? Sx.rs : Sx.es);
        const y1 = yp + 13, y2 = ys + 13;
        const mx = rel.type === 'FF' || rel.type === 'SF' ? Math.max(x1, x2) + 8 : Math.max(x1 + 6, Math.min(x2 - 6, x1 + 10));
        const dp = 'M' + x1 + ' ' + y1 + 'H' + mx + 'V' + y2 + 'H' + x2;
        g += '<path d="' + dp + '" class="glk' + (drv ? ' drv' : '') + '" data-rel="' + esc(rel.id) + '" marker-end="url(#arr)"/><path d="' + dp + '" class="glkh" data-a="relSel" data-ctx="rel" data-id="' + esc(rel.id) + '"/>';
      });
    }
    return g;
    };
    g += '<g id="grows">' + drawRows(win.from, win.to) + '</g>';
    if (GO.links) {
      g += '<defs><marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--muted)"/></marker></defs>';
    }
    /* linea di avanzamento */
    if (GO.progLine && ctx.bls) {
      let d = '';
      rows.forEach((row, i) => {
        const y = HH + i * ROWH + 13;
        let x = X(DD + 1);
        if (row.a) { const a = row.a; const b = VH.blDates(ctx, a); const cur = VH.dates(ctx, a); if ((a.as || (b.start !== undefined && b.start !== null && b.start <= DD)) && !a.af && b.finish !== undefined && b.finish !== null && cur.finish !== null) { x = X(DD + 1 - (cur.finish - b.finish)); } }
        d += (d ? 'L' : 'M') + x + ' ' + y;
      });
      g += '<path d="' + d + '" class="gprog"/>';
    }
    const TD = U.todayDn();
    if (GO.today && TD >= t0 && TD < t1) { g += '<line x1="' + X(TD) + '" x2="' + X(TD) + '" y1="' + HH + '" y2="' + H + '" class="gtoday"/>'; hd += '<line x1="' + X(TD) + '" x2="' + X(TD) + '" y1="22" y2="' + HH + '" class="gtoday"/><text x="' + (X(TD) + 3) + '" y="43" class="ghs gtoday-t">oggi</text>'; }
    if (GO.ddLine !== false) g += '<line x1="' + X(DD + 1) + '" x2="' + X(DD + 1) + '" y1="' + HH + '" y2="' + H + '" class="gdd"/>';
    if (GO.ddLine !== false) hd += '<line x1="' + X(DD + 1) + '" x2="' + X(DD + 1) + '" y1="22" y2="' + HH + '" class="gdd"/><rect x="' + (X(DD + 1) + 2) + '" y="24" width="64" height="12" rx="2" style="fill:var(--dd-label)"/><text x="' + (X(DD + 1) + 4) + '" y="33" class="gddt">DD ' + U.fd(DD) + '</text>';
    const full = '<svg class="gantt" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagramma di Gantt">' + hd + g + '</svg>';
    const head = '<svg class="gantt" data-ctx="gantt-time" width="' + W + '" height="' + HH + '" viewBox="0 0 ' + W + ' ' + HH + '" aria-hidden="true">' + hd + '</svg>';
    const body = '<svg class="gantt" data-ctx="gantt-area" width="' + W + '" height="' + Math.max(1, H - HH) + '" viewBox="0 ' + HH + ' ' + W + ' ' + Math.max(1, H - HH) + '" role="img" aria-label="Diagramma di Gantt">' + g + '</svg>';
    const geom = { t0, days: t1 - t0, W, px: z.px, HH, ROWH, rowIds: rows.map((row) => (row.a ? row.a.id : null)), rowWbs: rows.map((row) => (row.q ? row.wbsId : row.g ? (String(row.id).indexOf('w:') === 0 && row.id !== 'w:none' ? row.id.slice(2) : null) : row.a.wbsId)) };
    return { svg: full, head, body, X, t0, W, geom, drawRows };
  }

  /* percorsi critici: pulsanti dei percorsi, sub-critiche e criterio (contenuto del selettore "Critici") */
  const pathSpecial = () => (M.Focus.effective().filter || {}).special || '';
  function pathsHtml(ctx) {
    const s = ctx.s, sp = pathSpecial();
    const crit = S.S().criticalMode === 'TF' ? M.L('tf', 'esteso') + ' ≤ ' + S.S().tfThreshold : M.L('longest');
    return '<div class="plist">' + s.paths.map((x) => '<button type="button" class="pchip' + (sp === 'path:' + x.n ? ' on' : '') + '" data-a="filterPath" data-n="' + x.n + '" aria-pressed="' + (sp === 'path:' + x.n) + '" title="Filtra il percorso ' + x.n + '"><i style="background:' + VH.pathColor(x.n) + '"></i>P' + x.n + ': ' + x.count + ' att., ' + U.int(x.length) + ' g, ' + M.L('tf') + ' ' + U.int(x.float) + '</button>').join('') + '</div>' +
      (S.S().subOn ? '<p class="prow"><span class="pchip static"><i style="background:' + VH.SUBCOLOR + '"></i>Sub-critiche (float ≤ ' + S.S().subThreshold + ' g): ' + s.subCount + '</span>' + UI.i('subcrit') + '</p>' : '') + '<p class="prow muted small">Criterio: ' + crit + UI.i('critical') + '</p>';
  }
  /* riquadro di un selettore della barra: largo 420 px, dentro la finestra */
  function pickPop(el, html) {
    if (UI.popOpenFor(el)) { UI.closePop(); return; }
    UI.popover(el, html, 'ppick');
    const p = document.querySelector('.pop.ppick'); if (!p) return;
    const w = Math.min(420, window.innerWidth - 16);
    p.style.width = w + 'px';
    p.style.left = Math.max(8, Math.min(parseFloat(p.style.left), window.scrollX + window.innerWidth - w - 8)) + 'px';
  }
  /* dopo una scelta la pagina si ridisegna: il fuoco torna sul comando usato */
  const refocus = (q) => { const b = document.querySelector('.ptool ' + q); if (b && !b.disabled) b.focus(); };

  /* barra degli strumenti del Programma: una riga sola di pulsanti piccoli (data-ovf: ordine in cui passano nel menu con i tre puntini) */
  function progTool(view, ctx) {
    const canEdit = S.can('schedule');
    const draft = view === 'gantt' && M.Focus.hasDraft();
    const act = M.Focus.active(), tmp = draft && S.ui.focusDraft.tempName, fname = tmp || act.name;
    const foc = view !== 'gantt' ? '' : '<button type="button" class="pick on' + (tmp ? ' tmp' : '') + '" data-a="focusPop" aria-haspopup="dialog" title="Cambia Focus: ' + esc(fname) + '" aria-label="Focus: ' + esc(fname) + (draft ? ', modifiche non salvate' : '') + '"><small>Focus</small><i class="pdot" style="background:' + esc(act.color || 'var(--c-1)') + '"></i><b>' + esc(fname) + '</b>' + (draft ? '<b class="fdot" title="Modifiche non salvate" aria-hidden="true"></b>' : '') + UI.ic('chevD', 13) + '</button>';
    const paths = ctx.s.paths, sp = pathSpecial(), pn = /^path:/.test(sp) ? 'P' + sp.slice(5) : '';
    const cri = paths ? '<button type="button" class="pick' + (pn ? ' on' : '') + '" data-a="critPop" aria-haspopup="dialog" title="Percorsi critici: ' + paths.length + (pn ? ', filtro sul percorso ' + pn : '') + '" aria-label="Percorsi critici: ' + paths.length + (pn ? ', filtro sul percorso ' + pn : '') + '"><small>Critici</small><b>' + paths.length + '</b>' + UI.ic('chevD', 13) + '</button>' : '';
    /* scala del tempo: meno (livello più largo), livello corrente, più (livello più fitto) */
    const zs = Object.keys(ZOOM), z = M.Focus.effective().zoom || 'month', zi = zs.indexOf(z);
    const seg = view !== 'gantt' ? '' : '<div class="seg sm zseg" role="group" aria-label="Scala del tempo"><button type="button" class="btn sm" data-a="zoomStep" data-v="1" aria-label="Riduci la scala del tempo" title="Riduci"' + (zi === zs.length - 1 ? ' disabled' : '') + '>' + UI.ic('minus', 14) + '</button><button type="button" class="btn sm zlab" data-a="zoomMenu" aria-haspopup="menu" title="Scala del tempo" aria-label="Scala del tempo: ' + ZOOM[z].label + '">' + ZOOM[z].label + '</button><button type="button" class="btn sm" data-a="zoomStep" data-v="-1" aria-label="Ingrandisci la scala del tempo" title="Ingrandisci"' + (zi === 0 ? ' disabled' : '') + '>' + UI.ic('plus', 14) + '</button></div>';
    /* key: codice di M.Keys, la combinazione compare nel suggerimento e nel menu con i tre puntini */
    const b = (a, ic, t, ovf, extra, key) => { const k = key ? M.Keys.label(key) : ''; return '<button type="button" class="btn sm" data-a="' + a + '" data-ovf="' + ovf + '"' + (k ? ' data-kb="' + esc(k) + '"' : '') + ' title="' + esc(t) + (k ? ' (' + esc(k) + ')' : '') + '" aria-label="' + esc(t) + '"' + (extra || '') + '>' + UI.ic(ic, 16) + '<span class="bt">' + esc(t) + '</span></button>'; };
    const changes = S.inPreview() ? UI.chip(U.cnt(S.preview.changes, 'modifica', 'modifiche') + ' in anteprima', 'warn') : '';
    return '<div class="ptool" role="toolbar" aria-label="Comandi del programma">' +
      (canEdit ? b('addAct', 'plus', 'Attività', 3, '', 'insert') + b('pasteOpen', 'paste', 'Incolla da Excel', 4) + (foc || cri ? '<span class="vr" aria-hidden="true"></span>' : '') : '') + foc + cri + changes +
      '<span class="sp"></span>' +
      (draft ? '<span class="pdraft"><b class="fdot" aria-hidden="true"></b><button type="button" class="btn sm" data-a="focusSaveDraft">Salva</button><button type="button" class="btn sm" data-a="focusRevert">Ripristina</button></span>' : '') +
      seg + b('traceToggle', 'trace', 'Traccia', 2, ' aria-pressed="' + !!S.ui.trace.on + '"', 'trace').replace('class="btn sm"', 'class="btn sm' + (S.ui.trace.on ? ' on trace' : '') + '"') +
      (view === 'gantt' ? b('viewMenu', 'eye', 'Visualizza', 1, ' aria-haspopup="menu"') : '') +
      (M.App.isTablet() ? '<button type="button" class="btn sm" data-a="detailSheet" aria-label="Dettagli dell\'attività selezionata" title="Dettagli dell\'attività selezionata"' + (S.ui.sel ? '' : ' disabled') + '>' + UI.ic('dockB', 16) + '</button>' : '') +
      '<button type="button" class="btn sm" data-a="progMore" aria-haspopup="menu" aria-label="Altri comandi" title="Altri comandi">' + UI.ic('more', 16) + '</button></div>';
  }
  function legendHtml(ctx) {
    const p = ctx.p;
    return UI.legend([['Consuntivo', 'var(--g-actual)'], ['Rimanente', 'var(--g-remaining)']].concat((ctx.s.paths || []).map((x) => [M.L('critPath') + ' ' + x.n, VH.pathColor(x.n)])).concat([[M.L('subcrit'), VH.SUBCOLOR], [M.L('baseline') + ' ' + (ctx.bl ? ctx.bl.code : ''), 'var(--g-baseline)', 'height:5px'], [M.L('loe', 'esteso'), 'var(--g-loe)'], [M.L('dataDate') + ' ' + U.fd(p.dataDate), 'none', 'border-left:2px dashed var(--dd);width:2px;border-radius:0']]).concat(S.ui.trace.on ? [['Traccia indietro', 'var(--g-trace-back)'], ['Traccia avanti', 'var(--g-trace-fwd)']] : []));
  }
  /* il Gantt occupa l'altezza che resta nella finestra */
  const fitHeight = () => M.App.fit();
  /* larghezza della barra verticale della tabella (0 con le barre sovrapposte): il CSS la nasconde sotto il divisore e il Gantt */
  function barWidth() { const gl = document.getElementById('gl'); if (!gl) return; gl.parentNode.style.setProperty('--sbw', (gl.offsetWidth - gl.clientWidth) + 'px'); fixCols(gl); }
  /* ID e Nome restano fermi scorrendo di lato, se accanto resta spazio per le altre colonne; altrimenti solo il primo, o nessuno */
  function fixCols(gl) {
    const th = [...gl.querySelectorAll('thead th')].slice(0, 2), ok = (k) => k === 'code' || k === 'name';
    const w0 = th[0] && ok(th[0].getAttribute('data-k')) ? th[0].offsetWidth : 0, w1 = w0 && th[1] && ok(th[1].getAttribute('data-k')) ? th[1].offsetWidth : 0;
    const n = !w0 || gl.scrollWidth <= gl.clientWidth ? 0 : w1 && w0 + w1 + 120 <= gl.clientWidth ? 2 : w0 + 120 <= gl.clientWidth ? 1 : 0;
    gl.classList.toggle('fix1', n >= 1); gl.classList.toggle('fix2', n === 2);
    gl.style.setProperty('--c0w', w0 + 'px'); gl.style.scrollPaddingLeft = (n === 2 ? w0 + w1 : n === 1 ? w0 : 0) + 'px';
  }
  /* scorre il Gantt in orizzontale fino alla barra, se non si vede */
  function showBar(id) {
    const gr = document.getElementById('gr'), b = M.Gesture && M.Gesture.barBox(id); if (!gr || !b) return;
    if (b.x2 < gr.scrollLeft + 24 || b.x1 > gr.scrollLeft + gr.clientWidth - 40) gr.scrollLeft = Math.max(0, b.x1 - gr.clientWidth * 0.3);
  }
  /* comandi che non entrano nella riga, un passo alla volta finché basta: sola icona, nome del Focus più corto, scala, pulsanti e Salva/Ripristina nel menu con i tre puntini */
  function toolOverflow() {
    const t = document.querySelector('.ptool'); if (!t) return;
    const bs = [...t.querySelectorAll('[data-ovf]')].sort((x, y) => Number(x.getAttribute('data-ovf')) - Number(y.getAttribute('data-ovf')));
    const passi = bs.map((x) => [x, 'ico']).concat([[t, 'stretto'], [t.querySelector('.zseg'), 'ovf']], bs.map((x) => [x, 'ovf']), [[t.querySelector('.pdraft'), 'ovf'], [t, 'minimo']]).filter(([x]) => x);
    passi.forEach(([x, c]) => x.classList.remove(c));
    for (const [x, c] of passi) { if (t.scrollWidth <= t.clientWidth + 1) return; x.classList.add(c); }
  }
  window.addEventListener('resize', () => { if (!document.getElementById('gw')) return; barWidth(); toolOverflow(); });

  function traceBar(ctx, tr) {
    const t = S.ui.trace;
    const a = S.ui.sel && ctx.byId.get(S.ui.sel);
    const miles = ctx.p.activities.filter((x) => CPM.isMile(x));
    const nb = tr ? [...tr.levels.values()].filter((v) => v < 0).length : 0, nf = tr ? [...tr.levels.values()].filter((v) => v > 0).length : 0;
    return '<div class="tracebar"><b>' + UI.ic('trace') + ' Traccia</b>' + UI.i('trace') + (a ? '<span class="mono tsel-l">' + esc(a.code) + '</span> ' + esc(a.name) + ' <span class="chip tbk">' + nb + ' all\'indietro</span><span class="chip tfw">' + nf + ' in avanti</span>' : '<span class="muted">Seleziona un\'attività nella tabella, nel Gantt o nel reticolo.</span>') +
      '<label class="lbl">Profondità <input class="inp xs" type="number" min="1" max="30" value="' + t.depth + '" data-c="traceOpt" data-k="depth"></label>' +
      '<label class="lbl">Quasi spingenti fino a <input class="inp xs" type="number" min="0" max="60" value="' + t.near + '" data-c="traceOpt" data-k="near"> g</label>' + UI.i('nearDriving') +
      '<label class="lbl">Verso <select class="inp sm" data-c="traceOpt" data-k="toward"><option value="">tutte</option>' + miles.map((m) => '<option value="' + m.id + '"' + (t.toward === m.id ? ' selected' : '') + '>' + esc(m.code + ' ' + m.name) + '</option>').join('') + '</select></label>' +
      '<label class="sw"><input type="checkbox" data-c="traceOpt" data-k="hide"' + (t.hide ? ' checked' : '') + '> Nascondi il resto</label><label class="sw"><input type="checkbox" data-c="traceOpt" data-k="sortLevel"' + (t.sortLevel ? ' checked' : '') + '> Ordina per livello</label>' +
      '<span class="sp"></span><span class="adv"><button type="button" class="btn sm" data-a="leversOpen"' + (a ? '' : ' disabled') + '>Leve</button>' + UI.i('levers') + '</span>' + '<button type="button" class="btn sm" data-a="traceExport"' + (a ? '' : ' disabled') + '>' + UI.ic('down', 16) + 'Esporta catena</button></div>';
  }

  M.Views.attivita = {
    showBar,
    title: 'Attività e Gantt',
    render() {
      const cp = S.confirmed();
      if ((cp.layouts || []).length && M.Focus.convertLayouts(cp)) S.save();
      if (S.inPreview() && (S.preview.work.layouts || []).length && M.Focus.convertLayouts(S.preview.work)) S.persistPreview();
      const ctx = VH.ctx(); const p = ctx.p; M.VH.lastEV = ctx.ev;
      const tr = traceInfo(ctx);
      const rows = buildRows(ctx, tr);
      const cks = cols();
      const fc = M.Focus.effective();
      const canEdit = S.can('schedule');
      const changes = S.inPreview() ? UI.chip(U.cnt(S.preview.changes, 'modifica', 'modifiche') + ' in anteprima', 'warn') : '';
      const view = S.ui.view || 'gantt';
      let content;
      if (view === 'net') content = M.Views.reticolo.render(ctx, tr);
      else {
        quickKeep = [];
        const vrows = withQuick(rows, tr);
        M.Views.attivita.rows = vrows; M.Views.attivita._rows0 = rows;
        ROWH = rowHeight(M.Focus.effective().gantt || {});
        const gl0 = document.getElementById('gl');
        let top0 = gl0 ? gl0.scrollTop : 0; const h0 = gl0 ? gl0.clientHeight : Math.max(600, window.innerHeight - 300);
        if (M.Views.attivita._scrollToSel) { const si = vrows.findIndex((r) => r.a && r.a.id === S.ui.sel); if (si >= 0) { top0 = Math.max(0, si * ROWH - h0 / 2); M.Views.attivita._topTo = top0; } }
        const win = winFor(top0, h0, vrows.length);
        const gh = ganttHtml(ctx, vrows, tr, win);
        M.Views.attivita.geom = gh.geom;
        M.Views.attivita._win = win; M.Views.attivita._draw = gh.drawRows;
        content = '<div class="gw" id="gw" style="--rowh:' + ROWH + 'px"><div class="gl" id="gl" data-keep="gl" style="--glw:' + (Number(S.pref('tableWidth')) || 560) + 'px">' + tableHtml(ctx, vrows, tr, cks, win) + '</div><div class="gsplit" id="gsplit" role="separator" aria-orientation="vertical" aria-label="Divisore tra tabella e Gantt: trascina, doppio clic per cambiare la disposizione" title="Trascina per cambiare la larghezza; doppio clic: metà, solo tabella, solo Gantt"><i></i></div><div class="gr" id="gr" data-keep="gr"><div class="gtop">' + gh.head + '</div>' + gh.body + '</div></div>';
        M.Views.attivita._legend = () => legendHtml(ctx);
        void ([['Consuntivo', 'var(--g-actual)'], ['Rimanente', 'var(--g-remaining)']].concat((ctx.s.paths || []).map((x) => [M.L('critPath') + ' ' + x.n, VH.pathColor(x.n)])).concat([[M.L('subcrit'), VH.SUBCOLOR], [M.L('baseline') + ' ' + (ctx.bl ? ctx.bl.code : ''), 'var(--g-baseline)', 'height:5px'], [M.L('loe', 'esteso'), 'var(--g-loe)'], [M.L('dataDate') + ' ' + U.fd(p.dataDate), 'none', 'border-left:2px dashed var(--dd);width:2px;border-radius:0']]).concat(S.ui.trace.on ? [['Traccia indietro', 'var(--g-trace-back)'], ['Traccia avanti', 'var(--g-trace-fwd)']] : []));
      }
      void canEdit; void changes;
      return progTool(view, ctx) +
        '<section class="card pad0 prog' + (fc.gantt.rowH === 'compatta' ? ' rowc' : '') + '">' + (S.ui.trace.on ? traceBar(ctx, tr) : '') + content + '</section>';
    },
    /* seleziona un'attività senza ridisegnare la pagina */
    select(id) {
      S.ui.sel = id; S.saveUi();
      if (S.ui.trace.on || S.ui.view === 'net' || !document.getElementById('gl')) { M.App.render(true); return; }
      const db = document.querySelector('.ptool [data-a="detailSheet"]'); if (db) db.disabled = !id;
      if (!document.querySelector('#gl tr[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]')) reveal(id);
      U.$$('#gl tr[data-id]').forEach((tr) => { const on = tr.getAttribute('data-id') === id; tr.classList.toggle('sel', on); tr.setAttribute('aria-selected', on); });
      const gs = document.getElementById('gsel'), gb = document.querySelector('#gr g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      if (gs) { if (gb) { gs.setAttribute('y', gb.getAttribute('data-y')); gs.removeAttribute('visibility'); } else gs.setAttribute('visibility', 'hidden'); }
      M.Views.detail.refresh();
      quickOpen = null; setTimeout(quickMove, 0);
    },
    after() {
      const gl = document.getElementById('gl'), gr = document.getElementById('gr');
      if (gl && gr) {
        /* l'altezza prima dello scorrimento: senza, le due parti sono alte quanto il contenuto e non scorrono */
        barWidth(); fitHeight();
        let lock = false;
        gl.addEventListener('scroll', () => { if (lock) return; lock = true; gr.scrollTop = gl.scrollTop; lock = false; });
        gr.addEventListener('scroll', () => { if (lock) return; lock = true; gl.scrollTop = gr.scrollTop; lock = false; });
        if (!M.Views.attivita._scrolled || (M.Views.attivita._left && M.Views.attivita._left.id !== S.db.activeProject)) {
          M.Views.attivita._scrolled = true;
          const p = S.P(); const DD = U.dnOf(p.dataDate);
          const dd = gr.querySelector('.gtop .gdd'); if (dd) gr.scrollLeft = Math.max(0, Number(dd.getAttribute('x1')) - gr.clientWidth * 0.35);
          void DD;
        } else if (M.Views.attivita._left && M.Views.attivita._left.id === S.db.activeProject) gr.scrollLeft = M.Views.attivita._left.x; /* la scala riprende da dove era */
        gr.addEventListener('scroll', () => { M.Views.attivita._left = { id: S.db.activeProject, x: gr.scrollLeft }; });
        if (M.Views.attivita._scrollToSel) { M.Views.attivita._scrollToSel = false; const t = M.Views.attivita._topTo; M.Views.attivita._topTo = null; if (t !== null && t !== undefined) { gl.scrollTop = t; gr.scrollTop = t; } const bid = S.ui.sel; requestAnimationFrame(() => showBar(bid)); }
        vScroll(gl);
        /* dopo il ripristino dello scorrimento della pagina le due metà tornano allineate */
        requestAnimationFrame(() => { if (gr.scrollTop !== gl.scrollTop) gr.scrollTop = gl.scrollTop; vUpdate(); });
      }
      fitHeight(); toolOverflow(); M.CellSel.mark();
      /* la barra degli strumenti si ricalcola quando cambia larghezza (pannelli che si aprono, barra laterale) */
      const pt = document.querySelector('.ptool');
      if (pt && window.ResizeObserver) { if (M.Views.attivita._ro) M.Views.attivita._ro.disconnect(); let w0 = 0; M.Views.attivita._ro = new ResizeObserver((en) => { const w = Math.round(en[0].contentRect.width); if (w === w0) return; w0 = w; toolOverflow(); fitHeight(); }); M.Views.attivita._ro.observe(pt); }
      if (gl) { splitter(gl); headDrag(gl); }
      if (gr && M.Gesture) M.Gesture.attach(gr.querySelector(':scope > svg.gantt'));
      if (gl) M.Views.attivita.multi.mark();
      if (S.ui.view === 'net' && M.Views.reticolo.after) M.Views.reticolo.after();
    },
    paste(text) {
      const c = S.ui.cell; const inQ = document.activeElement && document.activeElement.closest && document.activeElement.closest('#gl tr.qrow');
      if (c && !inQ && S.ui.view !== 'net' && (M.CellSel.get().grid === 'prog')) { M.CellSel.paste(text); return; }
      if (S.can('schedule')) M.Paste.open(text, 'activities');
    },
    buildRows, cols, traceInfo, layout,
    ganttSvg(rows) { const ctx = VH.ctx(); const tr = traceInfo(ctx); return ganttHtml(ctx, rows || buildRows(ctx, tr), tr); }
  };

  /* ---------- azioni ---------- */
  Object.assign(M.A, {
    selRow(el, ev) {
      const id = el.getAttribute('data-id');
      const tdc = ev && ev.target && ev.target.closest && ev.target.closest('#gl td[data-col]');
      if (ev && (ev.ctrlKey || ev.metaKey || ev.shiftKey) && tdc && tdc.getAttribute('data-col') !== 'code') return;
      if (ev && (ev.ctrlKey || ev.metaKey) && el.closest('#gl, #gr')) { const m = multi().length ? multi().slice() : S.ui.sel ? [S.ui.sel] : []; const i = m.indexOf(id); if (i >= 0) m.splice(i, 1); else m.push(id); multiSet(m); if (S.ui.sel !== id && i < 0) M.Views.attivita.select(id); return; }
      if (ev && ev.shiftKey && S.ui.sel && el.closest('#gl, #gr')) { const v = visRows(); const a = v.indexOf(S.ui.sel), b = v.indexOf(id); if (a >= 0 && b >= 0) { multiSet(v.slice(Math.min(a, b), Math.max(a, b) + 1)); return; } }
      if (multi().length) multiSet([]);
      if (S.ui.sel === id && !S.ui.trace.on) return; M.Views.attivita.select(id);
    },
    toggleGroup(el, ev) { ev.stopPropagation(); const k = el.getAttribute('data-id'); S.ui.collapsed[k] = !S.ui.collapsed[k]; S.saveUi(); M.App.render(true); },
    /* clic sull'intestazione: crescente, decrescente, nessuno; scrive nel Focus attivo come bozza */
    sortBy(el) { const k = el.getAttribute('data-k'); const s0 = M.Focus.effective().sort || {}; let sort; if (s0.col === k) sort = s0.dir > 0 ? { col: k, dir: -1 } : { col: null, dir: 1 }; else sort = { col: k, dir: 1 }; M.Focus.setDraft({ sort }); },
    tgl(el) { const k = { showBL: 'baseline', showLinks: 'links', showProgLine: 'progLine' }[el.getAttribute('data-k')]; if (!k) return; const g = M.Focus.effective().gantt || {}; M.Focus.setDraft({ gantt: { [k]: !g[k] } }); },
    viewSel(el) { M.App.go('programma', el.getAttribute('data-v') === 'net' ? 'reticolo' : 'gantt'); },
    filterPath(el) { const f = 'path:' + el.getAttribute('data-n'); const fl = M.Focus.effective().filter || {}; M.Focus.setDraft({ filter: { logic: fl.logic || 'E', conds: fl.conds || [], special: fl.special === f ? '' : f } }); refocus('[data-a="critPop"]'); },
    traceToggle() { S.ui.trace.on = !S.ui.trace.on; if (S.ui.trace.on && !S.ui.sel) { const c = S.P().sched; const crit = c && c.paths && c.paths[0]; if (crit) S.ui.sel = crit.members[crit.members.length - 1]; } S.saveUi(); M.App.render(true); },
    addAct() {
      const p = S.P();
      const sel = S.ui.sel && p.activities.find((a) => a.id === S.ui.sel);
      S.mutate((w) => {
        const a = VH.newActivity(w, { wbsId: sel ? sel.wbsId : undefined });
        a.id = U.uid('a');
        w.activities.push(a);
        if (sel) w.rels.push({ id: U.uid('r'), pred: sel.id, succ: a.id, type: 'FS', lag: 0 });
        S.ui.sel = a.id; S.setPref('panels.detail.tab', 'generale', { render: false });
      });
      UI.toast('Attività aggiunta' + (sel ? ' dopo ' + sel.code + ' (FS)' : '') + '.', 'ok', M.Panels.isOpen('detail') ? {} : { action: { label: 'Apri i dettagli', run: () => M.Panels.open('detail') } });
    },
    colsOpen() {
      const l = layout(); const cur = cols().filter((k) => k !== 'level'); const all = VH.fieldsAll();
      UI.modal({ title: 'Colonne della vista "' + l.name + '"', info: 'layout', wide: true, body: '<p class="help">Ogni campo, standard o personalizzato (UDF e codici), può diventare una colonna ed è esportabile in Excel. L\'ordine segue la selezione.</p><div class="colpick">' + Object.entries(all).map(([k, f]) => '<label class="ck' + (ADV_COLS.includes(k) ? ' adv' : '') + '"><input type="checkbox" value="' + k + '"' + (cur.includes(k) ? ' checked' : '') + '> ' + esc(f.label) + '</label>').join('') + '</div>', foot: '<button type="button" class="btn" data-a="colsSaveAs">Salva come nuovo layout</button><button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="colsApply">Applica</button>' });
    },
    colsApply() {
      const l = layout(); const sel = U.$$('.colpick input:checked').map((x) => x.value); const cur = cols().filter((k) => k !== 'level');
      const ordered = cur.filter((k) => sel.includes(k)).concat(sel.filter((k) => !cur.includes(k)));
      void l; UI.closeModal(); M.Focus.setDraft({ cols: ordered });
    },
    colsSaveAs() {
      const sel = U.$$('.colpick input:checked').map((x) => x.value);
      UI.closeModal();
      UI.prompt('Salva come nuovo Focus', 'Nome del Focus', 'Vista ' + ((S.pref('focusPersonal') || []).length + 1), (name) => {
        if (!name) return;
        const f = Object.assign(U.clone(M.Focus.effective()), { id: U.uid('fo'), name, scope: 'personale', builtIn: false, cols: sel });
        S.setPref('focusPersonal', (S.pref('focusPersonal') || []).concat([f]), { render: false });
        M.Focus.apply(f.id);
      });
    },
    exportView() { M.Views.exportActivitiesView(); },
    pasteOpen() { M.Paste.open('', 'activities'); },
    leversOpen() { M.Views.attivita.levers(); },
    traceExport() {
      UI.modal({ title: 'Esporta la catena in Excel', info: 'trace', body: '<p>Colonne: livello, ID, nome, durata, date, float, tipo di legame, lag, margine, tipo di driver, tavole e i campi della vista corrente.</p><div class="acts"><label class="ck"><input type="radio" name="tx" value="back"> Indietro</label><label class="ck"><input type="radio" name="tx" value="fwd"> Avanti</label><label class="ck"><input type="radio" name="tx" value="both" checked> Entrambe</label></div>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="traceExportOk">Esporta</button>' });
    },
    traceExportOk() {
      const mode = (U.$('input[name="tx"]:checked') || {}).value || 'both';
      UI.closeModal();
      const ctx = VH.ctx(); const tr = traceInfo(ctx); if (!tr) return;
      const fields = VH.fieldsAll(); const extra = cols().filter((k) => !['level', 'code', 'name', 'od', 'start', 'finish', 'tf', 'drawings', 'driverType'].includes(k));
      const head = ['Livello', 'ID', 'Nome', 'Durata', 'Inizio', 'Fine', M.L('tf'), 'Tipo legame', M.L('lag'), 'Margine (g)', 'Tipo driver', 'Tavole'].concat(extra.map((k) => fields[k].label));
      const mk = (filt) => {
        const ids = [...tr.levels.entries()].filter(([, v]) => filt(v)).sort((a, b) => a[1] - b[1]);
        const rows = [head.map((h) => ({ v: h, s: 1 }))];
        ids.forEach(([id, lv]) => {
          const a = ctx.byId.get(id); const rel = tr.via.get(id); const rr = rel && ctx.s.rels[rel.id];
          rows.push([lv, a.code, a.name, VH.cellValueForExcel(fields.od, ctx, a), VH.cellValueForExcel(fields.start, ctx, a), VH.cellValueForExcel(fields.finish, ctx, a), VH.cellValueForExcel(fields.tf, ctx, a), rel ? rel.type : '', rel ? rel.lag : '', rr && rr.rf !== null ? rr.rf : '', (ctx.s.acts[id] || {}).driverType || '', fields.drawings.get(ctx, a)].concat(extra.map((k) => VH.cellValueForExcel(fields[k], ctx, a))));
        });
        return rows;
      };
      const sheets = [];
      if (mode !== 'fwd') sheets.push({ name: 'Indietro', rows: mk((v) => v <= 0), freeze: 1, cols: [8, 10, 34, 8, 11, 11, 7, 10, 6, 10, 14, 14] });
      if (mode !== 'back') sheets.push({ name: 'Avanti', rows: mk((v) => v >= 0), freeze: 1, cols: [8, 10, 34, 8, 11, 11, 7, 10, 6, 10, 14, 14] });
      const a = ctx.byId.get(S.ui.sel);
      U.download('Traccia_' + U.slug(a.code) + '_' + mode + '.xlsx', M.Zip.xlsx(sheets));
      UI.toast('Catena esportata.', 'ok');
    }
  });
  Object.assign(M.C, {
    /* scelte rapide: cambiano il Focus attivo come bozza */
    layoutSel(el) { M.Focus.apply(el.value); },
    filterSel(el) { const fl = M.Focus.effective().filter || {}; M.Focus.setDraft({ filter: { logic: fl.logic || 'E', conds: fl.conds || [], special: el.value === 'all' ? '' : el.value } }); },
    groupSel(el) { M.Focus.setDraft({ group: el.value }); },
    zoomSel(el) { M.Views.attivita._scrolled = false; M.Focus.setDraft({ zoom: el.value }); },
    traceOpt(el) { const k = el.getAttribute('data-k'); S.ui.trace[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value; S.saveUi(); M.App.render(true); }
  });
  /* la ricerca è solo quella della barra superiore: il filtro per testo passa dal Focus (M.Views.attivita.textFilter) */

  /* Leve: margini sul secondo vincolo lungo la catena all'indietro */
  M.Views.attivita.levers = function () {
    const ctx = VH.ctx(); const tr = traceInfo(ctx); if (!tr) return;
    const ids = [...tr.levels.entries()].filter(([, v]) => v <= 0).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const rows = ids.map((id) => {
      const a = ctx.byId.get(id), r = ctx.s.acts[id] || {};
      const drv = (r.driverPreds || []).map((pid) => ctx.byId.get(pid).code).join(', ');
      const m = r.margin;
      const lever = r.driverType === 'Legame' && drv ? (m ? 'Accorciando o anticipando ' + drv + ' recuperi al massimo ' + m.days + ' g su ' + a.code + ', poi spinge ' + m.by + '.' : 'Accorciando ' + drv + ' recuperi giorno per giorno: nessun altro vincolo.') : r.driverType === 'Vincolo' ? 'La data è imposta da un vincolo: si sposta solo rinegoziandolo.' : r.driverType === 'Data reale' ? 'Già iniziata: agisci sulla ' + M.Lex.low(M.L('rd')) + '.' : r.driverType === 'Data date' ? 'Il rimanente parte dalla ' + M.Lex.low(M.L('dataDate')) + ': agisci sulla ' + M.Lex.low(M.L('rd')) + '.' : '';
      return '<tr><td class="mono">' + (tr.levels.get(id) || 0) + '</td><td class="mono">' + esc(a.code) + '</td><td>' + esc(a.name) + '</td><td>' + esc(VH.driverLabel(r.driverType)) + '</td><td class="mono">' + esc(drv) + '</td><td class="n">' + (m ? m.days + ' g' : '') + '</td><td>' + esc(m ? m.by : '') + '</td><td>' + esc(lever) + '</td></tr>';
    });
    UI.modal({ title: 'Leve sulla catena di ' + ctx.byId.get(S.ui.sel).code, info: 'levers', xwide: true, body: '<p class="help">Per ogni attività della catena all\'indietro: chi la spinge e quanto margine c\'è prima che diventi spingente il secondo vincolo. Le modifiche fatte in Traccia vanno sempre in anteprima.</p>' + UI.table(['Liv.', 'ID', 'Attività', 'Driver', 'Spinta da', { t: 'Margine', n: 1 }, 'Poi spinge', 'Leva'], rows) });
  };

  /* ---------- Vai a (Ctrl+G) ---------- */
  /* seleziona, centra ed evidenzia un'attività nel Gantt; se il filtro o un gruppo chiuso la nascondono, mostra tutto */
  function focusAct(id) {
    const V = M.Views.attivita;
    const shown = () => { if (!document.querySelector('#gl tr[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]') && (V.rows || []).some((r) => r.a && r.a.id === id)) reveal(id); return document.querySelector('#gl tr[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); };
    S.ui.sel = id; S.saveUi(); V._scrollToSel = true;
    if (!(V.rows || []).some((r) => r.a && r.a.id === id)) { M.Focus.setDraft({ filter: { logic: 'E', conds: [] } }, { render: false }); S.ui.collapsed = {}; if (S.ui.trace.on) S.ui.trace.hide = false; S.saveUi(); }
    M.App.render(true);
    const tr = shown(); if (!tr) return;
    /* la cella attiva va sulla riga trovata: le frecce, F2 e Invio lavorano da lì anche senza mouse */
    if (S.ui.view !== 'net') cellSet(id, (S.ui.cell && S.ui.cell.col) || 'code');
    tr.classList.add('flash'); setTimeout(() => tr.classList.remove('flash'), 2000);
    const gr = document.getElementById('gr'), gb = document.querySelector('#gr g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] rect');
    if (gr && gb) { const x = Number(gb.getAttribute('x')) || 0; gr.scrollLeft = Math.max(0, x - gr.clientWidth * 0.3); }
  }
  function gotoDo(v) {
    const t = String(v || '').trim(); if (!t) return;
    const code = t.split(' - ')[0].trim().toLowerCase();
    const a = S.P().activities.find((x) => x.code.toLowerCase() === code) || S.P().activities.find((x) => x.name.toLowerCase() === t.toLowerCase());
    if (!a) { UI.toast('Nessuna attività con codice ' + t + '.', 'warn'); return; }
    UI.closeModal();
    M.Commands.goThen('programma', 'gantt', () => focusAct(a.id));
  }
  function gotoOpen() {
    const acts = S.P().activities;
    UI.modal({ title: 'Vai a un\'attività', body: '<form id="goto-f" onsubmit="return false"><label class="fld">Codice attività<input class="inp" id="goto-v" list="goto-l" autocomplete="off" placeholder="Es. A1030"></label><datalist id="goto-l">' + acts.map((a) => '<option value="' + esc(a.code + ' - ' + a.name) + '">').join('') + '</datalist></form>',
      foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="gotoGo">Vai</button>',
      after: (w) => { w.querySelector('#goto-f').addEventListener('submit', () => gotoDo(w.querySelector('#goto-v').value)); } });
  }

  /* ---------- Trova e sostituisci (Ctrl+H) ---------- */
  let rp = null;
  const WHERE = [['name', 'Nome'], ['code', 'Codice attività'], ['codes', 'Valori dei codici'], ['udf', 'Campi personalizzati di testo']];
  function rOpts() {
    const v = (id) => (document.getElementById(id) || {});
    return { find: v('rp-f').value || '', repl: v('rp-r').value || '', where: WHERE.filter(([k]) => v('rp-w-' + k).checked).map(([k]) => k), scope: (document.querySelector('input[name="rp-s"]:checked') || {}).value || 'all', mc: !!v('rp-mc').checked, word: !!v('rp-word').checked };
  }
  function scopeIds(scope) {
    const p = S.P();
    if (scope === 'sel') return new Set(S.ui.sel ? [S.ui.sel] : []);
    if (scope === 'focus') { const ctx = VH.ctx(); return new Set(buildRows(ctx, traceInfo(ctx)).filter((r) => !r.g).map((r) => r.a.id)); }
    return new Set(p.activities.map((a) => a.id));
  }
  /* righe di sostituzione: { id, code, field, key, label, before, after, ok, why } */
  function rCompute(o) {
    const p = S.P(), out = [];
    if (!o.find) return out;
    const escRe = o.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(o.word ? '(?<![\\p{L}\\p{N}_])' + escRe + '(?![\\p{L}\\p{N}_])' : escRe, 'gu' + (o.mc ? '' : 'i'));
    const sub = (t) => String(t).replace(re, () => o.repl);
    const ids = scopeIds(o.scope);
    const textUdf = (S.db.udfTypes || []).filter((t) => t.type === 'text');
    p.activities.filter((a) => ids.has(a.id)).forEach((a) => {
      const push = (field, key, label, before) => { if (before === undefined || before === null || before === '') return; const after = sub(before); if (after !== String(before)) out.push({ id: a.id, code: a.code, field, key, label, before: String(before), after, ok: true, why: '' }); };
      if (o.where.includes('name')) push('name', '', 'Nome', a.name);
      if (o.where.includes('code')) push('code', '', 'Codice', a.code);
      if (o.where.includes('codes')) (S.db.codeTypes || []).forEach((t) => push('codes', t.id, 'Codice ' + t.name, (a.codes || {})[t.id]));
      if (o.where.includes('udf')) textUdf.forEach((t) => push('udf', t.id, 'UDF ' + t.name, (a.udf || {})[t.id]));
    });
    /* controlli: codici attività doppi, valori di codice inesistenti */
    const finalCode = new Map(p.activities.map((a) => [a.id, a.code]));
    out.filter((r) => r.field === 'code').forEach((r) => finalCode.set(r.id, r.after));
    const count = new Map(); finalCode.forEach((c) => count.set(c.toLowerCase(), (count.get(c.toLowerCase()) || 0) + 1));
    out.forEach((r) => {
      if (r.field === 'code' && (count.get(r.after.toLowerCase()) > 1 || !r.after.trim())) { r.ok = false; r.why = r.after.trim() ? 'il codice ' + r.after + ' esisterebbe due volte' : 'il codice resterebbe vuoto'; }
      if (r.field === 'codes') { const t = (S.db.codeTypes || []).find((x) => x.id === r.key); if (!t || !(t.values || []).some((x) => x.code === r.after)) { r.ok = false; r.why = 'il valore ' + r.after + ' non esiste nel tipo di codice'; } }
    });
    return out;
  }
  function rPreview() {
    const o = rOpts();
    rp = { o, rows: rCompute(o) };
    const el = document.getElementById('rp-prev'); if (!el) return;
    if (!o.find) { el.innerHTML = '<p class="help">Scrivi il testo da trovare.</p>'; return; }
    const good = rp.rows.filter((r) => r.ok).length;
    el.innerHTML = '<p class="help">' + U.cnt(rp.rows.length, 'sostituzione trovata', 'sostituzioni trovate') + (good < rp.rows.length ? ', ' + U.cnt(rp.rows.length - good, 'rifiutata', 'rifiutate') : '') + '.</p>' +
      UI.table(['', 'Attività', 'Campo', 'Prima', 'Dopo'], rp.rows.map((r, i) => '<tr' + (r.ok ? '' : ' class="muted"') + '><td><input type="checkbox" data-rp="' + i + '"' + (r.ok ? ' checked' : ' disabled') + ' aria-label="Sostituisci in ' + esc(r.code) + '"></td><td class="mono">' + esc(r.code) + '</td><td>' + esc(r.label) + '</td><td><s>' + esc(r.before) + '</s></td><td>' + esc(r.after) + (r.ok ? '' : '<br><span class="chip bad">' + esc(r.why) + '</span>') + '</td></tr>'), { empty: 'Nessuna corrispondenza', cls: 'compact' });
  }
  function rApply() {
    if (!rp || !rp.rows.length) rPreview();
    const pick = rp.rows.filter((r, i) => { const c = document.querySelector('input[data-rp="' + i + '"]'); return r.ok && (!c || c.checked); });
    if (!pick.length) { UI.toast('Nessuna sostituzione da applicare.', 'info'); return; }
    const o = rp.o;
    const done = S.mutate((w) => {
      pick.forEach((r) => {
        const a = w.activities.find((x) => x.id === r.id); if (!a) return;
        if (r.field === 'name' || r.field === 'code') a[r.field] = r.after;
        else if (r.field === 'codes') { a.codes = a.codes || {}; a.codes[r.key] = r.after; }
        else if (r.field === 'udf') { a.udf = a.udf || {}; a.udf[r.key] = r.after; }
      });
    }, { affects: false, origin: 'sostituisci', label: 'Sostituisci \'' + o.find + '\' con \'' + o.repl + '\' (' + pick.length + ')' });
    if (!done) return;
    rp = null; UI.closeModal();
    UI.toast(pick.length === 1 ? '1 sostituzione fatta.' : pick.length + ' sostituzioni fatte.', 'ok', { action: { label: 'Annulla', run: () => S.undoLast() } });
  }
  function replaceOpen() {
    rp = null;
    UI.modal({ title: 'Trova e sostituisci', xwide: true, body: '<div class="grid2"><label class="fld">Trova<input class="inp" id="rp-f" autocomplete="off"></label><label class="fld">Sostituisci con<input class="inp" id="rp-r" autocomplete="off"></label></div>' +
      '<div class="rpopt"><fieldset class="fs"><legend>Dove</legend>' + WHERE.map(([k, t]) => '<label class="ck"><input type="checkbox" id="rp-w-' + k + '"' + (k === 'name' ? ' checked' : '') + '> ' + t + '</label>').join('') + '</fieldset>' +
      '<fieldset class="fs"><legend>Ambito</legend>' + [['all', 'Tutte le attività'], ['focus', 'Focus attivo'], ['sel', 'Selezione']].map(([k, t]) => '<label class="ck"><input type="radio" name="rp-s" value="' + k + '"' + (k === 'all' ? ' checked' : '') + (k === 'sel' && !S.ui.sel ? ' disabled' : '') + '> ' + t + '</label>').join('') + '</fieldset>' +
      '<fieldset class="fs"><legend>Opzioni</legend><label class="ck"><input type="checkbox" id="rp-mc"> Maiuscole e minuscole</label><label class="ck"><input type="checkbox" id="rp-word"> Parola intera</label></fieldset></div>' +
      '<div id="rp-prev"><p class="help">Anteprima: ogni sostituzione si può escludere togliendo la spunta.</p></div>',
      foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button><button type="button" class="btn" data-a="replacePreview">Anteprima</button><button type="button" class="btn-p" data-a="replaceApply"' + (S.can('schedule') ? '' : ' disabled') + '>Sostituisci</button>',
      after: (w) => { w.querySelectorAll('.rpopt input, #rp-f, #rp-r').forEach((x) => x.addEventListener('change', () => { if (rp) rPreview(); })); } });
  }
  Object.assign(M.A, {
    gotoGo() { const i = document.getElementById('goto-v'); gotoDo(i && i.value); },
    replacePreview() { rPreview(); },
    replaceApply() { rApply(); }
  });
  /* filtro per testo (dalla ricerca della barra superiore): condizione "contiene" su codice o nome nella bozza del Focus */
  M.Views.attivita.textFilter = function (text) {
    const fl = M.Focus.effective().filter || {};
    const conds = (fl.conds || []).filter((c) => c.field !== 'testo').concat([{ field: 'testo', op: 'contiene', value: String(text || '') }]);
    M.Focus.setDraft({ filter: { logic: 'E', conds, special: fl.special || '' } });
  };
  M.Views.attivita.focusAct = focusAct;
  M.Views.attivita.replaceRows = rCompute;
  M.Keys.register({ id: 'goto', group: 'Navigazione', label: 'Vai a un\'attività', keys: ['Ctrl+g'], inField: true, when: () => !M.App.isPhone(), run: gotoOpen });
  M.Keys.register({ id: 'replace', group: 'Generale', label: 'Trova e sostituisci', keys: ['Ctrl+h'], inField: true, when: () => !M.App.isPhone(), run: replaceOpen });

  /* ---------- barra dei Focus ---------- */
  const GROUPS = () => [['wbs', M.L('wbs')], ['none', 'Nessuno'], ['path', 'Percorso critico'], ['driverType', 'Tipo di driver'], ['status', 'Stato']].concat((S.db.codeTypes || []).map((t) => ['code_' + t.id, 'Codice ' + t.name]));
  const SPECIALS = (p) => [['', 'Nessuno']].concat(FILTERS.filter(([k]) => k !== 'all')).concat([['la14', 'Look-ahead 2 settimane'], ['la28', 'Look-ahead 4 settimane'], ['warnings', 'Con avvisi del log'], ['mine', 'Modificate da me'], ['moved', 'Spostate dall\'anteprima']])
    .concat(((p.sched || {}).paths || []).map((x) => ['path:' + x.n, 'Percorso critico ' + x.n])).concat((p.drawings || []).map((d) => ['dw:' + d.id, 'Tavola ' + d.code]));
  /* elenco dei Focus (contenuto del selettore "Focus"): un pulsante e un menu per ognuno, riordino trascinando, Salva focus */
  function focusHtml() {
    const act = M.Focus.active(), draft = M.Focus.hasDraft(), tmp = draft && S.ui.focusDraft.tempName;
    const temp = tmp ? '<span class="lz on ftemp" title="Focus temporaneo">' + esc(tmp) + '<button type="button" class="ibx" data-a="focusRevert" aria-label="Togli il Focus temporaneo ' + esc(tmp) + '">' + UI.ic('x', 13) + '</button></span>' : '';
    const chip = (f, i) => {
      const on = f.id === act.id;
      return '<span class="fchip' + (on ? ' on' : '') + '" draggable="true" data-ctx="focus" data-id="' + esc(f.id) + '" data-fid="' + esc(f.id) + '"><button type="button" class="lz' + (on ? ' on' : '') + '" data-a="focusPick" data-id="' + esc(f.id) + '" aria-pressed="' + on + '" title="' + esc(f.name) + '"><i style="background:' + esc(f.color || 'var(--c-1)') + '"></i><span class="fnm">' + esc(f.name) + '</span>' + (on && draft ? '<b class="fdot" title="Modifiche non salvate" aria-label="modifiche non salvate"></b>' : '') + (i < 9 ? '<kbd>' + esc(M.Keys.label('focus' + (i + 1))) + '</kbd>' : '') + '</button>' +
        '<button type="button" class="fmore" data-a="focusMenu" data-id="' + esc(f.id) + '" aria-haspopup="menu" aria-label="Menu del Focus ' + esc(f.name) + '">' + UI.ic('more', 14) + '</button></span>' + (on ? temp : '');
    };
    return '<div class="flist">' + M.Focus.list().map(chip).join('') + '</div><button type="button" class="lz add" data-a="focusSaveNew">' + UI.ic('plus', 13) + 'Salva focus</button>';
  }
  function viewMenu(el) {
    const fc = M.Focus.effective(), g = fc.gantt || {};
    const tg = (k, t) => '<button type="button" class="menuit' + (g[k] ? ' on' : '') + '" role="menuitemcheckbox" aria-checked="' + !!g[k] + '" data-a="viewOpt" data-k="' + k + '">' + t + (g[k] ? UI.ic('check', 15) : '') + '</button>';
    UI.popover(el, '<b class="pt">Visualizza</b>' + tg('baseline', M.L('baseline')) + tg('links', 'Legami') + tg('progLine', 'Linea di avanzamento') + tg('nonWork', 'Giorni non lavorativi') +
      '<label class="fld">Scala del tempo<select class="inp sm" data-c="zoomSel">' + Object.entries(ZOOM).map(([k, v]) => '<option value="' + k + '"' + (fc.zoom === k ? ' selected' : '') + '>' + v.label + '</option>').join('') + '</select></label>' +
      '<label class="fld">Raggruppa<select class="inp sm" data-c="groupSel">' + GROUPS().map(([k, v]) => '<option value="' + k + '"' + (fc.group === k ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>' +
      '<button type="button" class="menuit" data-a="colsOpen">Colonne...</button>' + '<button type="button" class="menuit' + (M.Panels.isOpen('detail') ? ' on' : '') + '" role="menuitemcheckbox" aria-checked="' + M.Panels.isOpen('detail') + '" data-a="detailTgl">Pannello Dettagli <small>' + esc(M.Keys.label('toggleDetail')) + '</small></button>' + (S.can('schedule') ? '<button type="button" class="menuit' + (S.pref('quickLink') !== false ? ' on' : '') + '" role="menuitemcheckbox" aria-checked="' + (S.pref('quickLink') !== false) + '" data-a="quickLinkTgl" title="Riga rapida: la nuova attività si lega fine-inizio all\'ultima del gruppo">Lega le nuove attività alla precedente' + (S.pref('quickLink') !== false ? UI.ic('check', 15) : '') + '</button>' : '') + '<p class="help">Le scelte cambiano il Focus attivo: Salva le rende stabili.</p>');
  }
  function focusMenu(el) {
    const f = M.Focus.get(el.getAttribute('data-id')); if (!f) return;
    const dis = f.builtIn ? ' disabled title="Focus predefinito: duplicalo per cambiarlo"' : (!M.Focus.canScope(f.scope) ? ' disabled title="Il tuo ruolo non permette di cambiarlo"' : '');
    const it = (a, t, d) => '<button type="button" class="menuit" data-a="' + a + '" data-id="' + esc(f.id) + '"' + (d || '') + '>' + t + '</button>';
    UI.popover(el, '<b class="pt">' + esc(f.name) + '</b><p class="small muted">' + esc(f.builtIn ? 'Predefinito' : (M.Focus.SCOPES.find(([k]) => k === f.scope) || [0, ''])[1]) + '</p>' +
      it('focusEdit', f.builtIn ? 'Modifica una copia' : 'Modifica') + it('focusDup', 'Duplica') + it('focusRename', 'Rinomina', dis) +
      (f.builtIn ? '' : '<p class="small muted fsc">Ambito</p>' + M.Focus.SCOPES.map(([k, t]) => '<button type="button" class="menuit' + (f.scope === k ? ' on' : '') + '" data-a="focusScope" data-id="' + esc(f.id) + '" data-v="' + k + '"' + (M.Focus.canScope(k) && M.Focus.canScope(f.scope) ? '' : ' disabled') + '>' + t + '</button>').join('')) +
      it('focusDel', 'Elimina', dis));
  }
  /* finestra: nome, colore, ambito (Salva focus) */
  function saveDialog(title, cb, o) {
    o = o || {};
    UI.modal({ title, body: '<label class="fld">Nome<input class="inp" id="fs-n" value="' + esc(o.name || '') + '"></label><p class="lbl">Colore</p><div class="fcols">' + M.Focus.COLORS.map((c, i) => '<label class="fcol"><input type="radio" name="fs-c" value="' + esc(c) + '"' + ((o.color || M.Focus.COLORS[0]) === c ? ' checked' : '') + '><i style="background:' + esc(c) + '" aria-label="Colore ' + (i + 1) + '"></i></label>').join('') + '</div>' +
      '<label class="fld">Ambito<select class="inp" id="fs-s">' + M.Focus.SCOPES.map(([k, t]) => '<option value="' + k + '"' + ((o.scope || 'personale') === k ? ' selected' : '') + (M.Focus.canScope(k) ? '' : ' disabled') + '>' + t + '</option>').join('') + '</select></label>',
      foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="modalOk">Salva</button>',
      after: (w) => { w.querySelector('[data-a="modalOk"]').addEventListener('click', (e) => { e.stopPropagation(); const name = w.querySelector('#fs-n').value.trim(); if (!name) { UI.toast('Il nome è obbligatorio.', 'warn'); return; } const color = (w.querySelector('input[name="fs-c"]:checked') || {}).value; const scope = w.querySelector('#fs-s').value; UI.closeModal(); cb({ name, color, scope }); }); } });
  }

  /* editor del Focus */
  let ed = null;
  function edConds() {
    const fields = VH.fieldsAll();
    const fopt = (v) => Object.entries(fields).map(([k, f]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(f.label) + '</option>').join('');
    return (ed.filter.conds || []).map((c, i) => '<div class="fcond"><select class="inp sm" data-c="edCond" data-i="' + i + '" data-k="field" aria-label="Campo">' + fopt(c.field) + '</select><select class="inp sm" data-c="edCond" data-i="' + i + '" data-k="op" aria-label="Operatore">' + M.Focus.OPS.map((o) => '<option' + (o === c.op ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>' +
      (['vuoto', 'non vuoto'].includes(c.op) ? '<span></span>' : '<input class="inp sm" data-c="edCond" data-i="' + i + '" data-k="value" value="' + esc(Array.isArray(c.value) ? c.value.join('; ') : c.value === undefined ? '' : c.value) + '" aria-label="Valore" placeholder="' + (c.op === 'tra' ? 'gg/mm/aa; gg/mm/aa' : 'valore') + '">') +
      '<button type="button" class="ibx" data-a="edCondDel" data-i="' + i + '" aria-label="Togli la condizione">' + UI.ic('x', 15) + '</button></div>').join('') || '<p class="help">Nessuna condizione: tutte le attività.</p>';
  }
  function edCols() {
    const all = VH.fieldsAll();
    const order = ed.cols.concat(Object.keys(all).filter((k) => !ed.cols.includes(k) && k !== 'level'));
    return order.filter((k) => all[k]).map((k) => '<li draggable="true" data-k="' + k + '"><span class="og" aria-hidden="true">' + UI.ic('grip', 13) + '</span><label class="ck"><input type="checkbox" data-c="edCol" value="' + k + '"' + (ed.cols.includes(k) ? ' checked' : '') + '> ' + esc(all[k].label) + '</label></li>').join('');
  }
  function edRefresh(part) {
    const el = document.getElementById(part === 'cols' ? 'fe-cols' : 'fe-conds');
    if (el) el.innerHTML = part === 'cols' ? edCols() : edConds();
  }
  function editorOpen(f) {
    ed = U.clone(f);
    ed.filter = Object.assign({ logic: 'E', conds: [], special: '' }, ed.filter || {});
    const p = S.P(), all = VH.fieldsAll(), g = ed.gantt || {};
    const sel = (id, opts, v) => '<select class="inp sm" id="' + id + '">' + opts.map(([k, t]) => '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>';
    const ck = (k, t) => '<label class="ck"><input type="checkbox" id="fe-g-' + k + '"' + (g[k] ? ' checked' : '') + '> ' + t + '</label>';
    UI.modal({ title: 'Focus: ' + ed.name, xwide: true, sticky: true,
      body: '<div class="fed"><div class="fedc"><label class="fld">Nome<input class="inp" id="fe-n" value="' + esc(ed.name) + '"></label><p class="lbl">Colore</p><div class="fcols">' + M.Focus.COLORS.map((c) => '<label class="fcol"><input type="radio" name="fe-c" value="' + esc(c) + '"' + (ed.color === c ? ' checked' : '') + '><i style="background:' + esc(c) + '"></i></label>').join('') + '</div>' +
        '<fieldset class="fs"><legend>Condizioni</legend><div class="seg2"><label class="ck"><input type="radio" name="fe-l" value="E"' + (ed.filter.logic !== 'O' ? ' checked' : '') + '> Tutte (E)</label><label class="ck"><input type="radio" name="fe-l" value="O"' + (ed.filter.logic === 'O' ? ' checked' : '') + '> Almeno una (O)</label></div><div id="fe-conds">' + edConds() + '</div><button type="button" class="btn sm" data-a="edCondAdd">' + UI.ic('plus', 14) + 'Condizione</button>' +
        '<label class="fld">Filtro rapido' + sel('fe-sp', SPECIALS(p), ed.filter.special || '') + '</label></fieldset>' +
        '<div class="grid2"><label class="fld">Raggruppa per' + sel('fe-g', GROUPS(), ed.group) + '</label><label class="fld">Ordina per' + sel('fe-sc', [['', 'Data di inizio']].concat(Object.entries(all).map(([k, x]) => [k, x.label])), (ed.sort || {}).col || '') + sel('fe-sd', [['1', 'Crescente'], ['-1', 'Decrescente']], (ed.sort || {}).dir || 1) + '</label></div>' +
        '<fieldset class="fs"><legend>Gantt</legend><label class="fld">Scala del tempo' + sel('fe-z', Object.entries(ZOOM).map(([k, v]) => [k, v.label]), ed.zoom) + '</label>' + ck('baseline', M.L('baseline')) + ck('links', 'Legami') + ck('progLine', 'Linea di avanzamento') + ck('nonWork', 'Giorni non lavorativi') +
        '<label class="fld">Etichette delle barre' + sel('fe-lb', [['code', 'Codice'], ['name', 'Nome'], ['none', 'Nessuna']], g.labels || 'code') + '</label><label class="fld">Altezza delle righe' + sel('fe-rh', [['normale', 'Normale'], ['compatta', 'Compatta']], g.rowH || 'normale') + '</label></fieldset></div>' +
        '<div class="fedc"><p class="lbl">Colonne (trascina per l\'ordine)</p><ol class="ordl fecl" id="fe-cols">' + edCols() + '</ol></div></div>',
      foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="edSave">Salva e applica</button>',
      after: (w) => {
        const ol = w.querySelector('#fe-cols'); let drag = null;
        ol.addEventListener('dragstart', (e) => { const li = e.target.closest('li'); if (li) { drag = li; li.classList.add('drag'); } });
        ol.addEventListener('dragover', (e) => { if (!drag) return; e.preventDefault(); const li = e.target.closest('li'); if (li && li !== drag) { const r = li.getBoundingClientRect(); ol.insertBefore(drag, e.clientY > r.top + r.height / 2 ? li.nextSibling : li); } });
        ol.addEventListener('dragend', () => { if (drag) drag.classList.remove('drag'); drag = null; ed.cols = [...ol.querySelectorAll('input:checked')].map((x) => x.value); });
      } });
  }
  function edSave() {
    const v = (id) => (document.getElementById(id) || {}).value;
    const c = (id) => !!(document.getElementById(id) || {}).checked;
    const name = (v('fe-n') || '').trim(); if (!name) { UI.toast('Il nome è obbligatorio.', 'warn'); return; }
    ed.name = name;
    ed.color = (document.querySelector('input[name="fe-c"]:checked') || {}).value || ed.color;
    ed.filter.logic = (document.querySelector('input[name="fe-l"]:checked') || {}).value || 'E';
    ed.filter.special = v('fe-sp') || '';
    ed.group = v('fe-g'); ed.sort = { col: v('fe-sc') || null, dir: Number(v('fe-sd')) || 1 }; ed.zoom = v('fe-z');
    ed.cols = [...document.querySelectorAll('#fe-cols input:checked')].map((x) => x.value);
    ed.gantt = Object.assign({}, ed.gantt, { baseline: c('fe-g-baseline'), links: c('fe-g-links'), progLine: c('fe-g-progLine'), nonWork: c('fe-g-nonWork'), labels: v('fe-lb'), rowH: v('fe-rh') });
    if (ed.builtIn) Object.assign(ed, { id: U.uid('fo'), scope: 'personale', builtIn: false });
    if (!M.Focus.save(ed)) return;
    const id = ed.id; ed = null;
    UI.closeModal();
    M.Focus.apply(id);
    UI.toast('Focus salvato.', 'ok');
  }

  Object.assign(M.A, {
    focusPick(el) { M.Focus.apply(el.getAttribute('data-id')); refocus('[data-a="focusPop"]'); },
    /* selettori della barra: Focus e percorsi critici */
    focusPop(el) { pickPop(el, '<b class="pt">Focus ' + UI.i('layout') + '</b>' + focusHtml()); },
    critPop(el) { const ctx = VH.ctx(); if (ctx.s.paths) pickPop(el, '<b class="pt">Percorsi critici: ' + ctx.s.paths.length + ' ' + UI.i('paths') + '</b>' + pathsHtml(ctx)); },
    /* scala del tempo: un livello in più o in meno, oppure scelta dal menu */
    zoomStep(el) { const v = Number(el.getAttribute('data-v')); zoomBy(v); refocus('[data-a="zoomStep"][data-v="' + v + '"]'); },
    zoomMenu(el) { if (UI.popOpenFor(el)) { UI.closePop(); return; } UI.popover(el, '<b class="pt">Scala del tempo</b>' + zoomItems()); },
    zoomSet(el) { zoomTo(el.getAttribute('data-v')); refocus('[data-a="zoomMenu"]'); },
    /* apre la riga rapida nel gruppo */
    quickGroup(el) { quickShow(el.getAttribute('data-id')); },
    /* menu con i tre puntini: comandi che non entrano nella riga, Esporta la vista, Legenda, Stile delle barre */
    progMore(el) {
      if (UI.popOpenFor(el)) { UI.closePop(); return; }
      const hid = [...document.querySelectorAll('.ptool [data-ovf].ovf')].map((b) => '<button type="button" class="menuit" data-a="progOvf" data-v="' + esc(b.getAttribute('data-a')) + '">' + esc(b.getAttribute('aria-label')) + (b.getAttribute('data-kb') ? ' <small>' + esc(b.getAttribute('data-kb')) + '</small>' : '') + '</button>').join('');
      const net = S.ui.view === 'net', zs = document.querySelector('.ptool .zseg'), pd = document.querySelector('.ptool .pdraft.ovf');
      UI.popover(el, '<b class="pt">Altri comandi</b>' + (pd ? '<button type="button" class="menuit" data-a="focusSaveDraft">Salva il Focus</button><button type="button" class="menuit" data-a="focusRevert">Ripristina il Focus</button>' : '') + hid + (zs && !zs.offsetWidth ? '<p class="small muted fsc">Scala del tempo</p>' + zoomItems() + '<p class="small muted fsc">Vista</p>' : '') + '<button type="button" class="menuit" data-a="exportView">Esporta la vista</button>' +
        (net ? '' : '<button type="button" class="menuit" data-a="progLegend">Legenda</button>') +
        (net ? '' : '<button type="button" class="menuit" data-a="barStyles">Stile delle barre</button>'));
    },
    progOvf(el) { const a = el.getAttribute('data-v'); UI.closePop(); const b = document.querySelector('.ptool [data-a="' + a + '"]'); if (b) b.click(); },
    /* comandi al tocco: apre e chiude il foglio dei dettagli */
    detailSheet() { if (S.ui.sel) M.Panels.toggle('detail'); },
    progLegend() { const b = document.querySelector('.ptool [data-a="progMore"]'); const f = M.Views.attivita._legend; if (b && f) UI.popover(b, '<b class="pt">Legenda</b>' + f()); },
    quickLinkTgl() { S.setPref('quickLink', S.pref('quickLink') === false, { render: false }); UI.closePop(); UI.toast(S.pref('quickLink') !== false ? 'Le nuove attività della riga rapida si legano alla precedente.' : 'Le nuove attività della riga rapida non si legano.', 'info'); },
    focusMenu(el) { if (UI.popOpenFor(el)) { UI.closePop(); return; } focusMenu(el); },
    detailTgl() { UI.closePop(); if (!S.ui.sel) { UI.toast('Seleziona un\'attività.', 'info'); return; } M.Panels.toggle('detail'); },
    viewMenu(el) { if (UI.popOpenFor(el)) { UI.closePop(); return; } viewMenu(el); },
    viewOpt(el) { const k = el.getAttribute('data-k'); const g = M.Focus.effective().gantt || {}; M.Focus.setDraft({ gantt: { [k]: !g[k] } }); },
    focusRevert() { M.Focus.clearDraft(); },
    focusSaveNew() {
      const f0 = M.Focus.effective();
      saveDialog('Salva focus', (o) => { const f = Object.assign(U.clone(f0), { id: U.uid('fo'), builtIn: false }, o); if (M.Focus.save(f)) { M.Focus.apply(f.id); UI.toast('Focus "' + f.name + '" salvato.', 'ok'); } }, { name: f0.builtIn ? f0.name + ' (mio)' : f0.name + ' (copia)', color: f0.color });
    },
    focusSaveDraft() {
      const act = M.Focus.active();
      if (act.builtIn) { M.A.focusSaveNew(); return; }
      const f = Object.assign(U.clone(M.Focus.effective()), { id: act.id, scope: act.scope, name: act.name, color: act.color });
      if (M.Focus.save(f)) { M.Focus.clearDraft(); UI.toast('Focus "' + f.name + '" aggiornato.', 'ok'); }
    },
    focusEdit(el) {
      UI.closePop();
      const id = el.getAttribute('data-id'), f = M.Focus.get(id); if (!f) return;
      if (f.builtIn) { const c = M.Focus.duplicate(id); if (!c) return; M.Focus.apply(c.id, { render: false }); M.App.render(true); editorOpen(M.Focus.get(c.id)); UI.toast('Creata la copia personale "' + c.name + '".', 'info'); return; }
      editorOpen(id === S.ui.focusId ? Object.assign(U.clone(M.Focus.effective()), { id: f.id, scope: f.scope }) : f);
    },
    focusDup(el) { UI.closePop(); const c = M.Focus.duplicate(el.getAttribute('data-id')); if (c) { M.Focus.apply(c.id); UI.toast('Creato "' + c.name + '".', 'ok'); } },
    focusRename(el) { UI.closePop(); const f = M.Focus.get(el.getAttribute('data-id')); if (!f || f.builtIn) return; UI.prompt('Rinomina il Focus', 'Nome', f.name, (n) => { if (!n || !n.trim()) return; if (M.Focus.save(Object.assign(U.clone(f), { name: n.trim() }))) M.App.render(true); }); },
    focusScope(el) { UI.closePop(); const f = M.Focus.get(el.getAttribute('data-id')); if (!f || f.builtIn) return; if (M.Focus.save(Object.assign(U.clone(f), { scope: el.getAttribute('data-v') }))) M.App.render(true); },
    focusDel(el) {
      UI.closePop();
      const f = M.Focus.remove(el.getAttribute('data-id')); if (!f) return;
      M.App.render(true);
      UI.toast('Focus "' + f.name + '" eliminato.', 'info', { action: { label: 'Annulla', run: () => { if (M.Focus.save(f)) M.App.render(true); } } });
    },
    edCondAdd() { ed.filter.conds.push({ field: 'tf', op: '<=', value: 0 }); edRefresh('conds'); },
    edCondDel(el) { ed.filter.conds.splice(Number(el.getAttribute('data-i')), 1); edRefresh('conds'); },
    edSave() { edSave(); }
  });
  Object.assign(M.C, {
    edCond(el) { const c = ed.filter.conds[Number(el.getAttribute('data-i'))]; const k = el.getAttribute('data-k'); c[k] = k === 'value' && c.op === 'tra' ? el.value.split(/\s*;\s*/) : el.value; if (k === 'op') edRefresh('conds'); },
    edCol(el) { const k = el.value; ed.cols = ed.cols.filter((x) => x !== k); if (el.checked) { const order = [...document.querySelectorAll('#fe-cols input')].map((x) => x.value); ed.cols = order.filter((x) => x === k || ed.cols.includes(x)); } }
  });
  /* ---------- menu contestuali del Gantt e del reticolo (menu-contestuali.md, sezioni 2 e 3) ---------- */
  const STYLE_COLORS = ['var(--c-1)', 'var(--c-2)', 'var(--c-3)', 'var(--c-4)', 'var(--c-5)', 'var(--c-6)', 'var(--g-actual)', 'var(--g-remaining)', 'var(--g-sub)', 'var(--g-loe)', 'var(--g-baseline)', 'var(--summary)', 'var(--g-crit-1)', 'var(--g-crit-2)'];
  const STYLE_CATS = [['crit', () => M.L('crit')], ['sub', () => M.L('subcrit')], ['done', () => 'Completate'], ['loe', () => M.L('loe', 'esteso')], ['sum', () => M.L('summary')], ['bl', () => M.L('baseline')]];
  /* stile di una barra: prima quello dell'attività (a.style), poi quello della categoria nel Focus attivo */
  function barStyle(a, r, GO) {
    const st = GO.styles || {};
    const cat = a.type === 'wbs' ? 'sum' : a.type === 'loe' ? 'loe' : a.af ? 'done' : r && r.crit ? 'crit' : r && r.sub ? 'sub' : null;
    return Object.assign({}, cat ? st[cat] || {} : {}, a.style || {});
  }
  const actOf = (id) => S.P().activities.find((a) => a.id === id);
  const sel = (id) => { S.ui.sel = id; S.saveUi(); };
  const D = (item, cap) => M.Ctx.deny(item, cap);
  /* apre il pannello dettagli su una scheda e, se indicato, mette il cursore in un campo */
  function panelTab(id, tab, focusSel) {
    sel(id); S.setPref('panels.detail.tab', tab, { render: false }); M.Panels.open('detail'); M.App.render(true);
    if (focusSel) setTimeout(() => { const f = document.querySelector('[data-pbody="detail"] ' + focusSel) || document.querySelector(focusSel); if (f) { f.focus(); if (f.select) f.select(); } }, 80);
  }
  const relOf = (id) => S.P().rels.find((r) => r.id === id);
  const codeOf = (id) => (actOf(id) || {}).code || '';
  const relLabel = (r) => codeOf(r.pred) + ' → ' + codeOf(r.succ);
  function relSet(id, fn, label) { S.mutate((w) => { const r = w.rels.find((x) => x.id === id); if (r) fn(r, w); }, { label, preview: !!S.ui.trace.on }); }
  function relDelete(id) { const r = relOf(id); if (!r) return; UI.closePop(); relPop = null; if (S.mutate((w) => { w.rels = w.rels.filter((x) => x.id !== id); }, { label: 'Elimina legame ' + r.type + ' ' + relLabel(r), preview: !!S.ui.trace.on })) UI.toast('Eliminato il legame ' + relLabel(r), 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } }); }
  function relLag(id) { const r = relOf(id); if (!r) return; UI.prompt(M.L('lag', 'esteso') + ' ' + relLabel(r), 'Giorni lavorativi (anche negativi)', String(r.lag || 0), (v) => { const n = Math.round(U.parseNum(v)); if (Number.isNaN(n)) { UI.toast('Numero non valido.', 'warn'); return; } relSet(id, (x) => { x.lag = n; }, M.L('lag') + ' ' + relLabel(r) + ' ' + (r.lag || 0) + ' → ' + n + ' g'); }); }
  function relMenu(id) {
    const r = relOf(id); if (!r) return [];
    return [D({ label: 'Tipo', sub: ['FS', 'SS', 'FF', 'SF'].map((t) => ({ label: M.L('rel' + t, 'esteso'), checked: r.type === t, run: () => { if (t !== r.type) relSet(id, (x) => { x.type = t; }, 'Legame ' + relLabel(r) + ' ' + r.type + ' → ' + t); } })) }, 'schedule'),
      D({ label: M.L('lag') + '...', run: () => relLag(id) }, 'schedule'), { sep: true },
      { label: 'Vai al predecessore', run: () => goAct(r.pred) }, { label: 'Vai al successore', run: () => goAct(r.succ) }, { sep: true },
      D({ label: 'Elimina legame', icon: 'trash', run: () => relDelete(id) }, 'schedule')];
  }
  function goAct(id) { if (M.App.route().mod === 'programma' && S.ui.view !== 'net') { M.Views.attivita.select(id); const gr = document.getElementById('gr'), b = M.Gesture.barBox(id); if (gr && b) gr.scrollLeft = Math.max(0, b.x1 - gr.clientWidth * 0.3); } else { sel(id); M.App.render(true); } }
  /* clic su un legame: evidenza con predecessore e successore e riquadro con tipo, lag, margine, spingente */
  let relPop = null;
  function relShow(id, el) {
    const r = relOf(id); if (!r) return;
    document.querySelectorAll('.glk.hl, .gb.hl').forEach((x) => x.classList.remove('hl'));
    const q = (s) => document.querySelector(s);
    const ce = (x) => (window.CSS && CSS.escape ? CSS.escape(x) : x);
    [q('.glk[data-rel="' + ce(id) + '"]'), q('#gr g.gb[data-id="' + ce(r.pred) + '"]'), q('#gr g.gb[data-id="' + ce(r.succ) + '"]')].forEach((x) => { if (x) x.classList.add('hl'); });
    const rr = (S.P().sched && S.P().sched.rels || {})[id] || {};
    const dis = S.can('schedule') ? '' : ' disabled';
    relPop = id;
    UI.popover(el, '<b class="pt">Legame ' + esc(relLabel(r)) + '</b><dl class="kv"><dt>Tipo</dt><dd><select class="inp sm" data-c="relType" data-id="' + esc(id) + '"' + dis + '>' + ['FS', 'SS', 'FF', 'SF'].map((t) => '<option value="' + t + '"' + (t === r.type ? ' selected' : '') + '>' + esc(M.L('rel' + t, 'esteso')) + '</option>').join('') + '</select></dd><dt>' + esc(M.L('lag')) + '</dt><dd><input class="inp xs" type="number" value="' + (r.lag || 0) + '" data-c="relLagIn" data-id="' + esc(id) + '"' + dis + '> g</dd><dt>Margine</dt><dd>' + (rr.rf === null || rr.rf === undefined ? '-' : U.int(rr.rf) + ' g') + '</dd><dt>' + esc(M.L('driving')) + '</dt><dd>' + (rr.driving ? 'sì' : 'no') + '</dd></dl>' + (S.can('schedule') ? '<button type="button" class="btn-d sm" data-a="relDelG" data-id="' + esc(id) + '">' + UI.ic('trash', 15) + 'Elimina <kbd>Canc</kbd></button>' : ''));
  }
  /* Lega a...: il cursore diventa un mirino, il clic su un'altra barra crea il legame */
  let aim = null;
  function aimEnd() { aim = null; document.body.classList.remove('gaim'); M.Keys.release(); }
  function linkAim(from) {
    aim = { from }; document.body.classList.add('gaim');
    M.Keys.capture((k) => { if (k.key === 'Escape') { k.preventDefault(); aimEnd(); UI.toast('Lega a... annullato.', 'info'); } });
    UI.toast('Lega ' + codeOf(from) + ' a...: clic sulla barra di arrivo, Esc annulla.', 'info');
  }
  document.addEventListener('click', (ev) => {
    if (!aim) return;
    const g = ev.target.closest && ev.target.closest('#gr g.gb[data-id], #gl tr.ar[data-id], #netsvg g.nb[data-id]');
    ev.preventDefault(); ev.stopPropagation();
    const from = aim.from; aimEnd();
    if (!g) { UI.toast('Lega a... annullato.', 'info'); return; }
    M.Gesture.linkTo(from, g.getAttribute('data-id'));
  }, true);
  /* solo la catena dell'attività, come Focus temporaneo */
  function chainOnly(id) {
    const ctx = VH.ctx(); if (!ctx.s.rels) { UI.toast('Lancia F9 prima.', 'info'); return; }
    const t = CPM.trace(ctx.p, ctx.s, id, { depth: Number(S.ui.trace.depth) || 6 });
    M.Focus.setDraft({ tempName: 'Catena di ' + codeOf(id), filter: { logic: 'E', conds: [], special: 'ids:' + [...t.levels.keys()].join(',') } });
  }
  /* finestra dello stile: di una barra (a.style) o delle barre per categoria (Focus attivo, come bozza) */
  function styleBody(st, withLabel) {
    const sw = '<div class="stsw" role="radiogroup" aria-label="Colore"><label title="Predefinito"><input type="radio" name="st-c" value=""' + (!st.color ? ' checked' : '') + '><i class="none"></i></label>' + STYLE_COLORS.map((c) => '<label title="' + esc(c.replace(/var\(--|\)/g, '')) + '"><input type="radio" name="st-c" value="' + esc(c) + '"' + (st.color === c ? ' checked' : '') + '><i style="background:' + c + '"></i></label>').join('') + '</div>';
    const rd = (n, opts, v) => '<div class="seg2">' + opts.map(([k, t]) => '<label class="ck"><input type="radio" name="' + n + '" value="' + k + '"' + ((v || opts[0][0]) === k ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div>';
    return '<p class="lbl">Colore</p>' + sw + '<p class="lbl">Forma</p>' + rd('st-s', [['piena', 'Piena'], ['contorno', 'A contorno'], ['sottile', 'Sottile']], st.shape) + (withLabel ? '<p class="lbl">Etichetta</p>' + rd('st-l', [['', 'Come il Focus'], ['none', 'Nessuna'], ['code', 'Codice'], ['name', 'Nome'], ['dates', 'Date']], st.label || '') : '');
  }
  function styleRead() { const v = (n) => { const e = document.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : ''; }; const o = { color: v('st-c'), shape: v('st-s'), label: v('st-l') }; Object.keys(o).forEach((k) => { if (!o[k] || (k === 'shape' && o[k] === 'piena')) delete o[k]; }); return o; }
  function styleOne(id) {
    const a = actOf(id); if (!a) return;
    UI.modal({ title: 'Stile di ' + a.code, body: styleBody(a.style || {}, true), foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn" data-a="styleOneReset" data-id="' + esc(id) + '">Predefinito</button><button type="button" class="btn-p" data-a="styleOneOk" data-id="' + esc(id) + '">Applica</button>' });
  }
  M.A.barStyles = function () { UI.closePop(); styleCats(); };
  function styleCats() {
    const cur = (M.Focus.effective().gantt || {}).styles || {};
    const cat = S.ui.styleCat || 'crit';
    UI.modal({ title: 'Stile delle barre', body: '<label class="fld">Categoria<select class="inp" data-c="styleCat">' + STYLE_CATS.map(([k, t]) => '<option value="' + k + '"' + (k === cat ? ' selected' : '') + '>' + esc(t()) + '</option>').join('') + '</select></label><div id="st-body">' + styleBody(cur[cat] || {}, false) + '</div><p class="help">Lo stile va nel Focus attivo come modifica da salvare.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button><button type="button" class="btn-p" data-a="styleCatOk">Applica</button>' });
  }
  /* scala del tempo che fa stare tutto il programma (o la selezione) nella larghezza visibile */
  function fitZoom(days, frac) {
    const gr = document.getElementById('gr'); const w = (gr ? gr.clientWidth : 900) * (frac || 1);
    const k = Object.keys(ZOOM).find((z) => days * ZOOM[z].px <= w) || 'year';
    M.Views.attivita._scrolled = frac ? true : false;
    M.Focus.setDraft({ zoom: k });
    return k;
  }
  function fitSel() {
    const id = S.ui.sel; const r = id && (S.P().sched && S.P().sched.acts || {})[id]; if (!r) { UI.toast('Seleziona un\'attività.', 'info'); return; }
    const a = actOf(id); const s0 = a && a.as ? U.dnOf(a.as) : r.es;
    fitZoom(Math.max(7, r.ef - s0), 0.6);
    const gr = document.getElementById('gr'), g = M.Views.attivita.geom;
    if (gr && g) gr.scrollLeft = Math.max(0, (s0 - g.t0) * g.px - gr.clientWidth * 0.2);
  }
  function goDD() { const gr = document.getElementById('gr'); const dd = gr && gr.querySelector('.gtop .gdd'); if (dd) gr.scrollLeft = Math.max(0, Number(dd.getAttribute('x1')) - gr.clientWidth * 0.35); }
  const gopt = (k, v) => M.Focus.setDraft({ gantt: { [k]: v } });
  function actMenu(id, el, ev, base, where) {
    const a = actOf(id); if (!a) return base ? base(el, ev) : [];
    const mm = M.Views.attivita.multi; const ms = Array.isArray(S.ui.multi) ? S.ui.multi : [];
    if (where === 'gantt' && ms.length > 1 && ms.includes(id)) {
      const st = (k, t) => D({ label: t, run: () => M.A.mSet({ getAttribute: () => k }) }, 'schedule');
      return [{ label: ms.length + ' righe selezionate', disabled: true, reason: '' }, { sep: true }, D({ label: 'Collega in sequenza', action: 'link', run: mm.linkSeq }, 'schedule'), D({ label: 'Scollega', action: 'unlink', run: mm.unlinkSel }, 'schedule'),
        st('wbs', 'Imposta ' + M.L('wbs') + '...'), st('cal', 'Imposta calendario...'), st('code', 'Imposta codice...'), st('cstr', 'Imposta ' + M.Lex.low(M.L('cstr')) + '...'), { label: 'Esporta selezione', run: () => M.A.mExport() }, { sep: true }, D({ label: 'Elimina', icon: 'trash', action: 'delete', run: mm.delSel }, 'schedule')];
    }
    const started = !!a.as && !a.af;
    const hasRel = S.P().rels.some((r) => r.pred === id || r.succ === id);
    const b = base ? base(el, ev) : [];
    const items = [{ label: 'Informazioni attività', action: 'info', run: () => panelTab(id, a.as ? 'stato' : 'legami') }, { sep: true },
      D({ label: 'Lega a...', run: () => linkAim(id) }, 'schedule'),
      D({ label: 'Scollega', disabled: !hasRel, reason: 'Nessun legame', run: () => S.mutate((w) => { w.rels = w.rels.filter((r) => r.pred !== id && r.succ !== id); }, { label: 'Scollega ' + a.code, preview: !!S.ui.trace.on }) }, 'schedule'),
      D({ label: 'Aggiungi predecessore', run: () => panelTab(id, 'legami', '#reladd-pred') }, 'schedule'),
      D({ label: 'Aggiungi successore', run: () => panelTab(id, 'legami', '#reladd-succ') }, 'schedule'),
      D({ label: 'Inserisci attività sotto', icon: 'plus', run: () => { sel(id); M.A.addAct(); } }, 'schedule'),
      D({ label: M.L('cstr') + '...', run: () => panelTab(id, 'stato', 'select[data-k="cstrT"]') }, 'schedule')];
    if (started) items.push(D({ label: M.L('susp') + '...', run: () => panelTab(id, 'stato', 'input[data-k="suspTo"]') }, 'progress'), D({ label: 'Dividi attività', run: () => M.Views.detail.split(id) }, 'schedule'));
    items.push(D({ label: 'Assegna risorsa', run: () => { panelTab(id, 'costi'); setTimeout(() => { if (M.A.asgAdd) M.A.asgAdd(); }, 120); } }, 'schedule'),
      D({ label: 'Aggiorna avanzamento', run: () => panelTab(id, 'stato', a.as ? 'input[data-k="pct"], input[data-k="rd"]' : 'input[data-k="started"]') }, 'progress'), { sep: true },
      { label: 'Traccia da qui', icon: 'trace', action: 'trace', run: () => { sel(id); if (!S.ui.trace.on) M.A.traceToggle(); else M.App.render(true); } },
      { label: 'Mostra solo la catena', run: () => chainOnly(id) });
    if (where === 'net') items.push({ label: 'Centra la catena', run: () => { sel(id); S.ui.net.scope = 'sel'; S.ui.net.view = { x: 0, y: 0 }; M.Views.reticolo._center = true; S.saveUi(); M.App.render(true); } });
    const open = b.filter((x) => !x.sep && x.label !== 'Copia ID');
    const copy = b.find((x) => x.label === 'Copia ID');
    items.push({ sep: true }, ...open, { label: 'Aggiungi ai Preferiti', disabled: true, reason: 'I Preferiti raccolgono pagine: per tornare all\'attività usa Apri in... o un Focus' });
    if (copy) items.push(copy);
    items.push(D({ label: 'Duplica', icon: 'copy', run: () => { sel(id); M.A.actDup(); } }, 'schedule'), D({ label: 'Elimina', icon: 'trash', run: () => { sel(id); M.A.actDel(); } }, 'schedule'), { sep: true },
      { label: 'Stile di questa barra...', run: () => styleOne(id) });
    return items;
  }
  const baseAct = M.Ctx.get('act');
  M.Ctx.register('act', (el, ev) => {
    const id = el.getAttribute('data-id');
    const tdr = ev && ev.target && ev.target.closest && ev.target.closest('#gl td[data-col]');
    if (tdr && M.CellSel.count() > 1 && M.CellSel.has(id, tdr.getAttribute('data-col'))) return M.Views.attivita.rangeMenu();
    if (el.closest('#gw')) return actMenu(id, el, ev, baseAct, 'gantt');
    if (el.closest('#netw')) return actMenu(id, el, ev, baseAct, 'net');
    return baseAct ? baseAct(el, ev) : [];
  });
  M.Ctx.register('rel', (el) => relMenu(el.getAttribute('data-id')));
  M.Ctx.register('gantt-area', () => {
    const fc = M.Focus.effective(), g = fc.gantt || {};
    const ck = (k, t) => ({ label: t, checked: !!g[k], run: () => gopt(k, !g[k]) });
    return [{ label: 'Scala del tempo', sub: Object.entries(ZOOM).map(([k, v]) => ({ label: v.label, checked: (fc.zoom || 'month') === k, run: () => M.C.zoomSel({ value: k }) })) },
      { label: 'Adatta al programma', run: () => { const gm = M.Views.attivita.geom; if (gm) fitZoom(gm.days * 0.92); } },
      { label: 'Adatta alla selezione', action: 'fit', disabled: !S.ui.sel, reason: 'Nessuna attività selezionata', run: fitSel },
      { label: 'Vai alla ' + M.Lex.low(M.L('dataDate')), action: 'gotoDD', run: goDD }, { sep: true },
      ck('baseline', 'Mostra ' + M.Lex.low(M.L('baseline'))), ck('links', 'Mostra legami'), ck('progLine', 'Mostra linea di avanzamento'), ck('nonWork', 'Mostra giorni non lavorativi'),
      { label: 'Etichette delle barre', sub: [['none', 'Nessuna'], ['code', 'Codice'], ['name', 'Nome'], ['dates', 'Date']].map(([k, t]) => ({ label: t, checked: (g.labels || 'code') === k, run: () => gopt('labels', k) })) },
      { label: 'Altezza delle righe', sub: [['compatta', 'Compatta'], ['normale', 'Normale'], ['ampia', 'Ampia']].map(([k, t]) => ({ label: t, checked: (g.rowH || 'normale') === k, run: () => gopt('rowH', k) })) },
      { label: 'Griglia', sub: [['nessuna', 'Nessuna'], ['mesi', 'Mesi'], ['settimane', 'Settimane']].map(([k, t]) => ({ label: t, checked: (g.grid || (fc.zoom === 'week' || fc.zoom === 'day' ? 'settimane' : 'mesi')) === k, run: () => gopt('grid', k) })) },
      { label: 'Stile delle barre...', run: styleCats }, { sep: true },
      { label: 'Salva come Focus...', run: () => M.A.focusSaveNew() },
      { label: 'Stampa quest\'area', icon: 'print', action: 'print', run: () => M.Views.printCurrent('gantt') },
      { label: 'Esporta immagine', icon: 'image', run: () => M.A.ganttPng() }];
  });
  M.Ctx.register('gantt-time', () => {
    const fc = M.Focus.effective(), g = fc.gantt || {};
    const BANDS = [['year', 'Anni e semestri'], ['quarter', 'Anni e trimestri'], ['month', 'Anni e mesi'], ['week', 'Mesi e settimane'], ['day', 'Mesi e giorni']];
    return [{ label: 'Unità della fascia superiore e inferiore', sub: BANDS.map(([k, t]) => ({ label: t, checked: (fc.zoom || 'month') === k, run: () => M.C.zoomSel({ value: k }) })) },
      { label: 'Formato delle date', sub: [['lettere', 'Mesi in lettere (Gen)'], ['numeri', 'Mesi in numeri (01)']].map(([k, t]) => ({ label: t, checked: (g.dateFmt || 'lettere') === k, run: () => gopt('dateFmt', k) })) },
      { label: 'Evidenzia la ' + M.Lex.low(M.L('dataDate')), checked: g.ddLine !== false, run: () => gopt('ddLine', g.ddLine === false) },
      { label: 'Evidenzia oggi', checked: !!g.today, run: () => gopt('today', !g.today) }];
  });
  M.Ctx.register('col', (el) => {
    const k = el.getAttribute('data-k'); const fc = M.Focus.effective(); const f = VH.fieldsAll()[k] || { label: k };
    const grp = GROUPS().find(([g]) => g === k);
    return [{ label: 'Ordina crescente', checked: (fc.sort || {}).col === k && (fc.sort || {}).dir > 0, run: () => M.Focus.setDraft({ sort: { col: k, dir: 1 } }) },
      { label: 'Ordina decrescente', checked: (fc.sort || {}).col === k && (fc.sort || {}).dir < 0, run: () => M.Focus.setDraft({ sort: { col: k, dir: -1 } }) },
      { label: 'Filtra per valore...', run: () => valuesFilter(k) },
      { label: 'Raggruppa per questa colonna', disabled: !grp, reason: 'Si raggruppa per WBS, percorso, tipo di driver, stato e codici', run: () => M.Focus.setDraft({ group: k }) },
      { label: 'Adatta la larghezza', run: () => { const cells = [...document.querySelectorAll('#gl .gt')].length ? [...document.querySelectorAll('#gl .gt tr')].map((tr) => tr.children[[...el.parentNode.children].indexOf(el)]).filter(Boolean) : []; const cv = document.createElement('canvas').getContext('2d'); cv.font = getComputedStyle(el).font; const w = Math.min(420, Math.max(40, ...cells.map((c) => cv.measureText(c.textContent).width + 18))); M.Focus.setDraft({ widths: Object.assign({}, fc.widths || {}, { [k]: Math.round(w) }) }); } },
      { label: 'Nascondi la colonna', disabled: k === 'code' || k === 'name', reason: 'Codice e nome restano sempre', run: () => M.Focus.setDraft({ cols: cols().filter((x) => x !== k && x !== 'level') }) },
      { sep: true }, { label: 'Colonne...', run: () => M.A.colsOpen() }];
  });
  M.Ctx.register('grp', (el) => {
    const gid = el.getAttribute('data-id'); const wid = gid.indexOf('w:') === 0 && gid !== 'w:none' ? gid.slice(2) : null;
    const ctx = VH.ctx(); const rows = buildRows(ctx, traceInfo(ctx)).filter((r) => r.g);
    const items = [{ label: S.ui.collapsed[gid] ? 'Espandi' : 'Comprimi', run: () => { S.ui.collapsed[gid] = !S.ui.collapsed[gid]; S.saveUi(); M.App.render(true); } },
      { label: 'Comprimi tutto', run: () => { rows.forEach((r) => { S.ui.collapsed[r.id] = true; }); S.saveUi(); M.App.render(true); } },
      { label: 'Espandi tutto', run: () => { S.ui.collapsed = {}; S.saveUi(); M.App.render(true); } }];
    if (wid) {
      items.push(D({ label: 'Nuova attività in questo gruppo', icon: 'plus', run: () => { let nid = null; const code = VH.newActivity(S.P()).code; S.mutate((w) => { const a = VH.newActivity(w, { wbsId: wid }); w.activities.push(a); nid = a.id; }, { label: 'Nuova attività ' + code, preview: !!S.ui.trace.on }); if (nid) panelTab(nid, 'generale', 'input[data-k="name"]'); } }, 'schedule'));
      const wb = M.Ctx.get('wbs'); if (wb) { const fake = { getAttribute: (x) => (x === 'data-id' ? wid : null) }; const o = wb(fake).filter((x) => !x.sep); if (o.length) items.push({ sep: true }, ...o); }
    }
    return items;
  });
  /* tasti del Gantt: Adatta alla selezione, Vai alla data date, Canc sul legame scelto */
  const onG = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub !== 'schedulazione' && S.ui.view !== 'net'; };
  M.Keys.register({ id: 'fit', group: 'Programma', label: 'Adatta alla selezione', keys: ['Maiusc+f'], when: onG, run: fitSel });
  M.Keys.register({ id: 'gotoDD', group: 'Navigazione', label: 'Vai alla data date', keys: ['d'], when: onG, run: goDD });
  M.Keys.register({ id: 'pan', group: 'Programma', label: 'Panoramica: tieni premuto e trascina', keys: [' '], when: onG, run: () => M.Gesture.spaceDown() });
  M.Keys.register({ id: 'relDelete', group: 'Programma', label: 'Elimina il legame scelto', keys: ['Delete'], first: true, when: () => !!relPop && !!document.querySelector('.pop [data-a="relDelG"]'), run: () => relDelete(relPop) });
  Object.assign(M.A, {
    relSel(el, ev) { if (ev) ev.stopPropagation(); relShow(el.getAttribute('data-id'), el); },
    relDelG(el) { relDelete(el.getAttribute('data-id')); },
    styleOneOk(el) { const id = el.getAttribute('data-id'); const st = styleRead(); delete st.label; const lab = (document.querySelector('input[name="st-l"]:checked') || {}).value; if (lab) st.label = lab; UI.closeModal(); S.mutate((w) => { const a = w.activities.find((x) => x.id === id); if (!a) return; if (Object.keys(st).length) a.style = st; else delete a.style; }, { affects: false, label: 'Stile della barra ' + codeOf(id) }); },
    styleOneReset(el) { const id = el.getAttribute('data-id'); UI.closeModal(); S.mutate((w) => { const a = w.activities.find((x) => x.id === id); if (a) delete a.style; }, { affects: false, label: 'Stile della barra ' + codeOf(id) }); },
    styleCatOk() { const cat = S.ui.styleCat || 'crit'; const st = styleRead(); delete st.label; const cur = Object.assign({}, (M.Focus.effective().gantt || {}).styles || {}); if (Object.keys(st).length) cur[cat] = st; else delete cur[cat]; UI.closeModal(); gopt('styles', cur); }
  });
  Object.assign(M.C, {
    relType(el) { const id = el.getAttribute('data-id'), r = relOf(id); if (!r || r.type === el.value) return; const t = el.value; UI.closePop(); relSet(id, (x) => { x.type = t; }, 'Legame ' + relLabel(r) + ' ' + r.type + ' → ' + t); },
    relLagIn(el) { const id = el.getAttribute('data-id'), r = relOf(id); const n = Math.round(Number(el.value) || 0); if (!r || n === (r.lag || 0)) return; UI.closePop(); relSet(id, (x) => { x.lag = n; }, M.L('lag') + ' ' + relLabel(r) + ' ' + (r.lag || 0) + ' → ' + n + ' g'); },
    styleCat(el) { S.ui.styleCat = el.value; S.saveUi(); const cur = (M.Focus.effective().gantt || {}).styles || {}; const b = document.getElementById('st-body'); if (b) b.innerHTML = styleBody(cur[el.value] || {}, false); }
  });
  /* ---------- tabella come un foglio: cella attiva e modifica nelle celle ---------- */
  let editing = null; /* { id, col, td, inp } */
  const cellSel = (id, col) => '#gl tr.ar[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] td[data-col="' + col + '"]';
  function cellMark() {
    document.querySelectorAll('#gl td[data-on]').forEach((x) => x.removeAttribute('data-on'));
    const c = S.ui.cell; if (!c) return;
    const td = document.querySelector(cellSel(c.id, c.col)); if (td) { td.setAttribute('data-on', '1'); td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    /* tablet: maniglia della cella attiva, da trascinare per l'intervallo */
    document.querySelectorAll('#gl .chdl').forEach((x) => x.remove());
    if (td && M.App.isTablet() && !td.classList.contains('cedit')) td.insertAdjacentHTML('beforeend', '<i class="chdl" data-chdl aria-hidden="true" title="Trascina per selezionare un intervallo"></i>');
  }
  function cellSet(id, col) { S.ui.cell = { id, col }; if (S.ui.sel !== id) M.Views.attivita.select(id); else S.saveUi(); M.CellSel.one('prog', { id, k: col }); cellMark(); }
  /* perché una cella non si modifica */
  function roWhy(col, a) { const f = VH.fieldsAll()[col] || {}; const e = f.edit; const why = e && e.when && !e.when(a) ? e.whyNot || 'non si modifica per questa attività' : f.ro || 'calcolato: non si modifica'; return (f.label || col) + ': ' + why + '.'; }
  const editOf = (col, a) => { const f = VH.fieldsAll()[col]; const e = f && f.edit; return e && (!e.when || e.when(a)) ? e : null; };
  function visRows() { return (M.Views.attivita.rows || []).filter((r) => r.a).map((r) => r.a.id); }
  function cellMove(dr, dc) {
    const c = S.ui.cell; if (!c) return false;
    const cs = cols(); const ids = visRows();
    const i = Math.max(0, ids.indexOf(c.id)), j = Math.max(0, cs.indexOf(c.col));
    const ni = U.clamp(i + dr, 0, ids.length - 1), nj = U.clamp(j + dc, 0, cs.length - 1);
    cellSet(ids[ni], cs[nj]); return true;
  }
  function cellEdit(first) {
    const c = S.ui.cell; if (!c || editing) return false;
    const ctx = VH.ctx(); const a = ctx.byId.get(c.id); if (!a) return false;
    const e = editOf(c.col, a);
    if (!e) { UI.toast(roWhy(c.col, a), 'info'); return false; }
    if (S.deny(M.Views.detail.fieldCap(e.key || c.col))) return false;
    const td = document.querySelector(cellSel(c.id, c.col)); if (!td) return false;
    let v = e.value(ctx, a); v = v === undefined || v === null ? '' : v;
    let html;
    if (e.type === 'select') html = '<select class="cin">' + e.options(ctx).map(([k, l]) => '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    else {
      const val = first !== undefined ? first : e.type === 'date' ? (v ? U.isoOf(U.parseDate(v)) : '') : String(v);
      html = '<input class="cin" type="' + (e.type === 'date' && first === undefined ? 'date' : 'text') + '"' + (e.type === 'number' ? ' inputmode="decimal"' : '') + (e.codes ? ' list="dl-codes"' : '') + ' value="' + esc(val) + '">' + (e.codes ? '<datalist id="dl-codes">' + ctx.p.activities.map((x) => '<option value="' + esc(x.code) + '">').join('') + '</datalist>' : '');
    }
    td.classList.add('cedit'); td.innerHTML = html;
    const inp = td.querySelector('.cin');
    editing = { id: c.id, col: c.col, td, inp, e };
    inp.focus();
    if (first === undefined && inp.select) inp.select();
    else if (inp.setSelectionRange) { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (er) { /* */ } }
    return true;
  }
  function cellCancel() { if (!editing) return; editing = null; M.App.render(true); }
  /* conferma: d = direzione dopo la conferma ([righe, colonne]) */
  function cellOk(dr, dc) {
    if (!editing) return;
    const ed = editing; const v = ed.inp.value;
    const r = M.Views.attivita.cellCommit(ed.id, ed.col, v);
    if (r) { ed.td.classList.add('cerr'); ed.inp.setAttribute('aria-invalid', 'true'); ed.inp.title = r; let m = ed.td.querySelector('.cmsg'); if (!m) { m = document.createElement('span'); m.className = 'cmsg'; ed.td.appendChild(m); } m.textContent = r; ed.inp.focus(); return; }
    editing = null;
    M.App.render(true);
    cellMove(dr || 0, dc || 0);
  }
  /* applica il valore di una cella: null se fatto, altrimenti il motivo */
  M.Views.attivita.cellCommit = function (id, col, v) {
    const p = S.P(); const a = p.activities.find((x) => x.id === id); if (!a) return 'Attività inesistente.';
    const e = editOf(col, a); if (!e) return 'Questa cella non si modifica.';
    /* data calcolata confermata senza cambiarla: non è una modifica */
    if (e.done && v && U.parseDate(v) === U.parseDate(e.value(VH.ctx(), a))) return null;
    const err = e.check(p, a, v); if (err) return err;
    const key = e.key || col;
    if (M.Views.detail.fieldWarn && e.key) M.Views.detail.fieldWarn(p, key, v);
    let e2 = null;
    const ok = S.mutate((w) => { const x = w.activities.find((y) => y.id === id); if (x) e2 = e.apply(w, x, v); }, { origin: 'manuale', cap: M.Views.detail.fieldCap(key), affects: M.Views.detail.fieldAffects(key), preview: !!S.ui.trace.on });
    if (!e2 && ok && e.done) UI.toast(e.done(S.P(), S.P().activities.find((x) => x.id === id)), 'info', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } });
    return e2 || (ok ? null : 'Modifica non permessa.');
  };
  M.Views.attivita.cellMove = cellMove;
  M.Views.attivita.cellEdit = cellEdit;
  M.Views.attivita.editing = () => !!editing;

  /* ---------- intervalli di celle (M.CellSel, tabella "prog") ---------- */
  const PG = 'prog';
  const tdOf = (id, k) => document.querySelector(cellSel(id, k));
  /* valori da incollare nelle scelte: chiave, etichetta o prima parola (es. "SNET 03/03/27") */
  function optionFor(e, ctx, v) {
    const opts = e.options(ctx); const s0 = String(v || '').trim(); if (!s0) return '';
    const low = s0.toLowerCase(), first = s0.split(/\s+/)[0].toLowerCase();
    const hit = opts.find(([k]) => String(k) === s0) || opts.find(([, l]) => String(l).toLowerCase() === low) || opts.find(([, l]) => String(l).toLowerCase().startsWith(low + ' ')) || opts.find(([k, l]) => String(k).toLowerCase() === first || String(l).split(/\s+/)[0].toLowerCase() === low);
    return hit ? hit[0] : null;
  }
  /* applica valori a più celle in una sola modifica: { done, skipped: [{ id, k, why }] } */
  function applyCells(list, label) {
    const ctx = VH.ctx(); const p = ctx.p; const f = VH.fieldsAll();
    const skipped = []; const ok = [];
    list.forEach((t) => {
      const a = ctx.byId.get(t.id); if (!a) return;
      const e = editOf(t.k, a);
      if (!e) { skipped.push({ id: t.id, k: t.k, why: roWhy(t.k, a) }); return; }
      const key = e.key || t.k;
      const lk = S.lock(M.Views.detail.fieldCap(key)); if (lk) { skipped.push({ id: t.id, k: t.k, why: S.lockText(lk) }); return; }
      let v = t.v;
      if (e.type === 'select') { const o = optionFor(e, ctx, v); if (o === null) { skipped.push({ id: t.id, k: t.k, why: (f[t.k] || {}).label + ': valore "' + v + '" non riconosciuto' }); return; } v = o; }
      ok.push({ id: t.id, k: t.k, v, e, key });
    });
    let done = 0;
    if (ok.length) {
      const caps = new Set(ok.map((x) => M.Views.detail.fieldCap(x.key)));
      const res = S.mutate((w) => {
        ok.forEach((x) => {
          const a = w.activities.find((y) => y.id === x.id); if (!a) return;
          const err = x.e.check(w, a, x.v) || x.e.apply(w, a, x.v);
          if (err) skipped.push({ id: x.id, k: x.k, why: err }); else done++;
        });
      }, { origin: 'incolla', label: (label || 'Incolla') + ' ' + ok.length + (ok.length === 1 ? ' cella' : ' celle'), cap: caps.has('schedule') ? 'schedule' : 'progress', preview: !!S.ui.trace.on });
      if (!res) { done = 0; }
      M.App.render(true);
    }
    return { done, skipped };
  }
  function reportCells(r, verb) {
    const n = r.done, k = r.skipped.length;
    const msg = (n === 1 ? verb[0] + ' 1 cella' : verb[1] + ' ' + n + ' celle') + (k ? ', ' + k + (k === 1 ? ' saltata' : ' saltate') : '') + '.';
    const acts = [];
    if (k) acts.push({ label: 'Dettagli', run: () => { const ctx = VH.ctx(); const f = VH.fieldsAll(); UI.modal({ title: 'Celle saltate', body: UI.table(['Attività', 'Colonna', 'Motivo'], r.skipped.map((x) => '<tr><td class="mono">' + esc((ctx.byId.get(x.id) || {}).code || '') + '</td><td>' + esc((f[x.k] || {}).label || x.k) + '</td><td>' + esc(x.why) + '</td></tr>')), foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button>' }); } });
    if (n) acts.push({ label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } });
    UI.toast(msg, n ? (k ? 'warn' : 'ok') : 'warn', acts.length ? { actions: acts } : undefined);
  }
  /* svuota: solo i campi che possono restare vuoti */
  const CLEARABLE = (k, e) => ['as', 'af', 'cstrT', 'cstrD'].includes(e.key) || k.indexOf('code_') === 0 || k.indexOf('udf_') === 0;
  M.CellSel.define(PG, {
    live: () => onTab() && !!document.getElementById('gl'),
    rows: visRows,
    cols: () => cols(),
    head: (k) => { const f = VH.fieldsAll()[k]; return f ? f.label : k; },
    cell(id, k) { const ctx = VH.ctx(); const a = ctx.byId.get(id); const f = VH.fieldsAll()[k]; if (!a || !f) return { t: 'testo', v: null }; if (k === 'level') { const tr = traceInfo(ctx); return { t: 'int', v: tr && tr.levels.has(id) ? tr.levels.get(id) : null }; } return cellVal(f, ctx, a); },
    each(fn) { document.querySelectorAll('#gl tr.ar[data-id] td[data-col]').forEach((td) => fn(td, td.parentNode.getAttribute('data-id'), td.getAttribute('data-col'))); },
    reveal(id, k) { if (!tdOf(id, k)) reveal(id); const td = tdOf(id, k); if (td) td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); },
    preferFallback: () => multi().length > 1,
    onRange(r) { if (r.cells.length > 1 && multi().length) { S.ui.multi = []; S.saveUi(); multiMark(); } },
    paste(targets) { if (!targets.length) return null; const r = applyCells(targets, 'Incolla'); reportCells(r, ['Incollata', 'Incollate']); return r; },
    clear(cells) {
      const ctx = VH.ctx(); const list = [];
      const skipped = [];
      cells.forEach((c) => { const a = ctx.byId.get(c.id); const e = a && editOf(c.k, a); if (e && CLEARABLE(c.k, e)) list.push({ id: c.id, k: c.k, v: '' }); else if (a) skipped.push({ id: c.id, k: c.k, why: e ? 'non può restare vuota' : roWhy(c.k, a) }); });
      const r = list.length ? applyCells(list, 'Svuota') : { done: 0, skipped: [] };
      r.skipped = r.skipped.concat(skipped);
      reportCells(r, ['Svuotata', 'Svuotate']);
      return r;
    }
  });
  /* clic, trascinamento, Ctrl+clic e Maiusc+clic sulle celle (la cella del codice resta la presa della riga) */
  let cdrag = null;
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || editing) return;
    const td = ev.target.closest && ev.target.closest('#gl tr.ar td[data-col]');
    if (!td || (ev.target.closest('button, input, select, a'))) return;
    const c = { id: td.parentNode.getAttribute('data-id'), k: td.getAttribute('data-col') };
    const r = S.ui.range;
    if (c.k === 'code' && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) { M.CellSel.clear(); return; }
    if (ev.ctrlKey || ev.metaKey) { M.CellSel.toggle(PG, c); S.ui.cell = { id: c.id, col: c.k }; setTimeout(cellMark, 0); return; }
    if (ev.shiftKey) { const a0 = r && r.grid === PG && r.anchor ? r.anchor : S.ui.cell ? { id: S.ui.cell.id, k: S.ui.cell.col } : c; M.CellSel.rect(PG, a0, c); return; }
    /* al dito il trascinamento scorre la tabella: l'intervallo parte solo dalla maniglia della cella attiva */
    if (ev.pointerType === 'touch') {
      if (!ev.target.closest('[data-chdl]')) return;
      ev.preventDefault();
      M.CellSel.one(PG, c); cdrag = { c, x: ev.clientX, y: ev.clientY, on: true }; return;
    }
    M.CellSel.one(PG, c);
    if (c.k !== 'code') cdrag = { c, x: ev.clientX, y: ev.clientY, on: false };
  });
  /* doppio tocco su una cella: modifica (come il doppio clic) */
  let lastTap = null, tapEdit = 0;
  document.addEventListener('pointerup', (ev) => {
    if (ev.pointerType !== 'touch' || editing || cdrag) return;
    const td = ev.target.closest && ev.target.closest('#gl tr.ar td[data-col]'); if (!td) { lastTap = null; return; }
    const k = td.parentNode.getAttribute('data-id') + '\u0001' + td.getAttribute('data-col'); const now = Date.now();
    if (lastTap && lastTap.k === k && now - lastTap.t < 400 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 24) {
      lastTap = null; tapEdit = now;
      const a = actOf(td.parentNode.getAttribute('data-id')); if (!a) return;
      S.ui.cell = { id: a.id, col: td.getAttribute('data-col') }; cellMark();
      if (editOf(S.ui.cell.col, a)) cellEdit(); else UI.toast(roWhy(S.ui.cell.col, a), 'info');
      return;
    }
    lastTap = { k, t: now, x: ev.clientX, y: ev.clientY };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!cdrag) return;
    if (!cdrag.on && Math.hypot(ev.clientX - cdrag.x, ev.clientY - cdrag.y) < 4) return;
    cdrag.on = true;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const td = el && el.closest && el.closest('#gl tr.ar td[data-col]'); if (!td) return;
    const f = { id: td.parentNode.getAttribute('data-id'), k: td.getAttribute('data-col') };
    const r = S.ui.range; if (r && r.focus && r.focus.id === f.id && r.focus.k === f.k) return;
    M.CellSel.rect(PG, cdrag.c, f);
  });
  document.addEventListener('pointerup', () => { if (cdrag && cdrag.on) { S.ui.cell = { id: cdrag.c.id, col: cdrag.c.k }; S.saveUi(); cellMark(); } cdrag = null; });
  const onRange = () => onCell() && M.CellSel.get().grid === PG;
  const onMany = () => onTab() && !editing && M.CellSel.get().grid === PG && M.CellSel.count() > 1 && !!document.getElementById('gl');
  M.Keys.register({ id: 'extend', group: 'Tabella', label: 'Estendi la selezione di celle', keys: ['Maiusc+ArrowUp', 'Maiusc+ArrowDown', 'Maiusc+ArrowLeft', 'Maiusc+ArrowRight'], when: onRange, run: (ev) => { const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[ev && ev.key] || [0, 0]; M.CellSel.extend(d[0], d[1]); } });
  M.Keys.register({ id: 'selCol', group: 'Tabella', label: 'Seleziona la colonna', keys: ['Ctrl+ '], when: onRange, run: () => M.CellSel.column() });
  M.Keys.register({ id: 'selRow', group: 'Tabella', label: 'Seleziona la riga', keys: ['Maiusc+ '], when: onRange, run: () => M.CellSel.row() });
  M.Keys.register({ id: 'rangeEsc', group: 'Tabella', label: 'Torna alla sola cella attiva', keys: ['Escape'], first: true, hidden: true, when: onMany, run: () => M.CellSel.collapse() });
  M.Keys.register({ id: 'rangeClear', group: 'Tabella', label: 'Svuota le celle selezionate', keys: ['Delete'], first: true, when: onMany, run: () => M.CellSel.clearCells() });
  /* voci del menu contestuale sull'intervallo */
  async function pasteFromMenu() {
    try { const t = await navigator.clipboard.readText(); if (t) { M.CellSel.paste(t); return; } } catch (e) { /* senza permesso */ }
    UI.toast('Il browser non permette di leggere gli appunti dal menu: usa Ctrl+V.', 'info');
  }
  M.Views.attivita.rangeMenu = function () {
    const n = M.CellSel.count();
    const copy = (h) => () => { const t = M.CellSel.copyText({ heads: h }); M.CellSel.writeClip(t); UI.toast('Copiate ' + n + ' celle: si incollano in Excel o nelle celle.', 'info'); };
    return [{ label: n + ' celle selezionate', disabled: true, reason: '' }, { sep: true },
      { label: 'Copia', action: 'copy', run: copy(false) }, { label: 'Copia con intestazioni', run: copy(true) },
      { label: 'Incolla', action: 'paste', run: pasteFromMenu }, { label: 'Svuota', action: 'rangeClear', run: () => M.CellSel.clearCells() },
      { label: 'Riempi verso il basso', action: 'fillDown', run: fillRange }].concat(M.Calc ? [{ label: 'Calcola nella barra di stato', action: 'calc', run: () => M.A.sbCalc && M.A.sbCalc() }] : []);
  };
  /* Ctrl+D su un intervallo: il valore della prima riga in tutte le righe sotto, colonna per colonna */
  function fillRange() {
    const g = M.CellSel.get(); if (g.grid !== PG || g.cells.length < 2) return fillDown();
    const rows = visRows(); const byK = new Map();
    g.cells.forEach((c) => { const l = byK.get(c.k) || []; l.push(c); byK.set(c.k, l); });
    const ctx = VH.ctx(); const list = [];
    byK.forEach((l, k) => { l.sort((x, y) => rows.indexOf(x.id) - rows.indexOf(y.id)); const a0 = ctx.byId.get(l[0].id); const e = a0 && editOf(k, a0); if (!e) return; const v = String(e.value(ctx, a0) === null || e.value(ctx, a0) === undefined ? '' : e.value(ctx, a0)); l.slice(1).forEach((c) => list.push({ id: c.id, k, v: e.type === 'select' ? String(v) : v })); });
    if (!list.length) return;
    reportCells(applyCells(list, 'Riempi'), ['Riempita', 'Riempite']);
  }
  M.Views.attivita.fillRange = fillRange;
  /* clic su una cella: diventa la cella attiva */
  document.addEventListener('click', (ev) => {
    const td = ev.target.closest && ev.target.closest('#gl tr.ar td[data-col]'); if (!td) { if (ev.target.closest && ev.target.closest('#gr')) { S.ui.cell = null; cellMark(); } return; }
    if (td.classList.contains('cedit')) return;
    S.ui.cell = { id: td.parentNode.getAttribute('data-id'), col: td.getAttribute('data-col') }; S.saveUi();
    setTimeout(cellMark, 0);
  });
  /* un carattere digitato sulla cella attiva apre la modifica e sostituisce il contenuto */
  M.Keys.typer((ev) => {
    if (ev.key === ' ' && ev.shiftKey) return false; /* Maiusc+Spazio seleziona la riga di celle */
    if (ev.key === '=') return false; /* = apre il campo di calcolo della barra di stato */
    const r = M.App.route(); if (r.mod !== 'programma' || r.sub === 'schedulazione' || S.ui.view === 'net' || !S.ui.cell || editing) return false;
    if (!document.querySelector(cellSel(S.ui.cell.id, S.ui.cell.col))) return false;
    return cellEdit(ev.key);
  });
  const onCell = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub !== 'schedulazione' && S.ui.view !== 'net' && !!S.ui.cell && !editing && !!document.querySelector('#gl td[data-on]'); };
  const onEdit = () => !!editing;
  /* Tab su una cella selezionata: cella accanto; dal primo e dall'ultimo bordo si esce dalla tabella */
  const onTabCell = (d) => { if (!onCell()) return false; const f = document.activeElement; if (f && f !== document.body && !f.closest('#gl')) return false; const j = cols().indexOf(S.ui.cell.col); return j >= 0 && j + d >= 0 && j + d < cols().length; };
  M.Keys.register({ id: 'cellTab', group: 'Tabella', label: 'Cella a destra', keys: ['Tab'], hidden: true, when: () => onTabCell(1), run: () => cellMove(0, 1) });
  M.Keys.register({ id: 'cellTabBack', group: 'Tabella', label: 'Cella a sinistra', keys: ['Maiusc+Tab'], hidden: true, when: () => onTabCell(-1), run: () => cellMove(0, -1) });
  M.Keys.register({ id: 'editCell', group: 'Tabella', label: 'Modifica la cella', keys: ['F2'], when: onCell, run: () => cellEdit() });
  M.Keys.register({ id: 'cellOk', group: 'Tabella', label: 'Conferma la cella e scendi', keys: ['Enter'], first: true, inField: true, when: onEdit, run: () => cellOk(1, 0) });
  M.Keys.register({ id: 'cellOkUp', group: 'Tabella', label: 'Conferma la cella e sali', keys: ['Maiusc+Enter'], first: true, inField: true, when: onEdit, run: () => cellOk(-1, 0) });
  M.Keys.register({ id: 'cellNext', group: 'Tabella', label: 'Conferma e vai a destra', keys: ['Tab'], first: true, inField: true, when: onEdit, run: () => cellOk(0, 1) });
  M.Keys.register({ id: 'cellPrev', group: 'Tabella', label: 'Conferma e vai a sinistra', keys: ['Maiusc+Tab'], first: true, inField: true, when: onEdit, run: () => cellOk(0, -1) });
  M.Keys.register({ id: 'cellEsc', group: 'Tabella', label: 'Annulla la modifica della cella', keys: ['Escape'], first: true, inField: true, when: onEdit, run: cellCancel });

  /* ---------- inserimento rapido, selezione multipla, comandi in blocco ---------- */
  /* riga rapida (solo per il disegno: buildRows resta com'è): nel gruppo dell'attività selezionata, in quello aperto con il pulsante + e sempre in fondo all'ultimo gruppo */
  let quickOpen = null, quickKeep = [];
  const quickOn = (tr) => !tr && S.can('schedule') && (M.Focus.effective().group || 'wbs') === 'wbs' && !M.App.isPhone();
  /* attività a cui si lega quella nuova: l'ultima del gruppo, mai una milestone di fine (Fine lavori) */
  function quickPred(out, i, last, wid) { for (let j = last; j > i; j--) { const a = out[j].a; if (a && a.wbsId === wid && a.type !== 'finish') return a.id; } return null; }
  function withQuick(rows, tr) {
    if (!quickOn(tr)) return rows;
    const out = rows.slice();
    const sel = S.ui.sel && rows.find((r) => r.a && r.a.id === S.ui.sel);
    const want = new Set(quickKeep.concat([quickOpen, sel ? sel.a.wbsId : null]));
    let ultimo = true;
    for (let i = out.length - 1; i >= 0; i--) {
      const g = out[i]; if (!g.g || g.col || String(g.id).indexOf('w:') !== 0 || g.id === 'w:none') continue;
      const wid = g.id.slice(2);
      let last = -1;
      for (let j = i + 1; j < out.length && !(out[j].g && out[j].lvl <= g.lvl); j++) if (out[j].a && out[j].a.wbsId === wid) last = j;
      const hasSub = out[i + 1] && out[i + 1].g && out[i + 1].lvl > g.lvl;
      if (last < 0 && hasSub && quickOpen !== wid) continue; /* nodo che contiene solo altri nodi */
      const si = ultimo || want.has(wid); ultimo = false;
      if (!si) continue;
      out.splice(last >= 0 ? last + 1 : i + 1, 0, { q: true, wbsId: wid, lvl: g.lvl + 1, after: quickPred(out, i, last, wid), label: g.label });
    }
    return out;
  }
  /* dopo una selezione la riga rapida si sposta nel gruppo scelto: si ridisegnano solo righe e barre e la riga selezionata resta dov'è sullo schermo.
     Se in alto non c'è spazio per compensare, la riga rapida di prima resta fino al prossimo disegno */
  function quickMove() {
    const V = M.Views.attivita, gl = document.getElementById('gl'), gr = document.getElementById('gr');
    if (!gl || !gr || editing || S.ui.trace.on || !V._rows0 || inQuick()) return;
    const q = (l) => l.filter((r) => r.q).map((r) => r.wbsId), at = (l) => l.findIndex((r) => r.a && r.a.id === S.ui.sel);
    const was = q(V.rows); const i0 = at(V.rows); if (i0 < 0) return;
    quickKeep = [];
    let rows = withQuick(V._rows0, null), top = gl.scrollTop + (at(rows) - i0) * ROWH;
    if (top < 0) { quickKeep = was; rows = withQuick(V._rows0, null); top = gl.scrollTop + (at(rows) - i0) * ROWH; }
    if (q(rows).join() === was.join()) return;
    const ctx = VH.ctx(), win = winFor(top, gl.clientHeight, rows.length), gh = ganttHtml(ctx, rows, null, win);
    V.rows = rows; V.geom = gh.geom; V._draw = gh.drawRows; V._win = win;
    tableHtml(ctx, rows, null, cols(), win);
    /* le righe già disegnate restano le stesse: cambiano solo la riga rapida e gli spazi sopra e sotto */
    const tb = gl.querySelector('tbody'), old = new Map([...tb.querySelectorAll('tr[data-id]')].map((x) => [x.getAttribute('data-id'), x]));
    tb.innerHTML = V._tbody(win);
    tb.querySelectorAll('tr[data-id]').forEach((x) => { const o = old.get(x.getAttribute('data-id')); if (o) x.replaceWith(o); });
    const sv = gr.querySelector(':scope > svg.gantt'); sv.outerHTML = gh.body;
    gl.scrollTop = top; gr.scrollTop = gl.scrollTop;
    if (M.Gesture) M.Gesture.attach(gr.querySelector(':scope > svg.gantt'));
    multiMark(); M.CellSel.mark(); cellMark();
  }
  /* pulsante + sull'intestazione di un gruppo: apre la riga rapida in quel gruppo e ci mette il cursore */
  function quickShow(wid) {
    quickOpen = wid; S.ui.collapsed['w:' + wid] = false; S.saveUi(); M.App.render(true);
    const gl = document.getElementById('gl'), i = (M.Views.attivita.rows || []).findIndex((r) => r.q && r.wbsId === wid); if (!gl || i < 0) return;
    const y = i * ROWH; if (y < gl.scrollTop || y + ROWH * 3 > gl.scrollTop + gl.clientHeight) { gl.scrollTop = Math.max(0, y - gl.clientHeight / 2); vUpdate(true); }
    const f = document.querySelector('#gl tr.qrow[data-wbs="' + (window.CSS && CSS.escape ? CSS.escape(wid) : wid) + '"] .qin'); if (f) f.focus({ preventScroll: true });
  }
  function quickHtml(row, n) {
    return '<tr class="qrow" data-wbs="' + esc(row.wbsId) + '" data-after="' + esc(row.after || '') + '"><td colspan="' + n + '" style="padding-left:' + (8 + row.lvl * 14) + 'px"><span class="qplus" aria-hidden="true">+</span><input class="qin" data-q="name" placeholder="Nuova attività in ' + esc(row.label) + '" aria-label="Nome della nuova attività in ' + esc(row.label) + '"><input class="qdur" data-q="dur" inputmode="numeric" placeholder="g" aria-label="Durata in giorni"></td></tr>';
  }
  function quickAdd(tr) {
    const name = tr.querySelector('.qin').value.trim(); if (!name) return;
    const dur = Math.max(0, Math.round(U.parseNum(tr.querySelector('.qdur').value)) || 5);
    const wid = tr.getAttribute('data-wbs'), after = tr.getAttribute('data-after');
    const link = S.pref('quickLink') !== false && after;
    const code = VH.newActivity(S.P()).code;
    let nid = null;
    S.mutate((w) => { const a = VH.newActivity(w, { wbsId: wid, name, od: dur }); w.activities.push(a); nid = a.id; if (link && w.activities.some((x) => x.id === after)) w.rels.push({ id: U.uid('r'), pred: after, succ: a.id, type: 'FS', lag: 0 }); }, { label: 'Nuova attività ' + code + ' ' + name, preview: !!S.ui.trace.on });
    if (nid) { S.ui.sel = nid; quickOpen = null; S.saveUi(); M.App.render(true); }
    setTimeout(() => { const q = document.querySelector('#gl tr.qrow[data-wbs="' + (window.CSS && CSS.escape ? CSS.escape(wid) : wid) + '"] .qin'); if (q) q.focus(); }, 30);
  }
  /* selezione multipla in S.ui.multi, nell'ordine in cui si scelgono le righe */
  const multi = () => (Array.isArray(S.ui.multi) ? S.ui.multi : []);
  const selIds = () => (multi().length ? multi().slice() : S.ui.sel ? [S.ui.sel] : []);
  function multiMark() {
    const m = new Set(multi());
    document.querySelectorAll('#gl tr.ar[data-id]').forEach((tr) => tr.classList.toggle('msel', m.has(tr.getAttribute('data-id'))));
    document.querySelectorAll('#gr g.gb[data-id]').forEach((g) => g.classList.toggle('msel', m.has(g.getAttribute('data-id'))));
    multiBar();
  }
  function multiSet(list) { S.ui.multi = list.length > 1 ? list : []; S.saveUi(); if (list.length > 1 && M.CellSel.count() > 1) M.CellSel.clear(); multiMark(); }
  function multiBar() {
    const gw = document.getElementById('gw'); if (!gw) return;
    let bar = document.getElementById('mbar');
    const ids = multi();
    if (ids.length < 2) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'mbar'; bar.className = 'mbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Righe selezionate'); gw.appendChild(bar); }
    const gl = document.getElementById('gl'); if (gl) { const r = gl.getBoundingClientRect(); bar.style.left = Math.max(8, r.left + 12) + 'px'; bar.style.maxWidth = Math.max(320, window.innerWidth - r.left - 40) + 'px'; }
    const can = S.can('schedule') ? '' : ' disabled';
    const b = (a, t, k) => '<button type="button" class="btn sm" data-a="' + a + '"' + can + '>' + t + (k ? ' <kbd>' + esc(M.Keys.label(k)) + '</kbd>' : '') + '</button>';
    bar.innerHTML = '<b>' + ids.length + ' selezionate</b>' + b('mLink', 'Collega in sequenza', 'link') + b('mUnlink', 'Scollega', 'unlink') + b('mSet', 'Imposta ' + esc(M.L('wbs'))).replace('data-a="mSet"', 'data-a="mSet" data-k="wbs"') + b('mSet', 'Imposta calendario').replace('data-a="mSet"', 'data-a="mSet" data-k="cal"') + b('mSet', 'Imposta codice').replace('data-a="mSet"', 'data-a="mSet" data-k="code"') + b('mSet', 'Imposta ' + esc(M.Lex.low(M.L('cstr')))).replace('data-a="mSet"', 'data-a="mSet" data-k="cstr"') + '<button type="button" class="btn sm" data-a="mExport">Esporta selezione</button>' + b('mDel', 'Elimina', 'delete') + '<button type="button" class="ibx" data-a="mClear" aria-label="Togli la selezione">' + UI.ic('x', 15) + '</button>';
  }
  /* un ciclo nasce se dal successore si arriva già al predecessore */
  function reaches(rels, from, to) { const seen = new Set([from]); const st = [from]; while (st.length) { const x = st.pop(); if (x === to) return true; rels.forEach((r) => { if (r.pred === x && !seen.has(r.succ)) { seen.add(r.succ); st.push(r.succ); } }); } return false; }
  function linkSeq() {
    const ids = selIds(); if (ids.length < 2) { UI.toast('Seleziona almeno due righe (Ctrl+clic).', 'info'); return; }
    const p = S.P(); const rels = p.rels.slice(); const add = []; const skip = []; const loop = [];
    for (let i = 1; i < ids.length; i++) {
      const a = ids[i - 1], b = ids[i];
      if (rels.some((r) => (r.pred === a && r.succ === b) || (r.pred === b && r.succ === a))) { skip.push(codeOf(a) + ' → ' + codeOf(b)); continue; }
      if (reaches(rels, b, a)) { loop.push(codeOf(a) + ' → ' + codeOf(b)); continue; }
      const r = { id: U.uid('r'), pred: a, succ: b, type: 'FS', lag: 0 }; rels.push(r); add.push(r);
    }
    if (add.length) S.mutate((w) => { add.forEach((r) => w.rels.push(Object.assign({}, r))); }, { label: 'Collega in sequenza ' + ids.map(codeOf).join(', ') + ' (' + add.length + ')', preview: !!S.ui.trace.on });
    const msg = add.length + (add.length === 1 ? ' legame creato' : ' legami creati') + (skip.length ? '; già presenti: ' + skip.join(', ') : '') + (loop.length ? '; rifiutati perché circolari: ' + loop.join(', ') : '') + '.';
    UI.toast(msg, loop.length ? 'warn' : 'ok');
  }
  function unlinkSel() {
    const ids = selIds(); if (!ids.length) return; const set = new Set(ids);
    const n = S.P().rels.filter((r) => set.has(r.pred) && set.has(r.succ)).length;
    if (!n) { UI.toast('Nessun legame tra le righe selezionate.', 'info'); return; }
    S.mutate((w) => { w.rels = w.rels.filter((r) => !(set.has(r.pred) && set.has(r.succ))); }, { label: 'Scollega ' + ids.map(codeOf).join(', ') + ' (' + n + ')', preview: !!S.ui.trace.on });
  }
  function delSel() {
    const ids = selIds(); if (!ids.length || !S.can('schedule')) return; const set = new Set(ids);
    const codes = ids.map(codeOf).join(', ');
    S.mutate((w) => { w.activities = w.activities.filter((a) => !set.has(a.id)); w.rels = w.rels.filter((r) => !set.has(r.pred) && !set.has(r.succ)); }, { label: 'Elimina ' + codes, preview: !!S.ui.trace.on });
    S.ui.multi = []; if (set.has(S.ui.sel)) S.ui.sel = null; S.saveUi(); M.App.render(true);
    UI.toast((ids.length === 1 ? 'Eliminata ' : 'Eliminate ') + codes, 'ok', { action: { label: 'Annulla', run: () => { S.undoLast(); M.App.render(true); } } });
  }
  function setSel(kind) {
    const ids = selIds(); if (!ids.length) return; const ctx = VH.ctx();
    const opt = (list) => '<select class="inp" id="ms-v">' + list.map(([k, l]) => '<option value="' + esc(k) + '">' + esc(l) + '</option>').join('') + '</select>';
    let body = '';
    if (kind === 'wbs') body = '<label class="fld">' + UI.term('wbs') + opt((ctx.p.wbs || []).map((w) => [w.id, VH.wbsPath(ctx, w.id) + ' ' + w.name])) + '</label>';
    if (kind === 'cal') body = '<label class="fld">Calendario' + opt([['', 'Del progetto']].concat(S.db.calendars.map((c) => [c.id, c.name]))) + '</label>';
    if (kind === 'code') body = '<label class="fld">Codice e valore' + opt([].concat(...(S.db.codeTypes || []).map((t) => [[t.id + '|', t.name + ': nessun valore']].concat(t.values.map((v) => [t.id + '|' + v.code, t.name + ': ' + v.code + ' ' + v.desc]))))) + '</label>';
    if (kind === 'cstr') body = '<label class="fld">' + esc(M.L('cstr')) + opt([['', 'nessuno']].concat(Object.entries(CPM.CSTR))) + '</label><label class="fld">Data<input class="inp" type="date" id="ms-d" value="' + U.isoOf(U.dnOf(ctx.p.dataDate) + 1) + '"></label>';
    UI.modal({ title: 'Imposta per ' + ids.length + ' attività', body, foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="mSetOk" data-k="' + kind + '">Applica</button>' });
  }
  function setSelOk(kind) {
    const ids = new Set(selIds()); const v = U.$('#ms-v').value; const d = U.$('#ms-d') ? U.$('#ms-d').value : '';
    UI.closeModal();
    const lab = { wbs: M.L('wbs'), cal: 'Calendario', code: 'Codice', cstr: M.L('cstr') }[kind];
    S.mutate((w) => { w.activities.forEach((a) => {
      if (!ids.has(a.id)) return;
      if (kind === 'wbs') a.wbsId = v;
      else if (kind === 'cal') { if (v) a.calId = v; else delete a.calId; }
      else if (kind === 'code') { const [t, c] = v.split('|'); a.codes = a.codes || {}; if (c) a.codes[t] = c; else delete a.codes[t]; }
      else if (kind === 'cstr') { if (v) a.cstr = { t: v, d: v === 'ALAP' ? '' : d }; else delete a.cstr; }
    }); }, { label: lab + ' per ' + [...ids].map(codeOf).join(', '), affects: kind !== 'wbs' && kind !== 'code', preview: !!S.ui.trace.on });
  }
  function exportSel() {
    const ids = selIds(); if (!ids.length) return; const ctx = VH.ctx(); const f = VH.fieldsAll(); const cs = cols().filter((k) => f[k]);
    const rows = [cs.map((k) => ({ v: f[k].label, s: 1 }))].concat(ids.map((id) => ctx.byId.get(id)).filter(Boolean).map((a) => cs.map((k) => VH.cellValueForExcel(f[k], ctx, a))));
    U.download('Selezione_' + U.slug(ctx.p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Selezione', rows, freeze: 1, autoFilter: true }]));
  }
  /* righe selezionate come testo a tabulazioni, con l'intestazione e i valori nel formato comune (M.CellSel.fmtCopy) */
  function rowsText() {
    const ids = selIds(); if (!ids.length) return ''; const ctx = VH.ctx(); const f = VH.fieldsAll(); const cs = cols().filter((k) => f[k]);
    return [cs.map((k) => f[k].label).join('\t')].concat(ids.map((id) => ctx.byId.get(id)).filter(Boolean).map((a) => cs.map((k) => M.CellSel.fmtCopy(cellVal(f[k], ctx, a))).join('\t'))).join('\n');
  }
  function copySel() {
    const txt = rowsText(); if (!txt) return false; const n = txt.split('\n').length - 1;
    M.CellSel.writeClip(txt);
    M.Views.attivita._clip = txt;
    UI.toast(n + (n === 1 ? ' riga copiata' : ' righe copiate') + ': si incollano in Excel.', 'info');
    return true;
  }
  function fillDown() {
    const c = S.ui.cell; const ids = multi(); if (!c || ids.length < 2) { UI.toast('Scegli una cella e seleziona le righe da riempire (Ctrl+clic o Maiusc+clic).', 'info'); return; }
    const ctx = VH.ctx(); const src = ctx.byId.get(c.id); const e = src && editOf(c.col, src); if (!e) { UI.toast('Questa colonna non si modifica.', 'info'); return; }
    const v = e.value(ctx, src); const val = v === undefined || v === null ? '' : String(v);
    const tgt = ids.filter((id) => id !== c.id).map((id) => ctx.byId.get(id)).filter((a) => a && editOf(c.col, a));
    const bad = tgt.map((a) => [a, e.check(ctx.p, a, val)]).filter((x) => x[1]);
    if (bad.length) { UI.toast('Non applicabile a ' + bad.map((x) => x[0].code + ' (' + x[1] + ')').join('; '), 'warn'); return; }
    const key = e.key || c.col; const f = VH.fieldsAll()[c.col];
    S.mutate((w) => { tgt.forEach((a0) => { const a = w.activities.find((x) => x.id === a0.id); if (a) e.apply(w, a, val); }); }, { label: 'Riempi ' + f.label + ' (' + tgt.length + ')', cap: M.Views.detail.fieldCap(key), affects: M.Views.detail.fieldAffects(key), preview: !!S.ui.trace.on });
  }
  M.Views.attivita.multi = { linkSeq, unlinkSel, delSel, fillDown, copySel, set: multiSet, mark: multiMark };
  Object.assign(M.A, {
    mLink: linkSeq, mUnlink: unlinkSel, mDel: delSel, mExport: exportSel, mClear: () => multiSet([]),
    mSet(el) { setSel(el.getAttribute('data-k')); }, mSetOk(el) { setSelOk(el.getAttribute('data-k')); }
  });
  Object.assign(M.C, { quickLink(el) { S.setPref('quickLink', !!el.checked, { render: false }); } });
  const onTab = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub !== 'schedulazione' && S.ui.view !== 'net'; };
  const inQuick = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('#gl tr.qrow')); };
  M.Keys.register({ id: 'quickAdd', group: 'Tabella', label: 'Crea l\'attività della riga rapida', keys: ['Enter'], first: true, inField: true, hidden: true, when: inQuick, run: () => quickAdd(document.activeElement.closest('tr.qrow')) });
  M.Keys.register({ id: 'selectAll', group: 'Tabella', label: 'Seleziona tutto', keys: ['Ctrl+a'], when: onTab, run: () => multiSet(visRows()) });
  M.Keys.register({ id: 'link', group: 'Programma', label: 'Collega le selezionate fine-inizio', keys: ['Ctrl+F2'], when: onTab, run: linkSeq });
  M.Keys.register({ id: 'unlink', group: 'Programma', label: 'Scollega le selezionate', keys: ['Ctrl+Maiusc+F2'], when: onTab, run: unlinkSel });
  M.Keys.register({ id: 'fillDown', group: 'Tabella', label: 'Riempi verso il basso', keys: ['Ctrl+d'], when: onTab, run: () => (M.CellSel.get().grid === 'prog' && M.CellSel.count() > 1 ? M.Views.attivita.fillRange() : fillDown()) });
  M.Keys.register({ id: 'insert', group: 'Programma', label: 'Nuova attività sotto la selezione', keys: ['Insert'], when: () => onTab() && S.can('schedule'), run: () => M.A.addAct() });
  /* Ctrl+C lascia passare l'evento copy del browser, gestito da M.CellSel (celle, oppure righe con rowsText) */
  M.Keys.register({ id: 'copy', group: 'Tabella', label: 'Copia le celle o le righe', keys: ['Ctrl+c'], when: () => false, run: copySel });
  M.CellSel.fallback = () => (onTab() && document.getElementById('gl') ? rowsText() : '');
  M.Keys.register({ id: 'delete', group: 'Tabella', label: 'Elimina (annullabile)', keys: ['Delete'], when: () => onTab() && S.can('schedule') && selIds().length > 0, run: delSel });

  /* ---------- solo le righe visibili: allo scorrimento si ridisegnano righe e barre, non la pagina ---------- */
  function vUpdate(force) {
    const V = M.Views.attivita; const gl = document.getElementById('gl'); if (!gl || !V._draw || !V.rows || !V._tbody) return;
    if (editing) return;
    const n = V.rows.length; const top = gl.scrollTop, h = gl.clientHeight;
    const f = Math.floor(top / ROWH), l = Math.ceil((top + h) / ROWH);
    const w = V._win || { from: 0, to: n };
    if (!force && f >= w.from && Math.min(n, l) <= w.to) return;
    const nw = winFor(top, h, n);
    const tb = gl.querySelector('tbody'), gg = document.getElementById('grows');
    if (tb) tb.innerHTML = V._tbody(nw);
    if (gg) gg.innerHTML = V._draw(nw.from, nw.to);
    V._win = nw;
    M.CellSel.mark();
  }
  function vScroll(gl) {
    let raf = 0;
    gl.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; vUpdate(); }); });
  }
  /* porta in vista una riga anche se non è ancora disegnata: posizione dall'indice, poi disegno */
  function reveal(id) {
    const V = M.Views.attivita; const gl = document.getElementById('gl'), gr = document.getElementById('gr'); if (!gl || !V.rows) return false;
    const i = V.rows.findIndex((r) => r.a && r.a.id === id); if (i < 0) return false;
    const y = i * ROWH;
    if (y < gl.scrollTop || y + ROWH > gl.scrollTop + gl.clientHeight) { const t = Math.max(0, y - gl.clientHeight / 2); gl.scrollTop = t; if (gr) gr.scrollTop = t; }
    vUpdate(true);
    return true;
  }
  M.Views.attivita.reveal = reveal;
  M.Views.attivita.vUpdate = vUpdate;

  /* ---------- intestazioni attive e divisore ---------- */
  /* filtro per valore: i valori presenti nella colonna con le caselle; condizione "tra i valori" nella bozza del Focus */
  function valuesFilter(k) {
    const ctx = VH.ctx(); const f = VH.fieldsAll()[k]; if (!f) return;
    const fc = M.Focus.effective(); const cur = ((fc.filter || {}).conds || []).find((c) => c.field === k && c.op === 'tra i valori');
    const cnt = new Map(); buildRows(ctx, null).filter((r) => r.a).forEach((r) => { const v = VH.fmtField(f, ctx, r.a); cnt.set(v, (cnt.get(v) || 0) + 1); });
    const vals = [...cnt.keys()].sort((x, y) => String(x).localeCompare(String(y), 'it', { numeric: true })).slice(0, 300);
    const on = new Set(cur ? cur.value : vals);
    UI.modal({ title: 'Filtra: ' + f.label, body: '<div class="vflt"><label class="ck"><input type="checkbox" id="vf-all"' + (on.size === vals.length ? ' checked' : '') + '> Tutti</label>' + vals.map((v, i) => '<label class="ck"><input type="checkbox" class="vf" data-i="' + i + '"' + (on.has(v) ? ' checked' : '') + '> ' + (v === '' ? '<i class="muted">(vuoto)</i>' : esc(v)) + ' <span class="muted small">' + cnt.get(v) + '</span></label>').join('') + '</div>',
      foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn" data-a="vfClear">Togli il filtro</button><button type="button" class="btn-p" data-a="vfOk">Applica</button>' });
    valuesFilter.ctx = { k, vals };
    const all = U.$('#vf-all'); if (all) all.addEventListener('change', () => document.querySelectorAll('.vflt .vf').forEach((x) => { x.checked = all.checked; }));
  }
  function vfSet(list) {
    const { k } = valuesFilter.ctx; const fc = M.Focus.effective();
    const conds = ((fc.filter || {}).conds || []).filter((c) => !(c.field === k && c.op === 'tra i valori'));
    if (list) conds.push({ field: k, op: 'tra i valori', value: list });
    UI.closeModal(); M.Focus.setDraft({ filter: Object.assign({}, fc.filter || {}, { conds }) });
  }
  Object.assign(M.A, {
    vfOk() { const { vals } = valuesFilter.ctx; const list = [...document.querySelectorAll('.vflt .vf')].filter((x) => x.checked).map((x) => vals[Number(x.getAttribute('data-i'))]); vfSet(list.length === vals.length ? null : list); },
    vfClear() { vfSet(null); }
  });
  /* intestazioni: trascinare sposta la colonna, il bordo destro cambia la larghezza (bozza del Focus) */
  function headDrag(gl) {
    const thead = gl.querySelector('thead'); if (!thead) return;
    thead.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const grip = ev.target.closest('.thr'); const th = ev.target.closest('th[data-k]'); if (!th) return;
      const k = th.getAttribute('data-k'); const x0 = ev.clientX;
      if (grip) {
        ev.preventDefault(); ev.stopPropagation();
        const w0 = th.getBoundingClientRect().width; let w = w0;
        const mv = (e) => { w = Math.max(36, Math.round(w0 + e.clientX - x0)); th.style.width = th.style.minWidth = w + 'px'; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (w !== w0) M.Focus.setDraft({ widths: Object.assign({}, M.Focus.effective().widths || {}, { [k]: w }) }); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        return;
      }
      if (k === 'level') return;
      let drag = false, line = null, to = null;
      const ths = [...thead.querySelectorAll('th[data-k]')];
      const mv = (e) => {
        if (!drag && Math.abs(e.clientX - x0) < 6) return;
        drag = true; th.classList.add('thdrag');
        if (!line) { line = document.createElement('div'); line.className = 'thline'; gl.appendChild(line); }
        let best = null;
        ths.forEach((t, i) => { const r = t.getBoundingClientRect(); [[r.left, i], [r.right, i + 1]].forEach(([x, pos]) => { const d = Math.abs(e.clientX - x); if (!best || d < best.d) best = { d, x, pos }; }); });
        to = best.pos; const gr = gl.getBoundingClientRect();
        line.style.left = (best.x - gr.left + gl.scrollLeft - 1) + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        th.classList.remove('thdrag'); if (line) line.remove();
        if (!drag || to === null) return;
        const order = ths.map((t) => t.getAttribute('data-k')).filter((x) => x !== 'level');
        const from = order.indexOf(k); let dest = ths.slice(0, to).filter((t) => t.getAttribute('data-k') !== 'level').length;
        if (dest > from) dest--;
        if (dest === from) return;
        order.splice(from, 1); order.splice(dest, 0, k);
        const sup = (e) => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', sup, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', sup, { capture: true }), 300);
        M.Focus.setDraft({ cols: order });
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
  }
  /* divisore: trascinato cambia la larghezza della tabella; doppio clic: metà, solo tabella, solo Gantt */
  function splitter(gl) {
    const sp = document.getElementById('gsplit'), gw = document.getElementById('gw'); if (!sp || !gw) return;
    const vis = () => gl.getBoundingClientRect().width - (gl.offsetWidth - gl.clientWidth); /* larghezza in vista, senza la barra coperta */
    const save = (w) => { S.setPref('tableWidth', w, { render: false }); };
    sp.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return; ev.preventDefault();
      const x0 = ev.clientX, w0 = vis(); let w = w0;
      sp.classList.add('on');
      const mv = (e) => { w = U.clamp(Math.round(w0 + e.clientX - x0), 0, gw.clientWidth - 10); gl.style.setProperty('--glw', w + 'px'); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); sp.classList.remove('on'); if (Math.round(w) !== Math.round(w0)) save(Math.round(w)); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    sp.addEventListener('dblclick', () => {
      const W = gw.clientWidth - 10, cur = vis();
      const w = cur < W * 0.25 ? Math.round(W / 2) : cur > W * 0.75 ? 0 : 99999;
      gl.style.setProperty('--glw', Math.min(w, W) + 'px'); save(w);
    });
  }

  /* ---------- interazioni di contorno del Gantt ---------- */
  const inGantt = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub !== 'schedulazione' && S.ui.view !== 'net'; };
  /* doppio clic su riga o barra: pannello dettagli su Stato (iniziata) o Legami */
  document.addEventListener('dblclick', (ev) => {
    if (Date.now() - tapEdit < 600) return; /* già aperta dal doppio tocco */
    const el = ev.target.closest && ev.target.closest('#gw [data-ctx="act"][data-id]'); if (!el) return;
    const a = actOf(el.getAttribute('data-id')); if (!a) return;
    const td = ev.target.closest('#gl td[data-col]');
    if (td && editOf(td.getAttribute('data-col'), a)) { S.ui.cell = { id: a.id, col: td.getAttribute('data-col') }; cellMark(); cellEdit(); return; }
    if (td && td.getAttribute('data-col') !== 'code' && td.getAttribute('data-col') !== 'name') { UI.toast(roWhy(td.getAttribute('data-col'), a), 'info'); return; }
    panelTab(a.id, a.as ? 'stato' : 'legami');
  });
  /* scheda al passaggio del mouse: dopo 400 ms fermi su una barra */
  let cardT = null, cardEl = null, cardId = null;
  function cardHide() { clearTimeout(cardT); cardT = null; cardId = null; if (cardEl) { cardEl.remove(); cardEl = null; } }
  function cardHtml(id) {
    const ctx = VH.ctx(); const a = ctx.byId.get(id); if (!a) return '';
    const r = ctx.s.acts[id] || {}; const d = VH.dates(ctx, a), b = VH.blDates(ctx, a);
    const f = VH.fieldsAll(); const vf = f.varFinish.get(ctx, a), vs = f.varStart.get(ctx, a);
    const dur = CPM.isMile(a) ? '' : '<dt>' + esc(M.L('od')) + '</dt><dd>' + U.int(a.type === 'loe' ? r.odCalc || 0 : a.od || 0) + ' g</dd>' + (a.as && !a.af ? '<dt>' + esc(M.L('rd')) + '</dt><dd>' + U.int(a.rd !== undefined ? a.rd : a.od) + ' g</dd>' : '');
    return '<b>' + esc(a.code) + ' ' + esc(a.name) + '</b><dl><dt>Date</dt><dd>' + U.fd(d.start) + (d.sA ? ' A' : '') + ' - ' + U.fd(d.finish) + (d.fA ? ' A' : '') + '</dd>' + dur +
      '<dt>' + esc(M.L('tf', 'esteso')) + '</dt><dd' + (r.tf < 0 ? ' class="neg"' : '') + '>' + (r.tf === null || r.tf === undefined ? '-' : U.int(r.tf) + ' g') + '</dd>' +
      (b.start !== undefined || b.finish !== undefined ? '<dt>' + esc(M.L('baseline')) + '</dt><dd>' + U.fd(b.start) + ' - ' + U.fd(b.finish) + (vs !== null || vf !== null ? ' <small>(inizio ' + (vs === null ? '-' : U.vsBase(vs)) + '; fine ' + (vf === null ? '-' : U.vsBase(vf)) + ')</small>' : '') + '</dd>' : '') + '</dl>' + (r.why ? '<p>' + esc(M.Lex.retell(r.why)) + '</p>' : '');
  }
  document.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch' || (M.Gesture && M.Gesture.active()) || ev.buttons) { if (cardId) cardHide(); return; }
    const g = ev.target.closest && ev.target.closest('#gr g.gb[data-id]');
    const id = g ? g.getAttribute('data-id') : null;
    if (id !== cardId) { cardHide(); cardId = id; }
    if (!id) return;
    if (cardEl) return;
    clearTimeout(cardT);
    const x = ev.clientX, y = ev.clientY;
    cardT = setTimeout(() => {
      if (cardId !== id) return;
      cardEl = document.createElement('div'); cardEl.className = 'gcard'; cardEl.setAttribute('role', 'tooltip'); cardEl.innerHTML = cardHtml(id); document.body.appendChild(cardEl);
      const w = cardEl.offsetWidth, h = cardEl.offsetHeight;
      cardEl.style.left = Math.min(window.innerWidth - w - 8, x + 14) + 'px'; cardEl.style.top = (y + 18 + h > window.innerHeight - 8 ? y - h - 12 : y + 18) + 'px';
    }, 400);
  });
  document.addEventListener('pointerdown', cardHide, true);
  document.addEventListener('scroll', cardHide, true);
  /* cambia la scala del tempo con ferma la data alla distanza dx dal bordo del Gantt (senza dx: il centro) */
  function zoomTo(k, dx) {
    const gr = document.getElementById('gr'); if (!gr || !ZOOM[k] || k === (M.Focus.effective().zoom || 'month')) { UI.closePop(); return; }
    if (dx === undefined) dx = gr.clientWidth / 2;
    const g0 = M.Views.attivita.geom, day = g0 ? g0.t0 + (gr.scrollLeft + dx) / g0.px : null;
    M.Views.attivita._scrolled = true;
    M.Focus.setDraft({ zoom: k });
    const g1 = M.Views.attivita.geom, gr1 = document.getElementById('gr');
    if (gr1 && g1 && day !== null) gr1.scrollLeft = Math.max(0, (day - g1.t0) * g1.px - dx);
  }
  function zoomBy(d, dx) { const keys = Object.keys(ZOOM); zoomTo(keys[U.clamp(keys.indexOf(M.Focus.effective().zoom || 'month') + d, 0, keys.length - 1)], dx); }
  const zoomItems = () => { const z = M.Focus.effective().zoom || 'month'; return Object.entries(ZOOM).map(([k, v]) => '<button type="button" class="menuit' + (z === k ? ' on' : '') + '" role="menuitemradio" aria-checked="' + (z === k) + '" data-a="zoomSet" data-v="' + k + '">' + v.label + (z === k ? UI.ic('check', 15) : '') + '</button>').join(''); };
  /* Ctrl+rotella: livello di scala precedente o successivo, con ferma la data sotto il puntatore */
  document.addEventListener('wheel', (ev) => {
    if (!ev.ctrlKey) return;
    const gr = ev.target.closest && ev.target.closest('#gr'); if (!gr || !inGantt()) return;
    ev.preventDefault();
    zoomBy(ev.deltaY < 0 ? -1 : 1, ev.clientX - gr.getBoundingClientRect().left);
  }, { passive: false });
  /* avvisi sulla riga: testo dell'avviso e azione di correzione */
  function rowWarn(el, id) {
    const s = S.P().sched || {}; const list = (s.log || []).filter((l) => l.actId === id && (l.lvl === 'warn' || l.lvl === 'err'));
    UI.popover(el, '<b class="pt">' + esc(codeOf(id)) + ': ' + list.length + (list.length === 1 ? ' avviso' : ' avvisi') + '</b>' + list.map((l, i) => '<div class="wrow"><p>' + esc(l.text) + '</p>' + (l.fix === 'link' ? '<button type="button" class="btn sm" data-a="warnFix" data-id="' + esc(id) + '" data-k="link">Aggiungi legame</button>' : l.fix === 'variance' ? '<a class="btn sm" href="#/controllo">Vedi scostamenti</a>' : '<button type="button" class="btn sm" data-a="warnFix" data-id="' + esc(id) + '" data-k="open" data-i="' + i + '">Apri</button>') + '</div>').join(''));
  }
  /* righe trascinate su un'intestazione di gruppo: cambia la WBS o il valore del codice */
  let rdrag = null;
  document.addEventListener('dragstart', (e) => {
    const tr = e.target.closest && e.target.closest('#gl tr.ar[data-id]'); if (!tr) return;
    const id = tr.getAttribute('data-id');
    const multi = Array.isArray(S.ui.multi) && S.ui.multi.includes(id) ? S.ui.multi.slice() : [id];
    rdrag = multi; tr.classList.add('drag');
    try { e.dataTransfer.setData('text/plain', multi.map(codeOf).join(', ')); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* */ }
  });
  const grpTarget = (e) => { const t = e.target.closest && e.target.closest('#gl tr.grp[data-id]'); if (!t) return null; const gid = t.getAttribute('data-id'); return gid.indexOf('w:') === 0 && gid !== 'w:none' ? { t, gid, wbs: gid.slice(2) } : gid.indexOf('g:code_') === 0 ? { t, gid, code: gid.split(':')[1].slice(5) } : null; };
  document.addEventListener('dragover', (e) => { if (!rdrag) return; const g = grpTarget(e); document.querySelectorAll('#gl tr.grp.dropon').forEach((x) => { if (!g || x !== g.t) x.classList.remove('dropon'); }); if (g) { e.preventDefault(); g.t.classList.add('dropon'); } });
  document.addEventListener('drop', (e) => {
    if (!rdrag) return; const g = grpTarget(e); const ids = rdrag; rdrag = null;
    document.querySelectorAll('#gl .dropon, #gl .drag').forEach((x) => x.classList.remove('dropon', 'drag'));
    if (!g) return; e.preventDefault();
    if (S.deny('schedule')) return;
    const codes = ids.map(codeOf).join(', ');
    if (g.wbs) {
      const w = (S.P().wbs || []).find((x) => x.id === g.wbs); if (!w) return;
      if (ids.every((id) => (actOf(id) || {}).wbsId === g.wbs)) return;
      S.mutate((p) => { p.activities.forEach((a) => { if (ids.includes(a.id)) a.wbsId = g.wbs; }); }, { origin: 'gesto', label: M.L('wbs') + ' ' + codes + ' → ' + w.code, affects: false });
      return;
    }
    const ctx = VH.ctx(); const row = buildRows(ctx, traceInfo(ctx)).find((r) => r.g && r.id === g.gid);
    const val = row && row.members.length ? ((row.members[0].codes || {})[g.code] || '') : '';
    const t = (S.db.codeTypes || []).find((x) => x.id === g.code);
    S.mutate((p) => { p.activities.forEach((a) => { if (!ids.includes(a.id)) return; a.codes = a.codes || {}; if (val) a.codes[g.code] = val; else delete a.codes[g.code]; }); }, { origin: 'gesto', label: 'Codice ' + (t ? t.name : g.code) + ' ' + codes + ' → ' + (val || 'nessun valore'), affects: false });
  });
  document.addEventListener('dragend', () => { if (rdrag) { rdrag = null; document.querySelectorAll('#gl .dropon, #gl .drag').forEach((x) => x.classList.remove('dropon', 'drag')); } });
  Object.assign(M.A, {
    rowWarn(el, ev) { if (ev) ev.stopPropagation(); rowWarn(el, el.getAttribute('data-id')); },
    warnFix(el) { const id = el.getAttribute('data-id'); UI.closePop(); if (el.getAttribute('data-k') === 'link') { const a = actOf(id); const s = S.P().sched || {}; const l = (s.log || []).find((x) => x.actId === id && x.fix === 'link'); panelTab(id, 'legami', l && l.code === 'nopred' ? '#reladd-pred' : '#reladd-succ'); void a; } else panelTab(id, 'stato'); }
  });

  /* clic destro su un pulsante dei Focus: le voci del menu con i tre puntini */
  M.Ctx.register('focus', (el) => {
    const f = M.Focus.get(el.getAttribute('data-id')); if (!f) return [];
    const call = (a, v) => () => M.A[a]({ getAttribute: (k) => (k === 'data-v' ? v : f.id) });
    const ro = f.builtIn ? 'Focus predefinito: duplicalo per cambiarlo' : !M.Focus.canScope(f.scope) ? 'Il tuo ruolo non permette di cambiarlo' : '';
    return [{ label: 'Attiva', icon: 'check', run: () => M.Focus.apply(f.id) }, { sep: true },
      { label: f.builtIn ? 'Modifica una copia' : 'Modifica', icon: 'edit', run: call('focusEdit') }, { label: 'Duplica', icon: 'copy', run: call('focusDup') },
      { label: 'Rinomina', disabled: !!ro, reason: ro, run: call('focusRename') },
      { label: 'Ambito', disabled: !!ro, reason: ro, sub: M.Focus.SCOPES.map(([k, t]) => ({ label: t, checked: f.scope === k, disabled: !M.Focus.canScope(k), reason: 'Il tuo ruolo non lo permette', run: call('focusScope', k) })) },
      { sep: true }, { label: 'Elimina', icon: 'trash', disabled: !!ro, reason: ro, run: call('focusDel') }];
  });
  /* riordino dei pulsanti dei Focus trascinandoli */
  let fdrag = null;
  document.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('.fchip'); if (!c) return; fdrag = c.getAttribute('data-fid'); c.classList.add('drag'); try { e.dataTransfer.setData('text/plain', fdrag); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* */ } });
  document.addEventListener('dragover', (e) => { if (fdrag && e.target.closest && e.target.closest('.fchip')) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    const c = fdrag && e.target.closest && e.target.closest('.fchip'); if (!c) return;
    e.preventDefault();
    const to = M.Focus.list().findIndex((f) => f.id === c.getAttribute('data-fid'));
    const id = fdrag; fdrag = null;
    if (M.Focus.move(id, to)) { M.App.render(true); const b = document.querySelector('.ptool [data-a="focusPop"]'); if (b) M.A.focusPop(b); }
  });
  document.addEventListener('dragend', () => { if (fdrag) { fdrag = null; document.querySelectorAll('.fchip.drag').forEach((x) => x.classList.remove('drag')); } });
  /* Alt+1 ... Alt+9: i primi nove Focus */
  const onGantt = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub === 'gantt'; };
  for (let n = 1; n <= 9; n++) M.Keys.register({ id: 'focus' + n, group: 'Navigazione', label: 'Focus ' + n, keys: ['Alt+' + n], inField: true, when: onGantt, run: () => { const f = M.Focus.list()[n - 1]; if (f) M.Focus.apply(f.id); } });
})(window.M = window.M || {});
