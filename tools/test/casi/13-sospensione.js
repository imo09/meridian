/* sospensione e ripresa, Dividi attività */
T.test('sospensione: il rimanente non riparte prima della ripresa', () => {
  const S = M.Store, U = M.U;
  const p = S.P(), a = p.activities.find((x) => x.code === 'A1020');
  T.ok(a.as && !a.af, 'A1020 iniziata e non conclusa');
  const to = U.dnOf(p.dataDate) + 10;
  S.mutate((w) => { w.activities.find((x) => x.id === a.id).susp = { from: w.dataDate, to: U.isoOf(to) }; });
  const r = S.schedule(S.P()).acts[a.id];
  T.ok(r.rs >= to, 'ripresa ' + U.fd(r.rs) + ' non prima del ' + U.fd(to));
  T.eq(r.driverType, 'Sospensione');
  T.ok(/sospesa/.test(r.why), r.why);
  S.undoLast({ quiet: true });
});
T.test('Dividi: due attività legate e budget invariato', () => {
  const S = M.Store, P = () => S.P();
  const a = P().activities.find((x) => x.code === 'A1020');
  const bud = (acts) => acts.reduce((t, x) => t + M.Costs.actCost(x, S.db).bud, 0);
  const prima = bud(P().activities);
  const succ = P().rels.filter((r) => r.pred === a.id).length;
  S.ui.sel = a.id;
  M.Views.detail.split(a.id);
  document.getElementById('sp-succ').checked = true;
  M.A.actSplitOk();
  const n = P().activities.find((x) => x.splitFrom === a.id);
  T.ok(!!n, 'nuova attività');
  T.eq(n.code, 'A1020-2');
  T.ok(!!P().activities.find((x) => x.id === a.id).af, 'originale conclusa');
  T.ok(P().rels.some((r) => r.pred === a.id && r.succ === n.id && r.type === 'FS'), 'legame FS');
  T.eq(P().rels.filter((r) => r.pred === n.id).length, succ);
  T.ok(Math.abs(bud(P().activities) - prima) < 0.01, 'budget ' + prima + ' → ' + bud(P().activities));
  S.undoLast({ quiet: true });
  T.ok(!P().activities.some((x) => x.splitFrom === a.id), 'Ctrl+Z toglie la divisione');
});
