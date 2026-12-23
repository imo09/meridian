/* meridian - collegamenti "Apri in...": da un oggetto a un'altra schermata, con l'oggetto selezionato, centrato ed evidenziato */
(function (M) {
  'use strict';
  const S = M.Store, U = M.U;
  M.A = M.A || {};
  const reg = {};
  const finders = {};
  let pending = null;

  const App = () => M.App;
  const P = () => S.P();
  /* oggetto di un tipo dal suo id */
  function find(type, id) {
    const p = P();
    switch (type) {
      case 'act': case 'log': return p.activities.find((a) => a.id === id) || null;
      case 'wbs': return (p.wbs || []).find((w) => w.id === id) || null;
      case 'res': return (S.db.resources || []).find((r) => r.id === id) || null;
      case 'dwg': return (p.drawings || []).find((d) => d.id === id) || null;
      case 'iss': return (p.issues || []).find((x) => x.id === id) || null;
      case 'risk': return (p.risks || []).find((x) => x.id === id) || null;
      case 'item': return (p.priceList || []).find((x) => x.id === id) || null;
      case 'line': { const [aid, i] = String(id).split(':'); const a = p.activities.find((x) => x.id === aid); return a ? { act: a, i: Number(i) || 0, id } : null; }
      case 'ver': return (p.versions || []).find((v) => String(v.n) === String(id)) || null;
      case 'proj': return S.db.projects.find((x) => x.id === id) || null;
      default: return null;
    }
  }
  /* filtro temporaneo del Gantt (bozza del Focus attivo) */
  /* Focus temporaneo: parte da Programma completo, con il filtro come bozza */
  const tempFocus = (name, filter) => { S.ui.focusId = 'full'; S.ui.focusDraft = null; M.Focus.setDraft({ filter: Object.assign({ logic: 'E', conds: [] }, filter), tempName: name || '' }, { render: false }); };
  const gfilter = (special, name) => () => tempFocus(name, { special });
  const gantt = { mod: 'programma', sub: 'gantt' };
  const sel = (id) => () => { S.ui.sel = id; S.saveUi(); };
  const actsOfRisk = (r) => (r.acts || []).concat(r.impact && r.impact.actId ? [r.impact.actId] : []).filter((x, i, a) => x && a.indexOf(x) === i);
  /* Cronologia: pannello aperto e filtrato nella pagina (sul Gantt se la pagina non ha il pannello) */
  const histRoute = () => { const r = App().route(); return ['portafoglio', 'impostazioni', 'finestra'].includes(r.mod) ? gantt : { mod: r.mod, sub: r.sub, params: {} }; };

  const Links = {
    /* dest: { id, label, route(o) → { mod, sub, params }, when(o), prep(o), after(o), reveal(o) → [tipo, id], run(o) } */
    register(type, dests) { reg[type] = (reg[type] || []).concat(dests); },
    targets(type, id) { const o = find(type, id); if (!o) return []; return (reg[type] || []).filter((d) => { try { return !d.when || d.when(o); } catch (e) { return false; } }); },
    find,
    /* va alla destinazione; o.newWindow apre nella seconda finestra dell'app */
    open(type, id, destId, o) {
      o = o || {};
      const obj = find(type, id); if (!obj) return false;
      const d = (reg[type] || []).find((x) => x.id === destId); if (!d) return false;
      if (d.run) { d.run(obj); return true; }
      const r = Object.assign({ params: {} }, d.route(obj));
      const rv = d.reveal ? d.reveal(obj) : [type, id];
      if (o.newWindow) {
        const params = Object.assign({}, r.params || {}); if (rv) params.rv = rv.join('~');
        const w = window.open(location.pathname + M.Router.build({ mod: r.mod, sub: r.sub, params }), 'meridian-2');
        if (!w && M.UI) M.UI.toast('Il browser ha bloccato la finestra: consenti le finestre a comparsa per questo sito.', 'warn');
        return true;
      }
      if (d.prep) d.prep(obj);
      pending = { rv, after: d.after ? () => d.after(obj) : null };
      const h = M.Router.build({ mod: r.mod, sub: r.sub, params: r.params });
      if (location.hash === h) App().render(true);
      else { App().saveState(); location.hash = h; }
      return true;
    },
    /* chiamata alla fine del disegno: rivela l'oggetto in attesa */
    flush() {
      if (!pending) return;
      const pd = pending; pending = null;
      if (pd.after) { try { pd.after(); } catch (e) { console.error(e); } }
      if (pd.rv) setTimeout(() => Links.reveal(pd.rv[0], pd.rv[1]), 0);
    },
    /* parametro rv=tipo~id dell'indirizzo (finestra separata) */
    fromParam(v) { const i = String(v || '').indexOf('~'); if (i > 0) pending = { rv: [v.slice(0, i), v.slice(i + 1)] }; },
    onReveal(mod, fn) { finders[mod] = fn; },
    /* seleziona, porta al centro ed evidenzia per 2 secondi */
    reveal(type, id) {
      const r = App().route();
      let el = null;
      if (finders[r.mod]) { try { el = finders[r.mod](type, id, r); } catch (e) { console.error(e); } }
      if (!el) el = document.querySelector('#main [data-ctx="' + type + '"][data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 2000);
      return el;
    }
  };

  /* ---------- destinazioni (docs/v2/riferimenti/menu-contestuali.md, sezione 1) ---------- */
  Links.register('act', [
    { id: 'gantt', label: 'Gantt', route: () => gantt },
    { id: 'reticolo', label: 'Reticolo', route: () => ({ mod: 'programma', sub: 'reticolo' }), prep: (a) => sel(a.id)() },
    { id: 'avanzamento', label: 'Avanzamento', route: () => ({ mod: 'avanzamento', sub: 'inserimento' }), prep: (a) => sel(a.id)() },
    { id: 'costi', label: 'Costi e ricavi', route: () => ({ mod: 'costi', sub: 'sintesi' }), prep: (a) => { S.ui.costDim = 'wbs'; sel(a.id)(); }, reveal: (a) => ['wbs', a.wbsId] },
    { id: 'risorse', label: 'Risorse', when: (a) => (a.assign || []).length > 0, route: () => ({ mod: 'risorse', sub: 'assegnazioni' }), prep: (a) => { S.ui.risSel = a.assign[0].resId; sel(a.id)(); } },
    { id: 'wbs', label: 'Struttura › WBS', route: () => ({ mod: 'struttura', sub: 'wbs' }), prep: (a) => { S.ui.wbsSel = a.wbsId; }, reveal: (a) => ['wbs', a.wbsId] },
    { id: 'tavole', label: 'Registro tavole', when: (a) => (a.drawings || []).length > 0, route: () => ({ mod: 'struttura', sub: 'tavole' }), reveal: (a) => ['dwg', a.drawings[0]] },
    { id: 'issue', label: 'Issue e rischi', when: (a) => (P().issues || []).some((i) => (i.impact || {}).actId === a.id || i.actId === a.id) || (P().risks || []).some((r) => actsOfRisk(r).includes(a.id)), route: () => ({ mod: 'controllo', sub: 'issue-rischi' }),
      reveal: (a) => { const i = (P().issues || []).find((x) => (x.impact || {}).actId === a.id || x.actId === a.id); if (i) return ['iss', i.id]; const r = (P().risks || []).find((x) => actsOfRisk(x).includes(a.id)); return r ? ['risk', r.id] : null; } },
    { id: 'cronologia', label: 'Cronologia', route: histRoute, prep: (a) => { sel(a.id)(); S.ui.hist = Object.assign({}, S.ui.hist || {}, { act: true, who: 'all', ver: '', q: '' }); S.saveUi(); M.Panels.open('history', { render: false }); }, reveal: () => null }
  ]);
  Links.register('wbs', [
    { id: 'gantt', label: 'Gantt filtrato sul nodo', route: () => gantt, prep: (w) => gfilter('wbs:' + w.id, 'Da WBS ' + w.code)() },
    { id: 'costi', label: 'Costi e ricavi', route: () => ({ mod: 'costi', sub: 'sintesi' }), prep: () => { S.ui.costDim = 'wbs'; } },
    { id: 'ev', label: 'Controllo › Earned Value', route: () => ({ mod: 'controllo', sub: 'ev' }), prep: (w) => { S.ui.ctrlWbs = w.id; S.saveUi(); } },
    { id: 'struttura', label: 'Struttura › WBS', route: () => ({ mod: 'struttura', sub: 'wbs' }), prep: (w) => { S.ui.wbsSel = w.id; } }
  ]);
  Links.register('res', [
    { id: 'profilo', label: 'Risorse › Profilo di utilizzo', route: () => ({ mod: 'risorse', sub: 'profilo' }), prep: (r) => { S.ui.risSel = r.id; S.saveUi(); } },
    { id: 'gantt', label: 'Gantt con le attività assegnate', route: () => gantt, prep: (r) => gfilter('res:' + r.id, 'Da ' + r.name)(), reveal: () => null },
    { id: 'struttura', label: 'Struttura › Risorse e ruoli', route: () => ({ mod: 'struttura', sub: 'risorse' }) }
  ]);
  Links.register('dwg', [
    { id: 'tavole', label: 'Registro tavole', route: () => ({ mod: 'struttura', sub: 'tavole' }) },
    { id: 'gantt', label: 'Gantt con le attività collegate', route: () => gantt, prep: (d) => gfilter('dw:' + d.id, 'Da tavola ' + d.code)(), reveal: () => null }
  ]);
  Links.register('iss', [
    { id: 'registro', label: 'Registro issue e rischi', route: () => ({ mod: 'controllo', sub: 'issue-rischi' }) },
    { id: 'gantt', label: 'Attività collegata nel Gantt', when: (i) => !!((i.impact || {}).actId || i.actId), route: () => gantt, reveal: (i) => ['act', (i.impact || {}).actId || i.actId] }
  ]);
  Links.register('risk', [
    { id: 'registro', label: 'Registro issue e rischi', route: () => ({ mod: 'controllo', sub: 'issue-rischi' }) },
    { id: 'gantt', label: 'Attività collegate nel Gantt', when: (r) => actsOfRisk(r).length > 0, route: () => gantt, prep: (r) => gfilter('ids:' + actsOfRisk(r).join(','), 'Da rischio ' + r.id)(), reveal: (r) => ['act', actsOfRisk(r)[0]] },
    { id: 'whatif', label: 'Anteprima what-if', when: () => !!(M.Views.whatif), route: () => ({ mod: 'controllo', sub: 'issue-rischi' }) }
  ]);
  Links.register('item', [
    { id: 'prezzi', label: 'Struttura › Elenco prezzi', when: () => M.Router.ready('struttura', 'prezzi'), route: () => ({ mod: 'struttura', sub: 'prezzi' }) },
    { id: 'gantt', label: 'Gantt con le attività che la usano', when: () => M.Router.ready('struttura', 'prezzi'), route: () => gantt, prep: (it) => gfilter('ids:' + P().activities.filter((a) => (a.costs || []).concat(a.rev || []).some((l) => l.itemId === it.id)).map((a) => a.id).join(','), 'Da voce ' + (it.code || ''))(), reveal: () => null }
  ]);
  Links.register('line', [
    { id: 'gantt', label: 'Attività nel Gantt (Costi e ricavi)', route: () => gantt, prep: (l) => { sel(l.act.id)(); S.setPref('panels.detail.tab', 'costi', { render: false }); M.Panels.open('detail', { render: false }); }, reveal: (l) => ['act', l.act.id] }
  ]);
  Links.register('ver', [
    { id: 'cronologia', label: 'Cronologia della versione', route: histRoute, prep: (v) => { S.ui.hist = Object.assign({}, S.ui.hist || {}, { ver: String(v.n), act: false, who: 'all', q: '' }); S.saveUi(); M.Panels.open('history', { render: false }); }, reveal: () => null },
    { id: 'ripristina', label: 'Ripristina come copia', when: (v) => !!v.full, run: (v) => M.A.verRestore({ getAttribute: () => String(v.n) }) }
  ]);
  Links.register('proj', [
    { id: 'gantt', label: 'Gantt del progetto', route: () => gantt, prep: (p) => { if (p.id !== S.db.activeProject) S.setActive(p.id); }, reveal: () => null },
    { id: 'controllo', label: 'Controllo', route: () => ({ mod: 'controllo', sub: 'ev' }), prep: (p) => { if (p.id !== S.db.activeProject) S.setActive(p.id); }, reveal: () => null },
    { id: 'struttura', label: 'Struttura › Progetto', route: () => ({ mod: 'struttura', sub: 'wbs' }), prep: (p) => { if (p.id !== S.db.activeProject) S.setActive(p.id); }, reveal: () => null }
  ]);
  Links.register('log', [
    { id: 'gantt', label: 'Attività nel Gantt', route: () => gantt, reveal: (a) => ['act', a.id] }
  ]);

  /* ---------- numeri e KPI cliccabili: aprono l'elenco che li genera ---------- */
  /* Focus temporaneo: bozza del Focus attivo con nome "Da <origine>", tolta dalla ✕ nella barra dei Focus */
  const temp = tempFocus;
  const onProject = (pid) => { if (pid && pid !== S.db.activeProject) return S.setActive(pid); return true; };
  const goGantt = () => { const h = M.Router.build(gantt); if (location.hash === h) App().render(true); else { App().saveState(); location.hash = h; } };
  const KPI = {
    /* scostamento sulla fine: Gantt del progetto con il Focus Percorso critico */
    varFine: (pid) => { if (!onProject(pid)) return; M.Focus.apply('crit', { render: false }); goGantt(); },
    /* SPI: attività in ritardo sulla baseline (fine prevista oltre la fine di baseline) */
    spi: (pid) => { if (!onProject(pid)) return; temp('Da ' + M.L('spi') + ': in ritardo rispetto a ' + M.Lex.low(M.L('baseline')), { conds: [{ field: 'varFinish', op: '<', value: 0 }] }); goGantt(); },
    /* CPI: Costi e ricavi per WBS, dal CPI più basso */
    cpi: (pid) => { if (!onProject(pid)) return; S.ui.costDim = 'wbs'; S.ui.costSort = 'cpi'; S.saveUi(); App().go('costi', 'sintesi'); },
    eac: (pid) => { if (!onProject(pid)) return; App().go('costi', 'sintesi'); },
    iss: () => App().go('controllo', 'issue-rischi'),
    /* riga di aggregazione (dim|chiave): Gantt con le attività che la compongono */
    agg: (v) => {
      const i = String(v).indexOf('|'), dim = v.slice(0, i), key = v.slice(i + 1);
      if (dim === 'wbs') { const w = find('wbs', key); temp('Da WBS ' + (w ? w.code : key), { special: 'wbs:' + key }); goGantt(); return; }
      const ids = P().activities.filter((a) => (a.costs || []).some((l) => { const k = dim === 'company' ? l.company || '(senza impresa)' : dim === 'mat' ? (l.mat || '(senza materiale)') : dim === 'cbs' ? (l.cbs || '(senza conto)') : (l.kind || 'Altro'); return k === key; })).map((a) => a.id);
      temp('Da ' + key, { special: 'ids:' + ids.join(',') }); goGantt();
    },
    /* sovrallocazione (risorsa|mese): attività del progetto aperto con quella risorsa attive nel mese */
    over: (v) => {
      const [rid, k] = String(v).split('|'); const m0 = U.monthStart(Number(k)), m1 = U.lastOfMonth(m0);
      const ctx = M.VH.ctx(); const r = find('res', rid);
      const ids = ctx.p.activities.filter((a) => (a.assign || []).some((x) => x.resId === rid) && !a.af).filter((a) => { const d = M.VH.dates(ctx, a); return d.start !== null && d.finish !== null && d.start <= m1 && d.finish >= m0; }).map((a) => a.id);
      temp('Da ' + (r ? r.name : rid) + ' ' + U.monthLabel(Number(k), true), { special: 'ids:' + ids.join(',') }); goGantt();
    },
    /* contatori di Avanzamento: inserimenti in attesa */
    pend: () => App().go('avanzamento', 'inserimento', { stato: 'Inviato' })
  };
  Links.kpi = (kind, v) => { if (KPI[kind]) KPI[kind](v); };
  /* numero cliccabile: cursore a mano, sottolineato al passaggio, "Mostra l'elenco" */
  Links.num = (html, kind, v) => '<button type="button" class="klink" data-a="kpiGo" data-k="' + kind + '" data-v="' + M.U.esc(v === undefined || v === null ? '' : String(v)) + '" title="Mostra l\'elenco">' + html + '</button>';
  if (M.A) M.A.kpiGo = (el) => Links.kpi(el.getAttribute('data-k'), el.getAttribute('data-v'));

  /* menu contestuale di ogni tipo: sottomenu "Apri in..." (Ctrl+clic apre nella seconda finestra) */
  const NAMES = { act: 'attività', get wbs() { return M.Lex.low(M.L('wbsNode')); }, res: 'risorsa', dwg: 'tavola', iss: 'issue', risk: 'rischio', item: 'voce di elenco prezzi', line: 'riga', ver: 'versione', proj: 'progetto', log: 'riga del log' };
  Object.keys(NAMES).forEach((type) => {
    if (!M.Ctx) return;
    M.Ctx.register(type, (el) => {
      const id = el.getAttribute('data-id');
      const t = Links.targets(type, id);
      const items = [{ label: 'Apri in...', icon: 'win', disabled: !t.length, reason: 'Nessuna destinazione per questa ' + NAMES[type], sub: t.map((d) => ({ label: d.label, title: d.run ? '' : 'Ctrl+clic: apri nella seconda finestra', run: (e) => Links.open(type, id, d.id, { newWindow: !!(e && (e.ctrlKey || e.metaKey)) }) })) }];
      if (type === 'act') { const a = find('act', id); if (a) items.push({ sep: true }, { label: 'Copia ID', icon: 'copy', run: () => { /* stessa scrittura della barra di stato: senza permesso del browser resta la copia interna, senza errori */ if (M.CellSel && M.CellSel.writeClip) M.CellSel.writeClip(a.code); M.UI.toast('ID ' + a.code + ' copiato.', 'info'); } }); }
      return items;
    });
  });

  /* Gantt: l'attività diventa la selezione, visibile anche se il Focus o un gruppo chiuso la nascondono */
  Links.onReveal('programma', (type, id, r) => {
    if (type !== 'act' || r.sub === 'schedulazione') return null;
    const V = M.Views.attivita;
    const q = () => document.querySelector('#main [data-ctx="act"][data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    if (r.sub === 'gantt' && !q() && !((V && V.rows) || []).some((x) => x.a && x.a.id === id)) { M.Focus.setDraft({ filter: { logic: 'E', conds: [] } }, { render: false }); S.ui.collapsed = {}; if (S.ui.trace.on) S.ui.trace.hide = false; S.ui.sel = id; S.saveUi(); App().render(true); }
    if (V && V.select) V.select(id);
    if (V && V.showBar && r.sub === 'gantt') requestAnimationFrame(() => V.showBar(id));
    const el = q();
    const gb = document.querySelector('#gr g.gb[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] rect'), gr = document.getElementById('gr');
    if (gr && gb) gr.scrollLeft = Math.max(0, (Number(gb.getAttribute('x')) || 0) - gr.clientWidth * 0.3);
    return el && el.tagName === 'g' ? null : el;
  });

  M.Links = Links;
})(window.M = window.M || {});
