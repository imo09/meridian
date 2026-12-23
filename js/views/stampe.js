/* meridian - Centro stampe: scelta degli elementi, ordine, opzioni, modello di pagina, anteprima e scarico in PDF o Excel */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc;
  /* titoli predefiniti dei pacchetti con un termine del lessico; quelli scritti dalla persona restano come sono */
  const titolo = (t) => (t === 'Costi per WBS' ? 'Costi per ' + M.Lex.low(M.L('wbs')) : t === 'Issue log' && M.L('issue') !== 'Issue' ? 'Registro ' + M.Lex.low(M.L('issue')) : t === 'Sintesi del progetto' ? 'Sintesi ' + M.L('projOf') : t === 'Look-ahead di cantiere' ? M.L('lookahead') : t === 'Look-ahead 4 settimane' && M.L('lookahead') !== t && M.L('issue') !== 'Issue' ? 'Programma a 4 settimane' : t);
  const PAPERS = ['A4', 'A3', 'A2', 'A1', 'A0', 'Letter'];
  let job = null; /* generazione in corso: { signal } */
  const snaps = {}; /* blocchi della schermata catturati al momento di Ctrl+P (pagine senza elemento proprio) */

  /* stato del Centro stampe (in S.ui.print): elementi scelti, modello, uscita */
  function st() {
    const s = S.ui.print = S.ui.print || {};
    if (!Array.isArray(s.items)) s.items = [];
    if (!s.tplId || !M.PrintTpl.get(s.tplId)) s.tplId = 'tpl-std-v';
    if (!s.output) s.output = 'unico';
    if (s.toc === undefined) s.toc = true;
    if (s.embedData === undefined) s.embedData = false;
    return s;
  }
  const save = (render) => { S.saveUi(); if (render !== false) M.App.render(true); };
  function newItem(id, o) {
    const el = M.Printables.get(id); if (!el) return null;
    return Object.assign({ id: U.uid('pi'), printable: id, title: el.label, paper: el.paper || '', orient: el.orient || '', opts: M.Printables.defaults(id) }, o || {});
  }
  const itemOf = (el) => st().items.find((x) => x.id === el.getAttribute('data-id'));

  /* ---------- disegno della pagina ---------- */
  function optControl(it, o) {
    const v = it.opts[o.k];
    const a = ' data-c="prOpt" data-id="' + esc(it.id) + '" data-k="' + esc(o.k) + '"';
    if (o.type === 'check') return '<label class="ck"><input type="checkbox"' + a + (v ? ' checked' : '') + '> ' + esc(o.label) + '</label>';
    if (o.type === 'number') return '<label class="lbl">' + esc(o.label) + ' <input class="inp xs" type="number" min="0" max="20"' + a + ' value="' + esc(v === undefined ? '' : v) + '"></label>';
    const vals = typeof o.values === 'function' ? o.values() : o.values || [];
    return '<label class="lbl">' + esc(o.label) + ' <select class="inp sm"' + a + '>' + vals.map(([k, l]) => '<option value="' + esc(k) + '"' + (String(v || '') === String(k) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
  }
  function itemCard(it, i) {
    const el = M.Printables.get(it.printable) || { label: it.printable, opts: [] };
    const sel = (k, vals, cur) => '<select class="inp sm" data-c="prItem" data-id="' + esc(it.id) + '" data-k="' + k + '" aria-label="' + (k === 'paper' ? 'Carta' : 'Orientamento') + '">' + vals.map(([v, l]) => '<option value="' + v + '"' + ((cur || '') === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    return '<li class="pr-it" draggable="true" data-id="' + esc(it.id) + '"><div class="pr-ih"><span class="pr-grip" title="Trascina per riordinare" aria-hidden="true">' + UI.ic('grip', 15) + '</span><span class="pr-n">' + (i + 1) + '</span>' +
      '<input class="inp sm pr-t" value="' + esc(it.title) + '" data-i="prTitle" data-id="' + esc(it.id) + '" aria-label="Titolo dell\'elemento ' + (i + 1) + '">' +
      '<button type="button" class="ibx" data-a="prMove" data-id="' + esc(it.id) + '" data-d="-1" aria-label="Sposta su"' + (i ? '' : ' disabled') + '>' + UI.ic('up', 14) + '</button><button type="button" class="ibx" data-a="prMove" data-id="' + esc(it.id) + '" data-d="1" aria-label="Sposta giù"' + (i < st().items.length - 1 ? '' : ' disabled') + '>' + UI.ic('down', 14) + '</button><button type="button" class="ibx" data-a="prRemove" data-id="' + esc(it.id) + '" aria-label="Togli ' + esc(it.title) + '">' + UI.ic('x', 14) + '</button></div>' +
      '<div class="pr-io"><span class="small muted">' + esc(el.label) + '</span>' + sel('paper', [['', 'carta del modello']].concat(PAPERS.map((p) => [p, p])), it.paper) + sel('orient', [['', 'orientamento del modello'], ['portrait', 'verticale'], ['landscape', 'orizzontale']], it.orient) +
      (el.opts || []).map((o) => optControl(it, o)).join('') + '</div></li>';
  }
  function leftCol() {
    const s = st(); const chosen = new Set(s.items.map((x) => x.printable));
    const pk = M.Views.stampe.packagesHtml ? M.Views.stampe.packagesHtml() : '';
    const els = M.Printables.list().map((el) => '<label class="pr-el"><input type="checkbox" data-c="prPick" data-id="' + esc(el.id) + '"' + (chosen.has(el.id) ? ' checked' : '') + '> ' + esc(el.label) + (el.excel ? ' <span class="chip info" title="Si esporta anche in Excel">xlsx</span>' : '') + '</label>').join('');
    return (pk ? UI.card('Pacchetti', pk, { info: 'printPackages' }) : '') + UI.card('Elementi stampabili', '<div class="pr-els">' + els + '</div><div class="acts"><button type="button" class="btn sm" data-a="prClear"' + (s.items.length ? '' : ' disabled') + '>Togli tutti</button></div>');
  }
  function rightCol() {
    const s = st();
    const tpls = M.PrintTpl.list();
    const out = '<div class="seg" role="group" aria-label="Uscita">' + [['unico', 'Unico PDF'], ['separati', 'File separati']].map(([k, l]) => '<button type="button" class="btn sm' + (s.output === k ? ' on' : '') + '" aria-pressed="' + (s.output === k) + '" data-a="prOut" data-k="' + k + '">' + l + '</button>').join('') + '</div>' +
      (s.output === 'unico' ? '<label class="ck"><input type="checkbox" data-c="prToc"' + (s.toc ? ' checked' : '') + '> Indice nella prima pagina</label>' : '<p class="small muted">Uno zip con un PDF per elemento.</p>') +
      (M.Views.stampe.embedHtml ? M.Views.stampe.embedHtml() : '');
    const n = s.items.length; const xl = s.items.some((x) => (M.Printables.get(x.printable) || {}).excel);
    return UI.card('Modello di pagina', '<label class="fld">Modello <select class="inp" data-c="prTpl">' + tpls.map((t) => '<option value="' + esc(t.id) + '"' + (t.id === s.tplId ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label><div class="acts one"><button type="button" class="btn sm" data-a="prTplEdit">Modifica modello</button><button type="button" class="btn sm" data-a="prTplNew">Nuovo modello</button><button type="button" class="btn sm" data-a="prTplAll">Tutti i modelli</button></div><div class="pr-tplprev">' + M.PrintTpl.preview(M.PrintTpl.get(s.tplId), M.PrintTpl.context(), 220) + '</div>') +
      UI.card('Uscita', out) +
      UI.card('Genera', '<div class="acts col"><button type="button" class="btn" data-a="prPreview"' + (n ? '' : ' disabled') + '>' + UI.ic('eye', 15) + 'Anteprima</button><button type="button" class="btn-p" data-a="prDownload"' + (n ? '' : ' disabled') + '>' + UI.ic('down', 15) + 'Scarica</button><button type="button" class="btn" data-a="prExcel"' + (xl ? '' : ' disabled title="Nessun elemento scelto si esporta in Excel"') + '>' + UI.ic('grid', 15) + 'Esporta in Excel</button></div><div class="pr-job" id="pr-job" hidden><div class="pr-bar"><i id="pr-bar" style="width:0%"></i></div><p class="small" id="pr-msg">Preparazione...</p><button type="button" class="btn sm" data-a="prCancel">Annulla</button></div>');
  }

  M.Views.stampe = {
    title: 'Stampe',
    render() {
      const s = st(); const p = S.P();
      const mid = s.items.length ? '<ol class="pr-list" id="pr-list">' + s.items.map(itemCard).join('') + '</ol><p class="help">Trascina gli elementi per cambiarne l\'ordine. Il titolo è quello dell\'indice e del campo {titolo} del modello.</p>' : '<p class="muted">Scegli gli elementi da stampare nella colonna a sinistra' + (M.PrintPkg ? ' oppure un pacchetto' : '') + '.</p>';
      return UI.head({ ey: p.code + ' - ' + (p.workName || p.name), sub: 'Scegli cosa stampare, in che ordine e con quale modello di pagina: un unico PDF con l\'indice oppure un file per elemento.' }) +
        '<div class="pr-cols"><div class="pr-l">' + leftCol() + '</div><div class="pr-m">' + UI.card('Elementi scelti (' + s.items.length + ')', mid) + '</div><div class="pr-r">' + rightCol() + '</div></div>';
    },
    after() {
      const list = document.getElementById('pr-list'); if (!list) return;
      let drag = null;
      list.addEventListener('dragstart', (e) => { const li = e.target.closest && e.target.closest('.pr-it'); if (!li) return; drag = li.getAttribute('data-id'); li.classList.add('drag'); if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); } });
      list.addEventListener('dragover', (e) => { if (!drag) return; e.preventDefault(); const li = e.target.closest && e.target.closest('.pr-it'); list.querySelectorAll('.pr-it.over').forEach((x) => x.classList.remove('over')); if (li && li.getAttribute('data-id') !== drag) li.classList.add('over'); });
      list.addEventListener('dragend', () => { drag = null; list.querySelectorAll('.drag,.over').forEach((x) => x.classList.remove('drag', 'over')); });
      list.addEventListener('drop', (e) => {
        e.preventDefault(); const li = e.target.closest && e.target.closest('.pr-it'); if (!drag || !li) return;
        const items = st().items; const from = items.findIndex((x) => x.id === drag), to = items.findIndex((x) => x.id === li.getAttribute('data-id'));
        drag = null; if (from < 0 || to < 0 || from === to) return;
        const [x] = items.splice(from, 1); items.splice(to, 0, x); save();
      });
    },
    newItem, st, snaps,
    /* casella dei dati incorporati, visibile a ogni stampa */
    embedHtml() { const s = st(); return '<div class="pr-emb"><label class="ck"><input type="checkbox" data-c="prEmbed"' + (s.embedData ? ' checked' : '') + '> Includi i dati del progetto per reimportarlo</label><p class="small ' + (s.embedData ? 'neg' : 'muted') + '">' + UI.ic('alert', 13) + ' Chi riceve il PDF riceve anche tutti i dati del progetto, costi compresi.</p></div>'; },
    /* prima del salvataggio di ogni PDF: allegato con i dati, se scelto */
    async beforeSave(doc) { if (st().embedData) await M.Pdf.attachProject(doc, await M.Transfer.exportProject(S.P())); },
    currentPackage() { const id = st().pkgId; return id && M.PrintPkg ? M.PrintPkg.get(id) : null; },
    /* elenco dei pacchetti con i comandi del pacchetto scelto */
    packagesHtml() {
      if (!M.PrintPkg) return '';
      const s = st(); const cur = M.Views.stampe.currentPackage();
      const last = M.App.recall('printPkg');
      const li = M.PrintPkg.list().map((p) => '<button type="button" class="li' + (cur && cur.id === p.id ? ' on' : '') + '" aria-pressed="' + !!(cur && cur.id === p.id) + '" data-a="prPkg" data-id="' + esc(p.id) + '">' + esc(p.builtIn ? titolo(p.name) : p.name) + (last === p.id && !(cur && cur.id === p.id) ? ' <span class="chip">ultimo usato</span>' : '') + (p.builtIn ? (M.PrintPkg.modified(p) ? ' <span class="chip warn">modificato</span>' : ' <span class="chip info">predefinito</span>') : '') + '</button>').join('');
      const b = (a, l, dis) => '<button type="button" class="btn sm" data-a="' + a + '"' + (dis ? ' disabled' : '') + '>' + l + '</button>';
      return '<div class="pr-pk list">' + li + '</div><div class="acts">' + b('pkgSave', cur ? 'Salva pacchetto' : 'Salva pacchetto...', !s.items.length) + b('pkgSaveNew', 'Salva come nuovo', !s.items.length) +
        (cur ? b('pkgDup', 'Duplica') + (cur.builtIn ? '' : b('pkgRen', 'Rinomina') + b('pkgDel', 'Elimina')) + (cur.builtIn && M.PrintPkg.modified(cur) ? b('pkgRestore', 'Ripristina originale') : '') : '') + '</div>' +
        (cur ? '<p class="small muted">Pacchetto scelto: <b>' + esc(cur.builtIn ? titolo(cur.name) : cur.name) + '</b>. Le modifiche agli elementi restano nella pagina finché non salvi.</p>' : '');
    },
    /* carica un pacchetto: elementi, opzioni, modello e uscita */
    loadPackage(id) {
      const p = M.PrintPkg && M.PrintPkg.get(id); if (!p) return;
      const s = st(); const missing = [];
      s.items = (p.items || []).map((x) => {
        const it = newItem(x.printable, { title: x.title, paper: x.paper || '', orient: x.orient || '' }); if (!it) return null;
        it.opts = Object.assign(M.Printables.defaults(x.printable), U.clone(x.opts || {}));
        if (it.opts.focusId && !M.Focus.get(it.opts.focusId)) { missing.push(it.opts.focusId); it.opts.focusId = 'full'; }
        return it;
      }).filter(Boolean);
      s.tplId = M.PrintTpl.get(p.pageTemplateId) ? p.pageTemplateId : 'tpl-std-v';
      s.output = p.output || 'unico'; s.toc = p.toc !== false; s.embedData = !!p.embedData; s.pkgId = p.id;
      M.App.remember('printPkg', p.id);
      save();
      if (missing.length) UI.toast('Focus non presente in questo progetto (' + missing.join(', ') + '): si usa "Programma completo".', 'warn');
    },
    /* il pacchetto come si salva: elementi senza gli identificativi della pagina */
    packageOf(name, base) {
      const s = st();
      return Object.assign({}, base || {}, { name, pageTemplateId: s.tplId, output: s.output, toc: !!s.toc, embedData: !!s.embedData, items: s.items.map((it) => ({ printable: it.printable, title: it.title, paper: it.paper || '', orient: it.orient || '', opts: U.clone(it.opts || {}) })) });
    },
    /* apre il Centro stampe con gli elementi indicati */
    open(items) { const s = st(); s.items = items.filter(Boolean); delete s.pkgId; S.saveUi(); M.App.go('stampe'); },
    /* prepara e genera: { kind: 'pdf' | 'zip', bytes, pages, name } */
    async generate(o) {
      o = o || {};
      const s = st(); const p = S.P(); const ctx = VH.ctx();
      const tpl = M.PrintTpl.get(o.tplId || s.tplId) || M.PrintTpl.list()[0];
      const items = (o.items || s.items).map((it) => {
        const el = M.Printables.get(it.printable); if (!el) return null;
        const blocks = it.printable === 'schermata' && snaps[it.id] ? snaps[it.id] : M.Printables.blocks(it.printable, it.opts, ctx);
        return { title: titolo(it.title) || el.label, blocks, paper: it.paper || el.paper || tpl.paper, orient: it.orient || el.orient || tpl.orient };
      }).filter(Boolean);
      const pkg = o.pkgName || 'Stampa';
      const fctx = M.PrintTpl.context(p, { pacchetto: o.pkgName || '' });
      const output = o.output || s.output;
      const date = U.isoOf(U.todayDn());
      const base = U.slug(p.code) + '_' + U.slug(pkg) + '_' + date;
      const prog = o.onProgress || (() => {});
      if (output === 'separati') {
        const docs = items.map((it) => M.PrintLayout.compose([it], tpl, {}));
        const total = docs.reduce((a, d) => a + d.pages.length, 0); let done = 0;
        const files = [];
        for (let i = 0; i < docs.length; i++) {
          const b = await M.Pdf.render(docs[i].pages, tpl, Object.assign({}, fctx), { title: items[i].title + ' - ' + fctx.progetto, signal: o.signal, onProgress: (k) => prog(done + k, total), beforeSave: o.beforeSave });
          done += docs[i].pages.length;
          files.push({ name: String(i + 1).padStart(2, '0') + '_' + U.slug(items[i].title) + '.pdf', data: b });
        }
        return { kind: 'zip', bytes: M.Zip.zip(files), pages: total, files: files.length, name: base + '.zip' };
      }
      const d = M.PrintLayout.compose(items, tpl, { toc: o.toc !== undefined ? o.toc : s.toc });
      const bytes = await M.Pdf.render(d.pages, tpl, fctx, { title: (o.pkgName ? o.pkgName + ' - ' : '') + fctx.progetto, signal: o.signal, onProgress: (k) => prog(k, d.pages.length), beforeSave: o.beforeSave });
      return { kind: 'pdf', bytes, pages: d.pages.length, toc: d.toc, name: base + '.pdf' };
    }
  };

  /* generazione con barra di avanzamento e Annulla */
  async function run(then) {
    if (job) return;
    const s = st(); if (!s.items.length) return;
    job = { signal: { cancelled: false } };
    const box = document.getElementById('pr-job'), bar = document.getElementById('pr-bar'), msg = document.getElementById('pr-msg');
    if (box) box.hidden = false;
    document.querySelectorAll('[data-a="prPreview"],[data-a="prDownload"]').forEach((b) => { b.disabled = true; });
    try {
      const pk = M.Views.stampe.currentPackage ? M.Views.stampe.currentPackage() : null;
      const r = await M.Views.stampe.generate({ pkgName: pk ? pk.name : '', signal: job.signal, beforeSave: M.Views.stampe.beforeSave, onProgress: (k, n) => { if (bar) bar.style.width = Math.round((k / n) * 100) + '%'; if (msg) msg.textContent = 'Pagina ' + k + ' di ' + n; } });
      then(r);
    } catch (e) {
      UI.toast(job.signal.cancelled ? 'Generazione annullata.' : 'PDF non generato: ' + e.message, job.signal.cancelled ? 'info' : 'bad');
    } finally {
      job = null; if (box) box.hidden = true;
      document.querySelectorAll('[data-a="prPreview"],[data-a="prDownload"]').forEach((b) => { b.disabled = false; });
    }
  }
  let lastUrl = null;
  /* modifica dei pacchetti nel database, con l'immissione nel registro */
  function pkgWrite(label, fn) { const before = (S.db.printPackages || []).length; fn(); S.logDb(label, [{ type: 'pkg', id: '', code: label, field: 'pacchetti', before, after: (S.db.printPackages || []).length }]); S.save(); }

  M.A = M.A || {}; M.C = M.C || {}; M.I = M.I || {};
  Object.assign(M.A, {
    prClear() { st().items = []; delete st().pkgId; save(); },
    prPkg(el) { M.Views.stampe.loadPackage(el.getAttribute('data-id')); },
    pkgSave() {
      const cur = M.Views.stampe.currentPackage();
      if (!cur) { M.A.pkgSaveNew(); return; }
      pkgWrite('Salva il pacchetto "' + cur.name + '"', () => M.PrintPkg.save(M.Views.stampe.packageOf(cur.name, cur)));
      save();
      UI.toast('Pacchetto "' + cur.name + '" salvato.', 'ok');
    },
    pkgSaveNew() {
      UI.prompt('Salva come nuovo pacchetto', 'Nome del pacchetto', '', (v) => {
        if (!v) return; let p = null;
        pkgWrite('Nuovo pacchetto "' + v + '"', () => { p = M.PrintPkg.save(Object.assign(M.Views.stampe.packageOf(v), { id: U.uid('pkg'), builtIn: false })); });
        st().pkgId = p.id; save(); UI.toast('Pacchetto "' + v + '" salvato: si usa in tutti i progetti.', 'ok');
      });
    },
    pkgDup() { const cur = M.Views.stampe.currentPackage(); if (!cur) return; let p = null; pkgWrite('Duplica il pacchetto "' + cur.name + '"', () => { p = M.PrintPkg.duplicate(cur.id); }); st().pkgId = p.id; save(); UI.toast('Creato "' + p.name + '".', 'ok'); },
    pkgRen() { const cur = M.Views.stampe.currentPackage(); if (!cur || cur.builtIn) return; UI.prompt('Rinomina il pacchetto', 'Nome', cur.name, (v) => { if (!v) return; pkgWrite('Rinomina il pacchetto "' + cur.name + '"', () => { M.PrintPkg.get(cur.id).name = v; }); save(); }); },
    pkgDel() {
      const cur = M.Views.stampe.currentPackage(); if (!cur || cur.builtIn) return; let r = null;
      pkgWrite('Elimina il pacchetto "' + cur.name + '"', () => { r = M.PrintPkg.remove(cur.id); });
      delete st().pkgId; save();
      UI.toast('Pacchetto "' + cur.name + '" eliminato.', 'ok', { action: { label: 'Annulla', run: () => { pkgWrite('Ripristina il pacchetto "' + r.pkg.name + '"', () => { S.db.printPackages.splice(r.index, 0, r.pkg); }); st().pkgId = r.pkg.id; save(); } } });
    },
    pkgRestore() { const cur = M.Views.stampe.currentPackage(); if (!cur || !cur.builtIn) return; pkgWrite('Ripristina l\'originale del pacchetto "' + cur.name + '"', () => M.PrintPkg.restore(cur.id)); M.Views.stampe.loadPackage(cur.id); UI.toast('Ripristinato il pacchetto originale.', 'ok'); },
    prRemove(el) { const s = st(); s.items = s.items.filter((x) => x.id !== el.getAttribute('data-id')); save(); },
    prMove(el) { const s = st(); const i = s.items.findIndex((x) => x.id === el.getAttribute('data-id')); const j = i + Number(el.getAttribute('data-d')); if (i < 0 || j < 0 || j >= s.items.length) return; const [x] = s.items.splice(i, 1); s.items.splice(j, 0, x); save(); },
    prOut(el) { st().output = el.getAttribute('data-k'); save(); },
    prTplEdit() { M.PrintTpl.edit(st().tplId); },
    prTplAll() { M.PrintTpl.manage(); },
    prTplNew() {
      const t = M.PrintTpl.get(st().tplId) || M.PrintTpl.list()[0];
      UI.prompt('Nuovo modello di pagina', 'Nome del modello (parte da "' + t.name + '")', t.name + ' (copia)', (v) => {
        if (!v) return; const n = Object.assign(U.clone(t), { id: U.uid('tpl'), name: v, builtIn: false });
        S.db.pageTemplates.push(n); S.logDb('Nuovo modello di pagina "' + v + '"', [{ type: 'tpl', id: n.id, code: v, field: 'modello', before: '', after: v }]); S.save();
        st().tplId = n.id; save(false); M.PrintTpl.edit(n.id);
      });
    },
    prPreview() {
      run((r) => {
        if (lastUrl) URL.revokeObjectURL(lastUrl);
        if (r.kind === 'zip') { UI.toast('Con "File separati" l\'anteprima mostra il primo elemento: scegli Unico PDF per vederli tutti.', 'info'); }
        const blob = new Blob([r.kind === 'zip' ? r.first || r.bytes : r.bytes], { type: r.kind === 'zip' ? 'application/zip' : 'application/pdf' });
        lastUrl = URL.createObjectURL(blob);
        if (r.kind === 'zip') { U.download(r.name, blob); return; }
        UI.modal({ title: 'Anteprima - ' + r.pages + (r.pages === 1 ? ' pagina' : ' pagine'), xwide: true, body: navigator.pdfViewerEnabled === false ? '<p class="warnbox">' + UI.ic('alert', 16) + ' <span>Questo browser non mostra i PDF nella pagina: premi Scarica e aprilo con il tuo lettore PDF.</span></p>' : '<iframe class="pr-frame" title="Anteprima del PDF" src="' + lastUrl + '"></iframe>', foot: '<span class="small muted">' + esc(r.name) + '</span><span class="sp"></span><button type="button" class="btn" data-a="closeModal">Chiudi</button><button type="button" class="btn-p" data-a="prSaveLast">Scarica</button>' });
        M.Views.stampe._last = r;
      });
    },
    prSaveLast() { const r = M.Views.stampe._last; if (r) U.download(r.name, new Blob([r.bytes], { type: 'application/pdf' })); UI.closeModal(); },
    prDownload() { run((r) => { U.download(r.name, new Blob([r.bytes], { type: r.kind === 'zip' ? 'application/zip' : 'application/pdf' })); UI.toast(r.kind === 'zip' ? r.files + ' PDF in ' + r.name + '.' : r.pages + (r.pages === 1 ? ' pagina' : ' pagine') + ' in ' + r.name + '.', 'ok'); }); },
    prCancel() { if (job) job.signal.cancelled = true; },
    prExcel() {
      const s = st(); const sheets = []; const used = new Set();
      s.items.forEach((it) => { const el = M.Printables.get(it.printable); if (!el || !el.excel) return; el.excel(it.opts).forEach((sh, k) => { let nm = String(it.title || el.label).replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) + (k ? ' ' + (k + 1) : ''); while (used.has(nm)) nm = nm.slice(0, 26) + ' ' + used.size; used.add(nm); sheets.push(Object.assign({}, sh, { name: nm })); }); });
      if (!sheets.length) { UI.toast('Nessun elemento scelto si esporta in Excel.', 'warn'); return; }
      const pk = M.Views.stampe.currentPackage ? M.Views.stampe.currentPackage() : null;
      U.download(U.slug(S.P().code) + '_' + U.slug(pk ? pk.name : 'Stampa') + '_' + U.isoOf(U.todayDn()) + '.xlsx', M.Zip.xlsx(sheets));
      UI.toast(sheets.length + (sheets.length === 1 ? ' foglio esportato.' : ' fogli esportati.'), 'ok');
    }
  });
  Object.assign(M.C, {
    prPick(el) { const s = st(); const id = el.getAttribute('data-id'); if (el.checked) { const it = newItem(id); if (it) s.items.push(it); } else s.items = s.items.filter((x) => x.printable !== id); save(); },
    prItem(el) { const it = itemOf(el); if (!it) return; it[el.getAttribute('data-k')] = el.value; save(); },
    prOpt(el) { const it = itemOf(el); if (!it) return; const k = el.getAttribute('data-k'); it.opts[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(0, Number(el.value) || 0) : el.value; save(); },
    prTpl(el) { st().tplId = el.value; save(); },
    prToc(el) { st().toc = el.checked; save(); },
    prEmbed(el) { st().embedData = el.checked; save(); }
  });
  Object.assign(M.I, {
    prTitle(el) { const it = itemOf(el); if (!it) return; it.title = el.value; S.saveUi(); }
  });

  /* Ctrl+P e "Stampa quest'area": il Centro stampe con l'elemento della vista corrente */
  M.Views.printCurrent = function (what) {
    const r = M.App.route();
    if (what === 'gantt' || what === 'reticolo') { M.Views.stampe.open([newItem(what, what === 'gantt' ? { opts: Object.assign(M.Printables.defaults('gantt'), { focusId: S.ui.focusId || '' }), title: 'Gantt - ' + (M.Focus.effective().name || '') } : {})]); return; }
    if (r.mod === 'stampe') return;
    const it = newItem('schermata', { title: 'Schermata: ' + (r.sub ? M.Router.label(r.mod) + ' › ' + M.Router.label(r.mod, r.sub) : M.Router.label(r.mod)) });
    it.opts.route = { mod: r.mod, sub: r.sub };
    if (r.mod === 'programma' && r.sub === 'gantt' && S.ui.view === 'net') it.opts.route.sub = 'reticolo';
    try { const b = M.Printables.blocks('schermata', it.opts); if (!/^programma\//.test(r.mod + '/') && b.length) snaps[it.id] = b; } catch (e) { /* la schermata si ricalcola alla generazione */ }
    M.Views.stampe.open([it]);
  };
})(window.M = window.M || {});
