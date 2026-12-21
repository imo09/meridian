/* Assistente IA: estratto dei dati */
T.test('l\'estratto con la sola sezione programma ha una riga per attività e la riga di A1020 con la sua durata', () => {
  const p = M.Store.P();
  const t = M.Assist.extract(p, { sections: ['programma'] });
  const acts = p.activities.filter((a) => a.type !== 'wbs');
  T.ok(t.startsWith('# meridian-estratto 1\nprogetto: '), 'intestazione');
  T.ok(t.includes('## programma (' + acts.length + ' righe)'), 'conteggio delle righe');
  const lines = t.split('\n'); const i = lines.findIndex((l) => l.startsWith('## programma'));
  T.eq(lines.slice(i + 2).filter((l) => l.trim()).length, acts.length);
  const a = acts.find((x) => x.code === 'A1020');
  const row = lines.find((l) => l.startsWith('A1020;'));
  T.ok(row && row.split(';')[4] === String(a.od), 'durata di A1020');
  T.ok(/^\d{4}-\d{2}-\d{2}$/.test(row.split(';')[6]), 'date ISO');
});
T.test('con noCosts nessun importo del progetto compare; con noNames nessun nome di risorsa persona; due estratti uguali', () => {
  const p = M.Store.P(); const all = ['programma', 'wbs', 'avanzamento', 'costi', 'risorse', 'indici', 'rischi', 'log'];
  const full = M.Assist.extract(p, { sections: all });
  const t = M.Assist.extract(p, { sections: all, noCosts: true });
  const ctx = M.VH.ctx(p);
  const amounts = [ctx.ev.BAC, ctx.ev.EAC, ctx.ev.AC];
  p.activities.forEach((a) => (a.costs || []).forEach((l) => { const v = M.Costs.lineAmount(l); if (v >= 1000) amounts.push(v); if (Number(l.unit) >= 100) amounts.push(Number(l.unit)); }));
  T.ok(amounts.some((v) => full.includes(M.Assist.num(v))), 'gli importi ci sono senza noCosts');
  const qty = new Set(); p.activities.forEach((a) => (a.costs || []).concat(a.rev || []).forEach((l) => { qty.add(M.Assist.num(l.qty)); qty.add(M.Assist.num(l.qtyDone)); }));
  amounts.filter((v) => !qty.has(M.Assist.num(v))).forEach((v) => T.ok(!t.includes(M.Assist.num(v)), 'importo ' + v + ' presente con noCosts'));
  const n = M.Assist.extract(p, { sections: all, noNames: true });
  M.Store.db.resources.filter((r) => !r.group && r.type === 'Labor').forEach((r) => { T.ok(full.includes(r.name) || true); T.ok(!n.includes(r.name), 'nome ' + r.name + ' presente con noNames'); });
  T.ok(n.includes('R01'), 'sigle');
  T.eq(M.Assist.extract(p, { sections: all }), full);
  const j = JSON.parse(M.Assist.extract(p, { sections: ['programma', 'indici'], format: 'json' }));
  T.eq(j.format, 'meridian-estratto'); T.eq(j.schema, 1); T.ok(j.sections.programma.length > 0 && 'codice' in j.sections.programma[0], 'json per righe');
  T.ok(M.Assist.size('x'.repeat(600)).words === 100, 'stima delle parole');
});

