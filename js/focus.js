/* meridian - Focus: viste salvate del Gantt (filtro, gruppi, ordinamento, colonne, scala del tempo, opzioni) */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store;

  const COLS = ['code', 'name', 'od', 'start', 'finish', 'tf', 'pct', 'driverPred', 'driverType', 'drivenCount'];
  const GANTT = { baseline: true, links: false, progLine: false, nonWork: true, labels: 'code', rowH: 'normale' };
  /* Focus vuoto: modello di docs/v2/riferimenti/modello-dati.md, sezione 7 */
  function base(o) {
    return Object.assign({ id: '', name: '', color: 'var(--c-1)', scope: 'personale', builtIn: false, filter: { logic: 'E', conds: [] }, group: 'wbs', sort: { col: null, dir: 1 }, cols: COLS.slice(), widths: {}, zoom: 'month' }, o, { gantt: Object.assign({}, GANTT, (o || {}).gantt || {}) });
  }
  const B = (id, name, color, filter, o) => base(Object.assign({ id, name, color, scope: 'predefinito', builtIn: true, filter: Object.assign({ logic: 'E', conds: [] }, filter) }, o || {}));

  /* predefiniti: sola lettura, si possono duplicare */
  const BUILTIN = [
    B('full', 'Programma completo', 'var(--c-1)', {}),
    B('crit', 'Percorso critico', 'var(--c-3)', { special: 'crit' }),
    B('lookahead2', 'Look-ahead 2 settimane', 'var(--c-6)', { special: 'la14' }, { zoom: 'week', group: 'none' }),
    B('lookahead4', 'Look-ahead 4 settimane', 'var(--c-6)', { special: 'la28' }, { zoom: 'week', group: 'none' }),
    B('active', 'In corso', 'var(--c-2)', { special: 'active' }),
    B('next60', 'Prossimi 60 giorni', 'var(--c-4)', { special: 'next60' }),
    B('warnings', 'Con avvisi del log', 'var(--c-4)', { special: 'warnings' }, { group: 'none' }),
    B('mine', 'Modificate da me', 'var(--c-5)', { special: 'mine' }, { group: 'none' }),
    B('moved', 'Spostate dall\'anteprima', 'var(--accent)', { special: 'moved' }, { group: 'none' }),
    B('drawchg', 'Con tavole revisionate', 'var(--c-5)', { special: 'drawchg' })
  ];

  /* filtri speciali: predefiniti e scelte rapide (percorso critico n, tavola) */
  const lookahead = (ctx, a, n) => { if (a.af) return false; const DD = U.dnOf(ctx.p.dataDate); const d = M.VH.dates(ctx, a); const s0 = d.start !== null ? d.start : d.finish, f0 = d.finish !== null ? d.finish : d.start; return s0 !== null && f0 !== null && s0 <= DD + n && f0 >= DD; };
  function special(k, ctx, a) {
    const r = ctx.s.acts[a.id] || {};
    if (!k) return true;
    if (k === 'crit') return !!r.crit;
    if (k === 'critsub') return !!(r.crit || r.sub);
    if (k === 'active') return !!a.as && !a.af;
    if (k === 'todo') return !a.as;
    if (k === 'done') return !!a.af;
    if (k === 'la14') return lookahead(ctx, a, 14);
    if (k === 'la28') return lookahead(ctx, a, 28);
    if (k === 'next60') return lookahead(ctx, a, 60);
    if (k === 'warnings') return (ctx.s.log || []).some((x) => x.lvl === 'warn' && x.actId === a.id);
    if (k === 'mine') { const me = S.user().name, v = S.confirmed().version || 0; return (ctx.p.log || []).some((e) => e.by === me && (e.version || 0) >= v && (e.changes || []).some((c) => c.type === 'act' && c.id === a.id)); }
    if (k === 'moved') { const d = S.inPreview() ? S.previewDiff() : null; return !!(d && d.moved && d.moved.some((m) => m.act.id === a.id)); }
    if (k === 'drawchg') { const lastF9 = ctx.s.ranAt ? ctx.s.ranAt.slice(0, 10) : ''; return (a.drawings || []).some((id) => { const dw = (ctx.p.drawings || []).find((x) => x.id === id); return dw && (dw.changedAt || dw.date) > lastF9; }); }
    if (k.startsWith('path:')) return (r.paths || []).includes(Number(k.slice(5)));
    if (k.startsWith('wbs:')) { const root = k.slice(4); let w = a.wbsId; const byId = new Map((ctx.p.wbs || []).map((x) => [x.id, x])); while (w) { if (w === root) return true; w = (byId.get(w) || {}).parent; } return false; }
    if (k.startsWith('res:')) return (a.assign || []).some((x) => x.resId === k.slice(4));
    if (k.startsWith('ids:')) return k.slice(4).split(',').includes(a.id);
    if (k.startsWith('dw:')) return (a.drawings || []).includes(k.slice(3));
    return true;
  }

  /* valore di una condizione: le date scritte gg/mm/aa o aaaa-mm-gg diventano giorni */
  const isDateField = (f) => !!(f && f.date);
  function toVal(v, date) {
    if (v === null || v === undefined || v === '') return v;
    if (date && typeof v === 'string') { const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? U.dnOf(v) : U.parseDate(v); return d === null ? v : d; }
    if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v.replace(',', '.')))) return Number(v.replace(',', '.'));
    return v;
  }
  const empty = (v) => v === null || v === undefined || v === '';
  function test(c, ctx, a, fields) {
    /* testo libero della ricerca: codice o nome */
    if (c.field === 'testo') { const q = String(c.value || '').toLowerCase(); return !q || String(a.code || '').toLowerCase().includes(q) || String(a.name || '').toLowerCase().includes(q); }
    const f = fields[c.field]; if (!f) return true;
    const date = isDateField(f);
    let v = f.get(ctx, a);
    if (c.op === 'vuoto') return empty(v);
    if (c.op === 'non vuoto') return !empty(v);
    if (c.op === 'entro giorni dalla data date') { if (empty(v)) return false; const DD = U.dnOf(ctx.p.dataDate); return v >= DD && v <= DD + Number(c.value || 0); }
    if (c.op === 'tra') { const [x, y] = Array.isArray(c.value) ? c.value : String(c.value || '').split(/\s*[;,]\s*/); const lo = toVal(x, date), hi = toVal(y, date); return !empty(v) && v >= lo && v <= hi; }
    const w = toVal(c.value, date);
    if (c.op === 'tra i valori') { const list = Array.isArray(c.value) ? c.value.map(String) : String(c.value || '').split(/\s*;\s*/); return list.includes(M.VH.fmtField(f, ctx, a)); }
    if (c.op === 'contiene') return String(v === null || v === undefined ? '' : v).toLowerCase().includes(String(c.value || '').toLowerCase());
    if (typeof w === 'number' && typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) v = Number(v);
    if (c.op === '=') return String(v) === String(w);
    if (c.op === '≠') return String(v) !== String(w);
    if (empty(v)) return false;
    if (c.op === '<') return v < w;
    if (c.op === '<=') return v <= w;
    if (c.op === '>') return v > w;
    if (c.op === '>=') return v >= w;
    return true;
  }

  const Focus = {
    BUILTIN, COLS,
    OPS: ['=', '≠', '<', '<=', '>', '>=', 'contiene', 'vuoto', 'non vuoto', 'tra', 'tra i valori', 'entro giorni dalla data date'],
    base,
    /* tutti i Focus del progetto: predefiniti, globali, di progetto, personali, nell'ordine scelto */
    list(p) {
      p = p || S.P();
      const bi = BUILTIN.filter((f) => f.id !== 'moved' || S.inPreview());
      const all = bi.concat((S.db.focusGlobal || []).map((f) => base(Object.assign({}, f, { scope: 'globale' }))))
        .concat((p.focus || []).map((f) => base(Object.assign({}, f, { scope: 'progetto' }))))
        .concat((S.pref('focusPersonal') || []).map((f) => base(Object.assign({}, f, { scope: 'personale' }))));
      const order = S.pref('focusOrder') || [];
      const pos = (f, i) => { const k = order.indexOf(f.id); return k < 0 ? 1000 + i : k; };
      return all.map((f, i) => ({ f, i })).sort((x, y) => pos(x.f, x.i) - pos(y.f, y.i)).map((x) => x.f);
    },
    get(id, p) { return Focus.list(p).find((f) => f.id === id) || null; },
    /* Focus attivo salvato (senza bozza) */
    active() { return Focus.get(S.ui.focusId) || BUILTIN[0]; },
    /* Focus attivo con sopra le modifiche non salvate */
    effective() {
      const f = Focus.active(), d = S.ui.focusDraft;
      if (!d) return f;
      return base(Object.assign({}, f, d, { gantt: Object.assign({}, f.gantt, d.gantt || {}), filter: d.filter ? Object.assign({ logic: 'E', conds: [] }, d.filter) : f.filter, sort: d.sort ? Object.assign({}, d.sort) : f.sort }));
    },
    hasDraft() { return !!S.ui.focusDraft && Object.keys(S.ui.focusDraft).length > 0; },
    apply(id, o) {
      S.ui.focusId = Focus.get(id) ? id : 'full';
      S.ui.focusDraft = null;
      S.saveUi();
      /* Focus ricordato per progetto (S.pref('recent.lastChoices')) */
      if (M.App && M.App.remember && S.db) M.App.remember('focus', S.db.activeProject, S.ui.focusId);
      if (M.Views.attivita) M.Views.attivita._scrolled = false;
      /* scala del tempo diversa: lo scorrimento riparte dalla data date */
      if ((!o || o.render !== false) && M.App) M.App.render();
    },
    /* modifica non salvata del Focus attivo; gantt e filter si fondono con la bozza esistente */
    setDraft(patch, o) {
      const d = Object.assign({}, S.ui.focusDraft || {});
      Object.keys(patch).forEach((k) => {
        if (k === 'gantt') d.gantt = Object.assign({}, d.gantt || {}, patch.gantt);
        else d[k] = patch[k];
      });
      S.ui.focusDraft = d;
      S.saveUi();
      if ((!o || o.render !== false) && M.App) M.App.render(!('zoom' in patch));
    },
    clearDraft(o) { S.ui.focusDraft = null; S.saveUi(); if ((!o || o.render !== false) && M.App) M.App.render(true); },
    /* l'attività rispetta il filtro del Focus? */
    match(focus, ctx, a) {
      const fl = (focus && focus.filter) || {};
      if (!special(fl.special, ctx, a)) return false;
      const conds = fl.conds || [];
      if (!conds.length) return true;
      const fields = M.VH.fieldsAll();
      return fl.logic === 'O' ? conds.some((c) => test(c, ctx, a, fields)) : conds.every((c) => test(c, ctx, a, fields));
    },
    COLORS: ['var(--c-1)', 'var(--c-2)', 'var(--c-3)', 'var(--c-4)', 'var(--c-5)', 'var(--c-6)', 'var(--accent)'],
    SCOPES: [['personale', 'Personale'], ['progetto', 'Di progetto'], ['globale', 'Globale']],
    /* può salvare in quell'ambito? progetto e globale chiedono il permesso schedule */
    canScope(scope) { return scope === 'personale' || S.can('schedule'); },
    /* salva (aggiunge o sostituisce) un Focus nel suo ambito; se l'ambito cambia lo toglie dal vecchio */
    save(f) {
      if (!f || !f.id || f.builtIn) return false;
      const scope = f.scope || 'personale';
      if (!Focus.canScope(scope)) { if (M.UI) M.UI.toast('Il tuo ruolo non permette di salvare Focus di progetto o globali.', 'warn'); return false; }
      const clean = U.clone(Object.assign({}, f, { scope, builtIn: false }));
      delete clean.tempName;
      const old = Focus.get(f.id);
      if (old && old.scope !== scope) Focus.remove(f.id, { quiet: true });
      const put = (list) => { const l = (list || []).slice(); const i = l.findIndex((x) => x.id === f.id); if (i >= 0) l[i] = clean; else l.push(clean); return l; };
      if (scope === 'personale') S.setPref('focusPersonal', put(S.pref('focusPersonal')), { render: false });
      else if (scope === 'globale') { S.db.focusGlobal = put(S.db.focusGlobal); S.save(); }
      else S.mutate((w) => { w.focus = put(w.focus); }, { affects: false, cap: 'schedule', label: 'Focus "' + clean.name + '" salvato' });
      return true;
    },
    /* toglie un Focus non predefinito; restituisce la copia tolta (per Annulla) */
    remove(id, o) {
      const f = Focus.get(id);
      if (!f || f.builtIn) return null;
      if (f.scope !== 'personale' && !Focus.canScope(f.scope)) { if (M.UI) M.UI.toast('Il tuo ruolo non permette di eliminare questo Focus.', 'warn'); return null; }
      if (f.scope === 'personale') S.setPref('focusPersonal', (S.pref('focusPersonal') || []).filter((x) => x.id !== id), { render: false });
      else if (f.scope === 'globale') { S.db.focusGlobal = (S.db.focusGlobal || []).filter((x) => x.id !== id); S.save(); }
      else S.mutate((w) => { w.focus = (w.focus || []).filter((x) => x.id !== id); }, { affects: false, cap: 'schedule', label: 'Focus "' + f.name + '" eliminato' });
      if (S.ui.focusId === id && !(o && o.quiet)) Focus.apply('full', { render: false });
      return f;
    },
    /* copia personale di un Focus (anche predefinito), con le modifiche non salvate se è quello attivo */
    duplicate(id, name) {
      const src = id === S.ui.focusId ? Focus.effective() : Focus.get(id);
      if (!src) return null;
      const f = Object.assign(U.clone(src), { id: U.uid('fo'), name: name || src.name + ' (copia)', scope: 'personale', builtIn: false });
      return Focus.save(f) ? f : null;
    },
    /* ordine dei pulsanti: sposta id alla posizione to */
    move(id, to) {
      const ids = Focus.list().map((f) => f.id);
      const i = ids.indexOf(id); if (i < 0) return false;
      ids.splice(i, 1); ids.splice(Math.max(0, Math.min(ids.length, to)), 0, id);
      S.setPref('focusOrder', ids, { render: false });
      return i !== to;
    },
    /* i layout della 1.0 diventano Focus di progetto (una volta per progetto) */
    convertLayouts(p) {
      if (!p || !(p.layouts || []).length) return false;
      p.focus = p.focus || [];
      const added = [];
      p.layouts.forEach((l) => {
        if (p.focus.some((f) => f.id === 'f_' + l.id)) return;
        const fl = l.filter && l.filter !== 'all' ? { logic: 'E', conds: [], special: l.filter } : { logic: 'E', conds: [] };
        const f = { id: 'f_' + l.id, name: l.name, color: 'var(--c-1)', scope: 'progetto', builtIn: false, filter: fl, group: l.group || 'wbs', sort: { col: null, dir: 1 }, cols: (l.cols || COLS).slice(), widths: {}, zoom: 'month', gantt: Object.assign({}, GANTT) };
        p.focus.push(f); added.push(f);
      });
      p.layouts = [];
      if (added.length) S.addLog(p, { label: 'Layout convertiti in Focus di progetto (' + added.length + ')', origin: 'import', changes: added.map((f) => ({ type: 'proj', id: p.id, code: p.code, field: 'focus', before: null, after: f.name })) });
      return true;
    }
  };

  M.Focus = Focus;
})(window.M = window.M || {});
