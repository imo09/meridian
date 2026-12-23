/* meridian - modelli di pagina delle stampe: predefiniti, campi automatici, editor con anteprima in scala */
(function (M) {
  'use strict';
  const U = M.U, esc = U.esc;
  const S = () => M.Store, UI = () => M.UI;

  /* formati carta in millimetri (verticale) */
  const PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189], Letter: [215.9, 279.4] };
  /* campioni di colore: ruoli della palette e colori dei grafici (nei dati si salva il nome del ruolo, mai il codice) */
  const SWATCHES = [['fg', 'Testo'], ['muted', 'Testo secondario'], ['primary', 'Primario'], ['accent', 'Accento'], ['summary', 'Riassuntivo'], ['c-1', 'Grafici 1'], ['c-2', 'Grafici 2'], ['c-3', 'Grafici 3'], ['c-4', 'Grafici 4'], ['c-5', 'Grafici 5'], ['c-6', 'Grafici 6']];
  const FIELDS = [['progetto', 'Progetto'], ['codice', 'Codice del progetto'], ['commessa', 'Commessa'], ['datadate', 'Data date'], ['versione', 'Versione'], ['baseline', 'Baseline'], ['data', 'Data di stampa'], ['ora', 'Ora di stampa'], ['utente', 'Utente'], ['pagina', 'Pagina'], ['pagine', 'Pagine'], ['titolo', 'Titolo dell\'elemento'], ['pacchetto', 'Pacchetto']];
  const DATES = ['datadate', 'data'];

  const T = (text, o) => Object.assign({ kind: 'text', text, b: false, i: false, size: 9, color: 'fg' }, o || {});
  const logo = (h) => ({ kind: 'image', builtin: 'meridian', h: h || 7 });
  const Z = (parts, align) => ({ parts, align });
  const foot = (o) => ({ height: 12, line: true, left: Z([T('Data date {datadate} - versione {versione}' + (o && o.bl ? ' - {baseline}' : ''), { size: 8, color: 'muted' })], 'left'), center: Z([T(o && o.noTime ? '{data}' : '{data} {ora}', { size: 8, color: 'muted' })], 'center'), right: Z([T('Pagina {pagina} di {pagine}', { size: 8, color: 'muted' })], 'right') });
  const margins = () => ({ t: 12, r: 10, b: 12, l: 10 });
  /* i quattro modelli predefiniti (stampe.md, sezione 3) */
  const BUILTIN = [
    { id: 'tpl-std-v', name: 'Standard verticale', builtIn: true, paper: 'A4', orient: 'portrait', margins: margins(), header: { height: 18, line: true, left: Z([logo(7), T('{progetto}', { b: true, size: 10 })], 'left'), center: Z([], 'center'), right: Z([T('{titolo}', { b: true, size: 10 })], 'right') }, footer: foot() },
    { id: 'tpl-std-o', name: 'Standard orizzontale', builtIn: true, paper: 'A4', orient: 'landscape', margins: margins(), header: { height: 18, line: true, left: Z([logo(7), T('{progetto}', { b: true, size: 10 })], 'left'), center: Z([], 'center'), right: Z([T('{titolo}', { b: true, size: 10 })], 'right') }, footer: foot() },
    { id: 'tpl-gantt-a3', name: 'Gantt grande formato', builtIn: true, paper: 'A3', orient: 'landscape', margins: margins(), header: { height: 20, line: true, left: Z([logo(8)], 'left'), center: Z([T('{progetto}', { b: true, size: 12 })], 'center'), right: Z([T('{titolo}', { b: true, size: 11 })], 'right') }, footer: foot({ bl: true }) },
    { id: 'tpl-cliente', name: 'Per il committente', builtIn: true, paper: 'A4', orient: 'portrait', margins: margins(), header: { height: 20, line: true, left: Z([{ kind: 'image', assetId: '', h: 12, label: 'Logo del cliente' }], 'left'), center: Z([], 'center'), right: Z([{ kind: 'image', assetId: '', h: 12, label: 'Logo dell\'impresa' }], 'right') }, footer: foot({ noTime: true }) }
  ];

  /* aggiunge i predefiniti mancanti (stesso id) senza toccare quelli modificati; restituisce quanti ne ha aggiunti */
  function ensure(db) {
    if (!db) return 0;
    db.pageTemplates = db.pageTemplates || [];
    let n = 0;
    BUILTIN.forEach((t) => { if (!db.pageTemplates.some((x) => x.id === t.id)) { db.pageTemplates.push(U.clone(t)); n++; } });
    return n;
  }
  function list(db) { return ((db || S().db).pageTemplates || []).slice(); }
  function get(id, db) { return list(db).find((t) => t.id === id) || null; }

  /* sostituisce i campi automatici; le date (data date, data) in gg/mm/aa; i campi senza valore restano vuoti */
  function fields(text, ctx) {
    /* l'etichetta accanto al campo segue il lessico del progetto, in forma breve come nella barra superiore: nei fogli verticali lo spazio è poco */
    text = String(text === null || text === undefined ? '' : text).replace(/\bData date(?= \{datadate\})/g, () => (!M.L || M.L('dataDate') === 'Data date' ? 'Data date' : M.L('dataDate') === 'Data di aggiornamento' ? 'Agg.' : M.L('dataDate')));
    ctx = ctx || {};
    const known = new Set(FIELDS.map((f) => f[0]));
    return String(text || '').replace(/\{(\w+)\}/g, (m, k) => {
      if (!known.has(k)) return m;
      const v = ctx[k];
      if (v === undefined || v === null) return '';
      if (DATES.includes(k) && (typeof v === 'number' || /^\d{4}-\d{2}-\d{2}/.test(String(v)))) return U.fd(typeof v === 'number' ? v : U.dnOf(String(v).slice(0, 10)));
      return String(v);
    });
  }
  /* valori dei campi per un progetto (pagina, pagine, titolo e pacchetto si aggiungono a ogni pagina) */
  function context(p, extra) {
    const st = S(); p = p || st.P();
    const bl = p && st.baseline ? st.baseline(p) : null;
    const now = new Date();
    return Object.assign({ progetto: p ? p.workName || p.name : '', codice: p ? p.code : '', commessa: p ? p.work || '' : '', datadate: p ? p.dataDate : '', versione: p ? p.version || 0 : '', baseline: bl ? bl.code : '', data: U.todayDn(), ora: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), utente: st.user ? st.user().name : '', pagina: 1, pagine: 1, titolo: '', pacchetto: '' }, extra || {});
  }
  /* dimensioni della pagina in millimetri secondo carta e orientamento */
  function size(t) { const s = PAPER[t.paper] || PAPER.A4; return t.orient === 'landscape' ? [s[1], s[0]] : [s[0], s[1]]; }

  /* ---------- anteprima HTML in scala ---------- */
  function zoneHtml(z, ctx, k) {
    return '<div class="tz ' + (z && z.align ? 'a-' + z.align : '') + '">' + ((z && z.parts) || []).map((pt) => {
      if (pt.kind === 'image') {
        const h = (Number(pt.h) || 8) * k;
        if (pt.builtin === 'meridian') return '<span class="timg" style="height:' + h + 'px">' + M.Brand.mark(Math.round(h), 'light') + '</span>';
        if (pt.assetId) return '<img class="timg" data-asset="' + esc(pt.assetId) + '" alt="' + esc(pt.label || 'Immagine') + '" style="height:' + h + 'px">';
        return '<span class="timg ph" style="height:' + h + 'px">' + esc(pt.label || 'Immagine') + '</span>';
      }
      return '<span style="font-size:' + Math.max(5, (Number(pt.size) || 9) * k * 0.3528) + 'px;font-weight:' + (pt.b ? 700 : 400) + ';font-style:' + (pt.i ? 'italic' : 'normal') + ';color:var(--' + esc(pt.color || 'fg') + ')">' + esc(fields(pt.text, ctx)) + '</span>';
    }).join('') + '</div>';
  }
  /* la pagina disegnata a width pixel: margini, intestazione, area dell'elemento, piè di pagina */
  function preview(t, ctx, width) {
    const [w, h] = size(t); const k = (width || 320) / w; const m = t.margins || margins();
    const band = (b, pos) => '<div class="tband ' + pos + (b.line ? ' line' : '') + '" style="height:' + (Number(b.height) || 0) * k + 'px">' + ['left', 'center', 'right'].map((z) => zoneHtml(b[z], ctx, k)).join('') + '</div>';
    return '<div class="tpage" style="width:' + w * k + 'px;height:' + h * k + 'px;padding:' + m.t * k + 'px ' + m.r * k + 'px ' + m.b * k + 'px ' + m.l * k + 'px">' + band(t.header || {}, 'hd') + '<div class="tbody"><span>Contenuto dell\'elemento</span></div>' + band(t.footer || {}, 'ft') + '</div>';
  }

  /* ---------- editor del modello ---------- */
  let draft = null;
  const ZONES = [['header', 'Intestazione'], ['footer', 'Piè di pagina']], POS = [['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']];
  const opt = (l, v) => l.map(([k, n]) => '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
  function partHtml(b, z, i, pt) {
    const at = 'data-b="' + b + '" data-z="' + z + '" data-n="' + i + '"';
    const del = '<button type="button" class="ibx" data-a="tplPartDel" ' + at + ' aria-label="Togli la parte" title="Togli">' + UI().ic('trash', 14) + '</button>';
    if (pt.kind === 'image') return '<div class="tpart img">' + (pt.builtin === 'meridian' ? '<span class="small">Logo meridian</span>' : (pt.assetId ? '<img data-asset="' + esc(pt.assetId) + '" alt="" class="tthumb">' : '<span class="small muted">' + esc(pt.label || 'Immagine') + '</span>') + '<input type="file" accept="image/*" data-c="tplImg" ' + at + ' aria-label="Carica immagine">') + '<label class="small">h mm <input class="inp xs" type="number" min="2" max="60" step="1" value="' + (pt.h || 8) + '" data-c="tplPart" data-k="h" ' + at + '></label>' + del + '</div>';
    return '<div class="tpart"><input class="inp sm" value="' + esc(pt.text) + '" data-c="tplPart" data-k="text" ' + at + ' aria-label="Testo"><select class="inp sm" data-c="tplField" ' + at + ' aria-label="Inserisci un campo"><option value="">Aggiungi campo</option>' + opt(FIELDS.map(([k, n]) => [k, n]), '') + '</select>' +
      '<label class="ck"><input type="checkbox" data-c="tplPart" data-k="b" ' + at + (pt.b ? ' checked' : '') + '> <b>G</b></label><label class="ck"><input type="checkbox" data-c="tplPart" data-k="i" ' + at + (pt.i ? ' checked' : '') + '> <i>C</i></label>' +
      '<input class="inp xs" type="number" min="5" max="36" step="0.5" value="' + (pt.size || 9) + '" data-c="tplPart" data-k="size" ' + at + ' aria-label="Dimensione in punti"><select class="inp xs" data-c="tplPart" data-k="color" ' + at + ' aria-label="Colore">' + opt(SWATCHES, pt.color || 'fg') + '</select><span class="sw-c" style="background:var(--' + esc(pt.color || 'fg') + ')"></span>' + del + '</div>';
  }
  function body() {
    const t = draft; const m = t.margins || margins();
    const num = (k, v, lab, path) => '<label class="fld sm">' + lab + '<input class="inp xs" type="number" min="0" max="60" step="1" value="' + v + '" data-c="tplSet" data-k="' + path + '"></label>';
    const bands = ZONES.map(([b, bl]) => { const B = t[b] || {}; return '<fieldset class="tband-ed"><legend>' + bl + '</legend><div class="row">' + num(b, B.height || 0, 'Altezza (mm)', b + '.height') + '<label class="sw"><input type="checkbox" data-c="tplSet" data-k="' + b + '.line"' + (B.line ? ' checked' : '') + '> Linea di separazione</label></div>' +
      POS.map(([z, zl]) => { const Zz = B[z] || { parts: [] }; return '<div class="tzone"><p class="ey">' + zl + '</p>' + (Zz.parts || []).map((pt, i) => partHtml(b, z, i, pt)).join('') + '<div class="acts"><button type="button" class="btn sm" data-a="tplPartAdd" data-b="' + b + '" data-z="' + z + '" data-k="text">' + UI().ic('plus', 16) + 'Aggiungi testo</button><button type="button" class="btn sm" data-a="tplPartAdd" data-b="' + b + '" data-z="' + z + '" data-k="image">' + UI().ic('plus', 16) + 'Aggiungi immagine</button><button type="button" class="btn sm" data-a="tplPartAdd" data-b="' + b + '" data-z="' + z + '" data-k="logo">' + UI().ic('plus', 16) + 'Aggiungi logo meridian</button></div></div>'; }).join('') + '</fieldset>'; }).join('');
    return '<div class="tpl-ed"><div class="tpl-form"><label class="fld">Nome<input class="inp" value="' + esc(t.name) + '" data-c="tplSet" data-k="name"></label><div class="row"><label class="fld sm">Carta<select class="inp" data-c="tplSet" data-k="paper">' + opt(Object.keys(PAPER).map((k) => [k, k]), t.paper) + '</select></label><label class="fld sm">Orientamento<select class="inp" data-c="tplSet" data-k="orient">' + opt([['portrait', 'Verticale'], ['landscape', 'Orizzontale']], t.orient) + '</select></label></div>' +
      '<div class="row">' + num('m', m.t, 'Margine alto (mm)', 'margins.t') + num('m', m.r, 'Destro', 'margins.r') + num('m', m.b, 'Basso', 'margins.b') + num('m', m.l, 'Sinistro', 'margins.l') + '</div>' + bands + '</div>' +
      '<div class="tpl-prev"><p class="ey">Anteprima</p><div id="tpl-prev">' + preview(t, context(null, { titolo: 'Gantt', pacchetto: 'Report mensile', pagina: 1, pagine: 3 }), 340) + '</div><p class="help">Campi automatici con i valori del progetto aperto. Pagina ' + esc(t.paper) + ' ' + (t.orient === 'landscape' ? 'orizzontale' : 'verticale') + ', ' + size(t).map((x) => U.num(x, x % 1 ? 1 : 0)).join(' × ') + ' mm.</p></div></div>';
  }
  function redraw() { const m = document.querySelector('.modal-bg .modal-b'); if (m && document.querySelector('.tpl-ed')) { const sc = m.scrollTop; m.innerHTML = body(); m.scrollTop = sc; } fill(); }
  function fill() { if (M.Storage && M.Storage.fillImages) M.Storage.fillImages(document.querySelector('.tpl-ed') || document); }
  function edit(id) {
    const t = get(id); if (!t) return;
    draft = U.clone(t);
    UI().modal({ title: 'Modello di pagina', xwide: true, body: body(), foot: (t.builtIn ? '<button type="button" class="btn" data-a="tplRestore">Ripristina originale</button>' : '') + '<span class="sp"></span><button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="tplSave">Salva</button>', after: fill });
  }
  function save() {
    const st = S(); const i = (st.db.pageTemplates || []).findIndex((x) => x.id === draft.id); if (i < 0) return;
    const snap = U.clone(st.db.pageTemplates[i]);
    st.db.pageTemplates[i] = U.clone(draft);
    st.logDb('Modello di pagina "' + draft.name + '"', [{ type: 'tpl', id: draft.id, code: draft.name, field: 'modello', before: snap.name, after: draft.name }]);
    st.save(); UI().closeModal(); UI().toast('Modello "' + draft.name + '" salvato.', 'ok');
  }
  /* elenco dei modelli: modifica, duplica, rinomina, elimina (solo i non predefiniti) */
  function manage() {
    const rows = list().map((t) => '<tr><td>' + esc(t.name) + (t.builtIn ? ' ' + UI().chip('predefinito', 'info') : '') + '</td><td>' + esc(t.paper) + ' ' + (t.orient === 'landscape' ? 'orizzontale' : 'verticale') + '</td><td><button type="button" class="btn sm" data-a="tplEdit" data-id="' + esc(t.id) + '">Modifica</button><button type="button" class="btn sm" data-a="tplDup" data-id="' + esc(t.id) + '">Duplica</button>' + (t.builtIn ? '' : '<button type="button" class="btn sm" data-a="tplRen" data-id="' + esc(t.id) + '">Rinomina</button><button type="button" class="ibx" data-a="tplDel" data-id="' + esc(t.id) + '" aria-label="Elimina ' + esc(t.name) + '">' + UI().ic('trash', 15) + '</button>') + '</td></tr>');
    UI().modal({ title: 'Modelli di pagina', wide: true, body: UI().table(['Nome', 'Carta', ''], rows), foot: '<button type="button" class="btn-p" data-a="closeModal">Chiudi</button>' });
  }
  const setPath = (o, path, v) => { const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach((k) => { x[k] = x[k] || {}; x = x[k]; }); x[ks[ks.length - 1]] = v; };
  const partOf = (el) => { const b = el.getAttribute('data-b'), z = el.getAttribute('data-z'), n = Number(el.getAttribute('data-n')); draft[b] = draft[b] || {}; draft[b][z] = draft[b][z] || { parts: [], align: z }; return { list: draft[b][z].parts, n }; };
  const dbChange = (label, fn) => { const st = S(); const snap = U.clone(st.db.pageTemplates); fn(st.db); st.logDb(label, [{ type: 'tpl', id: '', code: label, field: 'modelli', before: snap.length, after: st.db.pageTemplates.length }]); st.save(); };

  M.A = M.A || {}; M.C = M.C || {};
  Object.assign(M.A, {
    tplEdit(el) { edit(el.getAttribute('data-id')); },
    tplSave() { save(); },
    tplRestore() { const o = BUILTIN.find((x) => x.id === draft.id); if (!o) return; draft = Object.assign(U.clone(o), { name: o.name }); redraw(); UI().toast('Ripristinato il modello originale: Salva per confermare.', 'info'); },
    tplPartAdd(el) { const b = el.getAttribute('data-b'), z = el.getAttribute('data-z'), k = el.getAttribute('data-k'); draft[b] = draft[b] || {}; draft[b][z] = draft[b][z] || { parts: [], align: z }; draft[b][z].parts.push(k === 'text' ? T('{progetto}') : k === 'logo' ? logo(8) : { kind: 'image', assetId: '', h: 10, label: 'Immagine' }); redraw(); },
    tplPartDel(el) { const p = partOf(el); p.list.splice(p.n, 1); redraw(); },
    tplDup(el) { const t = get(el.getAttribute('data-id')); if (!t) return; const n = Object.assign(U.clone(t), { id: U.uid('tpl'), name: t.name + ' (copia)', builtIn: false }); dbChange('Duplica il modello "' + t.name + '"', (db) => db.pageTemplates.push(n)); manage(); },
    tplRen(el) { const t = get(el.getAttribute('data-id')); if (!t || t.builtIn) return; UI().prompt('Rinomina il modello', 'Nome', t.name, (v) => { if (!v) return; dbChange('Rinomina il modello "' + t.name + '"', (db) => { db.pageTemplates.find((x) => x.id === t.id).name = v; }); manage(); }); },
    tplDel(el) { const t = get(el.getAttribute('data-id')); if (!t || t.builtIn) return; UI().confirm('Eliminare il modello "' + t.name + '"?', 'I pacchetti che lo usano passeranno al modello Standard verticale.', 'Elimina', () => { dbChange('Elimina il modello "' + t.name + '"', (db) => { db.pageTemplates = db.pageTemplates.filter((x) => x.id !== t.id); }); manage(); }); }
  });
  Object.assign(M.C, {
    tplSet(el) { const k = el.getAttribute('data-k'); const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(0, Number(el.value) || 0) : el.value; setPath(draft, k, v); redraw(); },
    tplPart(el) { const p = partOf(el); const pt = p.list[p.n]; if (!pt) return; const k = el.getAttribute('data-k'); pt[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(0, Number(el.value) || 0) : el.value; redraw(); },
    tplField(el) { if (!el.value) return; const p = partOf(el); const pt = p.list[p.n]; if (pt) pt.text = (pt.text || '') + (pt.text ? ' ' : '') + '{' + el.value + '}'; redraw(); },
    tplImg(el) {
      const f = el.files && el.files[0]; if (!f) return;
      const p = partOf(el); const pt = p.list[p.n];
      if (!M.Storage || !S().useIdb) { UI().toast('Le immagini richiedono l\'archivio del browser (IndexedDB).', 'warn'); return; }
      M.Storage.putAsset(f, { kind: 'logo', name: f.name }).then((id) => { pt.assetId = id; delete pt.builtin; redraw(); }).catch(() => UI().toast('Immagine non salvata.', 'bad'));
    }
  });

  M.PrintTpl = { BUILTIN, PAPER, SWATCHES, FIELDS, ensure, list, get, fields, context, size, preview, edit, manage };
})(window.M = window.M || {});