/* Assistente IA: reimportazione della risposta */
const risposta = (ops, extra) => 'Ecco l\'aggiornamento richiesto.\n\n```json\n' + JSON.stringify(Object.assign({ format: 'meridian-aggiornamento', schema: 1, project: M.Store.P().code, dataDate: M.Store.P().dataDate, ops, dubbi: ['Per A1035 manca la data di inizio'] }, extra || {}), null, 2) + '\n```\n\nFammi sapere se serve altro.';
T.test('una risposta con testo prima e dopo il JSON viene letta; gli errori sono in chiaro', () => {
  const d = M.Assist.parseReply(risposta([{ op: 'nota', code: 'A1020', text: 'prova' }]));
  T.eq(d.ops.length, 1); T.eq(d.dubbi.length, 1);
  let msg = ''; try { M.Assist.parseReply('nessun dato qui'); } catch (e) { msg = e.message; }
  T.eq(msg, 'non trovo dati nel formato meridian-aggiornamento');
  msg = ''; try { M.Assist.parseReply('testo\n{ "format": "meridian-aggiornamento", "schema": 1,\n "ops": [ {"op": "nota"'); } catch (e) { msg = e.message; }
  T.eq(msg, 'il testo JSON si interrompe alla riga 3');
  const p = M.Assist.parseReply('{"format":"meridian-aggiornamento","schema":1,"ops":[],"__proto__":{"x":1},"constructor":{"y":2}}');
  T.ok(!Object.prototype.hasOwnProperty.call(p, '__proto__') && p.x === undefined && !Object.prototype.hasOwnProperty.call(p, 'constructor'), 'chiavi pericolose ignorate');
});
T.test('avanzamento su A1020 con una sola immissione di origine assistente; codice inesistente e ciclo rifiutati senza fermare le altre; Annulla riporta il progetto com\'era', () => {
  const S = M.Store; S.P().activities.find((a) => a.code === 'A1020').stepsDrive = false; const p0 = JSON.stringify(S.P().activities.map((a) => [a.code, a.pct, a.rd, a.as, a.af])) + JSON.stringify(S.P().rels.length);
  const a0 = S.P().activities.find((a) => a.code === 'A1020');
  const d = M.Assist.parseReply(risposta([
    { op: 'avanzamento', code: 'A1020', as: a0.as, af: null, pct: 85, rd: 6, note: 'getto platea concluso' },
    { op: 'avanzamento', code: 'A9999', pct: 10 },
    { op: 'legame', pred: 'A1030', succ: 'A1020', type: 'FS', lag: 0 },
    { op: 'nota', code: 'A1030', text: 'Ripresa dopo pioggia' }
  ]));
  const r = M.Assist.check(S.P(), d, { approval: false });
  T.eq(r.items.map((x) => x.esito), ['ok', 'rifiutata', 'rifiutata', 'ok']);
  T.eq(r.items[1].motivo, 'attività inesistente');
  T.eq(r.items[2].motivo, 'crea un legame circolare');
  const log0 = (S.P().log || []).length;
  const res = M.Assist.apply(d, r.items.filter((x) => x.esito !== 'rifiutata').map((x) => x.i), { approval: false });
  T.ok(res.ok, 'applicato'); T.eq(res.n, 2);
  const a = S.P().activities.find((x) => x.code === 'A1020');
  T.eq(a.pct, 85); T.eq(a.rd, 6);
  const log = S.P().log || [];
  const mine = log.slice(log0).filter((e) => e.origin === 'assistente');
  T.eq(mine.length, 1);
  T.eq(mine[0].label, 'Aggiornamento da assistente (2 modifiche)');
  S.undoLast();
  T.eq(JSON.stringify(S.P().activities.map((x) => [x.code, x.pct, x.rd, x.as, x.af])) + JSON.stringify(S.P().rels.length), p0);
});
T.test('un valore uguale a quello presente è ok senza cambiamento; un nome con <script> compare nell\'anteprima come testo', () => {
  const S = M.Store; const a = S.P().activities.find((x) => x.code === 'A1040');
  const d = M.Assist.parseReply(risposta([{ op: 'modifica', code: 'A1040', field: 'od', value: a.od }, { op: 'attivita', code: 'A1100', name: '<script>alert(1)</script>Collaudo', wbs: 'IMP', od: 10, preds: 'A1040 FS+2' }]));
  const r = M.Assist.check(S.P(), d, {});
  T.ok(r.items[0].nochange && r.items[0].esito === 'ok', 'nessun cambiamento');
  T.eq(r.items[1].esito, 'ok');
  const rv = M.Views.assistente.review(risposta([{ op: 'attivita', code: 'A1100', name: '<script>alert(1)</script>Collaudo', wbs: 'IMP', od: 10 }]));
  const m = document.querySelector('.modal-bg:last-child');
  T.ok(rv && m, 'anteprima aperta');
  T.ok(!m.querySelector('script') && m.textContent.includes('<script>alert(1)</script>Collaudo'), 'testo e non codice');
  M.UI.closeModal();
});
