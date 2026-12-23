/* meridian - composizione delle pagine di stampa: dai blocchi degli elementi alle pagine, con intestazione, piè di pagina, tabelle e Gantt divisi su più pagine */
(function (M) {
  'use strict';
  const MM = 72 / 25.4;
  const ROW = 14, HEAD = 16, FONT = 8.5, GAP = 4, SPACE = 8;
  const TITLE_H = 22, KPI_H = 46, KPI_GAP = 6;

  /* dimensioni della pagina in punti: carta e orientamento dell'elemento, se indicati, altrimenti del modello */
  function pageSize(tpl, o) {
    const t = Object.assign({}, tpl || {}, o && o.paper ? { paper: o.paper } : {}, o && o.orient ? { orient: o.orient } : {});
    const mm = M.PrintTpl ? M.PrintTpl.size(t) : [210, 297];
    return [Math.round(mm[0] * MM * 100) / 100, Math.round(mm[1] * MM * 100) / 100];
  }
  /* area utile: pagina meno margini, intestazione e piè di pagina */
  function areaOf(size, tpl) {
    const m = (tpl && tpl.margins) || { t: 12, r: 10, b: 12, l: 10 };
    const hh = ((tpl && tpl.header && tpl.header.height) || 0) * MM, fh = ((tpl && tpl.footer && tpl.footer.height) || 0) * MM;
    const ml = m.l * MM, mr = m.r * MM, mt = m.t * MM, mb = m.b * MM;
    const w = size[0] - ml - mr;
    return {
      x: ml, y: mt + hh + (hh ? GAP : 0), w, h: size[1] - mt - mb - hh - fh - (hh ? GAP : 0) - (fh ? GAP : 0),
      header: { x: ml, y: mt, w, h: hh }, footer: { x: ml, y: size[1] - mb - fh, w, h: fh }
    };
  }
  /* righe di testo spezzate con una larghezza media dei caratteri (prudente) */
  function wrap(text, size, width) {
    const cpl = Math.max(8, Math.floor(width / (size * 0.52)));
    const out = [];
    String(text || '').split('\n').forEach((par) => {
      const words = par.split(/\s+/).filter(Boolean); let line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach((w) => {
        while (w.length > cpl) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, cpl)); w = w.slice(cpl); }
        if (!line) line = w; else if ((line + ' ' + w).length <= cpl) line += ' ' + w; else { out.push(line); line = w; }
      });
      if (line) out.push(line);
    });
    return out;
  }
  /* larghezze delle colonne in punti, in proporzione ai pesi */
  function colWidths(cols, w) { const t = cols.reduce((a, c) => a + (Number(c.w) || 1), 0) || 1; return cols.map((c) => ((Number(c.w) || 1) / t) * w); }

  /* pagine di un elemento: ogni pagina è { size, items: [{ block, x, y, w, h, slice }], area, title } */
  function paginate(blocks, tpl, o) {
    o = o || {};
    const size = pageSize(tpl, o), A = areaOf(size, tpl);
    const pages = []; let page = null, y = 0;
    const newPage = () => { page = { size, area: A, items: [], title: o.title || '' }; pages.push(page); y = A.y; return page; };
    const left = () => A.y + A.h - y;
    const put = (block, x, h, w, slice) => { page.items.push({ block, x, y, w, h, slice: slice || null }); y += h; };
    const ensure = (h) => { if (!page || (page.items.length && left() < h)) newPage(); };
    newPage();
    /* altezza di un grafico non diviso, per non lasciare il suo titolo da solo in fondo alla pagina */
    const svgH = (b) => { if (!b || b.type !== 'svg' || b.split === 'x') return ROW * 3; const W0 = b.crop ? b.crop.x1 - b.crop.x0 : b.w; return Math.min(A.h - TITLE_H - SPACE, b.h * Math.min(1.2, A.w / W0)); };
    /* tabella corta (fino a 12 righe): intera nella stessa pagina, con il suo titolo; più lunga: almeno 3 righe per parte */
    const short = (b) => b && b.type === 'table' && b.rows.length && b.rows.length <= 12 && HEAD + b.rows.length * ROW + TITLE_H + SPACE <= A.h;
    const nextH = (b) => (short(b) ? HEAD + b.rows.length * ROW : svgH(b));
    (blocks || []).forEach((b, bi) => {
      if (!b) return;
      if (page.items.length) y += SPACE;
      if (b.type === 'pagebreak') { if (page.items.length) newPage(); return; }
      if (b.type === 'title') { ensure(TITLE_H + SPACE + nextH(blocks[bi + 1])); put(b, A.x, TITLE_H, A.w); return; }
      if (b.type === 'text') {
        const sz = b.size || 9, lh = sz * 1.35; const lines = wrap(b.text, sz, A.w);
        let i = 0;
        while (i < lines.length) { ensure(lh * Math.min(2, lines.length - i)); const n = Math.max(1, Math.min(lines.length - i, Math.floor(left() / lh))); put(b, A.x, n * lh, A.w, { lines: lines.slice(i, i + n), lh }); i += n; if (i < lines.length) newPage(); }
        return;
      }
      if (b.type === 'kpis') {
        const items = b.items || []; const cols = Math.max(1, Math.min(items.length, Math.floor(A.w / 130)));
        for (let r0 = 0; r0 < items.length; r0 += cols) { ensure(KPI_H); put(b, A.x, KPI_H, A.w, { from: r0, to: Math.min(items.length, r0 + cols), cols }); if (r0 + cols < items.length) y += KPI_GAP; }
        return;
      }
      if (b.type === 'table') {
        const widths = colWidths(b.cols, A.w); const n = b.rows.length; const grp = new Set(b.groups || []);
        if (!n) { ensure(HEAD + ROW); put(b, A.x, HEAD + ROW, A.w, { r0: 0, r1: 0, head: true, widths, empty: true }); return; }
        let r = 0, first = true;
        while (r < n) {
          ensure(first && short(b) ? HEAD + n * ROW : HEAD + ROW * Math.min(3, n - r));
          let k = Math.max(1, Math.floor((left() - (first || b.repeatHead !== false ? HEAD : 0)) / ROW));
          k = Math.min(k, n - r);
          /* le ultime righe non vanno da sole nella pagina dopo */
          if (n - r - k > 0 && n - r - k < 3 && k > 5) k -= 3 - (n - r - k);
          /* una riga di gruppo non resta sola in fondo alla pagina */
          while (k > 1 && r + k < n && grp.has(r + k - 1)) k--;
          const head = first || b.repeatHead !== false;
          put(b, A.x, (head ? HEAD : 0) + k * ROW, A.w, { r0: r, r1: r + k, head, widths, cont: !first });
          r += k; first = false;
          if (r < n) newPage();
        }
        return;
      }
      if (b.type === 'svg') {
        const W0 = b.crop ? b.crop.x1 - b.crop.x0 : b.w, X0 = b.crop ? b.crop.x0 : 0;
        if (b.split === 'x' && b.rowH && b.nrows !== undefined) { ganttPages(b, W0, X0); return; }
        if (b.split === 'x') { imagePages(b, W0, X0); return; }
        let s = Math.min(1.2, A.w / W0); let h = b.h * s;
        if (h > A.h) { s = A.h / b.h; h = A.h; }
        ensure(h); if (left() < h) newPage();
        put(b, A.x, h, W0 * s, { sx: X0, sy: 0, sw: W0, sh: b.h, s });
      }
    });

    /* Gantt: tabella del Focus ripetuta a sinistra di ogni pagina, barre divise in larghezza e righe divise in altezza */
    function ganttPages(b, W0, X0) {
      const fp = Number(b.fitPages) || 0;
      const leftPx = b.left ? b.left.cols.reduce((a, c) => a + (c.px || 80), 0) : 0;
      const sRow = ROW / b.rowH;
      const leftW = (s) => Math.min(A.w * 0.45, leftPx * 0.62 * (s / sRow));
      let s = sRow;
      if (fp) for (let k = 0; k < 6; k++) s = Math.min(sRow, ((A.w - leftW(s)) * fp) / W0);
      const lw = b.left ? leftW(s) : 0, bw = A.w - lw;
      const nx = Math.max(1, Math.ceil((W0 * s) / bw - 0.001));
      const headH = b.headH * s, pitch = b.rowH * s;
      const chunks = [];
      let r = 0; let room = left();
      if (page.items.length && room < headH + pitch * 3) { newPage(); room = left(); }
      if (!b.nrows) chunks.push([0, 0]);
      while (r < b.nrows) { const k = Math.max(1, Math.min(b.nrows - r, Math.floor((room - headH) / pitch))); chunks.push([r, r + k]); r += k; room = A.h; }
      chunks.forEach((c, ci) => {
        for (let xi = 0; xi < nx; xi++) {
          if (ci || xi) newPage();
          const sx = X0 + (xi * bw) / s, sw = Math.min(bw / s, X0 + W0 - sx);
          put(b, A.x, headH + (c[1] - c[0]) * pitch, lw + sw * s, { sx, sw, r0: c[0], r1: c[1], s, leftW: lw, pitch, headH, page: xi + 1, pagesX: nx });
        }
      });
    }
    /* disegno grande (reticolo): diviso in porzioni grandi quanto l'area utile */
    function imagePages(b, W0, X0) {
      const fp = Number(b.fitPages) || 1;
      let s = Math.min(1, (A.w * fp) / W0);
      const nx = Math.max(1, Math.ceil((W0 * s) / A.w - 0.001));
      if (page.items.length && left() < Math.min(b.h * s, A.h)) newPage();
      const firstRoom = left();
      const ny = Math.max(1, Math.ceil((b.h * s - firstRoom) / A.h - 0.001) + 1);
      for (let yi = 0, sy = 0; yi < ny && sy < b.h; yi++) {
        const room = yi ? A.h : firstRoom; const sh = Math.min(room / s, b.h - sy);
        for (let xi = 0; xi < nx; xi++) {
          if (yi || xi) newPage();
          const sx = X0 + (xi * A.w) / s, sw = Math.min(A.w / s, X0 + W0 - sx);
          put(b, A.x, sh * s, sw * s, { sx, sy, sw, sh, s });
        }
        sy += sh;
      }
    }
    return pages.filter((pg, i) => pg.items.length || i === 0);
  }

  /* documento di più elementi: ognuno parte da una pagina nuova; con toc e più elementi la prima pagina è l'indice */
  function compose(items, tpl, o) {
    o = o || {};
    const pages = []; const toc = [];
    (items || []).forEach((it, i) => {
      const pp = paginate(it.blocks, it.tpl || tpl, { paper: it.paper, orient: it.orient, title: it.title });
      pp.forEach((pg) => { pg.el = i; pg.tpl = it.tpl || tpl; });
      toc.push({ title: it.title, page: pages.length + 1, el: i });
      pages.push.apply(pages, pp);
    });
    if (o.toc && (items || []).length > 1) {
      const size = pageSize(tpl, {}), A = areaOf(size, tpl);
      const per = Math.max(1, Math.floor((A.h - TITLE_H - SPACE) / ROW));
      const n = Math.ceil(toc.length / per);
      toc.forEach((t) => { t.page += n; });
      const tp = [];
      for (let k = 0; k < n; k++) tp.push({ size, area: A, tpl, title: 'Indice', toc: toc.slice(k * per, (k + 1) * per), items: [], el: -1 });
      pages.unshift.apply(pages, tp);
    }
    pages.forEach((pg, i) => { pg.n = i + 1; });
    return { pages, toc };
  }

  M.PrintLayout = { MM, ROW, HEAD, FONT, TITLE_H, KPI_H, pageSize, areaOf, wrap, colWidths, paginate, compose };
})(window.M = window.M || {});
