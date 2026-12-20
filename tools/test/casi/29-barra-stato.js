/* barra di stato: statistiche, espressioni, date, voci della selezione, copia */
const apriG = async () => { M.Store.ui.focusId = 'full'; M.Store.ui.focusDraft = null; M.App.go('programma', 'gantt'); M.App.render(); await new Promise((r) => setTimeout(r, 80)); };
T.test('statistiche: somma, media, minimo, massimo', () => {
  const s = M.Calc.stats([10, 20, 30]);
  T.eq([s.sum, s.mean, s.min, s.max, s.median], [60, 20, 10, 30, 20]);
  T.eq(M.U.num(s.sum), '60,00');
});
T.test('espressioni con le lettere delle celle', () => {
  const c = [{ t: 'num', v: 10 }, { t: 'num', v: 3 }];
  T.eq(M.Calc.evaluate('A-B*2', c).v, 4);
  T.eq(M.Calc.evaluate('(A-B)*2', c).v, 14);
  T.eq(M.Calc.evaluate('A*10%', c).v, 1);
  T.eq(M.Calc.evaluate('SOMMA()', c).v, 13);
  T.eq(M.Calc.evaluate('ARROTONDA(A/B;2)', c).v, 3.33);
  T.ok(/zero/.test(M.Calc.evaluate('1/0', c).err), 'divisione per zero');
  T.ok(/C/.test(M.Calc.evaluate('A+C', c).err), 'lettera senza cella');
});
T.test('espressioni con le date', () => {
  const U = M.U; const cal = M.Store.cal(M.Store.P().calId) || M.CPM.DEFAULT_CAL;
  const a = U.parseDate('01/12/2026'), b = U.parseDate('15/12/2026');
  const c = [{ t: 'data', v: a }, { t: 'data', v: b }];
  T.eq(M.Calc.evaluate('B-A', c, cal).v, 14);
  T.eq(M.Calc.evaluate('GIORNILAV(A;B)', c, cal).v, M.Cal.between(cal, a, b));
  const r = M.Calc.evaluate('A+10', c, cal); T.eq([r.t, U.fd(r.v)], ['data', '11/12/26']);
  T.ok(/numero/.test(M.Calc.evaluate('A*2', c, cal).err), 'data moltiplicata');
  T.eq(M.Calc.evaluate('31/12/2026-A', c, cal).v, 30);
});
T.test('tre durate selezionate: somma e media nella barra, la somma si copia nel formato comune', async () => {
  await apriG();
  const ids = M.Views.attivita.rows.filter((r) => r.a && r.a.type === 'task').map((r) => r.a.id).slice(0, 3);
  M.CellSel.list('prog', ids.map((id) => ({ id, k: 'od' })));
  const f = M.VH.fieldsAll().od; const ctx = M.VH.ctx();
  const od = ids.map((id) => f.get(ctx, ctx.byId.get(id)));
  const sum = od.reduce((x, y) => x + y, 0);
  const it = M.StatusBar.compute(M.StatusBar.selection()).out;
  const S1 = it.find((x) => x.key === 'somma'), A1 = it.find((x) => x.key === 'media');
  T.eq(S1.v, sum); T.ok(Math.abs(A1.v - sum / 3) < 1e-9, 'media');
  await new Promise((r) => setTimeout(r, 400));
  const html = document.getElementById('sbr').textContent;
  T.ok(html.includes('Somma'), 'la barra mostra la somma: ' + html);
  M.A.sbCopy({ getAttribute: () => 'somma' });
  T.eq(M.CellSel.lastCopy, String(sum));
  M.CellSel.clear();
});
T.test('date selezionate: giorni di calendario e lavorativi; data e numero', async () => {
  await apriG();
  const ids = M.Views.attivita.rows.filter((r) => r.a && r.a.type === 'task').map((r) => r.a.id).slice(0, 2);
  M.CellSel.list('prog', [{ id: ids[0], k: 'start' }, { id: ids[1], k: 'finish' }]);
  const it = M.StatusBar.compute(M.StatusBar.selection()).out;
  T.ok(it.find((x) => x.key === 'giorniCal') && it.find((x) => x.key === 'giorniLav'), 'voci delle date');
  M.CellSel.list('prog', [{ id: ids[0], k: 'start' }, { id: ids[0], k: 'od' }]);
  const it2 = M.StatusBar.compute(M.StatusBar.selection()).out;
  T.ok(it2.find((x) => x.key === 'dataPiu'), 'data più giorni lavorativi');
  M.CellSel.list('prog', [{ id: ids[0], k: 'od' }, { id: ids[0], k: 'pct' }, { id: ids[1], k: 'start' }]);
  T.eq(M.StatusBar.compute(M.StatusBar.selection()).note, 'unità diverse');
  M.CellSel.clear();
});
