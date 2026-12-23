/* controlli trasversali: regole che valgono su tutti i progetti di collaudo (T-97) */
(function () {
  const IDS = ['riferimento', 'polo', 'software', 'convegno', 'grande'];
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  const chiudi = () => { const UI = M.UI; let n = 0; while (UI.modalOpen() && n++ < 10) UI.closeModal(); UI.closePop(); if (UI.closeContext) UI.closeContext(); if (M.Learn && M.Learn.active && M.Learn.active()) M.Learn.exit(); };
  /* errori della console e del browser durante una funzione */
  function spia() {
    const errs = []; const ce = console.error;
    console.error = (...a) => { errs.push(a.map((x) => (x && x.message) || String(x)).join(' ')); };
    const on = (e) => errs.push((e && e.message) || (e && e.reason && (e.reason.message || String(e.reason))) || 'errore');
    window.addEventListener('error', on); window.addEventListener('unhandledrejection', on);
    return { errs, stop() { console.error = ce; window.removeEventListener('error', on); window.removeEventListener('unhandledrejection', on); } };
  }
  const vai = async (r) => { location.hash = '#/' + r; await dorme(30); M.App.render(); await dorme(20); };
  const pagine = () => { const out = []; Object.entries(M.Router.ROUTES).forEach(([mod, R]) => { out.push(mod); (R.subs || []).forEach((s) => out.push(mod + '/' + s)); }); return out; };
  const r2 = (v) => Math.round(v * 100) / 100;
  /* impronta dei numeri del progetto: fine, indici, totali */
  function impronta(p) {
    const ctx = M.VH.ctx(p), e = ctx.ev, rv = M.Revenue.project(p, ctx);
    return JSON.stringify({ fine: p.sched.finishDay, n: p.activities.length, BAC: r2(e.BAC), PV: r2(e.PV), EV: r2(e.EV), AC: r2(e.AC), EAC: r2(e.EAC), ric: r2(rv.total), prod: r2(rv.prod), ris: r2(M.Risk.reserve(p)) });
  }

  IDS.forEach((id) => {
    T.test('trasversali ' + id + ': BAC, ricavi, cash flow, indici, risultato e riserva tornano con i dati di base', () => {
      const S = M.Store, p = T.carica(id), ctx = M.VH.ctx(p), e = ctx.ev;
      /* BAC = righe di costo + assegnazioni */
      let bac = 0;
      p.activities.forEach((a) => { if (a.type === 'wbs') return; (a.costs || []).forEach((l) => { bac += (Number(l.qty) || 0) * (Number(l.unit) || 0); }); (a.assign || []).forEach((x) => { const r = S.res(x.resId); bac += (x.bud || 0) * (r ? Number(x.price !== undefined ? x.price : r.price) || 0 : 0); }); });
      T.ok(Math.abs(bac - e.BAC) < 0.01, 'BAC ' + bac + ' / ' + e.BAC);
      /* ricavi = righe di ricavo + varianti approvate (o valore del contratto senza righe) */
      const price = new Map((p.priceList || []).map((x) => [x.id, Number(x.price) || 0]));
      let righe = 0, con = false;
      p.activities.forEach((a) => { if (a.type === 'wbs') return; (a.rev || []).forEach((l) => { con = true; righe += (Number(l.qty) || 0) * (price.get(l.itemId) || 0); }); });
      const varianti = (p.changes || []).filter((c) => c.status === 'Approvata').reduce((t, c) => t + (Number(c.amount) || 0), 0);
      const rv = M.Revenue.project(p, ctx);
      /* il contratto senza righe resta nei ricavi come parte da ripartire (D-44) */
      const contratto = Number(p.contractValue) || 0;
      T.ok(Math.abs((con && contratto - righe <= contratto * 0.005 ? righe : contratto) + varianti - rv.total) < 0.01, 'ricavi ' + rv.total);
      /* cash flow cumulato in uscita = costo a vita intera */
      const cf = M.Views.costi.cashRows(ctx).list;
      const usc = cf.reduce((t, x) => t + (x.out || 0), 0);
      T.ok(Math.abs(usc - (e.BAC ? e.EAC : 0)) < 1, 'cash flow ' + usc + ' / EAC ' + e.EAC);
      /* indici */
      if (e.PV) T.ok(Math.abs(e.SPI - e.EV / e.PV) < 1e-9, 'SPI');
      if (e.AC) T.ok(Math.abs(e.CPI - e.EV / e.AC) < 1e-9, 'CPI');
      /* risultato = ricavi - costi; riserva = valori attesi accesi */
      const d = M.Views.controllo.resultData(ctx);
      T.ok(Math.abs(d.res1 - (rv.total - e.EAC)) < 0.01, 'risultato');
      const att = (p.issues || []).concat(p.risks || []).filter((x) => x.on && x.status !== 'Chiuso').reduce((t, x) => { const c = Number((x.impact || {}).cost) || 0; const v = x.type ? (c * (Number(x.prob) || 0)) / 100 : c; return t + (x.type === 'opportunità' ? -v : v); }, 0);
      T.ok(Math.abs(att - M.Risk.reserve(p)) < 0.01, 'riserva ' + att);
    });

    T.test('trasversali ' + id + ': file di progetto e PDF con i dati reimportati con la stessa fine e gli stessi totali; XER e MSPDI con la stessa fine entro un giorno e le stesse durate', async () => {
      const S = M.Store, p = T.carica(id), prima = JSON.parse(impronta(p));
      const conf = (q, cosa) => { S.schedule(q); const x = JSON.parse(impronta(q)); ['fine', 'n', 'BAC', 'ric'].forEach((k) => T.eq(x[k], prima[k], cosa + ' ' + k)); };
      /* file di progetto */
      const r = await M.Transfer.importProject(await M.Transfer.exportProject(p));
      conf(r.project, 'file di progetto');
      /* PDF con i dati incorporati */
      S.db.activeProject = p.id;
      const pdf = await M.Views.stampe.generate({ items: [{ id: 'k1', printable: 'sintesi', title: 'Sintesi', opts: M.Printables.defaults('sintesi') }], output: 'unico', toc: false, beforeSave: async (doc) => { await M.Pdf.attachProject(doc, await M.Transfer.exportProject(p)); } });
      const dati = await M.Pdf.readProject(pdf.bytes);
      T.ok(dati, 'dati nel PDF');
      conf((await M.Transfer.importProject(dati)).project, 'PDF');
      /* XER e MSPDI, dal riquadro Import guidato come una persona */
      if (id === 'grande') return; /* 3.000 attività: solo file di progetto e PDF, per i tempi */
      /* durate delle attività normali del progetto di partenza (LOE e riepiloghi in MSPDI diventano attività normali) */
      const codici = new Set(p.activities.filter((a) => a.type === 'task').map((a) => a.code));
      const durate = (q) => q.activities.filter((a) => codici.has(a.code)).map((a) => a.code + ':' + a.od).sort().join(',');
      for (const [fmt, fn, ext] of [['XER', 'toXer', '.xer'], ['MSPDI', 'toMspXml', '.xml']]) {
        S.db.activeProject = p.id;
        const out = M.Exchange[fn](p, S.db);
        const text = await out.blob.text();
        await vai('scambio/import');
        const inp = document.getElementById('imp-file');
        const dt = new DataTransfer(); dt.items.add(new File([text], 'prova' + ext)); inp.files = dt.files;
        inp.dispatchEvent(new Event('change'));
        for (let k = 0; k < 40 && !document.querySelector('[data-a="importDo"]'); k++) await dorme(50);
        T.ok(document.querySelector('[data-a="importDo"]'), fmt + ': anteprima dell\'import');
        const n0 = S.db.projects.length;
        M.A.importDo();
        T.eq(S.db.projects.length, n0 + 1, fmt + ': progetto creato');
        const q = S.db.projects[S.db.projects.length - 1]; S.schedule(q);
        T.ok(Math.abs(q.sched.finishDay - p.sched.finishDay) <= 1, fmt + ': fine ' + M.U.fd(q.sched.finishDay) + ' contro ' + M.U.fd(p.sched.finishDay));
        const dq = durate(q), dp = durate(p);
        T.ok(dq === dp, fmt + ': durate diverse in ' + dp.split(',').filter((x) => !dq.split(',').includes(x)).slice(0, 5).join(' '));
        chiudi();
      }
    });

    T.test('trasversali ' + id + ': 20 modifiche diverse e 20 Annulla riportano il progetto identico; la Cronologia ha 40 immissioni', () => {
      const S = M.Store, p = T.carica(id);
      S.undo = []; S.redo = [];
      const senzaLog = () => { const c = JSON.parse(JSON.stringify(S.P())); delete c.log; return JSON.stringify(c); };
      const prima = senzaLog(), log0 = (S.P().log || []).length;
      const t0 = p.activities.filter((a) => a.type === 'task' && !a.as);
      const t = new Proxy(t0, { get: (o, k) => (/^\d+$/.test(String(k)) ? o[Number(k) % o.length] : o[k]) });
      const w = p.wbs.find((x) => x.parent) || p.wbs[0];
      const mods = [
        (q) => { q.activities.find((a) => a.id === t[0].id).od += 3; },
        (q) => { q.activities.find((a) => a.id === t[1].id).name += ' (rivista)'; },
        (q) => { q.activities.find((a) => a.id === t[2].id).cstr = { t: 'SNET', d: '2031-01-01' }; },
        (q) => { q.rels.push({ id: 'rT1', pred: t[3].id, succ: t[4].id, type: 'SS', lag: 2 }); },
        (q) => { q.activities.push(Object.assign({}, t[5], { id: 'aT1', code: 'T9001', name: 'Attività aggiunta', costs: [], rev: [], assign: [] })); },
        (q) => { const a = q.activities.find((x) => x.id === t[6].id); a.udf = Object.assign({}, a.udf, { prova: 1 }); },
        (q) => { const a = q.activities.find((x) => x.id === t[7].id); a.notes = (a.notes || []).concat({ at: '2026-12-01T10:00:00Z', by: 'Test', text: 'nota' }); },
        (q) => { q.wbs.find((x) => x.id === w.id).name += ' bis'; },
        (q) => { q.risks = (q.risks || []).concat({ id: 'RT1', title: 'Rischio di prova', type: 'minaccia', p: 2, i: 2, status: 'Aperto', on: false, prob: 30, impact: { days: 0, cost: 1000, actId: '' } }); },
        (q) => { q.issues = (q.issues || []).concat({ id: 'IT1', title: 'Issue di prova', prio: 'Bassa', status: 'Aperto', source: 'manuale', on: false, impact: { days: 0, cost: 0 } }); },
        (q) => { q.mustFinish = '2030-12-31'; },
        (q) => { q.priceList = (q.priceList || []).concat({ id: 'VT1', code: 'VT1', desc: 'Voce di prova', um: 'u', price: 10 }); },
        (q) => { q.activities.find((a) => a.id === t[8].id).od += 7; },
        (q) => { const a = q.activities.find((x) => x.id === t[9].id); a.drawings = (a.drawings || []).concat('TT1'); },
        (q) => { q.activities.find((a) => a.id === t[10].id).curve = { kind: 'preset', id: 'iper-anticipata', mode: 'totale' }; },
        (q) => { const a = q.activities.find((x) => x.id === t[11].id); a.durType = a.durType === 'FU' ? 'FDU' : 'FU'; },
        (q) => { const a = q.activities.find((x) => x.id === t[12].id); a.costs = (a.costs || []).concat({ id: 'cT1', company: 'Prova', desc: 'Riga di prova', mat: '', um: 'u', qty: 2, unit: 50, qtyDone: 0, actual: 0, dist: 'linear', kind: 'Spesa', cbs: '' }); },
        (q) => { q.rels = q.rels.filter((r) => r.id !== 'rT1'); q.rels.push({ id: 'rT2', pred: t[13].id, succ: t[14].id, type: 'FF', lag: 1 }); },
        (q) => { const a = q.activities.find((x) => x.id === t[15].id); a.codes = Object.assign({}, a.codes, { PROVA: 'X' }); },
        (q) => { q.activities = q.activities.filter((a) => a.id !== 'aT1'); }
      ];
      mods.forEach((fn, i) => T.ok(S.mutate(fn, { label: 'Modifica di prova ' + (i + 1) }) !== false, 'modifica ' + (i + 1)));
      for (let i = 0; i < 20; i++) T.ok(S.undoLast({ quiet: true }), 'Annulla ' + (i + 1));
      T.eq(senzaLog() === prima, true, 'progetto identico dopo 20 Annulla');
      T.eq((S.P().log || []).length - log0, 40, 'immissioni nella Cronologia');
    });

    T.test('trasversali ' + id + ': le cinque palette e i due lessici non cambiano nessun numero', async () => {
      const S = M.Store, p = T.carica(id);
      const numeri = async () => { const out = []; for (const r of ['controllo', 'costi', 'programma/gantt']) { await vai(r); out.push(((document.getElementById('main') || document.body).textContent.match(/-?\d[\d.,]*/g) || []).join(' ')); } return impronta(S.P()) + out.join('|'); };
      const rif = await numeri();
      for (const k of Object.keys(M.Palettes.list)) { S.setPref('palette', k, { render: false }); M.Palettes.apply(k); T.eq(await numeri(), rif, 'palette ' + k); }
      const base = (p.lexicon || {}).base;
      for (const b of ['pm', 'cos']) { M.Lex.set(S.P(), b, {}); T.eq(await numeri(), rif, 'lessico ' + b); }
      M.Lex.set(S.P(), base, {});
    });

    T.test('trasversali ' + id + ': ogni pagina e sottopagina si apre senza errori', async () => {
      T.carica(id);
      const sp = spia();
      const ko = [];
      try { for (const r of pagine()) { const n = sp.errs.length; try { await vai(r); } catch (e) { sp.errs.push(e.message); } if (sp.errs.length > n) ko.push(r + ': ' + sp.errs[n]); chiudi(); } }
      finally { sp.stop(); }
      T.ok(!ko.length, ko.slice(0, 3).join(' | '));
    });
  });

  /* menu contestuali e scorciatoie sul progetto dimostrativo: ogni voce e ogni tasto almeno una volta */
  T.test('trasversali: ogni voce di menu contestuale si esegue senza errori', async () => {
    const tipi = {};
    for (const r of pagine()) { await vai(r); document.querySelectorAll('[data-ctx]').forEach((el) => { const t = el.getAttribute('data-ctx'); if (!tipi[t] && M.Ctx.has(t) && el.getAttribute('data-id') !== null) tipi[t] = r; }); chiudi(); }
    const ev = (el) => { const b = el.getBoundingClientRect(); return { clientX: b.left + 5, clientY: b.top + 5, target: el, preventDefault() {}, stopPropagation() {}, ctrlKey: false, metaKey: false, shiftKey: false }; };
    const voci = async (t) => { T.reset(); await vai(tipi[t]); const el = document.querySelector('[data-ctx="' + t + '"][data-id]'); if (!el) return { el: null, items: [] }; return { el, items: M.Ctx.get(t)(el, ev(el)) || [] }; };
    const ko = []; let n = 0;
    for (const t of Object.keys(tipi)) {
      const base = await voci(t);
      const elenco = [];
      base.items.forEach((it, i) => { if (!it || it.sep || it.disabled) return; if (it.sub) (it.sub || []).forEach((s, j) => { if (s && !s.disabled && s.run) elenco.push([i, j, it.label + ' › ' + s.label]); }); else if (it.run) elenco.push([i, -1, it.label]); });
      for (const [i, j, nome] of elenco) {
        const { items } = await voci(t);
        const it = j < 0 ? items[i] : (items[i].sub || [])[j];
        if (!it || !it.run) continue;
        const sp = spia();
        try { const r = it.run({ ctrlKey: false }); if (r && r.then) await r; await dorme(20); } catch (e) { sp.errs.push(e.message); }
        finally { sp.stop(); }
        n++;
        if (sp.errs.length) ko.push(t + ' › ' + nome + ': ' + sp.errs[0]);
        chiudi();
      }
    }
    T.reset();
    T.ok(n > 60, 'voci eseguite: ' + n);
    T.ok(!ko.length, ko.length + ' voci con errori: ' + ko.slice(0, 4).join(' | '));
  });

  T.test('trasversali: ogni scorciatoia si esegue almeno una volta senza errori', async () => {
    const S = M.Store;
    const fatte = new Set(), ko = [];
    /* situazioni in cui provare i tasti: Gantt con una riga scelta, con una cella attiva, nel campo della riga rapida, con una finestra aperta, reticolo, altre pagine */
    const contesti = [
      async () => { await vai('programma/gantt'); const a = S.P().activities.find((x) => x.type === 'task' && !x.as); M.Views.attivita.select(a.id); },
      async () => { await vai('programma/gantt'); const a = S.P().activities.find((x) => x.type === 'task' && !x.as); M.CellSel.one('prog', { id: a.id, k: 'od' }); },
      async () => { await vai('programma/gantt'); const q = document.querySelector('#gl tr.qrow .qin'); if (q) { q.focus(); q.value = 'Prova'; } },
      async () => { await vai('programma/gantt'); M.UI.modal({ title: 'Prova', body: '<p>prova</p>' }); },
      async () => { await vai('programma/gantt'); const a = S.P().activities.find((x) => x.type === 'task'); M.Views.attivita.select(a.id); M.Store.ui.multi = S.P().activities.filter((x) => x.type === 'task' && !x.as).slice(0, 2).map((x) => x.id); },
      async () => { await vai('programma/reticolo'); },
      async () => { await vai('controllo'); },
      async () => { await vai('portafoglio'); },
      async () => { await vai('programma/gantt'); M.UI.popover(document.querySelector('[data-a="viewMenu"]') || document.body, '<p>prova</p>'); },
      async () => { await vai('programma/gantt'); const b = document.querySelector('[data-a="sbCalc"]'); if (b) b.click(); },
      /* cella attiva con un clic vero, cella in modifica, intervallo, campo di calcolo con un intervallo */
      async () => { await vai('programma/gantt'); cella(0); },
      async () => { await vai('programma/gantt'); cella(0); await dorme(40); tasto('editCell'); await dorme(20); },
      async () => { await vai('programma/gantt'); cella(0); await dorme(40); cella(2, true); await dorme(400); },
      async () => { await vai('programma/gantt'); cella(0); await dorme(40); cella(2, true); await dorme(400); const b = document.querySelector('[data-a="sbCalc"]'); if (b) b.click(); await dorme(30); const x = document.getElementById('sbexp'); if (x) x.focus(); },
      /* riga con il fuoco, menu contestuale aperto, ricerca aperta, voce della barra laterale con il fuoco */
      async () => { await vai('programma/gantt'); const tr = document.querySelector('#gl tr.ar'); if (tr) tr.focus(); },
      async () => { await vai('programma/gantt'); const tr = document.querySelector('#gl tr.ar[data-ctx]'); if (tr) M.Ctx.open(tr, 60, 60); },
      async () => { await vai('programma/gantt'); const g = document.getElementById('gsearch'); if (g) { g.focus(); g.value = 'A10'; g.dispatchEvent(new Event('input', { bubbles: true })); await dorme(300); } },
      async () => { await vai('programma/gantt'); const it = document.querySelector('.rail .nitem .nv'); if (it) it.focus(); },
      /* foglio dei dettagli come sul tablet, editor della curva con il cursore scelto, legame scelto */
      async () => { await vai('programma/gantt'); tablet = true; const a = S.P().activities.find((x) => x.type === 'task'); M.Views.attivita.select(a.id); M.Panels.open('detail'); await dorme(30); },
      async () => { await vai('programma/gantt'); const a = S.P().activities.find((x) => x.type === 'task' && !x.as && (x.assign || []).length); M.Views.attivita.select(a.id); S.setPref('panels.detail.tab', 'costi', { render: false }); M.Panels.open('detail'); await dorme(50); const b = document.querySelector('[data-a="curveEdit"]'); if (b) b.click(); await dorme(50); const k = document.querySelector('.cvk'); if (k) k.focus(); },
      /* intervallo di tre durate con una voce della barra di stato scelta */
      async () => { await vai('programma/gantt'); const ids = M.Views.attivita.rows.filter((r) => r.a && r.a.type === 'task').map((r) => r.a.id).slice(0, 3); cella(0); await dorme(40); M.CellSel.rect('prog', { id: ids[0], k: 'od' }, { id: ids[2], k: 'od' }); await dorme(400); const b = document.querySelector('#sbr .sbi'); if (b) b.click(); await dorme(50); },
      async () => { await vai('programma/gantt'); const r = S.P().rels[0]; const b = document.createElement('button'); b.setAttribute('data-id', r.id); document.body.appendChild(b); M.A.relSel(b); }
    ];
    /* tablet simulato solo per il contesto del foglio */
    let tablet = false; const isT = M.App.isTablet; M.App.isTablet = () => tablet || isT();
    /* durate di attività normali non iniziate, che si possono modificare */
    const cella = (i, shift) => { const ok = new Set(S.P().activities.filter((a) => a.type === 'task' && !a.as).map((a) => a.id)); const tds = [...document.querySelectorAll('#gl tr.ar td[data-col="od"]')].filter((td) => ok.has(td.parentNode.getAttribute('data-id'))); const td = tds[i]; if (!td) return; td.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', shiftKey: !!shift })); td.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: !!shift })); };
    const tasto = (id) => { const k = M.Keys.list().find((x) => x.id === id); if (k && k.when()) k.run(); };
    /* la copia passa dall'evento copy del browser (Ctrl+C), non dal gestore dei tasti */
    T.reset(); await vai('programma/gantt'); cella(0); cella(2, true);
    { const sp = spia(); try { document.dispatchEvent(new ClipboardEvent('copy', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true })); } catch (e) { sp.errs.push(e.message); } finally { sp.stop(); } fatte.add('copy'); if (sp.errs.length) ko.push('copy: ' + sp.errs[0]); chiudi(); }
    for (const k of M.Keys.list()) {
      for (const c of contesti) {
        if (fatte.has(k.id)) break;
        /* nessuna cella rimasta in modifica dal tasto precedente */
        const esc = M.Keys.list().find((x) => x.id === 'cellEsc'); if (esc && esc.when()) esc.run();
        /* le scorciatoie dei Focus (Alt+1...9) cambiano il Focus: si riparte dal Programma completo */
        T.reset(); tablet = false; S.ui.view = 'gantt'; S.ui.cell = null; S.ui.focusId = 'full'; S.ui.focusDraft = null;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        await c(); await dorme(20);
        let ok = false; try { ok = !!k.when(); } catch (e) { ok = false; }
        if (!ok) { chiudi(); continue; }
        const sp = spia();
        try { const r = k.run(); if (r && r.then) await r; await dorme(20); } catch (e) { sp.errs.push(e.message); }
        finally { sp.stop(); }
        fatte.add(k.id);
        if (sp.errs.length) ko.push(k.id + ': ' + sp.errs[0]);
        chiudi();
      }
    }
    M.App.isTablet = isT; tablet = false;
    T.reset(); S.ui.focusId = 'full'; S.ui.focusDraft = null; S.ui.cell = null;
    const mai = M.Keys.list().filter((k) => !fatte.has(k.id)).map((k) => k.id);
    T.ok(!ko.length, ko.length + ' scorciatoie con errori: ' + ko.slice(0, 4).join(' | '));
    T.ok(!mai.length, 'scorciatoie mai eseguibili nelle situazioni provate: ' + mai.join(', '));
  });

  T.test('trasversali: ricerca, testo scritto e Invio immediato aprono la prima attività trovata', async () => {
    const S = M.Store;
    T.reset(); await vai('programma/gantt'); S.ui.sel = null;
    const a = S.P().activities.filter((x) => x.type === 'task')[3], g = document.getElementById('gsearch'), k = M.Keys.list().find((x) => x.id === 'searchGo');
    if (!g.getClientRects().length) M.A.searchOpen(); else g.focus();
    if (document.activeElement !== g) g.focus();
    g.value = a.code; g.dispatchEvent(new Event('input', { bubbles: true }));
    T.ok(k.when(), 'Invio attivo prima dei 120 ms'); k.run();
    await dorme(200);
    T.eq(S.ui.sel, a.id, 'attività aperta');
    T.ok(!document.getElementById('gsearch-res'), 'l\'elenco non si riapre');
  });

  T.test('trasversali: ogni pacchetto di stampa produce un PDF con almeno una pagina', async () => {
    const ko = [];
    for (const pk of M.PrintPkg.list()) {
      const items = pk.items.map((x, i) => ({ id: 'q' + i, printable: x.printable, title: x.title, paper: x.paper || '', orient: x.orient || '', opts: Object.assign(M.Printables.defaults(x.printable), JSON.parse(JSON.stringify(x.opts || {}))) }));
      try {
        const r = await M.Views.stampe.generate({ items, tplId: pk.pageTemplateId, output: 'unico', toc: pk.toc !== false, pkgName: pk.name });
        const d = await window.PDFLib.PDFDocument.load(r.bytes);
        if (d.getPageCount() < 1) ko.push(pk.name + ': nessuna pagina');
      } catch (e) { ko.push(pk.name + ': ' + e.message); }
    }
    T.ok(M.PrintPkg.list().length >= 5, 'pacchetti');
    T.ok(!ko.length, ko.join(' | '));
  });

  T.test('trasversali: il backup della 1.0 si ripristina e si migra con fine, SPI, CPI e BAC attesi', async () => {
    const S = M.Store, U = M.U;
    const testo = await (await fetch('tools/test/dati/backup-1.0.json', { cache: 'no-store' })).text();
    const att = await (await fetch('tools/test/dati/backup-1.0-attesi.json', { cache: 'no-store' })).json();
    await vai('amministrazione/dati');
    const inp = document.getElementById('restore');
    const dt = new DataTransfer(); dt.items.add(new File([testo], 'backup-1.0.json')); inp.files = dt.files;
    inp.dispatchEvent(new Event('change'));
    for (let k = 0; k < 40 && !document.querySelector('[data-a="modalOk"]'); k++) await dorme(50);
    document.querySelector('[data-a="modalOk"]').click();
    for (let k = 0; k < 40 && S.db.meta.schema !== 2; k++) await dorme(50);
    T.eq(S.db.meta.schema, 2, 'migrato allo schema 2');
    const p = S.P(); S.schedule(p); const e = M.VH.ctx(p).ev;
    T.eq({ fine: U.fd(p.sched.finishDay), spi: U.num(e.SPI), cpi: U.num(e.CPI), bac: U.num(e.BAC) }, att);
  });
})();
