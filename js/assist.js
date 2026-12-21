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

  /* ---------- risposta dell'assistente: formato meridian-aggiornamento (T-102) ---------- */
  const FORMAT_HELP = [
    'Formato della risposta: meridian-aggiornamento, schema 1. Un solo oggetto JSON:',
    '{ "format": "meridian-aggiornamento", "schema": 1, "project": "<codice del progetto>", "dataDate": "aaaa-mm-gg", "ops": [ ... ], "dubbi": [ "..." ] }',
    'Operazioni ammesse in "ops" (nessuna elimina dati):',
    '- {"op":"avanzamento","code":"<attività>","as":"aaaa-mm-gg o null","af":"aaaa-mm-gg o null","pct":0-100,"rd":<giorni rimanenti>,"note":"..."}: date reali non oltre la data date, fine reale non prima dell\'inizio reale;',
    '- {"op":"modifica","code":"<attività>","field":"<campo>","value":...}: campi ammessi name (nome), od (durata originale), rd (durata rimanente), as, af, pct, wbs (codice WBS), cal (calendario), cstr (tipo di vincolo), cstrD (data del vincolo), preds (predecessori come "A1010 FS+2; A1015 SS");',
    '- {"op":"attivita","code":"<codice nuovo>","name":"...","wbs":"<codice WBS esistente>","od":<giorni>,"preds":"A1040 FS+2"};',
    '- {"op":"legame","pred":"<attività>","succ":"<attività>","type":"FS|SS|FF|SF","lag":<giorni>};',
    '- {"op":"rischio","title":"...","type":"minaccia|opportunità","prob":0-100,"days":<giorni>,"cost":<euro>,"code":"<attività>"};',
    '- {"op":"issue","title":"...","code":"<attività>"};',
    '- {"op":"prezzo","code":"<voce>","desc":"...","um":"...","price":<prezzo unitario>};',
    '- {"op":"nota","code":"<attività>","text":"..."}.',
    'In "dubbi" metti quello che non sai o che va verificato. Esempio breve:',
    '{"format":"meridian-aggiornamento","schema":1,"project":"ED-A_2026-10-31","dataDate":"2026-11-30","ops":[{"op":"avanzamento","code":"A1020","as":"2026-09-21","af":null,"pct":85,"rd":6,"note":"getto platea concluso"},{"op":"legame","pred":"A1010","succ":"A1020","type":"FS","lag":0}],"dubbi":["Per A1035 negli appunti manca la data di inizio"]}'
  ].join('\n');
  const MAXLEN = 2 * 1024 * 1024;
  const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];
  const reviver = (k, v) => (BAD_KEYS.includes(k) ? undefined : v);
  /* fine dell'oggetto che inizia in i (parentesi bilanciate, stringhe comprese); -1 se il testo si interrompe */
  function closeOf(t, i) {
    let d = 0, inS = false, esc = false;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue; }
      if (c === '"') inS = true; else if (c === '{') d++; else if (c === '}') { d--; if (!d) return j; }
    }
    return -1;
  }
  const lineAt = (t, pos) => t.slice(0, pos).split('\n').length;
  /* trova e legge il JSON nel formato meridian-aggiornamento, anche dentro altro testo o recinti di codice */
  function parseReply(text) {
    const t = String(text || '');
    if (t.length > MAXLEN) throw new Error('la risposta supera 2 MB: dividila in parti più piccole');
    const at = t.search(/"format"\s*:\s*"meridian-aggiornamento"/);
    if (at < 0) throw new Error('non trovo dati nel formato meridian-aggiornamento');
    /* l'oggetto più esterno che contiene la dichiarazione del formato */
    let start = -1;
    for (let i = t.lastIndexOf('{', at); i >= 0; i = t.lastIndexOf('{', i - 1)) { const e = closeOf(t, i); if (e < 0 || e > at) start = i; if (i === 0) break; }
    if (start < 0) throw new Error('non trovo dati nel formato meridian-aggiornamento');
    const end = closeOf(t, start);
    if (end < 0) throw new Error('il testo JSON si interrompe alla riga ' + lineAt(t, t.length));
    const body = t.slice(start, end + 1);
    let d;
    try { d = JSON.parse(body, reviver); } catch (e) {
      const m = /position (\d+)/.exec(e.message) || /column (\d+)/.exec(e.message); const ln = /line (\d+)/.exec(e.message);
      throw new Error('il testo JSON non è valido alla riga ' + (ln ? lineAt(t, start) + Number(ln[1]) - 1 : m ? lineAt(t, start + Number(m[1])) : lineAt(t, start)));
    }
    if (!d || d.format !== 'meridian-aggiornamento') throw new Error('non trovo dati nel formato meridian-aggiornamento');
    if (d.schema !== 1) throw new Error('schema ' + d.schema + ' non supportato (atteso 1)');
    if (!Array.isArray(d.ops)) d.ops = [];
    if (!Array.isArray(d.dubbi)) d.dubbi = [];
    d.dubbi = d.dubbi.map((x) => String(x));
    return d;
  }

  const GROUPS = { avanzamento: 'Avanzamento', modifica: 'Modifiche', attivita: 'Attività nuove', legame: 'Legami', rischio: 'Rischi', issue: 'Issue', prezzo: 'Elenco prezzi', nota: 'Note' };
  const CAP = { avanzamento: 'progress', nota: 'progress', modifica: 'schedule', attivita: 'schedule', legame: 'schedule', prezzo: 'cost', rischio: 'ir', issue: 'ir' };
  const can = (cap) => (cap === 'ir' ? S.can('baseline') || S.can('cost') || S.can('schedule') : S.can(cap));
  const capName = { progress: 'avanzamento', schedule: 'programma', cost: 'costi', ir: 'issue e rischi' };
  const actBy = (w, code) => w.activities.find((a) => a.code === String(code || '').trim() && a.type !== 'wbs');
  const nextId = (list, pre, base, pad) => { let n = base; (list || []).forEach((x) => { const m = new RegExp('^' + pre + '-(\\d+)$').exec(x.id || ''); if (m) n = Math.max(n, Number(m[1])); }); return pre + '-' + String(n + 1).padStart(pad, '0'); };
  const isoOk = (v) => v === null || v === undefined || v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) && U.parseDate(String(v)) !== null);
  const show = (v) => (v === null || v === undefined || v === '' ? '' : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? U.fd(U.dnOf(String(v).slice(0, 10))) : typeof v === 'number' ? U.num(v, Number.isInteger(v) ? 0 : 2) : String(v));
  const numIn = (v) => (typeof v === 'number' ? String(v).replace('.', ',') : v);
  /* c'è già un cammino da a a b? (aggiungere b → a creerebbe un ciclo) */
  function reaches(w, from, to) { const seen = new Set([from]); const q = [from]; while (q.length) { const x = q.shift(); if (x === to) return true; w.rels.forEach((r) => { if (r.pred === x && !seen.has(r.succ)) { seen.add(r.succ); q.push(r.succ); } }); } return false; }
  const MODS = ['name', 'od', 'rd', 'as', 'af', 'pct', 'wbs', 'cal', 'cstr', 'cstrD', 'preds'];

  /* controlla e, se ok, applica un'operazione alla copia w; restituisce { target, changes, esito, motivo, nochange } */
  function step(w, op, o) {
    const F = M.VH.fieldsAll(); const DD = U.dnOf(w.dataDate); const user = (S.user && S.user()) || {};
    const R = (target, motivo) => ({ target, changes: [], esito: 'rifiutata', motivo });
    const k = op && op.op;
    if (!GROUPS[k]) return R(String(k || '?'), 'operazione non riconosciuta (si accettano: ' + Object.keys(GROUPS).join(', ') + ')');
    if (!can(CAP[k])) return R(op.code || op.title || '', 'il tuo ruolo non permette modifiche di ' + capName[CAP[k]]);
    if (k === 'avanzamento' || k === 'modifica' || k === 'nota') {
      const a = actBy(w, op.code); if (!a) return R(String(op.code || ''), 'attività inesistente');
      const tg = a.code + ' ' + a.name;
      if (k === 'nota') { const tx = String(op.text || '').trim(); if (!tx) return R(tg, 'nota vuota'); a.notes = a.notes || []; a.notes.push({ at: U.nowStamp(), by: user.name || '', text: tx, origin: 'assistente' }); return { target: tg, changes: [{ field: 'Nota', before: '', after: tx }], esito: 'ok' }; }
      if (k === 'avanzamento') {
        for (const f of ['as', 'af']) if (!isoOk(op[f])) return R(tg, (f === 'as' ? L('as') : L('af')) + ' non valida: si scrive aaaa-mm-gg');
        if (op.pct !== undefined && op.pct !== null && (Number.isNaN(Number(op.pct)) || op.pct < 0 || op.pct > 100)) return R(tg, 'percentuale fuori dall\'intervallo 0-100');
        if (op.rd !== undefined && op.rd !== null && (Number.isNaN(Number(op.rd)) || op.rd < 0)) return R(tg, 'durata rimanente non valida');
        const cur = { started: !!a.as, as: a.as || '', finished: !!a.af, af: a.af || '', pct: Number(a.pct) || 0, rd: a.af ? 0 : a.as ? (a.rd !== undefined ? a.rd : a.od) : a.od };
        const v = Object.assign({}, cur);
        if (op.as) { v.as = op.as; v.started = true; }
        if (op.af) { v.af = op.af; v.finished = true; v.rd = 0; }
        const stepsPct = !!(a.steps && a.steps.length && a.stepsDrive !== false && (a.pctType || 'phys') === 'phys');
        const pctNote = stepsPct && op.pct !== undefined && op.pct !== null && Number(op.pct) !== cur.pct ? 'la percentuale si calcola dagli step: resta ' + U.pct(cur.pct) : '';
        if (op.pct !== undefined && op.pct !== null && !stepsPct) v.pct = Number(op.pct);
        if (op.rd !== undefined && op.rd !== null && !v.finished) v.rd = Number(op.rd);
        if (v.finished && op.pct === undefined) v.pct = 100;
        const iss = M.Views.avanzamento && M.Views.avanzamento.validate ? M.Views.avanzamento.validate(w, a, v, DD) : [];
        const bad = iss.filter((x) => x.lvl === 'bad');
        if (bad.length) return R(tg, bad.map((x) => x.t).join('; '));
        const ch = [['as', L('as')], ['af', L('af')], ['pct', L('physPct')], ['rd', L('rd')]].filter(([f]) => String(v[f] === undefined ? '' : v[f]) !== String(cur[f] === undefined ? '' : cur[f])).map(([f, lab]) => ({ field: lab, before: show(cur[f]), after: show(v[f]) }));
        if (op.note) ch.push({ field: 'Nota', before: '', after: String(op.note) });
        if (o && o.approval) {
          w.progress = w.progress || [];
          w.progress.push({ id: U.uid('pg'), actId: a.id, by: user.id, at: U.nowStamp(), status: 'Inviato', values: { started: v.started, as: v.as, finished: v.finished, af: v.af, pct: v.pct, rd: v.rd }, note: String(op.note || ''), photos: [], origin: 'assistente' });
        } else {
          if (v.as) a.as = v.as;
          if (v.finished && v.af) { a.af = v.af; a.rd = 0; a.pct = 100; } else if (a.as) a.rd = v.rd;
          if (!stepsPct && !(v.finished && v.af)) a.pct = v.pct;
          if (op.note) { a.notes = a.notes || []; a.notes.push({ at: U.nowStamp(), by: user.name || '', text: String(op.note), origin: 'assistente' }); }
        }
        const warn = iss.filter((x) => x.lvl === 'warn').map((x) => x.t).concat(pctNote ? [pctNote] : []);
        if (!ch.length) return { target: tg, changes: [], esito: pctNote ? 'avviso' : 'ok', nochange: true, motivo: pctNote || 'nessun cambiamento' };
        return { target: tg, changes: ch, esito: warn.length ? 'avviso' : 'ok', motivo: (o && o.approval ? 'inserimento da approvare' + (warn.length ? '; ' : '') : '') + warn.join('; ') };
      }
      /* modifica: solo i campi modificabili nelle celle, con le loro regole */
      const fk = String(op.field || '');
      const f = F[fk];
      if (!MODS.includes(fk) || !f || !f.edit) return R(tg, 'campo "' + fk + '" non modificabile da qui (ammessi: ' + MODS.join(', ') + ')');
      if (f.edit.when && !f.edit.when(a)) return R(tg, f.edit.whyNot || 'campo non modificabile per questa attività');
      const ctx = M.VH.ctx(w);
      let v = op.value;
      if (fk === 'wbs') { const ww = (w.wbs || []).find((x) => x.code === String(v) || M.VH.wbsPath(ctx, x.id) === String(v)); if (!ww) return R(tg, L('wbs') + ' "' + v + '" inesistente'); v = ww.id; }
      if (fk === 'cal') { const c = (S.db.calendars || []).find((x) => x.id === v || x.name === v); if (!c && v) return R(tg, 'calendario "' + v + '" inesistente'); v = c ? c.id : ''; }
      const before = f.edit.value(ctx, a);
      const shownBefore = fk === 'wbs' ? M.VH.wbsPath(ctx, a.wbsId) : show(before);
      const after = fk === 'wbs' ? String(op.value) : show(op.value);
      if (String(before === undefined || before === null ? '' : before) === String(v === null || v === undefined ? '' : v) || shownBefore === after) return { target: tg, changes: [], esito: 'ok', nochange: true, motivo: 'nessun cambiamento' };
      const err = f.edit.check ? f.edit.check(w, a, numIn(v)) : null;
      if (err) return R(tg, err);
      const e2 = f.edit.apply(w, a, numIn(v)); if (e2) return R(tg, e2);
      return { target: tg, changes: [{ field: f.label, before: shownBefore, after }], esito: 'ok' };
    }
    if (k === 'attivita') {
      const code = String(op.code || '').trim();
      if (!code) return R('', 'codice mancante');
      if (w.activities.some((a) => a.code === code)) return R(code, 'il codice esiste già: per cambiarla usa l\'operazione modifica');
      if (!String(op.name || '').trim()) return R(code, 'nome mancante');
      const ctx = M.VH.ctx(w);
      const ww = (w.wbs || []).find((x) => x.code === String(op.wbs || '') || M.VH.wbsPath(ctx, x.id) === String(op.wbs || ''));
      if (!ww) return R(code, L('wbs') + ' "' + (op.wbs || '') + '" inesistente');
      const od = Number(op.od); if (Number.isNaN(od) || od < 0) return R(code, 'durata non valida');
      const a = M.VH.newActivity(w, { code, name: String(op.name).trim(), wbsId: ww.id, od: Math.round(od) });
      let rels = [];
      if (op.preds) { const r = M.VH.parseRels(String(op.preds), w, a.id); if (r.errs.length) return R(code, r.errs.join('; ')); rels = r.rels; }
      w.activities.push(a); rels.forEach((r) => w.rels.push(Object.assign({ id: U.uid('r') }, r, { succ: a.id })));
      return { target: code + ' ' + a.name, changes: [{ field: 'Nuova attività', before: '', after: [L('wbs') + ' ' + ww.code, od + ' g', op.preds ? 'predecessori ' + op.preds : ''].filter(Boolean).join(', ') }], esito: 'ok' };
    }
    if (k === 'legame') {
      const a = actBy(w, op.pred), b = actBy(w, op.succ); const tg = String(op.pred || '') + ' → ' + String(op.succ || '');
      if (!a || !b) return R(tg, 'attività inesistente: ' + (!a ? op.pred : op.succ));
      if (a.id === b.id) return R(tg, 'un\'attività non si lega a sé stessa');
      const type = String(op.type || 'FS').toUpperCase(); if (!['FS', 'SS', 'FF', 'SF'].includes(type)) return R(tg, 'tipo di legame non valido');
      const lag = Number(op.lag || 0); if (Number.isNaN(lag)) return R(tg, 'lag non valido');
      if (w.rels.some((r) => r.pred === a.id && r.succ === b.id)) return R(tg, 'legame già presente');
      if (reaches(w, b.id, a.id)) return R(tg, 'crea un legame circolare');
      w.rels.push({ id: U.uid('r'), pred: a.id, succ: b.id, type, lag: Math.round(lag) });
      return { target: tg, changes: [{ field: 'Legame', before: '', after: type + (lag ? (lag > 0 ? '+' : '') + Math.round(lag) : '') }], esito: 'ok' };
    }
    if (k === 'rischio' || k === 'issue') {
      const title = String(op.title || '').trim(); if (!title) return R('', 'titolo mancante');
      const a = op.code ? actBy(w, op.code) : null; const warn = op.code && !a ? 'attività ' + op.code + ' inesistente: elemento senza attività' : '';
      if (k === 'rischio') {
        const type = op.type === 'opportunità' ? 'opportunità' : 'minaccia';
        const prob = U.clamp(Number(op.prob) || 0, 0, 100);
        const r = { id: nextId(w.risks, 'R', 9, 2), created: U.isoOf(U.todayDn()), status: 'Aperto', on: false, prob, impact: { days: Math.max(0, Math.round(Number(op.days) || 0)), cost: Math.max(0, Number(op.cost) || 0), actId: a ? a.id : '' }, acts: a ? [a.id] : [], title, type, p: U.clamp(Math.ceil(prob / 20) || 1, 1, 5), i: 3, response: type === 'opportunità' ? 'Exploit' : 'Mitigate', owner: user.name || '', source: 'assistente' };
        w.risks = w.risks || []; w.risks.push(r);
        return { target: r.id + ' ' + title, changes: [{ field: 'Nuovo rischio', before: '', after: type + ', ' + U.pct(prob) + (r.impact.days ? ', ' + r.impact.days + ' g' : '') + (r.impact.cost ? ', ' + U.eur(r.impact.cost) : '') + (a ? ', ' + a.code : '') }], esito: warn ? 'avviso' : 'ok', motivo: warn };
      }
      const x = { id: nextId(w.issues, 'I', 100, 3), title, prio: 'Media', status: 'Aperto', owner: user.name || '', source: 'assistente', created: U.isoOf(U.todayDn()), on: false, impact: { days: 0, cost: 0, actId: a ? a.id : '' }, actId: a ? a.id : '' };
      w.issues = w.issues || []; w.issues.push(x);
      return { target: x.id + ' ' + title, changes: [{ field: 'Nuovo ' + M.Lex.low(L('issue')), before: '', after: a ? a.code : '' }], esito: warn ? 'avviso' : 'ok', motivo: warn };
    }
    if (k === 'prezzo') {
      const code = String(op.code || '').trim(); if (!code) return R('', 'codice mancante');
      const price = op.price === undefined || op.price === null ? null : Number(op.price);
      if (price !== null && (Number.isNaN(price) || price < 0)) return R(code, 'prezzo non valido');
      w.priceList = w.priceList || [];
      const it = w.priceList.find((x) => x.code === code);
      if (!it) { w.priceList.push({ id: U.uid('pz'), code, desc: String(op.desc || ''), um: String(op.um || ''), price: price || 0 }); return { target: code, changes: [{ field: 'Nuova voce', before: '', after: [op.desc, op.um, price !== null ? U.num(price) + ' €' : ''].filter(Boolean).join(', ') }], esito: 'ok' }; }
      const ch = [];
      if (op.desc !== undefined && String(op.desc) !== String(it.desc || '')) { ch.push({ field: 'Descrizione', before: it.desc || '', after: String(op.desc) }); it.desc = String(op.desc); }
      if (op.um !== undefined && String(op.um) !== String(it.um || '')) { ch.push({ field: 'UM', before: it.um || '', after: String(op.um) }); it.um = String(op.um); }
      if (price !== null && price !== Number(it.price)) { ch.push({ field: 'Prezzo unitario', before: U.num(it.price || 0), after: U.num(price) }); it.price = price; }
      return ch.length ? { target: code + ' ' + (it.desc || ''), changes: ch, esito: 'ok' } : { target: code, changes: [], esito: 'ok', nochange: true, motivo: 'nessun cambiamento' };
    }
    return R('', 'operazione non riconosciuta');
  }
  /* controlla ogni operazione su una copia del progetto, nell'ordine: una rifiutata non ferma le altre */
  function check(p, dati, o) {
    p = p || S.P(); o = o || {};
    const head = [];
    if (dati.project && dati.project !== p.code) head.push('La risposta è per il progetto ' + dati.project + ', è aperto ' + p.code + '.');
    if (dati.dataDate && dati.dataDate !== iso(p.dataDate)) head.push(L('dataDate') + ' della risposta ' + U.fd(U.dnOf(String(dati.dataDate).slice(0, 10))) + ', del progetto ' + U.fd(p.dataDate) + '.');
    const w = U.clone(p);
    const items = (dati.ops || []).map((op, i) => {
      let r;
      try { r = step(w, op || {}, o); } catch (e) { r = { target: '', changes: [], esito: 'rifiutata', motivo: 'errore nel controllo: ' + e.message }; }
      const k = op && op.op;
      return Object.assign({ i, op: k, group: k === 'issue' ? L('issue') : GROUPS[k] || 'Altro' }, r);
    });
    return { head, dubbi: dati.dubbi || [], items, ok: items.filter((x) => x.esito !== 'rifiutata' && !x.nochange).length, warn: items.filter((x) => x.esito === 'avviso').length, ko: items.filter((x) => x.esito === 'rifiutata').length };
  }
  /* applica le operazioni scelte con una sola modifica, annullabile, di origine assistente */
  function apply(dati, sel, o) {
    o = o || {}; const done = []; const fail = [];
    const ops = (dati.ops || []).filter((x, i) => sel.includes(i));
    if (!ops.length) return { ok: false, n: 0, fail };
    const cap = ['schedule', 'progress', 'cost', 'baseline'].find((c) => S.can(c)) || 'schedule';
    const res = S.mutate((w) => { ops.forEach((op) => { const r = step(w, op, o); if (r.esito === 'rifiutata') fail.push(r); else if (!r.nochange) done.push(r); }); }, { origin: 'assistente', label: 'Aggiornamento da assistente (' + ops.length + (ops.length === 1 ? ' modifica)' : ' modifiche)'), cap });
    return { ok: !!res, n: done.length, fail };
  }

  M.Assist = Object.assign(M.Assist || {}, { SECTIONS, ORDER, extract, size, iso, num, fill, prompts, validate, FORMAT_HELP, parseReply, check, apply, GROUPS });
})(window.M = window.M || {});
