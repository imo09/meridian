/* meridian - pannello Cronologia: tutte le immissioni del progetto, filtrabili, con Vai, Annulla fino a qui ed esportazione */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;

  const ORIGINS = { manuale: 'Manuale', incolla: 'Incolla', import: 'Importazione', campo: 'Approvazione da campo', traccia: 'Traccia', gesto: 'Gesto nel Gantt', sostituisci: 'Sostituisci', apprendimento: 'Apprendimento', annulla: 'Annulla', ripeti: 'Ripeti' };
  const NOT_PAGES = ['portafoglio', 'impostazioni', 'finestra'];

  const flt = () => { S.ui.hist = Object.assign({ who: 'all', ver: '', act: false, q: '' }, S.ui.hist || {}); return S.ui.hist; };
  const pad = (n) => String(n).padStart(2, '0');
  const sameDay = (iso) => { const d = new Date(iso), t = new Date(); return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate(); };
  const when = (iso) => { if (!iso) return ''; const d = new Date(iso); return sameDay(iso) ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : U.fts(iso); };
  const initials = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

  /* attività collegata a un cambiamento: l'attività stessa o il predecessore del legame */
  function actOf(p, c) {
    if (c.type === 'act') return p.activities.find((a) => a.id === c.id) || null;
    if (c.type === 'rel') { const r = (p.rels || []).find((x) => x.id === c.id) || c.after || c.before || {}; return p.activities.find((a) => a.id === r.pred) || null; }
    return null;
  }
  function touches(p, e, id) { return (e.changes || []).some((c) => (c.type === 'act' && c.id === id) || (c.type === 'rel' && ((c.after || c.before || {}).pred === id || (c.after || c.before || {}).succ === id || ((p.rels || []).find((r) => r.id === c.id) || {}).pred === id))); }

  /* immissioni filtrate, dalla più recente */
  function entries(p) {
    const f = flt(), me = S.user().name, q = (f.q || '').toLowerCase().trim();
    return (p.log || []).filter((e) => {
      if (f.who === 'me' && e.by !== me) return false;
      if (f.ver !== '' && (e.version || 0) !== Number(f.ver) - 1) return false;
      if (f.act && (!S.ui.sel || !touches(p, e, S.ui.sel))) return false;
      if (q && !((e.label || '') + ' ' + (e.by || '') + ' ' + (e.changes || []).map((c) => c.code).join(' ')).toLowerCase().includes(q)) return false;
      return true;
    }).slice().reverse();
  }
  /* posizione nella pila di Annulla: quante voci annullare per arrivare a questa (0 = non annullabile) */
  function undoDepth(id) { const i = S.undo.map((x) => x.logId).lastIndexOf(id); return i < 0 ? 0 : S.undo.length - i; }

  function changeHtml(p, e) {
    const c = (e.changes || [])[0];
    if (!c) return esc(e.label || '');
    const more = e.changes.length > 1 ? ' <span class="muted">e altre ' + (e.changes.length - 1) + '</span>' : '';
    const simple = c.field !== '+' && c.field !== '-' && !(c.before && typeof c.before === 'object') && !(c.after && typeof c.after === 'object');
    if (!simple) return esc(M.Diff.one(c)) + more;
    return esc(M.Diff.fieldName(c.field, c.type)) + ' <s>' + esc(M.Diff.fmt(c.before)) + '</s> → ' + esc(M.Diff.fmt(c.after)) + more;
  }
  function objHtml(p, e) {
    const c = (e.changes || [])[0];
    if (!c) return '';
    const a = c.type === 'act' ? p.activities.find((x) => x.id === c.id) : null;
    return '<span class="mono">' + esc(c.code || '') + '</span>' + (a ? ' ' + esc(a.name) : c.type !== 'act' ? ' <span class="muted">' + esc(M.Diff.TYPES[c.type] || c.type) + '</span>' : '');
  }

  function render() {
    const p = S.P(), f = flt();
    const list = entries(p);
    const vers = (p.versions || []).slice().sort((a, b) => b.n - a.n);
    /* versioni tra le immissioni, nell'ordine del tempo */
    const items = list.map((e) => ({ at: e.at, e })).concat(f.who === 'all' && f.ver === '' && !f.act && !f.q ? vers.filter((v) => v.at).map((v) => ({ at: v.at, v })) : []).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.v ? -1 : 1));
    const flag = (k, v, t) => '<button type="button" class="lz' + (f[k] === v ? ' on' : '') + '" data-a="histF" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (f[k] === v) + '">' + t + '</button>';
    const head = '<div class="hflt">' + flag('who', 'all', 'Tutte') + flag('who', 'me', 'Mie') +
      '<select class="inp sm" data-c="histVer" aria-label="Immissioni che hanno portato a una versione"><option value="">Versione</option>' + vers.map((v) => '<option value="' + v.n + '"' + (String(f.ver) === String(v.n) ? ' selected' : '') + '>Versione ' + v.n + '</option>').join('') + '</select>' +
      '<button type="button" class="lz' + (f.act ? ' on' : '') + '" data-a="histAct" aria-pressed="' + !!f.act + '"' + (S.ui.sel ? '' : ' disabled title="Seleziona un\'attività"') + '>Solo l\'attività selezionata</button>' +
      '<input class="inp sm" type="search" placeholder="Cerca nel testo" value="' + esc(f.q || '') + '" data-i="histQ" aria-label="Cerca nelle immissioni"></div>';
    const rows = items.map((it) => {
      if (it.v) { const d = new Date(it.v.at); return '<div class="hver">Versione ' + it.v.n + ' confermata da ' + esc(it.v.by || '') + ' alle ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + (sameDay(it.v.at) ? '' : ' del ' + U.fts(it.v.at).slice(0, 8)) + (it.v.note ? ' - ' + esc(it.v.note) : '') + '<span class="ha"><button type="button" class="btn sm" data-a="verRestore" data-n="' + it.v.n + '"' + (it.v.full ? '' : ' disabled title="Versione senza copia completa: c\'è solo la sintesi delle date"') + '>Ripristina come copia</button></span></div>'; }
      const e = it.e, a = (e.changes || []).map((c) => actOf(p, c)).find(Boolean);
      const dep = undoDepth(e.id);
      return '<div class="hrow"><span class="ht">' + when(e.at) + '</span><span class="hu" title="' + esc(e.by || '') + '">' + esc(initials(e.by)) + '</span><div class="hb"><div class="ho">' + objHtml(p, e) + '</div><div class="hd">' + changeHtml(p, e) + '</div><span class="hs">' + esc(ORIGINS[e.origin] || e.origin || '') + '</span></div>' +
        '<span class="ha">' + (a ? '<button type="button" class="btn sm" data-a="histGo" data-id="' + a.id + '">Vai</button>' : '') +
        '<button type="button" class="btn sm" data-a="histUndo" data-id="' + e.id + '"' + (dep ? ' title="Annulla questa e le ' + (dep - 1) + ' immissioni successive"' : ' disabled title="Non più annullabile: è più vecchia di 40 passi o di una versione confermata, oppure è già annullata"') + '>Annulla fino a qui</button></span></div>';
    }).join('');
    const today = (p.log || []).filter((e) => sameDay(e.at)).length;
    return '<div class="histp">' + head + '<div class="hlist">' + (rows || '<p class="muted hnone">Nessuna immissione.</p>') + '</div>' +
      '<div class="hf"><span>' + (today === 1 ? '1 immissione oggi' : today + ' immissioni oggi') + '</span><button type="button" class="lnk" data-a="histXlsx">' + UI.ic('down', 14) + ' Esporta in Excel</button></div></div>';
  }

  M.Panels.register({
    id: 'history', title: 'Cronologia', icon: 'hist',
    def: { dock: 'right', pinned: false, size: 380 },
    when: (r) => !NOT_PAGES.includes(r.mod),
    render
  });
  M.Views.cronologia = { render, entries };

  const refresh = () => M.Panels.refresh('history');
  Object.assign(M.A, {
    historyPanel() { const r = M.App.route(); if (NOT_PAGES.includes(r.mod)) { window.addEventListener('hashchange', () => M.Panels.open('history'), { once: true }); M.App.go('programma', 'gantt'); return; } M.Panels.toggle('history'); },
    histF(el) { flt()[el.getAttribute('data-k')] = el.getAttribute('data-v'); S.saveUi(); refresh(); },
    histAct() { const f = flt(); f.act = !f.act; S.saveUi(); refresh(); },
    histGo(el) {
      const id = el.getAttribute('data-id'), a = S.P().activities.find((x) => x.id === id); if (!a) return;
      const r = M.App.route();
      if (r.mod === 'programma' && r.sub === 'gantt' && M.Views.attivita && M.Views.attivita.select) { M.Views.attivita._scrollToSel = true; M.Views.attivita.select(id); refresh(); }
      else M.App.go('programma', 'gantt', { att: a.code });
    },
    histUndo(el) {
      const n = undoDepth(el.getAttribute('data-id'));
      if (!n) return;
      for (let i = 0; i < n; i++) S.undoLast({ quiet: true });
      UI.toast(n === 1 ? 'Annullata 1 immissione.' : 'Annullate ' + n + ' immissioni.', 'info', { action: { label: 'Ripeti', run: () => { for (let i = 0; i < n; i++) S.redoLast({ quiet: true }); } } });
    },
    histXlsx() {
      const p = S.P();
      const rows = [['Data', 'Ora', 'Utente', 'Versione', 'Oggetto', 'Campo', 'Prima', 'Dopo', 'Origine']];
      (p.log || []).forEach((e) => {
        const d = new Date(e.at), data = U.fts(e.at).slice(0, 8), ora = pad(d.getHours()) + ':' + pad(d.getMinutes());
        const val = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? M.Diff.fmt(v) : v);
        (e.changes && e.changes.length ? e.changes : [{ code: '', field: '', before: null, after: null }]).forEach((c) => {
          rows.push([data, ora, e.by || '', e.version || 0, (c.code || '') + (c.type ? ' (' + (M.Diff.TYPES[c.type] || c.type) + ')' : ''), c.field === '+' ? 'aggiunta' : c.field === '-' ? 'eliminazione' : c.field ? M.Diff.fieldName(c.field, c.type) : e.label, val(c.before), val(c.after), ORIGINS[e.origin] || e.origin || '']);
        });
      });
      U.download('Cronologia_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Cronologia', rows, freeze: 1, autoFilter: true, cols: [10, 7, 18, 9, 22, 22, 18, 18, 18] }]));
    }
  });
  Object.assign(M.C, { histVer(el) { flt().ver = el.value; S.saveUi(); refresh(); } });
  M.I.histQ = function (el) { flt().q = el.value; S.saveUi(); refresh(); const i = document.querySelector('[data-i="histQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };

  M.Keys.register({ id: 'history', group: 'Modifica', label: 'Cronologia delle immissioni', keys: ['Ctrl+Maiusc+h'], inField: true, when: () => !M.App.isPhone(), run: () => M.A.historyPanel() });
})(window.M = window.M || {});
