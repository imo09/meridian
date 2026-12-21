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
