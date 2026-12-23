/* meridian - libreria PDF caricata solo quando serve (pdf-lib e fontkit in js/vendor) e caratteri TTF statici per i PDF */
(function (M) {
  'use strict';
  const LIBS = ['js/vendor/pdf-lib.min.js', 'js/vendor/fontkit.umd.min.js'];
  const FONTS = { regular: 'SourceSans3-400.ttf', bold: 'SourceSans3-700.ttf', italic: 'SourceSans3-400i.ttf', title: 'SpaceGrotesk-700.ttf', mono: 'IBMPlexMono-400.ttf' };
  let loading = null;
  const bytes = {};

  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = () => res(); s.onerror = () => rej(new Error('Impossibile caricare ' + src));
      document.head.appendChild(s);
    });
  }

  const Pdf = {
    /* aggiunge i due script solo la prima volta; si risolve quando window.PDFLib e window.fontkit esistono */
    load() {
      if (window.PDFLib && window.fontkit) return Promise.resolve();
      if (!loading) loading = Promise.all(LIBS.map(script)).then(() => { if (!window.PDFLib || !window.fontkit) throw new Error('Libreria PDF non disponibile'); }).catch((e) => { loading = null; throw e; });
      return loading;
    },
    /* registra fontkit e incorpora i caratteri di fonts/pdf (sottoinsieme dei glifi usati) */
    async fonts(doc) {
      await Pdf.load();
      doc.registerFontkit(window.fontkit);
      const out = {};
      for (const [k, file] of Object.entries(FONTS)) {
        if (!bytes[file]) { const r = await fetch('fonts/pdf/' + file); if (!r.ok) throw new Error('Carattere ' + file + ' non trovato'); bytes[file] = await r.arrayBuffer(); }
        out[k] = await doc.embedFont(bytes[file], { subset: false, features: { liga: false } });
      }
      return out;
    },
    FONTS,
    render, color, svgImage,
    /* allega i dati del progetto (formato di T-13) come meridian-progetto.json */
    async attachProject(doc, dati) {
      await doc.attach(new TextEncoder().encode(JSON.stringify(dati)), 'meridian-progetto.json', { mimeType: 'application/json', description: 'Dati del progetto meridian', creationDate: new Date() });
    },
    /* legge i dati del progetto allegati a un PDF; null se il PDF non li contiene */
    async readProject(byte) {
      await Pdf.load();
      const PDFLib = window.PDFLib;
      const doc = await PDFLib.PDFDocument.load(byte);
      const names = doc.catalog.lookupMaybe(PDFLib.PDFName.of('Names'), PDFLib.PDFDict);
      const ef = names && names.lookupMaybe(PDFLib.PDFName.of('EmbeddedFiles'), PDFLib.PDFDict);
      const arr = ef && ef.lookupMaybe(PDFLib.PDFName.of('Names'), PDFLib.PDFArray);
      for (let i = 0; arr && i < arr.size(); i += 2) {
        if (arr.lookup(i).decodeText() !== 'meridian-progetto.json') continue;
        const spec = arr.lookup(i + 1, PDFLib.PDFDict);
        const st = spec.lookup(PDFLib.PDFName.of('EF'), PDFLib.PDFDict).lookup(PDFLib.PDFName.of('F'), PDFLib.PDFRawStream);
        return JSON.parse(new TextDecoder().decode(PDFLib.decodePDFRawStream(st).decode()));
      }
      return null;
    }
  };

  /* ---------- generazione del PDF dalle pagine composte (T-72) ---------- */
  const MM = 72 / 25.4, DPI = 200;
  /* colore: nome di un ruolo della palette, var(--nome), #rrggbb o rgb(); restituisce il colore di pdf-lib */
  function color(c) {
    let v = String(c || 'fg').trim();
    const m0 = /^var\(--([a-z0-9-]+)\)$/i.exec(v); if (m0) v = m0[1];
    if (!/^#|^rgb/i.test(v)) v = M.Theme.value(v) || M.Theme.value('fg');
    let r = 0, g = 0, b = 0, m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(v))) { r = parseInt(m[1][0] + m[1][0], 16); g = parseInt(m[1][1] + m[1][1], 16); b = parseInt(m[1][2] + m[1][2], 16); }
    else if ((m = /^#([0-9a-f]{6})/i.exec(v))) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); }
    else if ((m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(v))) { r = +m[1]; g = +m[2]; b = +m[3]; }
    return window.PDFLib.rgb(r / 255, g / 255, b / 255);
  }
  const clean = (t) => String(t === null || t === undefined ? '' : t).replace(/[\t\r\n]+/g, ' ');
  /* accorcia il testo con "..." finché entra nella larghezza */
  function fit(font, text, size, w) {
    let t = clean(text);
    if (w <= 0) return '';
    if (font.widthOfTextAtSize(t, size) <= w) return t;
    let lo = 0, hi = t.length;
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (font.widthOfTextAtSize(t.slice(0, mid) + '...', size) <= w) lo = mid; else hi = mid - 1; }
    return lo ? t.slice(0, lo) + '...' : '';
  }
  /* testo più piccolo, fino a min, prima di accorciarlo con "..." */
  function fitSize(font, text, size, w, min) {
    const t = clean(text), k = font.widthOfTextAtSize(t, size);
    const sz = k <= w || w <= 0 ? size : Math.max(min, Math.floor((size * w) / k * 20) / 20);
    return { s: fit(font, t, sz, w), sz };
  }
  const cellText = (c) => (c === null || c === undefined ? '' : typeof c === 'object' ? c.t : String(c));

  /* SVG con gli stili calcolati scritti negli elementi: un'immagine SVG non vede i fogli di stile della pagina */
  const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'visibility', 'display'];
  /* i caratteri dei grafici dentro l'immagine: senza, il testo esce con un carattere più largo e le etichette si tagliano */
  let face = null;
  async function chartFont() {
    if (face !== null) return face;
    const css = [];
    for (const [file, w] of [[FONTS.regular, 400], [FONTS.bold, 700]]) {
      try {
        if (!bytes[file]) { const r = await fetch('fonts/pdf/' + file); if (!r.ok) continue; bytes[file] = await r.arrayBuffer(); }
        const u = new Uint8Array(bytes[file]); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
        css.push('@font-face{font-family:"Grafico";font-weight:' + w + ';src:url(data:font/ttf;base64,' + btoa(t) + ') format("truetype")}');
      } catch (e) { /* si usa il carattere del sistema */ }
    }
    face = css.join('');
    return face;
  }
  function inlineSvg(svgText, W, H, fontCss) {
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:-100000px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden';
    box.innerHTML = svgText;
    document.body.appendChild(box);
    try {
      const svg = box.querySelector('svg');
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.style.width = W + 'px'; svg.style.height = H + 'px';
      if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const els = [svg].concat([...svg.querySelectorAll('*')]);
      const cs = els.map((el) => getComputedStyle(el));
      /* prima si leggono tutti gli stili, poi si scrivono: tolta la classe a un elemento, quelli al suo interno perderebbero i propri */
      const testo = getComputedStyle(document.documentElement).getPropertyValue('--f-b').trim().split(',')[0].replace(/["']/g, '');
      const sts = els.map((el, i) => PROPS.map((k) => { let v = cs[i].getPropertyValue(k); if (v && k === 'font-family' && fontCss && testo && v.includes(testo)) v = '"Grafico", ' + v; return v ? k + ':' + v : ''; }).filter(Boolean).join(';'));
      els.forEach((el, i) => { if (el.tagName.toLowerCase() === 'title') return; el.setAttribute('style', sts[i]); el.removeAttribute('class'); });
      if (fontCss) { const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = fontCss; svg.insertBefore(st, svg.firstChild); }
      svg.querySelectorAll('title,[data-ctx]').forEach((el) => { if (el.tagName.toLowerCase() === 'title') el.remove(); else el.removeAttribute('data-ctx'); });
      return M.Theme.resolve(new XMLSerializer().serializeToString(svg));
    } finally { box.remove(); }
  }
  /* immagine pronta da disegnare su un canvas */
  async function svgImage(svgText, W, H) {
    const xml = inlineSvg(svgText, W, H, /<text/.test(svgText) ? await chartFont() : '');
    return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('Disegno non convertibile in immagine')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
  }
  /* porzioni dell'immagine composte su un canvas a 200 punti per pollice, restituite come byte PNG */
  async function slicePng(img, parts, wPt, hPt) {
    const k = DPI / 72; const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(wPt * k)); c.height = Math.max(1, Math.round(hPt * k));
    const x = c.getContext('2d'); x.fillStyle = M.Theme.value('surface') || 'white'; x.fillRect(0, 0, c.width, c.height);
    parts.forEach((p) => { if (p.sw > 0 && p.sh > 0) x.drawImage(img, p.sx, p.sy, p.sw, p.sh, p.dx * k, p.dy * k, p.dw * k, p.dh * k); });
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }
  async function blobImage(doc, blob) {
    const b = new Uint8Array(await blob.arrayBuffer());
    if (/png/i.test(blob.type)) return doc.embedPng(b);
    if (/jpe?g/i.test(blob.type)) return doc.embedJpg(b);
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const c = document.createElement('canvas'); c.width = img.naturalWidth || 200; c.height = img.naturalHeight || 100; c.getContext('2d').drawImage(img, 0, 0);
      const pb = await new Promise((r) => c.toBlob(r, 'image/png'));
      return doc.embedPng(new Uint8Array(await pb.arrayBuffer()));
    } finally { URL.revokeObjectURL(url); }
  }

  /* pagine (M.PrintLayout) → byte del PDF; o: { title, author, onProgress(i, n), signal: { cancelled } } */
  async function render(pages, tpl, ctx, o) {
    o = o || {};
    await Pdf.load();
    const L = window.PDFLib;
    const doc = await L.PDFDocument.create();
    const F = await Pdf.fonts(doc);
    const imgs = {};
    async function image(part) {
      const key = part.builtin ? 'b:' + part.builtin : 'a:' + part.assetId;
      if (key in imgs) return imgs[key];
      imgs[key] = null;
      try {
        if (part.builtin === 'meridian' && M.Brand) { const im = await svgImage(M.Brand.mark(64, 'light'), 64, 64); imgs[key] = await doc.embedPng(await slicePng(im, [{ sx: 0, sy: 0, sw: 64, sh: 64, dx: 0, dy: 0, dw: 72, dh: 72 }], 72, 72)); }
        else if (part.assetId && M.Storage) { const b = await M.Storage.getAsset(part.assetId); if (b) imgs[key] = await blobImage(doc, b); }
      } catch (e) { imgs[key] = null; }
      return imgs[key];
    }
    const total = pages.length;
    const base = Object.assign({}, ctx || {});
    const svgCache = new Map();
    for (let i = 0; i < total; i++) {
      if (o.signal && o.signal.cancelled) throw new Error('Generazione annullata');
      const pg = pages[i]; const t = pg.tpl || tpl; const H = pg.size[1];
      const page = doc.addPage(pg.size);
      const Y = (y) => H - y;
      const txt = (s, x, y, size, font, col, opt) => { if (!s) return; page.drawText(s, Object.assign({ x, y: Y(y), size, font: font || F.regular, color: color(col || 'fg') }, opt || {})); };
      const fctx = Object.assign({}, base, { pagina: i + 1, pagine: total, titolo: pg.title || '' });
      /* intestazione e piè di pagina dal modello */
      for (const [kz, box] of [['header', pg.area.header], ['footer', pg.area.footer]]) {
        const z = t && t[kz]; if (!z || !box.h) continue;
        for (const pos of ['left', 'center', 'right']) {
          const zone = z[pos]; if (!zone || !(zone.parts || []).length) continue;
          const items = [];
          for (const pt of zone.parts) {
            if (pt.kind === 'image') { const im = await image(pt); if (!im) continue; const h = Math.min(box.h, (Number(pt.h) || 8) * MM); items.push({ im, w: (im.width / im.height) * h, h }); }
            else { const f = pt.b && pt.i ? F.bold : pt.b ? F.bold : pt.i ? F.italic : F.regular; const size = Number(pt.size) || 9; const s = fit(f, M.PrintTpl.fields(pt.text, fctx), size, box.w * 0.6); if (s) items.push({ s, f, size, col: pt.color, w: f.widthOfTextAtSize(s, size), h: size }); }
          }
          const gap = 5; const tw = items.reduce((a, it) => a + it.w, 0) + gap * Math.max(0, items.length - 1);
          let x = pos === 'left' ? box.x : pos === 'center' ? box.x + (box.w - tw) / 2 : box.x + box.w - tw;
          const cy = box.y + box.h / 2;
          items.forEach((it) => { if (it.im) page.drawImage(it.im, { x, y: Y(cy + it.h / 2), width: it.w, height: it.h }); else txt(it.s, x, cy + it.size * 0.35, it.size, it.f, it.col); x += it.w + gap; });
        }
        if (z.line) { const ly = kz === 'header' ? box.y + box.h + 1 : box.y - 1; page.drawLine({ start: { x: box.x, y: Y(ly) }, end: { x: box.x + box.w, y: Y(ly) }, thickness: 0.6, color: color('line') }); }
      }
      /* indice */
      if (pg.toc) {
        const A = pg.area; txt('Indice', A.x, A.y + 16, 14, F.title, 'fg');
        pg.toc.forEach((e, k) => { const y = A.y + 22 + 8 + (k + 1) * 14; const n = String(e.page); const nw = F.regular.widthOfTextAtSize(n, 10); txt(fit(F.regular, e.title, 10, A.w - 60), A.x, y, 10, F.regular, 'fg'); txt(n, A.x + A.w - nw, y, 10, F.regular, 'fg'); page.drawLine({ start: { x: A.x, y: Y(y + 3) }, end: { x: A.x + A.w, y: Y(y + 3) }, thickness: 0.3, color: color('line-2') }); });
      }
      for (const it of pg.items) {
        const b = it.block, sl = it.slice || {};
        if (b.type === 'title') { txt(fit(F.title, b.text, 13, it.w), it.x, it.y + 15, 13, F.title, 'fg'); continue; }
        if (b.type === 'text') { const sz = b.size || 9; (sl.lines || []).forEach((l, k) => txt(fit(b.bold ? F.bold : F.regular, l, sz, it.w), it.x, it.y + sl.lh * k + sz, sz, b.bold ? F.bold : F.regular, 'fg')); continue; }
        if (b.type === 'kpis') {
          const n = sl.to - sl.from, gap = 6, cw = (it.w - gap * (sl.cols - 1)) / sl.cols;
          for (let k = 0; k < n; k++) {
            const kp = b.items[sl.from + k]; const x = it.x + k * (cw + gap);
            page.drawRectangle({ x, y: Y(it.y + it.h), width: cw, height: it.h, color: color('head'), borderColor: color('line'), borderWidth: 0.6 });
            /* etichetta lunga: due righe */
            const lab = twoRows(F.regular, kp.label, 7.5, cw - 10), dy = lab.length > 1 ? 5 : 0;
            lab.forEach((r, q) => txt(r, x + 5, it.y + (dy ? 9.5 : 11) + q * 8.5, 7.5, F.regular, 'muted'));
            const va = fitSize(F.bold, kp.value, 12, cw - 10, 9), no = fitSize(F.regular, kp.note || '', 7, cw - 10, 6);
            txt(va.s, x + 5, it.y + 27 + dy, va.sz, F.bold, 'fg');
            if (no.s) txt(no.s, x + 5, it.y + 38 + dy, no.sz, F.regular, 'muted');
          }
          continue;
        }
        if (b.type === 'table') { drawTable(page, F, b, it, sl, Y, txt); continue; }
        if (b.type === 'svg') {
          const key = b; let img = svgCache.get(key);
          if (!img) { img = await svgImage(b.svg, b.w, b.h); svgCache.set(key, img); }
          let png;
          if (sl.pitch) {
            const bw = it.w - sl.leftW, hh = sl.headH;
            png = await slicePng(img, [{ sx: sl.sx, sy: 0, sw: sl.sw, sh: b.headH, dx: 0, dy: 0, dw: bw, dh: hh }, { sx: sl.sx, sy: b.headH + sl.r0 * b.rowH, sw: sl.sw, sh: (sl.r1 - sl.r0) * b.rowH, dx: 0, dy: hh, dw: bw, dh: (sl.r1 - sl.r0) * sl.pitch }], bw, it.h);
            const im = await doc.embedPng(png); page.drawImage(im, { x: it.x + sl.leftW, y: Y(it.y + it.h), width: bw, height: it.h });
            if (b.left && sl.leftW) drawLeft(page, F, b.left, it, sl, Y, txt);
            page.drawRectangle({ x: it.x, y: Y(it.y + it.h), width: it.w, height: it.h, borderColor: color('line'), borderWidth: 0.5 });
          } else {
            png = await slicePng(img, [{ sx: sl.sx || 0, sy: sl.sy || 0, sw: sl.sw || b.w, sh: sl.sh || b.h, dx: 0, dy: 0, dw: it.w, dh: it.h }], it.w, it.h);
            const im = await doc.embedPng(png); page.drawImage(im, { x: it.x, y: Y(it.y + it.h), width: it.w, height: it.h });
          }
        }
      }
      if (o.onProgress) o.onProgress(i + 1, total);
      await new Promise((r) => setTimeout(r, 0));
    }
    doc.setTitle(o.title || ((ctx && ctx.pacchetto ? ctx.pacchetto + ' - ' : '') + ((ctx && ctx.progetto) || 'meridian')));
    doc.setAuthor((ctx && ctx.utente) || '');
    doc.setProducer('meridian 2.0'); doc.setCreator('meridian'); doc.setCreationDate(new Date()); doc.setModificationDate(new Date());
    if (o.beforeSave) await o.beforeSave(doc);
    return doc.save();
  }
  /* testo su una riga o, se non ci sta, su due (la seconda accorciata) */
  function twoRows(font, text, size, w) {
    const t = clean(text); if (font.widthOfTextAtSize(t, size) <= w) return [t];
    const ws = t.split(' '); let a = '';
    while (ws.length > 1 && font.widthOfTextAtSize((a ? a + ' ' : '') + ws[0], size) <= w) a = (a ? a + ' ' : '') + ws.shift();
    return a ? [a, fit(font, ws.join(' '), size, w)] : [fit(font, t, size, w)];
  }
  /* tabella come testo vero: intestazione ripetuta, righe di gruppo con fondo e grassetto */
  function drawTable(page, F, b, it, sl, Y, txt) {
    const W = sl.widths; let y = it.y; const ROW = 14, HEAD = 16, fs = 8.5;
    const grp = new Set(b.groups || []);
    const xs = []; let x = it.x; W.forEach((w) => { xs.push(x); x += w; });
    if (sl.head) {
      page.drawRectangle({ x: it.x, y: Y(y + HEAD), width: it.w, height: HEAD, color: color('head') });
      b.cols.forEach((c, k) => { const { s, sz } = fitSize(F.bold, c.label, 8, W[k] - 6, 6.5); const tw = F.bold.widthOfTextAtSize(s, sz); txt(s, c.align === 'right' ? xs[k] + W[k] - 3 - tw : xs[k] + 3, y + 11, sz, F.bold, 'fg'); });
      page.drawLine({ start: { x: it.x, y: Y(y + HEAD) }, end: { x: it.x + it.w, y: Y(y + HEAD) }, thickness: 0.7, color: color('muted') });
      y += HEAD;
    }
    if (sl.empty) { txt(b.empty || 'Nessun elemento', it.x + 3, y + 10, fs, F.italic, 'muted'); return; }
    for (let r = sl.r0; r < sl.r1; r++) {
      const row = b.rows[r] || []; const g = grp.has(r);
      if (g) page.drawRectangle({ x: it.x, y: Y(y + ROW), width: it.w, height: ROW, color: color('line-2') });
      const span = g && row.slice(1).every((c) => !cellText(c));
      b.cols.forEach((c, k) => {
        const ind = k === 0 && b.indent && b.indent[r] ? b.indent[r] * 8 : 0;
        const f = g ? F.bold : F.regular; const { s, sz } = fitSize(f, cellText(row[k]), fs, (span && !k ? it.w : W[k]) - 6 - ind, 6.5); const tw = f.widthOfTextAtSize(s, sz);
        txt(s, c.align === 'right' ? xs[k] + W[k] - 3 - tw : xs[k] + 3 + ind, y + 10, sz, f, 'fg');
      });
      page.drawLine({ start: { x: it.x, y: Y(y + ROW) }, end: { x: it.x + it.w, y: Y(y + ROW) }, thickness: 0.3, color: color('line') });
      y += ROW;
    }
  }
  /* tabella del Focus a sinistra del Gantt, allineata alle righe delle barre */
  function drawLeft(page, F, t, it, sl, Y, txt) {
    const lw = sl.leftW, fs = Math.max(4.5, Math.min(8, sl.pitch * 0.62));
    const tot = t.cols.reduce((a, c) => a + (c.px || 80), 0) || 1;
    const W = t.cols.map((c) => ((c.px || 80) / tot) * lw);
    const xs = []; let x = it.x; W.forEach((w) => { xs.push(x); x += w; });
    const grp = new Set(t.groups || []);
    page.drawRectangle({ x: it.x, y: Y(it.y + sl.headH), width: lw, height: sl.headH, color: color('head') });
    t.cols.forEach((c, k) => txt(fit(F.bold, c.label, fs, W[k] - 4), xs[k] + 2, it.y + sl.headH - 4, fs, F.bold, 'fg'));
    for (let r = sl.r0; r < sl.r1; r++) {
      const y = it.y + sl.headH + (r - sl.r0) * sl.pitch; const g = grp.has(r);
      if (g) page.drawRectangle({ x: it.x, y: Y(y + sl.pitch), width: lw, height: sl.pitch, color: color('line-2') });
      const span = g && (t.rows[r] || []).slice(1).every((c) => !cellText(c));
      t.cols.forEach((c, k) => { const ind = k === 0 && t.indent && t.indent[r] ? t.indent[r] * 5 : 0; const f = g ? F.bold : F.regular; const s = fit(f, cellText((t.rows[r] || [])[k]), fs, (span && !k ? lw : W[k]) - 4 - ind); const tw = f.widthOfTextAtSize(s, fs); txt(s, c.align === 'right' ? xs[k] + W[k] - 2 - tw : xs[k] + 2 + ind, y + sl.pitch / 2 + fs * 0.35, fs, f, 'fg'); });
      page.drawLine({ start: { x: it.x, y: Y(y + sl.pitch) }, end: { x: it.x + lw, y: Y(y + sl.pitch) }, thickness: 0.25, color: color('line') });
    }
    page.drawLine({ start: { x: it.x + lw, y: Y(it.y) }, end: { x: it.x + lw, y: Y(it.y + it.h) }, thickness: 0.6, color: color('line') });
  }
  M.Pdf = Pdf;
})(window.M = window.M || {});
