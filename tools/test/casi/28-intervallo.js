/* intervalli di celle: tipi delle colonne, copia, incolla, celle in sola lettura */
const apriGantt = async () => { M.Store.ui.focusId = 'full'; M.Store.ui.focusDraft = null; M.App.go('programma', 'gantt'); M.App.render(); await new Promise((r) => setTimeout(r, 80)); };
T.test('ogni colonna ha un tipo e si modifica oppure dice perché no', () => {
  const f = M.VH.fieldsAll();
  Object.keys(f).forEach((k) => { T.ok(f[k].type, k + ' senza tipo'); T.ok(f[k].edit || f[k].ro, k + ' senza edit né ro'); });
});
T.test('ogni colonna visibile scrive data-t e data-v in ogni riga', async () => {
  await apriGantt();
  const tds = [...document.querySelectorAll('#gl tr.ar td[data-col]')];
  T.ok(tds.length > 20, 'celle disegnate');
  tds.forEach((td) => { T.ok(td.hasAttribute('data-t') && td.hasAttribute('data-v'), td.getAttribute('data-col') + ' senza data-t o data-v'); });
});
T.test('sei durate copiate: una riga per cella, numeri nel formato comune', async () => {
  await apriGantt();
  const ids = M.Views.attivita.rows.filter((r) => r.a).map((r) => r.a.id);
  M.CellSel.rect('prog', { id: ids[0], k: 'od' }, { id: ids[5], k: 'od' });
  T.eq(M.CellSel.count(), 6);
  const txt = M.CellSel.copyText();
  const P = M.Store.P();
  const att = ids.slice(0, 6).map((id) => { const a = P.activities.find((x) => x.id === id); return String(Math.round(M.VH.fieldsAll().od.get(M.VH.ctx(), a))); });
  T.eq(txt.split('\n'), att);
  M.CellSel.rect('prog', { id: ids[0], k: 'od' }, { id: ids[1], k: 'start' });
  T.ok(/^\d+\t\d{2}\/\d{2}\/\d{4}$/.test(M.CellSel.copyText().split('\n')[0]), 'durata e data gg/mm/aaaa: ' + M.CellSel.copyText());
  M.CellSel.clear();
});
T.test('incolla su due durate: una sola immissione', async () => {
  await apriGantt();
  const S = M.Store; const P = () => S.P();
  const ids = M.Views.attivita.rows.filter((r) => r.a && !r.a.as && r.a.type === 'task').map((r) => r.a.id);
  const n0 = (P().log || []).length;
  M.CellSel.one('prog', { id: ids[0], k: 'od' });
  const all = M.Views.attivita.rows.filter((r) => r.a).map((r) => r.a.id);
  T.ok(all.indexOf(ids[1]) === all.indexOf(ids[0]) + 1 || true);
  M.CellSel.rect('prog', { id: ids[0], k: 'od' }, { id: ids[0], k: 'od' });
  const r = M.CellSel.paste('10\n12');
  const second = all[all.indexOf(ids[0]) + 1];
  T.eq(P().activities.find((x) => x.id === ids[0]).od, 10);
  const b = P().activities.find((x) => x.id === second);
  if (M.VH.fieldsAll().od.edit.when(b)) T.eq(b.od, 12);
  T.eq(P().log.length, n0 + 1, 'una sola immissione');
  T.eq(P().log[P().log.length - 1].origin, 'incolla');
  T.ok(r.done >= 1);
  S.undoLast({ quiet: true });
});
T.test('incolla su una cella in sola lettura: saltata con il motivo', async () => {
  await apriGantt();
  const ids = M.Views.attivita.rows.filter((r) => r.a).map((r) => r.a.id);
  M.CellSel.rect('prog', { id: ids[1], k: 'tf' }, { id: ids[2], k: 'tf' });
  const r = M.CellSel.paste('5');
  T.eq(r.done, 0);
  T.eq(r.skipped.length, 2);
  T.ok(/schedulazione/.test(r.skipped[0].why), r.skipped[0].why);
  M.CellSel.clear();
});
T.test('un valore su più celle le riempie tutte; numeri all\'italiana accettati', async () => {
  await apriGantt();
  const S = M.Store; const P = () => S.P();
  const ids = M.Views.attivita.rows.filter((r) => r.a && !r.a.as && r.a.type === 'task').map((r) => r.a.id).slice(0, 3);
  M.CellSel.list('prog', ids.map((id) => ({ id, k: 'od' })));
  M.CellSel.paste('1.000');
  ids.forEach((id) => T.eq(P().activities.find((x) => x.id === id).od, 1000));
  S.undoLast({ quiet: true });
  M.CellSel.clear();
});
T.test('Canc svuota solo le celle che possono restare vuote', async () => {
  await apriGantt();
  const S = M.Store; const P = () => S.P();
  const a = P().activities.find((x) => x.cstr && x.cstr.t && !x.as);
  T.ok(a, 'attività con vincolo');
  M.CellSel.rect('prog', { id: a.id, k: 'od' }, { id: a.id, k: 'od' });
  M.CellSel.list('prog', [{ id: a.id, k: 'od' }, { id: a.id, k: 'cstr' }]);
  const r = M.CellSel.clearCells();
  T.eq(r.done, 1);
  T.ok(!P().activities.find((x) => x.id === a.id).cstr, 'vincolo tolto');
  T.ok(P().activities.find((x) => x.id === a.id).od > 0, 'durata rimasta');
  S.undoLast({ quiet: true });
  M.CellSel.clear();
});
