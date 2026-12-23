/* meridian - differenze tra due copie di un progetto, per il registro delle immissioni */
(function (M) {
  'use strict';
  const U = M.U;

  const ACT_FIELDS = ['code', 'name', 'od', 'rd', 'pct', 'as', 'af', 'wbsId', 'calId', 'type', 'cstr', 'durType', 'pctType', 'obs', 'susp', 'splitFrom', 'curve', 'codes', 'udf', 'steps', 'assign', 'costs', 'rev', 'drawings', 'notes'];
  const PROJ_FIELDS = ['dataDate', 'mustFinish', 'calId', 'lexicon'];

  /* nomi dei campi che non hanno una colonna in VH.fieldsAll */
  const NAMES = {
    get wbsId() { return M.L('wbs'); }, calId: 'Calendario', type: 'Tipo', cstr: 'Vincolo', durType: 'Tipo di durata', pctType: 'Tipo di percentuale', obs: 'Responsabile',
    susp: 'Sospensione', splitFrom: 'Divisa da', codes: 'Codici', udf: 'Campi personalizzati', steps: 'Passi', assign: 'Risorse assegnate', costs: 'Righe di costo', rev: 'Righe di ricavo',
    drawings: 'Tavole', notes: 'Note', lag: 'Ritardo del legame', parent: 'Nodo padre', get dataDate() { return M.L('dataDate'); }, mustFinish: 'Fine obbligatoria', lexicon: 'Lessico',
    title: 'Titolo', status: 'Stato', prio: 'Priorità', owner: 'Responsabile', p: 'Probabilità', i: 'Impatto', prob: 'Probabilità', impact: 'Impatto stimato',
    response: 'Risposta', note: 'Nota', desc: 'Descrizione', um: 'Unità di misura', price: 'Prezzo', name: 'Nome', code: 'Codice', on: 'Attivo'
  };
  const TYPES = { act: 'attività', rel: 'legame', get wbs() { return M.Lex.low(M.L('wbsNode')); }, issue: 'issue', risk: 'rischio', price: 'voce di elenco prezzi', proj: 'progetto',
    get obs() { return M.Lex.low(M.L('obsNode')); }, cal: 'calendario', res: 'risorsa', codeType: 'tipo di codice', udf: 'campo personalizzato', curve: 'curva', cbs: 'conto di costo', period: 'periodo' };
  /* dati comuni a tutti i progetti: chiave del database e tipo nel registro */
  const SHARED = [['obs', 'obs'], ['calendars', 'cal'], ['resources', 'res'], ['codeTypes', 'codeType'], ['udfTypes', 'udf'], ['curves', 'curve'], ['costAccounts', 'cbs'], ['periods', 'period']];
  const UNITS = { od: ' g', rd: ' g', lag: ' g', pct: ' %' };

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const copy = (v) => (v && typeof v === 'object' ? U.clone(v) : v);

  /* confronta due liste di oggetti per id: aggiunti (+), tolti (-) e campi cambiati */
  function list(type, prima, dopo, fields, codeOf) {
    const out = [];
    const cd = codeOf || ((x) => x.code || x.title || x.name || x.id);
    const A = new Map((prima || []).map((x) => [x.id, x])), B = new Map((dopo || []).map((x) => [x.id, x]));
    B.forEach((b, id) => {
      const a = A.get(id);
      if (!a) { out.push({ type, id, code: cd(b), field: '+', before: null, after: copy(b) }); return; }
      const keys = fields || [...new Set(Object.keys(a).concat(Object.keys(b)))];
      keys.forEach((k) => { if (!same(a[k], b[k])) out.push({ type, id, code: cd(a), field: k, before: copy(a[k]), after: copy(b[k]) }); });
    });
    A.forEach((a, id) => { if (!B.has(id)) out.push({ type, id, code: cd(a), field: '-', before: copy(a), after: null }); });
    return out;
  }

  /* cambiamenti tra due copie dello stesso progetto (i risultati del calcolo non contano) */
  function project(prima, dopo) {
    if (!prima || !dopo) return [];
    const codes = new Map();
    (prima.activities || []).concat(dopo.activities || []).forEach((a) => codes.set(a.id, a.code));
    const relCode = (r) => (codes.get(r.pred) || '?') + ' → ' + (codes.get(r.succ) || '?');
    let out = [];
    out = out.concat(list('act', prima.activities, dopo.activities, ACT_FIELDS));
    out = out.concat(list('rel', prima.rels, dopo.rels, ['type', 'lag'], relCode));
    out = out.concat(list('wbs', prima.wbs, dopo.wbs, ['code', 'name', 'parent']));
    out = out.concat(list('issue', prima.issues, dopo.issues, null, (x) => x.id));
    out = out.concat(list('risk', prima.risks, dopo.risks, null, (x) => x.id));
    out = out.concat(list('price', prima.priceList, dopo.priceList, null));
    PROJ_FIELDS.forEach((k) => { if (!same(prima[k], dopo[k])) out.push({ type: 'proj', id: dopo.id, code: dopo.code, field: k, before: copy(prima[k]), after: copy(dopo[k]) }); });
    return out;
  }

  /* nome del campo: per le attività quello delle colonne, per gli altri oggetti la tabella NAMES */
  function fieldName(f, type) {
    const all = type === 'act' && M.VH && M.Store && M.Store.db ? M.VH.fieldsAll() : {};
    return (all[f] && all[f].label) || NAMES[f] || f;
  }
  function fmt(v) {
    if (v === null || v === undefined || v === '') return 'vuoto';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : U.num(v);
    if (typeof v === 'boolean') return v ? 'sì' : 'no';
    if (typeof v === 'string') { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return U.fd(U.dnOf(v)); return v.length > 30 ? v.slice(0, 29) + '…' : v; }
    return 'modificato';
  }
  /* codici interni resi come si leggono nell'app: nodi, calendari, risorse e tipi */
  function leggi(c, v) {
    if (v === null || v === undefined || v === '' || typeof v !== 'string') return v;
    const db = M.Store && M.Store.db, k = c.field, nome = (list) => { const x = (list || []).find((y) => y.id === v); return x ? x.code || x.name : v; };
    if (!db) return v;
    if (k === 'wbsId' || (k === 'parent' && c.type === 'wbs')) { const p = [M.Store.P()].concat(db.projects).find((x) => x && (x.wbs || []).some((w) => w.id === v)); return p ? nome(p.wbs) : v; }
    if (k === 'parent' && c.type === 'obs' || k === 'obs') return nome(db.obs);
    if (k === 'parent' && c.type === 'res') return nome(db.resources);
    if (k === 'calId') { const x = (db.calendars || []).find((y) => y.id === v); return x ? x.name : v; }
    if (k === 'type' && c.type === 'act') return M.CPM.TYPES[v] || v;
    if (k === 'type' && c.type === 'res') return M.VH.resTypeLabel(v);
    if (k === 'durType') return M.L('dt' + v);
    if (k === 'pctType') return M.VH.pctTypeLabel(v);
    if (k === 'actId') { const a = (M.Store.P().activities || []).find((y) => y.id === v); return a ? a.code : v; }
    return v;
  }
  function one(c) {
    const t = TYPES[c.type] || c.type;
    if (c.field === '+') return 'Aggiunta ' + t + ' ' + c.code;
    if (c.field === '-') return 'Eliminazione ' + t + ' ' + c.code;
    const obj = c.before !== null && typeof c.before === 'object' || c.after !== null && typeof c.after === 'object';
    if (c.type !== 'act' && (c.field === 'name' || c.field === 'code')) return fieldName(c.field, c.type) + ' (' + t + ') ' + fmt(c.before) + ' → ' + fmt(c.after);
    if (obj) return fieldName(c.field, c.type) + ' ' + c.code + ' modificato';
    return fieldName(c.field, c.type) + ' ' + c.code + ' ' + fmt(leggi(c, c.before)) + ' → ' + fmt(leggi(c, c.after)) + (UNITS[c.field] && typeof c.after === 'number' ? UNITS[c.field] : '');
  }
  /* testo breve dell'immissione, es. "Durata rimanente A1020 15 → 12 g e altre 3 modifiche" */
  function label(changes) {
    if (!changes || !changes.length) return '';
    const n = changes.length - 1;
    return one(changes[0]) + (n === 1 ? ' e un\'altra modifica' : n > 1 ? ' e altre ' + n + ' modifiche' : '');
  }

  /* copia dei dati comuni e loro differenze */
  function snapDb(db) { const o = {}; SHARED.forEach(([k]) => { o[k] = U.clone(db[k] || []); }); return o; }
  function db(prima, dopo) { let out = []; SHARED.forEach(([k, t]) => { out = out.concat(list(t, prima[k], dopo[k], null, (x) => x.code || x.name || x.id)); }); return out; }

  M.Diff = { project, list, label, snapDb, db, fieldName, fmt, leggi, one, TYPES };
})(window.M = window.M || {});
