/* meridian - Scambio dati: export con fedeltà, import guidato, incolla da Excel */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L;

  /* ---------- tipi di tabella importabili ---------- */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
  const KINDS = {
    activities: { label: 'Attività', key: 'code', fields: () => { const f = VH.fieldsAll(); const out = {}; Object.entries(f).forEach(([k, v]) => { if (v.set || v.setRels) out[k] = v.label; }); return out; } },
    rels: { label: 'Legami', key: 'succ', fields: () => ({ pred: 'Predecessore (ID)', succ: 'Successore (ID)', type: 'Tipo legame', lag: 'Lag (g)' }) },
    assign: { label: 'Assegnazioni', key: 'act', fields: () => ({ act: 'ID attività', res: 'Risorsa (codice o nome)', upd: L('upd'), bud: L('budgeted'), actual: L('actual'), rem: L('remaining') }) },
    progress: { label: 'Avanzamento', key: 'code', fields: () => ({ code: 'ID attività', as: L('as'), af: L('af'), pct: L('physPct'), rd: L('rd'), actH: 'Ore ' + M.Lex.low(L('actual')) }) },
    prices: { label: 'Elenco prezzi', key: 'code', fields: () => ({ code: 'Codice', desc: 'Descrizione', um: 'UM', price: 'Prezzo unitario' }) },
    rev: { label: 'Righe di ricavo', key: 'act', fields: () => ({ act: 'ID attività', item: 'Voce (codice)', qty: 'Quantità contrattuale', qtyDone: 'Quantità eseguita' }) },
    costs: { label: 'Righe di costo', key: 'act', fields: () => ({ act: 'ID attività', company: 'Impresa', desc: 'Descrizione', mat: 'Materiale', um: 'UM', qty: 'Quantità', unit: 'Costo unitario', qtyDone: 'Q.tà eseguita', actual: 'Consuntivo', dist: 'Distribuzione', kind: 'Natura', cbs: 'Conto' }) }
  };
  const SYN = { code: ['id', 'id attivita', 'activity id', 'codice', 'task code', 'id attivita'], name: ['nome', 'descrizione attivita', 'activity name', 'nome attivita', 'task name'], od: ['durata', 'dur', 'original duration', 'durata originale', 'dur orig'], rd: ['rimanente', 'remaining', 'durata rimanente', 'remaining duration', 'rim'], as: ['inizio reale', 'actual start', 'started'], af: ['fine reale', 'actual finish', 'finished'], pct: ['%', 'percentuale', '% fisica', 'physical %', 'physical % complete', '% completamento'], preds: ['predecessori', 'predecessors', 'legami'], wbs: ['wbs', 'codice wbs'], act: ['id attivita', 'attivita', 'activity id', 'id'], res: ['risorsa', 'resource'], pred: ['predecessore', 'pred', 'predecessor'], succ: ['successore', 'succ', 'successor'], type: ['tipo', 'tipo legame', 'relationship type'], lag: ['lag', 'ritardo'], qty: ['quantita', 'q ta'], unit: ['costo unitario', 'prezzo', 'prezzo unitario', 'costo unit'], company: ['impresa', 'fornitore', 'vendor'], desc: ['descrizione', 'descrizione lavoro'], mat: ['materiale', 'tipo materiale'], um: ['um', 'unita di misura', 'unita'], qtyDone: ['q ta eseguita', 'quantita eseguita', 'eseguito'], actual: ['consuntivo', 'actual', 'costo effettivo'], actH: ['actual h', 'ore effettive', 'actual'], upd: ['unita per giorno', 'units time', 'units/time'], bud: ['budgeted', 'budget'] , desc: ['descrizione', 'descrizione voce', 'voce', 'lavorazione'], um: ['um', 'u m', 'unita di misura', 'unita'], price: ['prezzo', 'prezzo unitario', 'importo unitario', 'euro um', 'prezzo euro'], item: ['voce', 'codice voce', 'codice', 'articolo', 'voce di elenco prezzi'] };
  function autoMap(kind, headers) {
    const fields = KINDS[kind].fields();
    return headers.map((h) => {
      const n = norm(h);
      let best = '';
      Object.entries(fields).forEach(([k, label]) => { if (best) return; if (n === norm(label) || n === norm(k) || (SYN[k] || []).some((x) => norm(x) === n)) best = k; });
      if (!best) { const f = VH.fieldsAll(); Object.entries(f).forEach(([k, v]) => { if (!best && fields[k] && (n === norm(v.short || '') || n === norm(v.label))) best = k; }); }
      return best;
    });
  }

  /* applica una tabella al progetto; con dry=true lavora su una copia */
  function applyTable(p, kind, objs, o) {
    o = o || {};
    const rep = { ok: 0, created: 0, errors: [], skipped: [], dup: [], upd: [] };
    const seen = new Map();
    const ctx = { p, wbsMap: new Map((p.wbs || []).map((w) => [w.id, w])) };
    const byCode = () => new Map(p.activities.map((a) => [String(a.code).toLowerCase(), a]));
    let map = byCode();
    objs.forEach((row, ri) => {
      const errs = {};
      if (kind === 'activities') {
        const code = String(row.code || '').trim();
        if (!code) { rep.skipped.push({ row: ri, msg: 'ID attività mancante' }); return; }
        if (seen.has(code.toLowerCase())) rep.dup.push({ row: ri, code, first: seen.get(code.toLowerCase()) }); else { seen.set(code.toLowerCase(), ri); if (map.get(code.toLowerCase())) rep.upd.push(code); }
        let a = map.get(code.toLowerCase());
        if (!a) { if (!o.addNew) { rep.skipped.push({ row: ri, msg: 'ID ' + code + ' inesistente (aggiunta di nuove righe disattivata)' }); return; } a = VH.newActivity(p, { code, name: row.name || code }); p.activities.push(a); map = byCode(); rep.created++; }
        const vals = Object.assign({}, row); delete vals.code;
        Object.assign(errs, VH.applyRow(p, a, vals, ctx));
      } else if (kind === 'rels') {
        const pr = map.get(String(row.pred || '').trim().toLowerCase()), su = map.get(String(row.succ || '').trim().toLowerCase());
        if (!pr) errs.pred = 'predecessore inesistente'; if (!su) errs.succ = 'successore inesistente';
        const type = String(row.type || 'FS').toUpperCase().trim(); if (!['FS', 'SS', 'FF', 'SF'].includes(type)) errs.type = 'tipo non valido';
        const lag = row.lag === undefined || row.lag === '' ? 0 : U.parseNum(row.lag); if (Number.isNaN(lag)) errs.lag = 'lag non valido';
        if (!Object.keys(errs).length) { const ex = p.rels.find((r) => r.pred === pr.id && r.succ === su.id); if (ex) { ex.type = type; ex.lag = lag; } else { p.rels.push({ id: U.uid('r'), pred: pr.id, succ: su.id, type, lag }); rep.created++; } }
      } else if (kind === 'assign') {
        const a = map.get(String(row.act || '').trim().toLowerCase()); if (!a) errs.act = 'attività inesistente';
        const r = S.db.resources.find((x) => !x.group && (norm(x.code) === norm(row.res) || norm(x.name) === norm(row.res))); if (!r) errs.res = 'risorsa inesistente';
        const num = (k) => { if (row[k] === undefined || row[k] === '') return undefined; const n = U.parseNum(row[k]); if (Number.isNaN(n)) { errs[k] = 'numero non valido'; return undefined; } return n; };
        const upd = num('upd'), bud = num('bud'), act = num('actual'), rem = num('rem');
        if (!Object.keys(errs).length) { a.assign = a.assign || []; let x = a.assign.find((y) => y.resId === r.id); if (!x) { x = { id: U.uid('as'), resId: r.id, upd: r.defUpd || 8, bud: 0, act: 0, rem: 0, curve: 'uniform' }; a.assign.push(x); rep.created++; } if (upd !== undefined) x.upd = upd; if (bud !== undefined) x.bud = bud; if (act !== undefined) x.act = act; x.rem = rem !== undefined ? rem : Math.max(0, x.bud - x.act); }
      } else if (kind === 'progress') {
        const a = map.get(String(row.code || '').trim().toLowerCase()); if (!a) { errs.code = 'attività inesistente'; }
        else {
          const DD = U.dnOf(p.dataDate);
          if (row.as !== undefined && row.as !== '') { const d = U.parseDate(row.as); if (d === null) errs.as = 'data non valida'; else if (d > DD) errs.as = 'oltre la data date ' + U.fd(DD); else a.as = U.isoOf(d); }
          if (row.af !== undefined && row.af !== '') { const d = U.parseDate(row.af); if (d === null) errs.af = 'data non valida'; else if (d > DD) errs.af = 'oltre la data date'; else if (a.as && d < U.dnOf(a.as)) errs.af = 'prima dell\'inizio'; else { a.af = U.isoOf(d); a.rd = 0; a.pct = 100; } }
          if (row.pct !== undefined && row.pct !== '') { const n = U.parseNum(row.pct); if (Number.isNaN(n) || n < 0 || n > 100) errs.pct = '% non valida'; else a.pct = n; }
          if (row.rd !== undefined && row.rd !== '') { const n = U.parseNum(row.rd); if (Number.isNaN(n) || n < 0) errs.rd = 'non valida'; else a.rd = n; }
          if (row.actH !== undefined && row.actH !== '') { const n = U.parseNum(row.actH); const lab = (a.assign || []).filter((x) => (S.res(x.resId) || {}).type === 'Labor'); if (Number.isNaN(n)) errs.actH = 'numero non valido'; else if (!lab.length) errs.actH = 'nessuna risorsa di manodopera'; else lab[0].act = n; }
        }
      } else if (kind === 'prices') {
        /* elenco prezzi: le voci con codice già presente si aggiornano, le nuove si aggiungono */
        const code = String(row.code || '').trim();
        if (!code) { rep.skipped.push({ row: ri, msg: 'codice della voce mancante' }); return; }
        let price;
        if (row.price !== undefined && row.price !== '') { price = U.parseNum(row.price); if (Number.isNaN(price) || price < 0) errs.price = 'prezzo non valido'; }
        /* un prezzo errato non ferma la voce: entra senza quella cella */
        p.priceList = p.priceList || [];
        let it = p.priceList.find((x) => String(x.code).trim().toLowerCase() === code.toLowerCase());
        const k0 = code.toLowerCase();
        if (seen.has(k0)) rep.dup.push({ row: ri, code, first: seen.get(k0) }); else if (it) rep.upd.push(code);
        if (!seen.has(k0)) seen.set(k0, ri);
        if (!it) { it = { id: U.uid('pz'), code, desc: '', um: '', price: 0 }; p.priceList.push(it); rep.created++; }
        if (row.desc !== undefined && row.desc !== '') it.desc = String(row.desc);
        if (row.um !== undefined && row.um !== '') it.um = String(row.um);
        if (price !== undefined && !errs.price) it.price = Math.round(price * 100) / 100;
      } else if (kind === 'rev') {
        /* righe di ricavo: abbinamento per attività e voce; la stessa voce sull'attività si aggiorna */
        const a = map.get(String(row.act || '').trim().toLowerCase()); if (!a) errs.act = 'attività inesistente';
        const code = String(row.item || '').trim().toLowerCase();
        const it = (p.priceList || []).find((x) => String(x.code).trim().toLowerCase() === code); if (!it) errs.item = 'voce non nell\'elenco prezzi';
        const nums = {}; ['qty', 'qtyDone'].forEach((k) => { if (row[k] !== undefined && row[k] !== '') { const n = U.parseNum(row[k]); if (Number.isNaN(n) || n < 0) errs[k] = 'numero non valido'; else nums[k] = n; } });
        if (!Object.keys(errs).length) {
          a.rev = a.rev || [];
          let l = a.rev.find((x) => x.itemId === it.id);
          if (!l) { l = { id: U.uid('rv'), itemId: it.id, qty: 0, curve: 'attivita' }; a.rev.push(l); rep.created++; }
          Object.assign(l, nums);
        }
      } else if (kind === 'costs') {
        const a = map.get(String(row.act || '').trim().toLowerCase()); if (!a) errs.act = 'attività inesistente';
        const nums = {}; ['qty', 'unit', 'qtyDone', 'actual'].forEach((k) => { if (row[k] !== undefined && row[k] !== '') { const n = U.parseNum(row[k]); if (Number.isNaN(n)) errs[k] = 'numero non valido'; else nums[k] = n; } });
        if (!Object.keys(errs).length) {
          a.costs = a.costs || [];
          let l = a.costs.find((x) => norm(x.desc) === norm(row.desc) && (!row.company || norm(x.company) === norm(row.company)));
          if (!l) { l = { id: U.uid('c'), company: '', desc: row.desc || 'Riga importata', mat: '', um: 'a corpo', qty: 1, unit: 0, qtyDone: 0, actual: 0, dist: 'linear', kind: 'Materiale', cbs: '' }; a.costs.push(l); rep.created++; }
          ['company', 'desc', 'mat', 'um', 'kind', 'cbs'].forEach((k) => { if (row[k] !== undefined && row[k] !== '') l[k] = String(row[k]); });
          if (row.dist) { const k = Object.keys(M.Costs.DIST).find((x) => norm(M.Costs.DIST[x]) === norm(row.dist) || x === row.dist); if (k) l.dist = k; }
          Object.assign(l, nums);
        }
      }
      if (Object.keys(errs).length) rep.errors.push({ row: ri, cols: errs }); else rep.ok++;
    });
    return rep;
  }

  /* ---------- finestra di incolla / import tabellare ---------- */
  /* tipi in cui una riga con un errore non entra: manca l'attività, la risorsa o la voce a cui legarla */
  const WHOLE = ['rels', 'assign', 'rev', 'costs'];
  const HINT = {
    activities: 'Abbinamento per ID attività. I legami si scrivono come testo, per esempio "A1020 FS+2; A1015 SS". Le date accettano gg/mm/aa, gg/mm/aaaa o il formato data di Excel.',
    rels: 'Abbinamento per ID del predecessore e del successore: un legame già presente si aggiorna.',
    assign: 'Abbinamento per ID attività e per codice o nome della risorsa.',
    progress: 'Abbinamento per ID attività. Le date accettano gg/mm/aa, gg/mm/aaaa o il formato data di Excel.',
    costs: 'Abbinamento per ID attività e descrizione: una riga già presente si aggiorna.',
    prices: 'Abbinamento per codice della voce: un codice già in elenco si aggiorna, uno nuovo si aggiunge.',
    rev: 'Abbinamento per ID attività e codice della voce: una riga già presente si aggiorna.'
  };
  /* nome di una colonna come si legge nella finestra */
  const colName = (kind, k) => (KINDS[kind] && KINDS[kind].fields()[k]) || (VH.fieldsAll()[k] || {}).label || k;
  const righe = (n) => n + (n === 1 ? ' riga' : ' righe');
  const entering = (st) => st.rep.ok + (WHOLE.includes(st.kind) ? 0 : st.rep.errors.filter((e) => !e.cols.code).length);
  const elenco = (l) => l.slice(0, 8).map(esc).join(', ') + (l.length > 8 ? ' e altri ' + (l.length - 8) : '');
  /* codici ripetuti nel testo incollato e codici già presenti */
  function dupText(rep, done) {
    const d = rep.dup || [], u = rep.upd || [];
    return (d.length ? '<p class="warnbox">' + UI.ic('alert', 16) + ' <span>' + (d.length === 1 ? 'Codice ripetuto' : 'Codici ripetuti') + ' nel testo: ' + elenco(d.map((x) => x.code + ' (righe ' + (x.first + 2) + ' e ' + (x.row + 2) + ')')) + '. ' + (done ? 'È rimasta' : 'Vale') + ' l\'ultima riga.</span></p>' : '') +
      (u.length ? '<p class="help">' + (u.length === 1 ? 'Già presente, ' + (done ? 'aggiornato: ' : 'si aggiorna: ') : 'Già presenti, ' + (done ? 'aggiornati: ' : 'si aggiornano: ')) + elenco(u) + '.</p>' : '');
  }
  const Paste = {
    state: null,
    open(text, kind, rows) {
      Paste.state = { kind: kind || 'activities', text: text || '', rows: rows || null, addNew: true, map: null, hasHeader: true };
      Paste.render();
    },
    parse() {
      const st = Paste.state;
      const grid = st.rows || M.Zip.parseDelimited(st.text);
      if (!grid.length) return null;
      const headers = st.hasHeader ? grid[0].map((x) => String(x === undefined ? '' : x)) : grid[0].map((x, i) => 'Colonna ' + (i + 1));
      const data = st.hasHeader ? grid.slice(1) : grid;
      if (!st.map || st.map.length !== headers.length) st.map = autoMap(st.kind, headers);
      return { headers, data };
    },
    objs(parsed) { const st = Paste.state; return parsed.data.map((r) => { const o = {}; st.map.forEach((k, i) => { if (k) o[k] = r[i] === undefined || r[i] === null ? '' : typeof r[i] === 'number' && (k === 'as' || k === 'af') ? r[i] : String(r[i]).trim(); }); return o; }); },
    render() {
      const st = Paste.state;
      const parsed = st.text || st.rows ? Paste.parse() : null;
      let preview = '';
      if (parsed) {
        const objs = Paste.objs(parsed);
        const dry = U.clone(S.P());
        const rep = applyTable(dry, st.kind, objs, { addNew: st.addNew });
        st.rep = rep;
        const errRows = new Map(rep.errors.map((e) => [e.row, e.cols]));
        const skip = new Map(rep.skipped.map((e) => [e.row, e.msg]));
        const fields = KINDS[st.kind].fields();
        /* colonne di date, abbinate o ignorate: il numero seriale di Excel si mostra come gg/mm/aaaa */
        const all = VH.fieldsAll();
        const dateHead = new Set(); Object.values(all).forEach((f) => { if (f.date) { dateHead.add(norm(f.label)); if (f.short) dateHead.add(norm(f.short)); } });
        const isDate = parsed.headers.map((h, i) => { const k = st.map[i]; return k ? k === 'as' || k === 'af' || !!(st.kind === 'activities' && all[k] && all[k].date) : dateHead.has(norm(h)); });
        const show = (v, ci) => { if (typeof v === 'number' && isDate[ci]) { const d = U.parseDate(v); return d === null ? v : U.fdl(d); } return v === undefined ? '' : v; };
        preview = '<div class="mapgrid"><table class="tb compact"><thead><tr>' + parsed.headers.map((h, i) => '<th><span class="small muted">' + esc(h) + '</span><br><select class="inp sm" data-c="pasteMap" data-i="' + i + '" aria-label="Campo per la colonna ' + esc(h) + '"><option value="">(ignora)</option>' + Object.entries(fields).map(([k, l]) => '<option value="' + k + '"' + (st.map[i] === k ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></th>').join('') + '</tr></thead><tbody>' + parsed.data.slice(0, 60).map((r, ri) => '<tr class="' + (skip.has(ri) ? 'skip' : '') + '"' + (skip.has(ri) ? ' title="' + esc(skip.get(ri)) + '"' : '') + '>' + parsed.headers.map((h, ci) => { const k = st.map[ci]; const e = errRows.get(ri) && k && errRows.get(ri)[k]; const v = r[ci]; return '<td class="' + (e ? 'cellerr' : '') + '"' + (e ? ' title="' + esc(e) + '"' : '') + '>' + esc(show(v, ci)) + (e ? ' <span class="errtag">' + esc(e) + '</span>' : '') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' + (parsed.data.length > 60 ? '<p class="help">Anteprima delle prime 60 righe su ' + parsed.data.length + '.</p>' : '') +
          '<div class="kpis sm"><div class="kpi"><p class="ey">Righe valide</p><div class="v">' + rep.ok + '</div></div><div class="kpi"><p class="ey">Nuove</p><div class="v">' + rep.created + '</div></div><div class="kpi"><p class="ey">Con errori</p><div class="v ' + (rep.errors.length ? 'neg' : '') + '">' + rep.errors.length + '</div></div><div class="kpi"><p class="ey">Scartate</p><div class="v">' + rep.skipped.length + '</div></div></div><p class="help">Simulazione a vuoto: nulla è ancora cambiato. ' + (WHOLE.includes(st.kind) ? 'Le righe con errori e le scartate non entrano.' : 'Le righe con errori entrano senza le celle errate; le scartate non entrano.') + '</p>' + dupText(rep);
      }
      const body = '<div class="grid3"><label class="fld">Cosa stai incollando' + UI.sel('pasteKind', Object.entries(KINDS).map(([k, v]) => [k, v.label]), st.kind) + '</label><label class="sw"><input type="checkbox" data-c="pasteHeader"' + (st.hasHeader ? ' checked' : '') + '> La prima riga contiene le intestazioni</label>' + (st.kind === 'activities' ? '<label class="sw"><input type="checkbox" data-c="pasteNew"' + (st.addNew ? ' checked' : '') + '> Aggiungi le attività con ID nuovo</label>' : '<span></span>') + '</div>' +
        (st.rows ? '<p class="help">' + U.cnt(st.rows.length, 'riga letta', 'righe lette') + ' dal file.</p>' : '<label class="fld">Incolla qui le celle copiate da Excel (Ctrl+V)<textarea class="inp mono" rows="5" id="paste-ta" data-i="pasteText" placeholder="' + (st.kind === 'activities' ? 'ID attività&#9;Nome attività&#9;Durata originale&#9;Predecessori&#10;A2010&#9;Getto solaio P1&#9;8&#9;A1030 SS+20' : esc(Object.values(KINDS[st.kind].fields()).slice(0, 5).join('\t'))) + '">' + esc(st.text) + '</textarea></label>') + '<p class="help">' + HINT[st.kind] + '</p>' + preview;
      const existing = UI.topModal();
      const html = { title: 'Incolla o importa da Excel', info: 'paste', xwide: true, body, foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="pasteApply"' + (parsed && st.rep && entering(st) ? '' : ' disabled') + '>Applica ' + (parsed && st.rep ? righe(entering(st)) : '') + '</button>' };
      if (existing && existing.classList.contains('modal-bg') && existing.querySelector('#paste-ta, .mapgrid') ) { existing.querySelector('.modal-b').innerHTML = body; existing.querySelector('.modal-f').innerHTML = html.foot; }
      else UI.modal(html);
    },
    apply() {
      const st = Paste.state; const parsed = Paste.parse(); if (!parsed) return;
      const objs = Paste.objs(parsed);
      const cap = st.kind === 'costs' || st.kind === 'prices' || st.kind === 'rev' ? 'cost' : st.kind === 'progress' ? 'progress' : 'schedule';
      let rep = null;
      const affects = st.kind !== 'costs' && st.kind !== 'prices' && st.kind !== 'rev';
      const ok = S.mutate((w) => { rep = applyTable(w, st.kind, objs, { addNew: st.addNew }); }, { cap, affects, origin: 'incolla', label: st.kind === 'prices' ? 'Incolla elenco prezzi (' + righe(objs.length) + ')' : undefined });
      UI.closeModal();
      if (!ok) return;
      Paste.report(rep, KINDS[st.kind].label, st.kind);
    },
    report(rep, label, kind) {
      const lines = rep.errors.map((e) => '<li>Riga ' + (e.row + 2) + ': ' + Object.entries(e.cols).map(([k, v]) => esc(colName(kind, k) + ': ' + v)).join(', ') + (WHOLE.includes(kind) ? ' (riga non importata)' : '') + '</li>').concat(rep.skipped.map((e) => '<li>Riga ' + (e.row + 2) + ' scartata: ' + esc(e.msg) + '</li>'));
      UI.modal({ title: 'Report import - ' + label, info: 'import', body: '<p>' + [[rep.ok, 'riga applicata per intero', 'righe applicate per intero'], [rep.created, 'elemento nuovo', 'elementi nuovi'], [rep.errors.length, WHOLE.includes(kind) ? 'riga con errori non importata' : 'riga con celle non importate', WHOLE.includes(kind) ? 'righe con errori non importate' : 'righe con celle non importate'], [rep.skipped.length, 'riga scartata', 'righe scartate']].map(([n, u, d]) => '<b>' + n + '</b> ' + (n === 1 ? u : d)).join(', ') + '.</p>' + dupText(rep, true) + (lines.length ? '<h3 class="h3">Cosa non è stato importato</h3><ul class="plain small">' + lines.join('') + '</ul>' : '') + '<p class="help">' + (S.inPreview() ? 'Le modifiche sono in anteprima: Annulla nella banda gialla le scarta tutte.' : 'Puoi annullare con Ctrl+Z.' + (['costs', 'prices', 'rev'].includes(kind) ? '' : ' Lancia F9 per ricalcolare le date.')) + '</p>', foot: (lines.length ? '<button type="button" class="btn" data-a="reportCsv">Scarica il report</button>' : '') + '<button type="button" class="btn" data-a="undoImport">Annulla import</button><button type="button" class="btn-p" data-a="closeModal">Chiudi</button>', after: () => { Paste._lastRep = rep; Paste._lastKind = kind; } });
    }
  };
  M.Paste = Paste;
  /* quantità, prezzi e importi in Excel: due decimali anche se interi, così un decimale scritto dopo si vede e si ricopia intero */
  const n2 = (v) => ({ v: Number(v) || 0, s: M.Zip.STYLE.num });
  /* elenco prezzi in Excel: numeri come numeri, con il modello vuoto da compilare */
  function pricesSheet(items) { return [['Codice', 'Descrizione', 'UM', 'Prezzo unitario']].concat(items.map((x) => [x.code, x.desc || '', x.um || '', n2(x.price)])); }
  Object.assign(M.A, {
    pricesExport() { const p = S.P(); U.download('Elenco_prezzi_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Elenco prezzi', rows: pricesSheet(p.priceList || []), freeze: 1, autoFilter: true, cols: [14, 60, 8, 16] }])); },
    pricesTemplate() { U.download('Modello_elenco_prezzi.xlsx', M.Zip.xlsx([{ name: 'Elenco prezzi', rows: pricesSheet([{ code: 'EP.001', desc: 'Esempio: scavo di sbancamento', um: 'm³', price: 8.5 }]), freeze: 1, cols: [14, 60, 8, 16] }])); }
  });

  /* ---------- export della vista attività in Excel ---------- */
  M.Views.exportActivitiesView = function () {
    const ctx = VH.ctx(); const A = M.Views.attivita;
    const tr = A.traceInfo(ctx); const rows = A.buildRows(ctx, tr);
    const cks = A.cols().filter((k) => k !== 'level' || tr);
    const fields = VH.fieldsAll(); fields.level = { label: 'Livello', get: (c, a) => (tr && tr.levels.has(a.id) ? tr.levels.get(a.id) : '') };
    const out = [cks.map((k) => ({ v: fields[k].label, s: 1 }))];
    const ST = M.Zip.STYLE, INT_T = ['giorni', 'int'];
    const fw = M.Focus.effective().widths || {};
    rows.forEach((r) => {
      /* righe di gruppo con fondo grigio e grassetto, rientro come a schermo; numeri come numeri a due decimali (interi per giorni e conteggi), date come date */
      if (r.g) { out.push(cks.map((k, i) => (i === 0 ? { v: r.label + ' (' + r.members.length + ')', s: ST.groupIndent(r.lvl) } : { v: '', s: ST.group }))); return; }
      out.push(cks.map((k) => {
        const f = fields[k]; const v = VH.cellValueForExcel(f, ctx, r.a);
        if (typeof v === 'number') return { v, s: INT_T.includes(f.type) && Number.isInteger(v) ? ST.int : ST.num };
        return k === 'name' && r.lvl ? { v, s: ST.indent(r.lvl) } : v;
      }));
    });
    const l = A.layout();
    const info = [[{ v: 'meridian - export della vista', s: 1 }, ''], [L('project'), ctx.p.code], [L('dataDate'), { v: U.dnOf(ctx.p.dataDate), t: 'd' }], ['Layout', l.name], ['Filtro', S.ui.filter], ['Raggruppamento', S.ui.group], ['Esportato il', U.fts(U.nowStamp())], ['Ritorno', 'Modifica i campi e reimporta da Scambio dati: abbinamento per ID attività.']];
    U.download(U.slug(ctx.p.code) + '_' + U.slug(l.name) + '.xlsx', M.Zip.xlsx([{ name: 'Vista', rows: out, freeze: 1, autoFilter: true, cols: cks.map((k) => Math.max(6, Math.round((fw[k] || fields[k].w || 80) / 7))) }, { name: 'Info', rows: info, cols: [18, 60] }]));
    UI.toast('Vista esportata con colonne, filtro e raggruppamento correnti.', 'ok');
  };

  function fidelity(res) {
    UI.modal({ title: 'Export completato: cosa non è rappresentabile', info: 'export', body: '<p>File <b class="mono">' + esc(res.name) + '</b> scaricato.</p><ul class="plain">' + res.notes.map((n) => '<li>' + UI.ic('alert', 14) + ' ' + esc(n) + '</li>').join('') + '</ul>' });
  }

  function fullTemplate() {
    const ctx = VH.ctx(); const p = ctx.p; const f = VH.fieldsAll();
    const actCols = ['code', 'name', 'wbs', 'type', 'od', 'rd', 'start', 'finish', 'as', 'af', 'pct', 'cstr', 'cal', 'preds', 'tf', 'drawings'].concat(Object.keys(f).filter((k) => k.startsWith('code_') || k.startsWith('udf_')));
    const sheet1 = [actCols.map((k) => ({ v: f[k].label, s: 1 }))].concat(p.activities.map((a) => actCols.map((k) => VH.cellValueForExcel(f[k], ctx, a))));
    const rels = [['Predecessore (ID)', 'Successore (ID)', 'Tipo legame', 'Lag (g)'].map((v) => ({ v, s: 1 }))].concat(p.rels.map((r) => [(ctx.byId.get(r.pred) || {}).code, (ctx.byId.get(r.succ) || {}).code, r.type, r.lag || 0]));
    const asg = [['ID attività', 'Risorsa (codice o nome)', L('upd'), L('budgeted'), L('actual'), L('remaining')].map((v) => ({ v, s: 1 }))];
    p.activities.forEach((a) => (a.assign || []).forEach((x) => asg.push([a.code, (S.res(x.resId) || {}).code, n2(x.upd), n2(x.bud), n2(x.act), n2(x.rem)])));
    const costs = [['ID attività', 'Impresa', 'Descrizione', 'Materiale', 'UM', 'Quantità', 'Costo unitario', 'Q.tà eseguita', 'Consuntivo', 'Distribuzione', 'Natura', 'Conto'].map((v) => ({ v, s: 1 }))];
    p.activities.forEach((a) => (a.costs || []).forEach((l) => costs.push([a.code, l.company, l.desc, l.mat, l.um, n2(l.qty), n2(l.unit), n2(l.qtyDone), n2(l.actual), M.Costs.DIST[l.dist] || l.dist, l.kind, l.cbs])));
    const prog = [['ID attività', L('as'), L('af'), L('physPct'), L('rd'), 'Ore ' + M.Lex.low(L('actual'))].map((v) => ({ v, s: 1 }))].concat(p.activities.filter((a) => !a.af && a.type !== 'wbs').map((a) => [a.code, a.as ? { v: U.dnOf(a.as), t: 'd' } : '', '', Number(a.pct) || 0, a.as ? a.rd || 0 : '', U.sum((a.assign || []).filter((x) => (S.res(x.resId) || {}).type === 'Labor'), (x) => x.act || 0)]));
    U.download('Modello_' + U.slug(p.code) + '.xlsx', M.Zip.xlsx([{ name: 'Attività', rows: sheet1, freeze: 1, autoFilter: true, cols: actCols.map((k) => Math.max(8, Math.round((f[k].w || 80) / 7))) }, { name: 'Legami', rows: rels, freeze: 1, cols: [16, 16, 12, 8] }, { name: 'Assegnazioni', rows: asg, freeze: 1, cols: [14, 22, 14, 12, 12, 12] }, { name: 'Righe di costo', rows: costs, freeze: 1, cols: [12, 26, 36, 18, 8, 10, 12, 12, 12, 12, 12, 10] }, { name: 'Avanzamento', rows: prog, freeze: 1, cols: [14, 13, 13, 10, 14, 12] }]));
    UI.toast('Modello completo scaricato: 5 fogli reimportabili uno per volta.', 'ok');
  }

  /* ---------- import di file ---------- */
  async function importFile(file) {
    const name = file.name.toLowerCase();
    try {
      if (name.endsWith('.pdf')) {
        let dati = null;
        try { dati = await M.Pdf.readProject(new Uint8Array(await file.arrayBuffer())); } catch (e) { dati = null; }
        if (!dati) { UI.toast('Questo PDF non contiene dati di meridian da reimportare.', 'warn'); return; }
        return await transferImport(dati);
      }
      if (name.endsWith('.json')) {
        const raw = await U.readFile(file, true);
        if (/"format"\s*:\s*"meridian-aggiornamento"/.test(raw) && M.Views.assistente) { M.Views.assistente.review(raw); return; }
        let dati = null;
        try { dati = JSON.parse(raw); } catch (e) { throw new Error('il file non contiene dati leggibili'); }
        if (dati && dati.format === 'meridian-campo') { fieldPreview(dati, file.name); return; }
        if (!dati || dati.format !== 'meridian-progetto') throw new Error('il file .json non è un progetto meridian');
        return await transferImport(dati);
      }
      if (name.endsWith('.xer')) { const text = await U.readFile(file, true); const t = M.Exchange.parseXer(text); return projectImport(M.Exchange.xerToProject(t, 0), 'XER', t.PROJECT.length); }
      if (name.endsWith('.xml')) { const text = await U.readFile(file, true); if (/APIBusinessObjects/.test(text.slice(0, 600))) { UI.toast('L\'import del formato PMXML non è ancora supportato: usa il formato XER.', 'warn'); return; } return projectImport(M.Exchange.parseMsp(text), 'MSPDI (XML)', 1); }
      if (name.endsWith('.xlsx')) {
        const sheets = await M.Zip.readXlsx(await U.readFile(file));
        const pick = sheets.length > 1 ? sheets : null;
        if (pick) { UI.modal({ title: 'Quale foglio importare?', body: '<div class="list">' + sheets.map((s, i) => '<button type="button" class="li" data-a="sheetPick" data-i="' + i + '">' + esc(s.name) + ' <small>' + righe(s.rows.length) + '</small></button>').join('') + '</div>', after: () => { M.Views.scambio._sheets = sheets; } }); return; }
        const kind = guessKind(sheets[0].name, sheets[0].rows[0]); return Paste.open('', kind, sheets[0].rows.map((r) => r.map((c) => (c === undefined ? '' : c))));
      }
      const text = await U.readFile(file, true);
      if (/"format"\s*:\s*"meridian-aggiornamento"/.test(text) && M.Views.assistente) { M.Views.assistente.review(text); return; }
      return Paste.open(text, 'activities');
    } catch (e) { console.error(e); UI.toast('Import non riuscito: ' + e.message, 'bad'); }
  }
  /* avanzamento dal telefono (meridian-campo): anteprima riga per riga, poi Importa aggiunge gli inserimenti da approvare */
  function fieldPreview(dati, name) {
    if (!S.can('exchange') && !S.can('approve')) { UI.toast(S.lockText(S.lock('exchange')), 'warn'); return; }
    const AV = M.Views.avanzamento;
    const chk = AV.fieldFileCheck(dati);
    const rows = chk.rows.map((r) => {
      const bad = r.issues.filter((x) => x.lvl === 'bad'), warn = r.issues.filter((x) => x.lvl !== 'bad');
      const why = (xs) => xs.map((x) => '<div class="small">' + esc(x.t) + '</div>').join('');
      const esito = bad.length ? UI.chip('Non importato', 'bad') + why(bad) : UI.chip(warn.length ? 'Da importare, con avviso' : 'Da importare', warn.length ? 'warn' : 'ok') + why(warn);
      return '<tr class="' + (bad.length ? 'ko' : '') + '"><td><span class="mono">' + esc(r.code) + '</span> ' + esc(r.name) + (r.e.note ? '<br><span class="small muted">' + esc(r.e.note) + '</span>' : '') + ((r.e.photos || []).length ? '<br><span class="small muted">' + r.e.photos.length + (r.e.photos.length === 1 ? ' foto' : ' foto') + '</span>' : '') + '</td><td class="small">' + esc(r.before || '-') + '</td><td class="small"><b>' + esc(r.after) + '</b></td><td style="white-space:normal;min-width:280px">' + esito + '</td></tr>';
    }).join('');
    const pj = dati.project || {};
    M.Views.scambio._field = { dati, name };
    UI.modal({ title: 'Avanzamento dal telefono: ' + (pj.code || ''), info: 'fieldFile', xwide: true,
      body: '<p>File <b class="mono">' + esc(name || '') + '</b>, mandato da ' + esc(dati.by || '-') + ' il ' + U.fts(dati.at) + ': ' + chk.rows.length + (chk.rows.length === 1 ? ' inserimento' : ' inserimenti') + '. Gli inserimenti importati arrivano come Inviato e si approvano come gli altri: il programma non cambia prima dell\'approvazione.</p>' +
        UI.table(['Attività', 'Prima', 'Dopo', 'Esito'], [rows], { cls: 'compact as-rev', empty: 'Nessun inserimento nel file' }),
      foot: '<span class="small muted">' + chk.valid + ' da importare, ' + (chk.rows.length - chk.valid) + ' esclusi</span><span class="sp"></span><button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="fieldImport"' + (chk.valid ? '' : ' disabled') + '>Importa</button>' });
  }
  /* progetto meridian (.json): importa come copia e mostra cosa è stato aggiunto e cosa saltato */
  async function transferImport(dati) {
    if (S.deny('exchange')) return;
    const r = await M.Transfer.importProject(dati);
    const NAMES = { calendars: 'Calendari', resources: 'Risorse', codeTypes: 'Tipi di codice', udfTypes: 'Campi personalizzati', curves: 'Curve', costAccounts: 'Conti di costo' };
    const group = (list) => (list.length ? '<ul>' + Object.keys(NAMES).map((k) => { const xs = list.filter((x) => x.kind === k); return xs.length ? '<li><b>' + NAMES[k] + '</b>: ' + xs.map((x) => esc(x.name)).join(', ') + '</li>' : ''; }).join('') + '</ul>' : '<p class="muted">nessuno</p>');
    UI.modal({ title: 'Progetto importato: ' + r.project.code, info: 'import', wide: true,
      body: '<p>Il progetto è stato importato come copia nel nodo BKG, con ' + r.project.activities.length + ' attività e fine prevista ' + (r.project.sched && r.project.sched.finishDay !== undefined ? U.fd(r.project.sched.finishDay) : '-') + '.</p>' +
        '<h3>Dati comuni aggiunti</h3>' + group(r.added) + '<h3>Dati comuni già presenti, non sovrascritti</h3>' + group(r.skipped),
      foot: '<button type="button" class="btn" data-a="closeModal">Chiudi</button><button type="button" class="btn-p" data-a="transferOpen" data-id="' + esc(r.project.id) + '" data-r="programma/gantt">Apri il progetto</button>' });
    M.App.render(true);
  }
  function guessKind(name, header) {
    const n = norm(name); const h = (header || []).map(norm).join(' ');
    if (n.includes('legam') || (h.includes('predecessore') && h.includes('successore'))) return 'rels';
    if (n.includes('assegn')) return 'assign';
    if (n.includes('prezz') || (h.includes('prezzo') && (h.includes('um') || h.includes('unita di misura')) && !h.includes('id attivita'))) return 'prices';
    if (n.includes('costo') || h.includes('costo unitario')) return 'costs';
    if (n.includes('avanz')) return 'progress';
    return 'activities';
  }
  function projectImport(res, fmt, nProj) {
    const P = res.project;
    UI.modal({ title: 'Import ' + fmt + ': ' + P.code, info: 'import', wide: true, body: '<p>' + (nProj > 1 ? 'Il file contiene ' + nProj + ' progetti: viene importato il primo. ' : '') + 'Simulazione a vuoto completata.</p><dl class="kv">' + Object.entries(res.counts).map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '<dt>' + esc(L('dataDate')) + '</dt><dd>' + U.fd(P.dataDate) + '</dd><dt>Inizio</dt><dd>' + U.fd(P.plannedStart) + '</dd></dl>' + (res.report.length ? '<h3 class="h3">Cosa non viene importato</h3><ul class="plain small">' + res.report.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' : '') + '<fieldset class="fs"><legend>Destinazione</legend><label class="ck"><input type="radio" name="imp-m" value="new" checked> ' + esc(L('projNew')) + ' nel nodo CURR di un lavoro</label><label class="ck"><input type="radio" name="imp-m" value="merge"> Unisci per ID attività nel progetto aperto (' + esc(S.P().code) + ')</label></fieldset><label class="fld"><span>Lavoro (' + UI.term('eps') + ')</span>' + UI.sel('noop', S.db.eps.filter((e) => e.kind === 'node' && e.parent).map((e) => [e.code, e.code + ' ' + e.name]), S.P().work, 'id="imp-w"') + '</label>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="importDo">Importa</button>', after: () => { M.Views.scambio._imp = res; } });
  }

  M.Views.scambio = {
    title: 'Scambio dati',
    render() {
      const t = M.App.route().sub === 'import' ? 'import' : 'export';
      const can = S.can('exchange');
      /* elenco di azioni: titolo e descrizione a sinistra, pulsanti con la stessa larghezza a destra */
      const go = (a, t) => '<button type="button" class="btn" data-a="' + a + '">' + UI.ic('down', 16) + t + '</button>';
      const li = (t, d, b) => '<li><span><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</span>' + b + '</li>';
      const list = (rows) => '<ul class="actions wide">' + rows.join('') + '</ul>';
      const exp = '<div class="row">' + UI.card('Excel e CSV', list([
        li('Vista attività corrente', 'Colonne, filtri e raggruppamenti come a schermo', go('exportView', 'Excel')),
        li('Modello completo', 'Attività, legami, assegnazioni, righe di costo, avanzamento: si reimporta', go('exportTemplate', 'Excel')),
        li('Attività in CSV', 'Separatore punto e virgola', go('exportCsv', 'CSV')),
        li('Righe di costo', 'Tutte le righe delle attività, con budget e consuntivo', go('costExport', 'Excel')),
        li('Elenco prezzi', 'Si reimporta; il modello è vuoto, da compilare', go('pricesTemplate', 'Modello') + go('pricesExport', 'Excel'))]), { info: 'export', style: 'flex:1 1 420px' }) +
        UI.card('Formati di scambio', list([
          li('XER', 'Progetto, calendari, WBS, attività, legami, risorse, assegnazioni, spese, codici', go('exportXer', 'XER')),
          li('PMXML (XML)', 'Versione semplificata: progetto, WBS, attività, legami e calendari', go('exportP6xml', 'XML')),
          li('MSPDI (XML)', 'Progetto, attività, legami e calendari. I file .mpp non sono supportati', go('exportMsp', 'XML'))]) + '<p class="help">Ogni export segnala cosa non è rappresentabile. Nessuna promessa di round trip perfetto con XER.</p>', { info: 'export', style: 'flex:1 1 420px' }) +
        UI.card('PDF e immagini', list([
          li('PDF della vista', 'Apre il Centro stampe con il Gantt o il reticolo della vista corrente', go('printView', 'PDF')),
          li('Immagine del Gantt', 'File PNG', go('ganttPng', 'PNG')),
          li('Immagine del reticolo', 'Dal Reticolo, pulsante Immagine', '<a class="btn" href="#/programma/reticolo">Apri il Reticolo</a>')]), { style: 'flex:1 1 420px' }) +
        UI.card('Progetto meridian', list([
          li('Progetto meridian (.json)', 'Il progetto con i calendari, le risorse, i codici, le curve e i conti di costo che usa; si reimporta come copia', go('exportJson', 'JSON'))]), { style: 'flex:1 1 420px' }) + '</div>';
      const imp = UI.card('', '<div class="drop" id="drop"><p>' + UI.ic('up', 28) + '</p><p><b>Trascina qui un file</b> oppure</p>' + UI.file('imp-file', { accept: '.xer,.xml,.xlsx,.csv,.txt,.json,.pdf', disabled: !can }) + '<p class="help">XER, MSPDI (XML), Excel (.xlsx), CSV, progetto meridian (.json), PDF di meridian con i dati del progetto e risposte dell\'Assistente IA (meridian-aggiornamento, con anteprima), avanzamento dal telefono (meridian-campo, con anteprima). Mappatura delle colonne, anteprima, errori per cella, simulazione a vuoto, unione per ID attività o nuovo progetto, report finale di ciò che non è stato importato.</p></div><div class="acts"><button type="button" class="btn" data-a="pasteOpen"' + (can ? '' : ' disabled') + '>' + UI.ic('paste') + 'Incolla da Excel</button>' + UI.i('paste') + '</div>') +
        UI.card('Ritorno da Excel', '<p>Esporta una vista o il modello, modifica i campi in Excel e reimporta: meridian abbina le righe per ID attività e aggiorna solo i campi presenti. I campi calcolati (date Early e Late, float) vengono ignorati.</p><p class="help">Per eliminare attività usa meridian: l\'import aggiorna o aggiunge, non cancella.</p>');
      /* l'ultimo export usato è in evidenza (S.pref('recent.lastChoices').export) */
      const last = M.App.recall('export');
      const expL = last ? exp.replace('class="btn" data-a="' + last + '"', 'class="btn-p" data-a="' + last + '" title="Ultimo export usato"') : exp;
      return UI.head(t === 'export' ? { sub: 'Il progetto, le sue tabelle e le sue viste in file da aprire altrove o da reimportare.' } : { info: 'import', sub: 'Da un file o da un copia-incolla al progetto, con l\'anteprima prima di confermare.' }) + (t === 'export' ? '<div data-exp="1">' + expL + '</div>' : imp);
    },
    after() {
      const ex = document.querySelector('[data-exp]');
      if (ex) ex.addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (b) M.App.remember('export', b.getAttribute('data-a')); }, true);
      const f = document.getElementById('imp-file'); if (f) f.addEventListener('change', () => { if (f.files[0]) importFile(f.files[0]); });
      const d = document.getElementById('drop'); if (d) { d.addEventListener('dragover', (e) => { e.preventDefault(); d.classList.add('over'); }); d.addEventListener('dragleave', () => d.classList.remove('over')); d.addEventListener('drop', (e) => { e.preventDefault(); d.classList.remove('over'); if (e.dataTransfer.files[0]) importFile(e.dataTransfer.files[0]); }); }
    },
    paste(text) { if (S.can('exchange')) Paste.open(text, 'activities'); },
    applyTable
  };

  Object.assign(M.A, {
    pasteApply() { Paste.apply(); },
    undoImport() { UI.closeModal(); S.undoLast(); },
    reportCsv() { const r = Paste._lastRep; if (!r) return; const rows = [['Riga', 'Esito', 'Dettaglio']].concat(r.errors.map((e) => [e.row + 2, 'celle non importate', Object.entries(e.cols).map(([k, v]) => colName(Paste._lastKind, k) + ': ' + v).join('; ')])).concat(r.skipped.map((e) => [e.row + 2, 'scartata', e.msg])); U.download('Report_import.csv', M.Zip.toCsv(rows)); },
    exportTemplate() { fullTemplate(); },
    exportCsv() { const ctx = VH.ctx(); const f = VH.fieldsAll(); const ks = ['code', 'name', 'wbs', 'od', 'rd', 'start', 'finish', 'as', 'af', 'pct', 'tf', 'preds']; const rows = [ks.map((k) => f[k].label)].concat(ctx.p.activities.map((a) => ks.map((k) => VH.cellValueForExcel(f[k], ctx, a)))); U.download(U.slug(ctx.p.code) + '_attivita.csv', M.Zip.toCsv(rows), 'text/csv'); },
    transferOpen(el) { UI.closeModal(); M.A.openProject(el); },
    fieldImport() {
      const f = M.Views.scambio._field; if (!f) return;
      const r = M.Views.avanzamento.fieldFileImport(f.dati, f.name);
      M.Views.scambio._field = null; UI.closeModal();
      UI.toast(r.added + (r.added === 1 ? ' inserimento da campo importato' : ' inserimenti da campo importati') + ': si approvano in Avanzamento › Inserimento e approvazioni o dalla campanella.', r.added ? 'ok' : 'info');
    },
    async exportJson() {
      const p = S.P();
      try { const dati = await M.Transfer.exportProject(p); U.download(U.slug(p.code) + '.meridian.json', new Blob([JSON.stringify(dati)], { type: 'application/json' })); UI.toast('Progetto esportato con i dati comuni che usa.', 'ok'); }
      catch (e) { UI.toast('Esportazione non riuscita: ' + e.message, 'bad'); }
    },
    exportXer() { const r = M.Exchange.toXer(S.P(), S.db); U.download(r.name, r.blob); fidelity(r); },
    exportP6xml() { const r = M.Exchange.toP6Xml(S.P(), S.db); U.download(r.name, r.blob); fidelity(r); },
    exportMsp() { const r = M.Exchange.toMspXml(S.P(), S.db); U.download(r.name, r.blob); fidelity(r); },
    /* il Centro stampe con il Gantt (o il reticolo, se è la vista scelta nel Programma) */
    printView() { M.Views.printCurrent(S.ui.view === 'net' ? 'reticolo' : 'gantt'); },
    ganttPng() { const g = M.Views.attivita.ganttSvg(); const div = document.createElement('div'); div.innerHTML = g.svg; const svg = div.firstChild; const W = Number(svg.getAttribute('width')), H = Number(svg.getAttribute('height')); M.Views.svgToPng(svg, W, H, 'Gantt_' + U.slug(S.P().code) + '.png'); },
    goNet() { S.ui.view = 'net'; S.saveUi(); },
    sheetPick(el) { const s = M.Views.scambio._sheets[Number(el.getAttribute('data-i'))]; UI.closeModal(); Paste.open('', guessKind(s.name, s.rows[0]), s.rows.map((r) => r.map((c) => (c === undefined ? '' : c)))); },
    importDo() {
      const res = M.Views.scambio._imp; if (!res) return;
      const mode = (U.$('input[name="imp-m"]:checked') || {}).value; const work = U.$('#imp-w').value;
      UI.closeModal();
      const calMap = {};
      res.calendars.forEach((c) => { const ex = S.db.calendars.find((x) => x.name === c.name && JSON.stringify(x.week) === JSON.stringify(c.week)); if (ex) calMap[c.id] = ex.id; else { S.db.calendars.push({ id: c.id, name: c.name, type: c.type, week: c.week, hoursDay: c.hoursDay, holidays: c.holidays, recurring: c.recurring, workdays: [] }); calMap[c.id] = c.id; } });
      const resMap = {};
      res.resources.forEach((r) => { const ex = S.db.resources.find((x) => !x.group && (x.code === r.code || x.name === r.name)); if (ex) resMap[r.id] = ex.id; else { S.db.resources.push({ id: r.id, code: r.code, name: r.name, type: r.type, parent: r.type === 'Labor' ? 'g_lab' : r.type === 'Nonlabor' ? 'g_nl' : 'g_mat', unit: r.unit, price: r.price, defUpd: r.defUpd, maxUpd: r.maxUpd, calId: 'cal5' }); resMap[r.id] = r.id; } });
      res.codeTypes.forEach((t) => { const ex = S.db.codeTypes.find((x) => x.id === t.id); if (!ex) S.db.codeTypes.push(t); else t.values.forEach((v) => { if (!ex.values.some((y) => y.code === v.code)) ex.values.push(v); }); });
      res.project.activities.forEach((a) => { if (a.calId) a.calId = calMap[a.calId] || a.calId; (a.assign || []).forEach((x) => { x.resId = resMap[x.resId] || x.resId; }); });
      /* calendario del progetto: anche lui passa dalla mappa dei calendari già presenti */
      const pcal0 = res.project.calXid ? (res.calendars.find((c) => c.xid === res.project.calXid) || {}).id : null;
      const pcal = pcal0 ? calMap[pcal0] || pcal0 : null;
      if (mode === 'merge') {
        let rep = { ok: 0, created: 0, errors: [], skipped: [] };
        S.mutate((w) => {
          const by = new Map(w.activities.map((a) => [a.code, a]));
          const idMap = {};
          res.project.activities.forEach((ia) => { const a = by.get(ia.code); if (a) { ['name', 'od', 'rd', 'as', 'af', 'pct', 'cstr', 'type'].forEach((k) => { if (ia[k] !== undefined) a[k] = ia[k]; }); idMap[ia.id] = a.id; rep.ok++; } else { const n = Object.assign({}, ia, { id: U.uid('a'), wbsId: (w.wbs.find((x) => !x.parent) || {}).id }); w.activities.push(n); idMap[ia.id] = n.id; rep.created++; } });
          res.project.rels.forEach((r) => { const pr = idMap[r.pred], su = idMap[r.succ]; if (!pr || !su) return; if (!w.rels.some((x) => x.pred === pr && x.succ === su)) w.rels.push({ id: U.uid('r'), pred: pr, succ: su, type: r.type, lag: r.lag }); });
        }, { origin: 'import' });
        Paste.report(rep, 'unione per ID');
        return;
      }
      const node = S.db.eps.find((e) => e.code === work);
      const id = U.uid('p');
      const P = Object.assign({ id, work, workName: node ? node.name : work, epsId: S.epsNodeFor(work, 'CURR'), status: 'CURR', obsId: node ? node.obs : '', calId: pcal || S.P().calId, rateType: 'Price/Unit', defaults: { durType: 'FDU', pctType: 'phys', actType: 'task' }, drawings: [], baselines: {}, versions: [], version: 1, dirty: false, progress: [], proposals: [], issues: [], risks: [], thresholds: [], changes: [], periodHistory: [], layouts: S.P().layouts ? U.clone(S.P().layouts) : [], notes: [], cycleStep: 1, contractValue: 0, nextCutoff: '' }, res.project);
      delete P.calXid;
      if (S.db.projects.some((x) => x.code === P.code)) P.code = P.code + '_import';
      S.schedule(P); S.db.projects.push(P); S.save(); S.setActive(id);
      UI.toast('Progetto ' + P.code + ' importato: ' + P.activities.length + ' attività, ' + P.rels.length + ' legami.' + (P.sched.ok ? ' Fine calcolata ' + U.fd(P.sched.finishDay) + '.' : ' Il calcolo segnala errori: apri il log.'), P.sched.ok ? 'ok' : 'warn');
      M.App.go('attivita');
    }
  });
  Object.assign(M.C, {
    pasteKind(el) { Paste.state.kind = el.value; Paste.state.map = null; Paste.render(); },
    pasteHeader(el) { Paste.state.hasHeader = el.checked; Paste.state.map = null; Paste.render(); },
    pasteNew(el) { Paste.state.addNew = el.checked; Paste.render(); },
    pasteMap(el) { Paste.state.map[Number(el.getAttribute('data-i'))] = el.value; Paste.render(); }
  });
  M.I.pasteText = function (el) { Paste.state.text = el.value; Paste.state.map = null; const pos = el.selectionStart; Paste.render(); const t = document.getElementById('paste-ta'); if (t) { t.focus(); try { t.setSelectionRange(pos, pos); } catch (e) { /* */ } } };
})(window.M = window.M || {});
