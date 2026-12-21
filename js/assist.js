/* meridian - Assistente IA: estratto compatto del progetto da dare a un assistente insieme a un prompt (nessuna chiamata di rete) */
(function (M) {
  'use strict';
  const U = M.U, S = M.Store, L = M.L;

  /* nell'estratto, e solo lì, date ISO e numeri con il punto: sono dati per una macchina */
  const iso = (dn) => (dn === null || dn === undefined || dn === '' ? '' : typeof dn === 'number' ? U.isoOf(dn) : String(dn).slice(0, 10));
  const num = (v) => { if (v === null || v === undefined || v === '' || Number.isNaN(Number(v))) return ''; const n = Number(v); return Number.isInteger(n) ? String(n) : n.toFixed(2); };
  const dec = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? '' : Number(v).toFixed(2));
  const str = (v) => String(v === null || v === undefined ? '' : v).replace(/[;\r\n]+/g, ',').trim();
  const lx = (k) => String(L(k)).toLowerCase();

  /* sezioni: ognuna è una tabella; cols(o) restituisce le colonne, rows(c) le righe (valori grezzi) */
  const SECTIONS = {
    programma: { label: 'Programma', descr: 'Attività con durate, date, avanzamento, scorrimento, vincoli e predecessori' },
    wbs: { label: () => L('wbs'), descr: 'Struttura della commessa: codice, nome, livello' },
    avanzamento: { label: 'Avanzamento', descr: 'Attività iniziate o che cadono nei 60 giorni dopo la data date, con baseline e scostamento' },
    costi: { label: 'Costi e ricavi', descr: 'Righe di costo e di ricavo per attività, budget, consuntivo, a finire' },
    risorse: { label: 'Risorse', descr: 'Assegnazioni: attività, risorsa, quantità' },
    indici: { label: 'Indici', descr: 'BAC, PV, EV, AC, SPI, CPI, EAC, fine prevista e fine di baseline' },
    rischi: { label: () => L('issue') + ' e rischi', descr: 'Elementi aperti' },
    log: { label: 'Log del calcolo', descr: 'Avvisi dell\'ultima schedulazione' }
  };
  const ORDER = ['programma', 'wbs', 'avanzamento', 'costi', 'risorse', 'indici', 'rischi', 'log'];

  /* attività dell'ambito: tutto, Focus attivo, selezione */
  function scopeIds(ctx, scope) {
    if (scope === 'focus' && M.Views.attivita && M.Views.attivita.buildRows) { const A = M.Views.attivita; return new Set(A.buildRows(ctx, A.traceInfo(ctx)).filter((r) => !r.g).map((r) => r.a.id)); }
    if (scope === 'selezione') { const m = (S.ui.multi && S.ui.multi.length ? S.ui.multi : S.ui.sel ? [S.ui.sel] : []); return new Set(m); }
    return null;
  }

  function build(p, o) {
    const ctx = M.VH.ctx(p);
    const F = M.VH.fieldsAll();
    const only = scopeIds(ctx, o.scope);
    const acts = p.activities.filter((a) => a.type !== 'wbs' && (!only || only.has(a.id)));
    /* sigle stabili per le persone: risorse di tipo Labor nell'ordine dell'anagrafica, poi gli altri nomi (responsabili) in ordine alfabetico */
    const sig = new Map(); let k = 0;
    const tag = (name) => { if (!name) return ''; if (!sig.has(name)) sig.set(name, 'R' + String(++k).padStart(2, '0')); return sig.get(name); };
    (S.db.resources || []).filter((r) => !r.group && r.type === 'Labor').forEach((r) => tag(r.name));
    (S.db.users || []).map((u) => u.name).sort().forEach(tag);
    const person = (name) => (o.noNames ? tag(name) : name || '');
    const resName = (r) => (!r ? '' : o.noNames && r.type === 'Labor' ? tag(r.name) : r.name);
    const out = {};
    const add = (key, cols, rows) => { out[key] = { cols, rows }; };
    const sections = (o.sections && o.sections.length ? o.sections : ['programma']).filter((x) => SECTIONS[x]);
    const DD = U.dnOf(p.dataDate);
    sections.forEach((s) => {
      if (s === 'programma') {
        add(s, ['codice', 'nome', lx('wbs'), 'tipo', 'durata', 'rimanente', 'inizio', 'fine', 'inizio reale', 'fine reale', lx('physPct'), 'scorrimento', 'critica', 'vincolo', 'predecessori'],
          acts.map((a) => { const d = M.VH.dates(ctx, a); const r = ctx.s.acts[a.id] || {}; return [a.code, a.name, M.VH.wbsPath(ctx, a.wbsId), String(M.CPM.TYPES[a.type] || a.type || '').toLowerCase(), num(a.od), num(a.af ? 0 : a.rd), iso(d.start), iso(d.finish), iso(a.as), iso(a.af), dec(F.pct.get(ctx, a)), num(r.tf), r.crit ? 'sì' : 'no', a.cstr && a.cstr.t ? a.cstr.t + (a.cstr.d ? ' ' + iso(a.cstr.d) : '') : '', F.preds.get(ctx, a)]; }));
      } else if (s === 'wbs') {
        const lvl = (w) => { let n = 1, x = w; while (x && x.parent) { n++; x = ctx.wbsMap.get(x.parent); } return n; };
        add(s, ['codice', 'nome', 'livello'], (p.wbs || []).map((w) => [M.VH.wbsPath(ctx, w.id), w.name, num(lvl(w))]));
      } else if (s === 'avanzamento') {
        const rows = acts.filter((a) => { const d = M.VH.dates(ctx, a); const st = d.start !== null ? d.start : d.finish, fi = d.finish !== null ? d.finish : d.start; return (a.as && !a.af) || (st !== null && st <= DD + 60 && fi >= DD && !a.af); });
        add(s, ['codice', 'nome', 'stato', 'inizio', 'fine', 'inizio ' + lx('baseline'), 'fine ' + lx('baseline'), 'scostamento fine', lx('physPct'), 'rimanente'],
          rows.map((a) => { const d = M.VH.dates(ctx, a), b = M.VH.blDates(ctx, a); return [a.code, a.name, M.VH.status(a).toLowerCase(), iso(d.start), iso(d.finish), iso(b.start), iso(b.finish), num(F.varFinish.get(ctx, a)), dec(F.pct.get(ctx, a)), num(a.rd)]; }));
      } else if (s === 'costi') {
        const cols = ['codice', 'riga', 'descrizione', 'um', 'quantità', 'quantità eseguita'].concat(o.noCosts ? [] : ['prezzo unitario', 'importo', lx('actual'), 'a finire']);
        const rows = [];
        acts.forEach((a) => {
          (a.costs || []).forEach((l) => { const amt = M.Costs.lineAmount(l); rows.push([a.code, 'costo', l.desc || l.mat || '', l.um || '', num(l.qty), num(l.qtyDone)].concat(o.noCosts ? [] : [num(l.unit), num(amt), num(l.actual || 0), num(Math.max(0, amt - (Number(l.qtyDone) || 0) * (Number(l.unit) || 0)))])); });
          (a.rev || []).forEach((l) => { const r = M.Revenue.line(l, p, a, ctx.s.acts[a.id], S.db); rows.push([a.code, 'ricavo', r.item ? r.item.code + ' ' + r.item.desc : '', r.item ? r.item.um || '' : '', num(l.qty), num(r.qtyDone)].concat(o.noCosts ? [] : [num(r.price), num(r.amount), num(r.prod), num(r.amount - r.prod)])); });
          if (!o.noCosts) { const c = M.Costs.actCost(a, S.db); if (c.bud || c.act || c.rem) rows.push([a.code, 'totale attività', 'budget e costi delle risorse e delle righe', '', '', '', '', num(c.bud), num(c.act), num(c.rem)]); }
        });
        add(s, cols, rows);
      } else if (s === 'risorse') {
        const rows = [];
        acts.forEach((a) => (a.assign || []).forEach((x) => { const r = S.res(x.resId); rows.push([a.code, resName(r), r ? r.type : '', r ? r.unit : '', num(x.upd), num(x.bud), num(x.act || 0), num(x.rem || 0)]); }));
        add(s, ['codice', 'risorsa', 'tipo', 'unità', 'quantità al giorno', 'quantità budget', 'quantità effettiva', 'quantità rimanente'], rows);
      } else if (s === 'indici') {
        const e = ctx.ev; const money = ['BAC', 'PV', 'EV', 'AC', 'EAC'];
        const rows = (o.noCosts ? [] : money.map((x) => [x, num(e[x])])).concat([['SPI', num(e.SPI)], ['CPI', num(e.CPI)], ['fine prevista', iso(ctx.s.finishDay)], ['fine ' + lx('baseline'), iso(ctx.bls ? ctx.bls.finishDay : null)]]);
        add(s, ['indice', 'valore'], rows);
      } else if (s === 'rischi') {
        const list = (p.issues || []).concat(p.risks || []).filter((x) => x.status !== 'Chiuso');
        add(s, ['id', 'tipo', 'titolo', 'responsabile', 'stato', 'probabilità', 'giorni', 'attività'].concat(o.noCosts ? [] : ['euro', 'valore atteso']).concat(['risposta']),
          list.map((x) => { const im = x.impact || {}; const a = ctx.byId.get(im.actId || x.actId || (x.acts || [])[0]); return [x.id, M.Risk.isRisk(x) ? x.type || 'minaccia' : lx('issue'), x.title, person(x.owner), x.status || 'Aperto', num(x.prob), num(im.days), a ? a.code : ''].concat(o.noCosts ? [] : [num(im.cost), M.Risk.quantified(x) ? num(M.Risk.expected(x)) : '']).concat([M.Risk.isRisk(x) ? M.VH.responseLabel(x.response) : x.note || '']); }));
      } else if (s === 'log') {
        add(s, ['livello', 'codice', 'messaggio'], (ctx.s.log || []).filter((l) => !only || !l.actId || only.has(l.actId)).map((l) => [l.lvl === 'err' ? 'errore' : l.lvl === 'warn' ? 'avviso' : 'info', (ctx.byId.get(l.actId) || {}).code || '', l.text]));
      }
    });
    return { ctx, sections: out, order: sections };
  }

  function header(p) {
    const base = (p.lexicon && p.lexicon.base) || 'pm';
    return { project: p.code + ' - ' + (p.workName || p.name || ''), dataDate: iso(p.dataDate), lexicon: (M.Lex.BASES.find((b) => b[0] === base) || [base, base])[1].toLowerCase() };
  }

  /* estratto: { sections, scope: 'tutto' | 'focus' | 'selezione', noCosts, noNames, format: 'testo' | 'json' } */
  function extract(p, o) {
    p = p || S.P(); o = Object.assign({ sections: ['programma'], scope: 'tutto', noCosts: false, noNames: false, format: 'testo' }, o || {});
    const b = build(p, o); const h = header(p);
    if (o.format === 'json') {
      const sections = {};
      b.order.forEach((k) => { const t = b.sections[k]; sections[k] = t.rows.map((r) => { const x = {}; t.cols.forEach((c, i) => { x[c] = r[i]; }); return x; }); });
      return JSON.stringify({ format: 'meridian-estratto', schema: 1, project: p.code, name: p.workName || p.name || '', dataDate: h.dataDate, lexicon: h.lexicon, sections }, null, 1);
    }
    const lines = ['# meridian-estratto 1', 'progetto: ' + h.project, 'data date: ' + h.dataDate, 'lessico: ' + h.lexicon, 'unità: durate in giorni lavorativi' + (o.noCosts ? ', importi tolti' : ', importi in euro') + ', date aaaa-mm-gg'];
    if (o.noNames) lines.push('nomi delle persone sostituiti da sigle (R01, R02...)');
    b.order.forEach((k) => {
      const t = b.sections[k];
      lines.push('', '## ' + k + ' (' + t.rows.length + (t.rows.length === 1 ? ' riga)' : ' righe)'), t.cols.join(';'));
      t.rows.forEach((r) => lines.push(r.map(str).join(';')));
    });
    return lines.join('\n') + '\n';
  }
  /* caratteri e stima delle parole (caratteri / 6) */
  function size(testo) { const c = String(testo || '').length; return { chars: c, words: Math.round(c / 6), tooBig: c > 200000 }; }

  /* prompt con i segnaposto riempiti: { full (prompt e dati), prompt (dati a parte), dati } */
  function fill(prompt, p, o) {
    p = p || S.P(); o = o || {};
    const dati = extract(p, { sections: o.sections || prompt.sections, scope: o.scope || prompt.scope || 'tutto', noCosts: !!o.noCosts, noNames: !!o.noNames });
    const h = header(p);
    const rep = (withData) => String(prompt.text || '').replace(/\{\{(\w+)\}\}/g, (m, k) => (k === 'progetto' ? h.project : k === 'dataDate' ? h.dataDate : k === 'lessico' ? h.lexicon : k === 'formato' ? M.Assist.FORMAT_HELP : k === 'dati' ? (withData ? dati : '(i dati sono allegati a parte, nel file meridian-estratto)') : m));
    return { full: rep(true), prompt: rep(false), dati };
  }
  /* prompt disponibili: predefiniti, condivisi con tutti (db.assistPrompts), personali (preferenza assist.prompts) */
  function prompts() {
    const tag = (list, origin) => (list || []).map((x) => Object.assign({}, x, { origin }));
    return tag(M.Assist.PROMPTS, 'predefinito').concat(tag(S.db.assistPrompts, 'condiviso'), tag(S.pref('assist.prompts'), 'personale'));
  }
  /* un prompt con risposta da reimportare deve contenere il blocco {{formato}} */
  function validate(pr) {
    if (!String(pr.name || '').trim()) return 'Il nome è obbligatorio.';
    if (pr.reply === 'dati' && !/\{\{formato\}\}/.test(pr.text || '')) return 'Il testo deve contenere {{formato}}: è la descrizione del formato che meridian sa reimportare, senza la quale la risposta non si può controllare.';
    return '';
  }

  M.Assist = Object.assign(M.Assist || {}, { SECTIONS, ORDER, extract, size, iso, num, fill, prompts, validate });
})(window.M = window.M || {});
