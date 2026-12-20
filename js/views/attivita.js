/* meridian - 03 Attività: tabella, Gantt, reticolo, Traccia, pannello dettagli */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, CPM = M.CPM, esc = U.esc;
  /* altezza delle righe: 28 px, 24 px con la densità Compatta */
  let ROWH = 28;
  const ZOOM = { week: { px: 16, label: 'Settimane' }, month: { px: 3.4, label: 'Mesi' }, quarter: { px: 1.3, label: 'Trimestri' }, year: { px: 0.55, label: 'Anni' } };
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
    const p = ctx.p, fc = M.Focus.effective(), q = (S.ui.search || '').toLowerCase().trim();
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
      if (sa !== sb) return (sa || 0) - (sb || 0);
      return a.code < b.code ? -1 : 1;
    };
    const g = (tr && S.ui.trace.sortLevel) ? 'none' : (fc.group || 'wbs');
    const rows = [];
    if (g === 'wbs') {
      const kids = new Map(); (p.wbs || []).forEach((w) => { const k = w.parent || '__'; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(w); });
      const byW = U.groupBy(acts, (a) => a.wbsId);
      const count = (wid) => (byW.get(wid) || []).length + (kids.get(wid) || []).reduce((s, c) => s + count(c.id), 0);
      const walk = (w, lvl) => {
        if (!count(w.id)) return;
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
        if (g === 'driverType') return r.driverType || 'Non schedulata';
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

  function cellHtml(k, f, ctx, a, tr) {
    if (k === 'level') { const l = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null; return '<td class="n mono ' + (l < 0 ? 'tb-back' : l > 0 ? 'tb-fwd' : l === 0 ? 'tb-sel' : '') + '">' + (l === null ? '' : l > 0 ? '+' + l : l) + '</td>'; }
    const v = f.get(ctx, a);
    let s = f.fmt ? f.fmt(v) : v === null || v === undefined ? '' : String(v);
    if (f.suffix && s) s += f.suffix(ctx, a);
    const cls = [f.num ? 'n' : '', f.mono ? 'mono' : '', f.cls ? f.cls(v) : ''].join(' ').trim();
    const tip = f.tip ? f.tip(ctx, a) : '';
    if (k === 'code') { const r = ctx.s.acts[a.id] || {}; const col = r.crit ? VH.pathColor(r.path) : r.sub ? VH.SUBCOLOR : null; return '<td class="' + cls + '">' + (col ? '<i class="pdot" style="background:' + col + '"></i>' : '<i class="pdot"></i>') + esc(s) + '</td>'; }
    if (k === 'name') return '<td class="nm" title="' + esc(s) + '">' + esc(s) + '</td>';
    return '<td class="' + cls + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + esc(s) + (tip && s ? '<span class="tipdot" aria-hidden="true"></span>' : '') + '</td>';
  }

  function tableHtml(ctx, rows, tr, cks) {
    const fields = VH.fieldsAll(); fields.level = { label: 'Livello', short: 'Liv.', w: 44, num: 1, get: () => null };
    const head = '<tr>' + cks.map((k) => { const f = fields[k]; const srt = M.Focus.effective().sort || {}; const on = srt.col === k; return '<th style="width:' + (f.w || 80) + 'px;min-width:' + (f.w || 80) + 'px" class="' + (f.num ? 'n' : '') + '"><button type="button" class="thb" data-a="sortBy" data-k="' + k + '" title="' + esc(f.label) + '">' + esc(f.short || f.label) + (on ? (srt.dir > 0 ? ' ▲' : ' ▼') : '') + '</button>' + (k === 'driverPred' ? UI.i('driverPred') : k === 'driverType' ? UI.i('driverType') : k === 'tf' ? UI.i('tf') : k === 'level' ? UI.i('trace') : '') + '</th>'; }).join('') + '</tr>';
    const body = rows.map((row) => {
      if (row.g) {
        const sm = groupSummary(ctx, row.members);
        return '<tr class="grp l' + Math.min(row.lvl, 4) + '"' + (row.id.startsWith('w:') && row.id !== 'w:none' ? ' data-ctx="wbs" data-id="' + esc(row.id.slice(2)) + '"' : '') + '><td colspan="' + Math.min(2, cks.length) + '" style="padding-left:' + (6 + row.lvl * 14) + 'px"><button type="button" class="tg" data-a="toggleGroup" data-id="' + esc(row.id) + '" aria-expanded="' + !row.col + '" aria-label="' + (row.col ? 'Espandi' : 'Comprimi') + ' ' + esc(row.label) + '">' + UI.ic(row.col ? 'chevR' : 'chevD', 13) + '</button>' + esc(row.label) + ' <span class="cntg">' + row.members.length + '</span></td>' + cks.slice(2).map((k) => {
          const f = fields[k];
          let v = '';
          if (k === 'start') v = U.fd(sm.start); else if (k === 'finish') v = U.fd(sm.finish); else if (k === 'tf') v = sm.tf === null ? '' : U.int(sm.tf); else if (k === 'od') v = sm.start !== null && sm.finish !== null ? U.int(M.Cal.between(ctx.pcal, sm.start, sm.finish + 1)) : ''; else if (k === 'pct') v = sm.pct === null ? '' : U.pct(sm.pct); else if (k === 'budget') v = U.num(sm.bud); else if (k === 'ev') v = U.num(sm.ev); else if (k === 'ac') v = U.num(sm.ac); else if (k === 'pv') v = U.num(sm.pv); else if (k === 'etc') v = U.num(sm.rem);
          return '<td class="' + (f.num ? 'n' : '') + (k === 'tf' && sm.tf < 0 ? ' neg' : '') + '">' + esc(v) + '</td>';
        }).join('') + '</tr>';
      }
      const a = row.a;
      const lvl = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null;
      const cls = (a.id === S.ui.sel ? 'sel ' : '') + (tr ? (lvl === null ? 'dim' : lvl < 0 ? 'tback' : lvl > 0 ? 'tfwd' : 'tsel') : '');
      return '<tr class="ar ' + cls + '" data-a="selRow" data-ctx="act" data-id="' + esc(a.id) + '" tabindex="-1" aria-selected="' + (a.id === S.ui.sel) + '">' + cks.map((k, i) => { let c = cellHtml(k, fields[k], ctx, a, tr); if (i === 1 && k === 'name') c = c.replace('<td class="nm"', '<td class="nm" style="padding-left:' + (8 + row.lvl * 14) + 'px"'); return c; }).join('') + '</tr>';
    }).join('');
    return '<table class="gt"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  }

  /* ---------- Gantt in SVG ---------- */
  function ganttHtml(ctx, rows, tr) {
    const fg = M.Focus.effective(), FZ = fg.zoom || 'month', GO = fg.gantt || {};
    const p = ctx.p, DD = U.dnOf(p.dataDate);
    let lo = Infinity, hi = -Infinity;
    p.activities.forEach((a) => { const d = VH.dates(ctx, a); [d.start, d.finish].forEach((x) => { if (x !== null && x !== undefined) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); if (GO.baseline) { const b = VH.blDates(ctx, a); [b.start, b.finish].forEach((x) => { if (x !== null && x !== undefined) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); } });
    if (lo === Infinity) { lo = DD - 30; hi = DD + 120; }
    const z = ZOOM[FZ] || ZOOM.month;
    const k0 = U.monthKey(lo) - 1, k1 = U.monthKey(hi) + 1;
    const t0 = U.monthStart(k0), t1 = U.lastOfMonth(U.monthStart(k1)) + 1;
    const X = (d) => Math.round((d - t0) * z.px * 10) / 10;
    ROWH = S.pref('density') === 'compatta' || GO.rowH === 'compatta' ? 24 : 28;
    const W = X(t1) + 2, HH = 44, H = HH + rows.length * ROWH;
    let g = '', hd = '';
    /* intestazione temporale (svg separato e fisso in alto) */
    hd += '<rect x="0" y="0" width="' + W + '" height="' + HH + '" class="gh"/>';
    const vl = (x, y1, cls) => { hd += '<line x1="' + x + '" x2="' + x + '" y1="' + y1 + '" y2="' + HH + '" class="' + cls + '"/>'; g += '<line x1="' + x + '" x2="' + x + '" y1="' + HH + '" y2="' + H + '" class="' + cls + '"/>'; };
    if (FZ === 'week') {
      for (let k = k0; k <= k1; k++) { const s = U.monthStart(k); hd += '<text x="' + (X(s) + 4) + '" y="15" class="ght">' + U.MONTHS[k % 12] + ' ' + Math.floor(k / 12) + '</text>'; vl(X(s), 0, 'gml'); }
      for (let d = t0; d < t1; d++) if (U.weekday(d) === 0) { hd += '<text x="' + (X(d) + 2) + '" y="36" class="ghs">' + U.ymd(d)[2] + '</text>'; vl(X(d), 22, 'gwl'); }
      if (GO.nonWork !== false) for (let d = t0; d < t1; d++) if (!M.Cal.isWork(ctx.pcal, d)) g += '<rect x="' + X(d) + '" y="' + HH + '" width="' + z.px + '" height="' + (H - HH) + '" class="nwd"/>';
    } else {
      let lastY = null;
      for (let k = k0; k <= k1; k++) {
        const s = U.monthStart(k), y = Math.floor(k / 12);
        if (y !== lastY) { hd += '<text x="' + (X(s) + 4) + '" y="15" class="ght">' + y + '</text>'; vl(X(s), 0, 'gyl'); lastY = y; }
        if (FZ === 'month' || (FZ === 'quarter' && k % 3 === 0) || (FZ === 'year' && k % 6 === 0)) { hd += '<text x="' + (X(s) + 3) + '" y="36" class="ghs">' + (FZ === 'quarter' ? 'T' + (Math.floor((k % 12) / 3) + 1) : U.MONTHS[k % 12]) + '</text>'; vl(X(s), 22, 'gml'); }
      }
    }
    /* righe */
    const ypos = new Map();
    const selIdx = rows.findIndex((row) => !row.g && row.a.id === S.ui.sel);
    g += '<rect id="gsel" x="0" y="' + (selIdx >= 0 ? HH + selIdx * ROWH : -ROWH) + '" width="' + W + '" height="' + ROWH + '" class="gsel"' + (selIdx >= 0 ? '' : ' visibility="hidden"') + '/>';
    rows.forEach((row, i) => {
      const y = HH + i * ROWH;
      if (row.g) {
        const sm = groupSummary(ctx, row.members);
        g += '<rect x="0" y="' + y + '" width="' + W + '" height="' + ROWH + '" class="ggrp"/>';
        if (sm.start !== null && sm.finish !== null) g += '<path d="M' + X(sm.start) + ' ' + (y + 10) + 'h' + Math.max(2, X(sm.finish + 1) - X(sm.start)) + 'v8l-4 -4h' + (-(Math.max(2, X(sm.finish + 1) - X(sm.start)) - 8)) + 'l-4 4z" class="gsum"/>';
        return;
      }
      const a = row.a; ypos.set(a.id, y);
      const r = ctx.s.acts[a.id];
      const lvl = tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : null;
      const dim = tr && lvl === null ? ' op' : '';
      g += '<g class="gb' + dim + '" data-a="selRow" data-ctx="act" data-id="' + esc(a.id) + '" data-y="' + y + '">';
      const bl = GO.baseline ? VH.blDates(ctx, a) : {};
      if (bl.start !== undefined || bl.finish !== undefined) { const bs = bl.start !== null && bl.start !== undefined ? bl.start : bl.finish, bf = bl.finish !== null && bl.finish !== undefined ? bl.finish : bl.start; if (CPM.isMile(a)) g += '<path d="M' + X(bs + (a.type === 'finish' ? 1 : 0)) + ' ' + (y + 19) + 'l4 4 -4 4 -4 -4z" class="gbl"/>'; else g += '<rect x="' + X(bs) + '" y="' + (y + 21) + '" width="' + Math.max(2, X(bf + 1) - X(bs)) + '" height="4" class="gbl"/>'; }
      if (!r) { g += '</g>'; return; }
      const tcol = lvl === null ? null : lvl < 0 ? 'var(--g-trace-back)' : lvl > 0 ? 'var(--g-trace-fwd)' : 'var(--primary)';
      const remCol = tcol || (a.type === 'loe' ? 'var(--g-loe)' : r.crit ? VH.pathColor(r.path) : r.sub ? VH.SUBCOLOR : 'var(--g-remaining)');
      const actCol = tcol ? tcol : 'var(--g-actual)';
      if (CPM.isMile(a)) {
        const x = a.type === 'start' ? X(a.as ? U.dnOf(a.as) : r.es) : X(a.af ? U.dnOf(a.af) + 1 : r.ef);
        g += '<path data-part="mile" d="M' + x + ' ' + (y + 6) + 'l7 7 -7 7 -7 -7z" style="fill:' + (a.af || (a.type === 'start' && a.as) ? actCol : remCol) + '"/>';
        g += '<text x="' + (x + 10) + '" y="' + (y + 18) + '" class="gtx">' + esc(U.fd(a.type === 'start' ? (a.as ? U.dnOf(a.as) : r.es) : (a.af ? U.dnOf(a.af) : r.ef - 1))) + '</text>';
      } else if (a.type === 'wbs') {
        g += '<rect data-part="sum" x="' + X(r.es) + '" y="' + (y + 9) + '" width="' + Math.max(2, X(r.ef) - X(r.es)) + '" height="8" style="fill:' + (tcol || 'var(--summary)') + '"/>';
      } else {
        if (a.as) {
          const ae = a.af ? U.dnOf(a.af) + 1 : Math.max(U.dnOf(a.as), DD + 1);
          g += '<rect data-part="' + (a.type === 'loe' ? 'sum' : 'act') + '" x="' + X(U.dnOf(a.as)) + '" y="' + (y + 6) + '" width="' + Math.max(2, X(ae) - X(U.dnOf(a.as))) + '" height="13" style="' + (a.type === 'loe' && !tcol ? 'fill:var(--g-loe);filter:brightness(.85)' : 'fill:' + actCol) + '" rx="1"/>';
        }
        if (a.as && !a.af && a.susp && a.susp.to) { const ae = Math.max(U.dnOf(a.as), DD + 1), rs0 = r.rs !== null && r.rs !== undefined ? r.rs : r.es; if (rs0 > ae) g += '<rect x="' + X(ae) + '" y="' + (y + 8) + '" width="' + (X(rs0) - X(ae)) + '" height="9" class="gsusp"/><text x="' + (X(ae) + 3) + '" y="' + (y + 4) + '" class="gtx gsusp-t">sospesa fino al ' + U.fd(U.dnOf(a.susp.to)).slice(0, 5) + '</text>'; }
        if (!a.af) { const rs = r.rs !== null && r.rs !== undefined ? r.rs : r.es; if (r.ef > rs) { const rw = Math.max(2, X(r.ef) - X(rs)); g += '<rect data-part="' + (a.type === 'loe' ? 'sum' : 'rem') + '" x="' + X(rs) + '" y="' + (y + 6) + '" width="' + rw + '" height="13" style="fill:' + remCol + '" rx="1"/>'; if (a.type !== 'loe') g += '<rect data-part="edge" class="gedge" x="' + (X(rs) + rw - Math.min(6, rw / 2)) + '" y="' + (y + 4) + '" width="' + Math.min(6, rw / 2) + '" height="17"/>'; } }
        const endX = X(a.af ? U.dnOf(a.af) + 1 : r.ef);
        if (FZ !== 'year' && GO.labels !== 'none') g += '<text x="' + (endX + 4) + '" y="' + (y + 17) + '" class="gtx">' + esc(GO.labels === 'name' ? a.name : a.code) + '</text>';
      }
      g += '<title>' + esc(a.code + ' ' + a.name + (r.why ? '\n' + r.why : '')) + '</title></g>';
    });
    /* legami */
    if (GO.links) {
      p.rels.forEach((rel) => {
        const yp = ypos.get(rel.pred), ys = ypos.get(rel.succ); if (yp === undefined || ys === undefined) return;
        const P = ctx.s.acts[rel.pred], Sx = ctx.s.acts[rel.succ]; if (!P || !Sx) return;
        const drv = ctx.s.rels && ctx.s.rels[rel.id] && ctx.s.rels[rel.id].driving;
        const x1 = rel.type === 'SS' || rel.type === 'SF' ? X(P.es) : X(P.ef);
        const x2 = rel.type === 'FF' || rel.type === 'SF' ? X(Sx.ef) : X(Sx.rs !== null && Sx.rs !== undefined ? Sx.rs : Sx.es);
        const y1 = yp + 13, y2 = ys + 13;
        const mx = rel.type === 'FF' || rel.type === 'SF' ? Math.max(x1, x2) + 8 : Math.max(x1 + 6, Math.min(x2 - 6, x1 + 10));
        g += '<path d="M' + x1 + ' ' + y1 + 'H' + mx + 'V' + y2 + 'H' + x2 + '" class="glk' + (drv ? ' drv' : '') + '" marker-end="url(#arr)"/>';
      });
      g += '<defs><marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--muted)"/></marker></defs>';
    }
    /* linea di avanzamento */
    if (GO.progLine && ctx.bls) {
      let d = '';
      rows.forEach((row, i) => {
        const y = HH + i * ROWH + 13;
        let x = X(DD + 1);
        if (!row.g) { const a = row.a; const b = VH.blDates(ctx, a); const cur = VH.dates(ctx, a); if ((a.as || (b.start !== undefined && b.start !== null && b.start <= DD)) && !a.af && b.finish !== undefined && b.finish !== null && cur.finish !== null) { x = X(DD + 1 - (cur.finish - b.finish)); } }
        d += (d ? 'L' : 'M') + x + ' ' + y;
      });
      g += '<path d="' + d + '" class="gprog"/>';
    }
    g += '<line x1="' + X(DD + 1) + '" x2="' + X(DD + 1) + '" y1="' + HH + '" y2="' + H + '" class="gdd"/>';
    hd += '<line x1="' + X(DD + 1) + '" x2="' + X(DD + 1) + '" y1="22" y2="' + HH + '" class="gdd"/><rect x="' + (X(DD + 1) + 2) + '" y="24" width="64" height="12" rx="2" style="fill:var(--dd-label)"/><text x="' + (X(DD + 1) + 4) + '" y="33" class="gddt">DD ' + U.fd(DD) + '</text>';
    const full = '<svg class="gantt" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagramma di Gantt">' + hd + g + '</svg>';
    const head = '<svg class="gantt" width="' + W + '" height="' + HH + '" viewBox="0 0 ' + W + ' ' + HH + '" aria-hidden="true">' + hd + '</svg>';
    const body = '<svg class="gantt" width="' + W + '" height="' + Math.max(1, H - HH) + '" viewBox="0 ' + HH + ' ' + W + ' ' + Math.max(1, H - HH) + '" role="img" aria-label="Diagramma di Gantt">' + g + '</svg>';
    const geom = { t0, px: z.px, HH, ROWH, rowIds: rows.map((row) => (row.g ? null : row.a.id)), rowWbs: rows.map((row) => (row.g ? (String(row.id).indexOf('w:') === 0 && row.id !== 'w:none' ? row.id.slice(2) : null) : row.a.wbsId)) };
    return { svg: full, head, body, X, t0, W, geom };
  }

  function pathsBar(ctx) {
    const s = ctx.s; if (!s.paths) return '';
    const crit = S.S().criticalMode === 'TF' ? M.L('tf', 'esteso') + ' ≤ ' + S.S().tfThreshold : M.L('longest');
    return '<div class="pathsbar"><b>Percorsi critici: ' + s.paths.length + '</b>' + UI.i('paths') + s.paths.map((x) => '<button type="button" class="pchip' + ((M.Focus.effective().filter || {}).special === 'path:' + x.n ? ' on' : '') + '" data-a="filterPath" data-n="' + x.n + '" title="Filtra il percorso ' + x.n + '"><i style="background:' + VH.pathColor(x.n) + '"></i>P' + x.n + ': ' + x.count + ' att., ' + U.int(x.length) + ' g, ' + M.L('tf') + ' ' + U.int(x.float) + '</button>').join('') + (S.S().subOn ? '<span class="pchip static"><i style="background:' + VH.SUBCOLOR + '"></i>Sub-critiche (float ≤ ' + S.S().subThreshold + ' g): ' + s.subCount + '</span>' + UI.i('subcrit') : '') + '<span class="muted small">Criterio: ' + crit + '</span>' + UI.i('critical') + '</div>';
  }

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
      const changes = S.inPreview() ? UI.chip(S.preview.changes + ' modifiche in anteprima', 'warn') : '';
      const view = S.ui.view || 'gantt';
      let content;
      if (view === 'net') content = M.Views.reticolo.render(ctx, tr);
      else {
        const gh = ganttHtml(ctx, rows, tr);
        M.Views.attivita.geom = gh.geom;
        content = '<div class="gw" id="gw"><div class="gl" id="gl" data-keep="gl" style="--glw:' + (Number(S.pref('tableWidth')) || 560) + 'px">' + tableHtml(ctx, rows, tr, cks) + '</div><div class="gsplit" aria-hidden="true"></div><div class="gr" id="gr" data-keep="gr"><div class="gtop">' + gh.head + '</div>' + gh.body + '</div></div>' +
          UI.legend([['Consuntivo', 'var(--g-actual)'], ['Rimanente', 'var(--g-remaining)']].concat((ctx.s.paths || []).map((x) => [M.L('critPath') + ' ' + x.n, VH.pathColor(x.n)])).concat([[M.L('subcrit'), VH.SUBCOLOR], [M.L('baseline') + ' ' + (ctx.bl ? ctx.bl.code : ''), 'var(--g-baseline)', 'height:5px'], [M.L('loe', 'esteso'), 'var(--g-loe)'], [M.L('dataDate') + ' ' + U.fd(p.dataDate), 'none', 'border-left:2px dashed var(--dd);width:2px;border-radius:0']]).concat(S.ui.trace.on ? [['Traccia indietro', 'var(--g-trace-back)'], ['Traccia avanti', 'var(--g-trace-fwd)']] : []));
      }
      return '<div class="head"><div><p class="ey">' + esc(p.code) + ' - ' + esc(p.workName || p.name) + '</p><h1>Attività e Gantt</h1></div><div class="acts">' + changes +
        (canEdit ? '<button type="button" class="btn" data-a="addAct">' + UI.ic('plus') + 'Attività</button><button type="button" class="btn" data-a="pasteOpen">' + UI.ic('paste') + 'Incolla da Excel</button>' + UI.i('paste') : '') +
        '<button type="button" class="btn" data-a="exportView">' + UI.ic('down') + 'Esporta la vista</button>' + UI.i('export') + '</div></div>' +
        '<section class="card pad0' + (fc.gantt.rowH === 'compatta' ? ' rowc' : '') + '">' + (view === 'gantt' ? focusBar(p) : '') + '<div class="tool">' +
        '<label class="lbl srch">' + UI.ic('search', 16) + '<input class="inp sm" type="search" placeholder="Cerca ID o nome" value="' + esc(S.ui.search || '') + '" data-i="search" aria-label="Cerca attività"></label>' +
        '<span class="sp"></span>' + (view === 'net' ? traceBtn() + UI.i('network') : '') +
        '</div>' + (S.ui.trace.on ? traceBar(ctx, tr) : '') + pathsBar(ctx) + content + '</section>';
    },
    /* seleziona un'attività senza ridisegnare la pagina */
    select(id) {
      S.ui.sel = id; S.saveUi();
      if (S.ui.trace.on || S.ui.view === 'net' || !document.getElementById('gl')) { M.App.render(true); return; }
      U.$$('#gl tr[data-id]').forEach((tr) => { const on = tr.getAttribute('data-id') === id; tr.classList.toggle('sel', on); tr.setAttribute('aria-selected', on); });
      const gs = document.getElementById('gsel'), gb = document.querySelector('#gr g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      if (gs) { if (gb) { gs.setAttribute('y', gb.getAttribute('data-y')); gs.removeAttribute('visibility'); } else gs.setAttribute('visibility', 'hidden'); }
      M.Views.detail.refresh();
    },
    after() {
      const gl = document.getElementById('gl'), gr = document.getElementById('gr');
      if (gl && gr) {
        let lock = false;
        gl.addEventListener('scroll', () => { if (lock) return; lock = true; gr.scrollTop = gl.scrollTop; lock = false; });
        gr.addEventListener('scroll', () => { if (lock) return; lock = true; gl.scrollTop = gr.scrollTop; lock = false; });
        if (!M.Views.attivita._scrolled) {
          M.Views.attivita._scrolled = true;
          const p = S.P(); const DD = U.dnOf(p.dataDate);
          const dd = gr.querySelector('.gtop .gdd'); if (dd) gr.scrollLeft = Math.max(0, Number(dd.getAttribute('x1')) - gr.clientWidth * 0.35);
          void DD;
        }
        const sel = gl.querySelector('tr.sel');
        if (sel && M.Views.attivita._scrollToSel) { M.Views.attivita._scrollToSel = false; const top = sel.offsetTop - gl.clientHeight / 2; gl.scrollTop = top; gr.scrollTop = top; }
      }
      if (gl && window.ResizeObserver) {
        /* la larghezza scelta trascinando il bordo si ricorda */
        let pressed = false, last = Math.round(gl.getBoundingClientRect().width);
        gl.addEventListener('pointerdown', () => { pressed = true; });
        const save = U.debounce((w) => { pressed = false; if (w !== Number(S.pref('tableWidth'))) { S.setPref('tableWidth', w, { render: false }); gl.style.setProperty('--glw', w + 'px'); } }, 300);
        new ResizeObserver(() => { const w = Math.round(gl.getBoundingClientRect().width); if (w === last) return; last = w; if (pressed) save(w); }).observe(gl);
      }
      if (gr && M.Gesture) M.Gesture.attach(gr.querySelector(':scope > svg.gantt'));
      if (S.ui.view === 'net' && M.Views.reticolo.after) M.Views.reticolo.after();
    },
    paste(text) { if (S.can('schedule')) M.Paste.open(text, 'activities'); },
    buildRows, cols, traceInfo, layout,
    ganttSvg() { const ctx = VH.ctx(); const tr = traceInfo(ctx); return ganttHtml(ctx, buildRows(ctx, tr), tr); }
  };

  /* ---------- azioni ---------- */
  Object.assign(M.A, {
    selRow(el) { const id = el.getAttribute('data-id'); if (S.ui.sel === id && !S.ui.trace.on) return; M.Views.attivita.select(id); },
    toggleGroup(el, ev) { ev.stopPropagation(); const k = el.getAttribute('data-id'); S.ui.collapsed[k] = !S.ui.collapsed[k]; S.saveUi(); M.App.render(true); },
    /* clic sull'intestazione: crescente, decrescente, nessuno; scrive nel Focus attivo come bozza */
    sortBy(el) { const k = el.getAttribute('data-k'); const s0 = M.Focus.effective().sort || {}; let sort; if (s0.col === k) sort = s0.dir > 0 ? { col: k, dir: -1 } : { col: null, dir: 1 }; else sort = { col: k, dir: 1 }; M.Focus.setDraft({ sort }); },
    tgl(el) { const k = { showBL: 'baseline', showLinks: 'links', showProgLine: 'progLine' }[el.getAttribute('data-k')]; if (!k) return; const g = M.Focus.effective().gantt || {}; M.Focus.setDraft({ gantt: { [k]: !g[k] } }); },
    viewSel(el) { M.App.go('programma', el.getAttribute('data-v') === 'net' ? 'reticolo' : 'gantt'); },
    filterPath(el) { const f = 'path:' + el.getAttribute('data-n'); const fl = M.Focus.effective().filter || {}; M.Focus.setDraft({ filter: { logic: fl.logic || 'E', conds: fl.conds || [], special: fl.special === f ? '' : f } }); },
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
      UI.toast('Attività aggiunta' + (sel ? ' dopo ' + sel.code + ' (FS)' : '') + '. Completa i dati nel pannello dettagli.', 'ok');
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
  M.I.search = function (el) { S.ui.search = el.value; S.saveUi(); M.App.render(true); const i = U.$('[data-i="search"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };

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
    const shown = () => document.querySelector('#gl tr[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    S.ui.sel = id; S.saveUi(); V._scrollToSel = true;
    if (!shown()) { M.Focus.setDraft({ filter: { logic: 'E', conds: [] } }, { render: false }); S.ui.collapsed = {}; if (S.ui.trace.on) S.ui.trace.hide = false; S.saveUi(); }
    M.App.render(true);
    const tr = shown(); if (!tr) return;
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
    el.innerHTML = '<p class="help">' + rp.rows.length + ' sostituzioni trovate' + (good < rp.rows.length ? ', ' + (rp.rows.length - good) + ' rifiutate' : '') + '.</p>' +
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
  M.Views.attivita.focusAct = focusAct;
  M.Views.attivita.replaceRows = rCompute;
  M.Keys.register({ id: 'goto', group: 'Navigazione', label: 'Vai a un\'attività', keys: ['Ctrl+g'], inField: true, when: () => !M.App.isPhone(), run: gotoOpen });
  M.Keys.register({ id: 'replace', group: 'Generale', label: 'Trova e sostituisci', keys: ['Ctrl+h'], inField: true, when: () => !M.App.isPhone(), run: replaceOpen });

  /* ---------- barra dei Focus ---------- */
  const GROUPS = () => [['wbs', 'WBS'], ['none', 'Nessuno'], ['path', 'Percorso critico'], ['driverType', 'Tipo di driver'], ['status', 'Stato']].concat((S.db.codeTypes || []).map((t) => ['code_' + t.id, 'Codice ' + t.name]));
  const SPECIALS = (p) => [['', 'Nessuno']].concat(FILTERS.filter(([k]) => k !== 'all')).concat([['la14', 'Look-ahead 2 settimane'], ['la28', 'Look-ahead 4 settimane'], ['warnings', 'Con avvisi del log'], ['mine', 'Modificate da me'], ['moved', 'Spostate dall\'anteprima']])
    .concat(((p.sched || {}).paths || []).map((x) => ['path:' + x.n, 'Percorso critico ' + x.n])).concat((p.drawings || []).map((d) => ['dw:' + d.id, 'Tavola ' + d.code]));
  function traceBtn() { return '<button type="button" class="btn sm' + (S.ui.trace.on ? ' on trace' : '') + '" aria-pressed="' + !!S.ui.trace.on + '" data-a="traceToggle">' + UI.ic('trace', 16) + 'Traccia</button>'; }
  function focusBar(p) {
    const act = M.Focus.active(), draft = M.Focus.hasDraft(), tmp = draft && S.ui.focusDraft.tempName;
    const list = M.Focus.list(p);
    const chip = (f, i) => {
      const on = f.id === act.id;
      return '<span class="fchip' + (on ? ' on' : '') + '" draggable="true" data-ctx="focus" data-id="' + esc(f.id) + '" data-fid="' + esc(f.id) + '"><button type="button" class="lz' + (on ? ' on' : '') + '" data-a="focusPick" data-id="' + esc(f.id) + '" aria-pressed="' + on + '" title="' + esc(f.name) + (i < 9 ? ' (' + esc(M.Keys.label('focus' + (i + 1))) + ')' : '') + '"><i style="background:' + esc(f.color || 'var(--c-1)') + '"></i>' + esc(f.name) + (on && draft ? '<b class="fdot" title="Modifiche non salvate" aria-label="modifiche non salvate"></b>' : '') + '</button>' +
        '<button type="button" class="fmore" data-a="focusMenu" data-id="' + esc(f.id) + '" aria-haspopup="menu" aria-label="Menu del Focus ' + esc(f.name) + '">' + UI.ic('more', 14) + '</button></span>' +
        (on && draft && tmp ? '<span class="lz on ftemp" title="Focus temporaneo">' + esc(tmp) + '<button type="button" class="ibx" data-a="focusRevert" aria-label="Togli il Focus temporaneo ' + esc(tmp) + '">' + UI.ic('x', 13) + '</button></span>' : '') +
        (on && draft ? '<button type="button" class="btn sm" data-a="focusSaveDraft">Salva</button><button type="button" class="btn sm" data-a="focusRevert">Ripristina</button>' : '');
    };
    return '<div class="fbar" role="toolbar" aria-label="Focus"><span class="flab">Focus ' + UI.i('layout') + '</span><div class="flist">' + list.map(chip).join('') +
      '<button type="button" class="lz add" data-a="focusSaveNew">' + UI.ic('plus', 13) + 'Salva focus</button></div>' +
      '<span class="fright">' + traceBtn() + '<button type="button" class="btn sm" data-a="viewMenu" aria-haspopup="menu">' + UI.ic('eye', 16) + 'Visualizza ' + UI.ic('chevD', 13) + '</button></span></div>';
  }
  function viewMenu(el) {
    const fc = M.Focus.effective(), g = fc.gantt || {};
    const tg = (k, t) => '<button type="button" class="menuit' + (g[k] ? ' on' : '') + '" role="menuitemcheckbox" aria-checked="' + !!g[k] + '" data-a="viewOpt" data-k="' + k + '">' + t + (g[k] ? UI.ic('check', 15) : '') + '</button>';
    UI.popover(el, '<b class="pt">Visualizza</b>' + tg('baseline', M.L('baseline')) + tg('links', 'Legami') + tg('progLine', 'Linea di avanzamento') + tg('nonWork', 'Giorni non lavorativi') +
      '<label class="fld">Scala del tempo<select class="inp sm" data-c="zoomSel">' + Object.entries(ZOOM).map(([k, v]) => '<option value="' + k + '"' + (fc.zoom === k ? ' selected' : '') + '>' + v.label + '</option>').join('') + '</select></label>' +
      '<label class="fld">Raggruppa<select class="inp sm" data-c="groupSel">' + GROUPS().map(([k, v]) => '<option value="' + k + '"' + (fc.group === k ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>' +
      '<button type="button" class="menuit" data-a="colsOpen">Colonne...</button><p class="help">Le scelte cambiano il Focus attivo: Salva le rende stabili.</p>');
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
    focusPick(el) { M.Focus.apply(el.getAttribute('data-id')); },
    focusMenu(el) { if (UI.popOpenFor(el)) { UI.closePop(); return; } focusMenu(el); },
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
    if (M.Focus.move(id, to)) M.App.render(true);
  });
  document.addEventListener('dragend', () => { if (fdrag) { fdrag = null; document.querySelectorAll('.fchip.drag').forEach((x) => x.classList.remove('drag')); } });
  /* Alt+1 ... Alt+9: i primi nove Focus */
  const onGantt = () => { const r = M.App.route(); return r.mod === 'programma' && r.sub === 'gantt'; };
  for (let n = 1; n <= 9; n++) M.Keys.register({ id: 'focus' + n, group: 'Navigazione', label: 'Focus ' + n, keys: ['Alt+' + n], inField: true, when: onGantt, run: () => { const f = M.Focus.list()[n - 1]; if (f) M.Focus.apply(f.id); } });
})(window.M = window.M || {});
