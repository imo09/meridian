/* Focus: predefiniti e condizioni */
T.test('il Focus Percorso critico restituisce le attività critiche', () => {
  const ctx = M.VH.ctx(), p = ctx.p;
  const got = p.activities.filter((a) => M.Focus.match(M.Focus.get('crit'), ctx, a)).map((a) => a.id).sort();
  const exp = p.activities.filter((a) => (ctx.s.acts[a.id] || {}).crit).map((a) => a.id).sort();
  T.ok(exp.length > 0, 'nessuna attività critica nei dati dimostrativi');
  T.eq(got, exp);
});
T.test('condizioni tf <= 0 E pct < 100', () => {
  const ctx = M.VH.ctx(), p = ctx.p;
  const f = M.Focus.base({ filter: { logic: 'E', conds: [{ field: 'tf', op: '<=', value: 0 }, { field: 'pct', op: '<', value: 100 }] } });
  const got = p.activities.filter((a) => M.Focus.match(f, ctx, a)).map((a) => a.id).sort();
  const exp = p.activities.filter((a) => { const r = ctx.s.acts[a.id] || {}; const pct = M.Costs.actPct(a, r, M.Store.db); return r.tf !== null && r.tf !== undefined && r.tf <= 0 && pct < 100; }).map((a) => a.id).sort();
  T.ok(exp.length > 0);
  T.eq(got, exp);
});
T.test('logica O e operatori di testo', () => {
  const ctx = M.VH.ctx(), p = ctx.p;
  const f = M.Focus.base({ filter: { logic: 'O', conds: [{ field: 'code', op: '=', value: 'A1020' }, { field: 'name', op: 'contiene', value: 'impianti' }] } });
  const got = p.activities.filter((a) => M.Focus.match(f, ctx, a)).map((a) => a.code).sort();
  const exp = p.activities.filter((a) => a.code === 'A1020' || a.name.toLowerCase().includes('impianti')).map((a) => a.code).sort();
  T.eq(got, exp);
});
T.test('bozza, Focus attivo e conversione dei layout', () => {
  const S = M.Store;
  M.Focus.apply('lookahead4', { render: false });
  T.eq(M.Focus.effective().zoom, 'week');
  M.Focus.setDraft({ group: 'status' }, { render: false });
  T.eq([M.Focus.effective().group, M.Focus.active().group, M.Focus.hasDraft()], ['status', 'none', true]);
  M.Focus.apply('full', { render: false });
  T.ok(!M.Focus.hasDraft());
  const p = S.confirmed(), n = (p.layouts || []).length;
  T.ok(n > 0, 'i dati dimostrativi hanno layout');
  M.Focus.convertLayouts(p);
  T.eq([(p.layouts || []).length, p.focus.length >= n, p.log[p.log.length - 1].origin], [0, true, 'import']);
});
