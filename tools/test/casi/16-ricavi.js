/* ricavi, produzione e margine (M.Revenue) */
T.test('riga da 100 unità a 10,00 € con 40 eseguite produce 400,00 €; senza quantità eseguita segue la % fisica', () => {
  const p = { priceList: [{ id: 'i1', code: 'EP.1', desc: 'Voce', um: 'm', price: 10 }], activities: [] };
  const a = { id: 'x', type: 'task', pct: 25, pctType: 'phys', rev: [] };
  const r = M.Revenue.line({ itemId: 'i1', qty: 100, qtyDone: 40 }, p, a);
  T.eq([r.amount, r.prod, r.fromPct], [1000, 400, false]);
  const r2 = M.Revenue.line({ itemId: 'i1', qty: 100 }, p, a);
  T.eq([r2.prod, r2.fromPct], [250, true]);
  a.rev = [{ itemId: 'i1', qty: 100, qtyDone: 40 }, { itemId: 'i1', qty: 50 }];
  T.eq(M.Revenue.activity(a, p).amount, 1500);
  T.eq(M.Revenue.activity(a, p).prod, 525);
});
T.test('senza righe di ricavo: totale dal contratto più varianti approvate, produzione stimata EV/BAC', () => {
  const p = M.U.clone(M.Store.P());
  p.activities.forEach((a) => { delete a.rev; });
  p.contractValue = 1000; p.changes = [];
  const r = M.Revenue.project(p, { ev: { EV: 500, BAC: 1000, PV: 600, EAC: 900, AC: 450 } });
  T.eq([r.total, r.prod, r.estimated, r.prodPlan, r.margin], [1000, 500, true, 600, 100]);
  p.changes = [{ amount: 200, status: 'Approvata' }, { amount: 999, status: 'Proposta' }];
  const r2 = M.Revenue.project(p, { ev: { EV: 500, BAC: 1000, PV: 0, EAC: 900, AC: 450 } });
  T.eq([r2.variants, r2.total, r2.prod], [200, 1200, 600]);
});
T.test('con righe di ricavo: totale dalle righe, avviso oltre lo 0,50% dal contratto, produzione programmata e margine', () => {
  const p = M.U.clone(M.Store.P());
  p.activities.forEach((a) => { delete a.rev; });
  p.priceList = [{ id: 'i1', code: 'EP.1', desc: 'Voce', um: 'm', price: 10 }];
  const a = p.activities.find((x) => x.code === 'A1020'); a.rev = [{ id: 'r1', itemId: 'i1', qty: 100, qtyDone: 40 }];
  const b = p.activities.find((x) => x.code === 'A1030'); b.rev = [{ id: 'r2', itemId: 'i1', qty: 100 }];
  p.contractValue = 2000; p.changes = [{ amount: 300, status: 'Approvata' }];
  const ctx = M.VH.ctx(p);
  const r = M.Revenue.project(p, ctx);
  T.eq([r.fromLines, r.total, r.estimated, Math.round(r.prod)], [2000, 2300, false, 400]);
  T.ok(!r.warning, 'nessun avviso con le righe uguali al contratto');
  T.ok(r.prodPlan > 0 && r.prodPlan <= 2000, 'produzione programmata ' + r.prodPlan);
  T.eq(Math.round(r.margin * 100) / 100, Math.round((2300 - ctx.ev.EAC) * 100) / 100);
  p.contractValue = 2005;
  T.ok(!M.Revenue.project(p, ctx).warning, 'differenza dello 0,25%: nessun avviso');
  p.contractValue = 1900;
  const w = M.Revenue.project(p, ctx).warning;
  T.ok(w && Math.round(w.diff) === 100, 'avviso con differenza 100');
  const cur = M.Revenue.curve(p, ctx);
  T.ok(Math.abs(cur[cur.length - 1].planCum - 2000) < 0.01, 'programmata cumulata finale ' + cur[cur.length - 1].planCum);
  const byV = M.Revenue.aggregate(p, ctx, 'voce');
  T.eq([byV.length, byV[0].amount], [1, 2000]);
});
T.test('la tabella vuota dei ricavi non mostra codice', () => {
  const S = M.Store, h0 = location.hash, id = S.P().id;
  const p = S.P(), rev = p.activities.map((a) => a.rev);
  p.activities.forEach((a) => { delete a.rev; });
  location.hash = '#/costi/ricavi';
  const html = M.Views.costi.render(M.VH.ctx(p));
  p.activities.forEach((a, i) => { if (rev[i]) a.rev = rev[i]; });
  location.hash = h0;
  T.eq(S.P().id, id);
  T.ok(html.includes('Nessuna riga di ricavo'), 'tabella vuota presente');
  T.ok(!html.includes('&lt;button'), 'nessun codice a schermo');
});
