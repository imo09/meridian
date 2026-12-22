/* Annulla e Ripeti a più livelli */
const progetto = () => { const p = JSON.parse(JSON.stringify(M.Store.confirmed())); delete p.log; delete p.dirty; return JSON.stringify(p); };
T.test('tre modifiche e tre Annulla tornano all\'inizio', () => {
  const S = M.Store, ids = S.P().activities.slice(0, 3).map((a) => a.id), inizio = progetto();
  ids.forEach((id, i) => S.mutate((w) => { w.activities.find((x) => x.id === id).od += i + 1; }));
  T.eq(S.undo.length, 3);
  T.ok(/^Durata originale /.test(S.undo[2].label), S.undo[2].label);
  T.ok(!!S.undo[2].logId);
  S.undoLast({ quiet: true }); S.undoLast({ quiet: true }); S.undoLast({ quiet: true });
  T.eq(progetto(), inizio);
  T.eq([S.undo.length, S.redo.length], [0, 3]);
  const lg = S.P().log[S.P().log.length - 1];
  T.eq(lg.origin, 'annulla');
});
T.test('Ripeti rifà l\'ultima annullata', () => {
  const S = M.Store, a = S.P().activities[0], od = a.od;
  S.mutate((w) => { w.activities[0].od = od + 7; });
  S.undoLast({ quiet: true });
  T.eq(S.P().activities[0].od, od);
  S.redoLast({ quiet: true });
  T.eq(S.P().activities[0].od, od + 7);
  T.eq(S.P().log[S.P().log.length - 1].origin, 'ripeti');
  T.eq([S.undo.length, S.redo.length], [1, 0]);
});
T.test('una nuova modifica svuota Ripeti e F9 svuota le pile', () => {
  const S = M.Store;
  S.mutate((w) => { w.activities[0].od += 1; });
  S.undoLast({ quiet: true });
  S.mutate((w) => { w.activities[1].od += 1; });
  T.eq(S.redo.length, 0);
  S.f9();
  T.eq([S.undo.length, S.redo.length], [0, 0]);
});
T.test('in anteprima si annulla una modifica alla volta', () => {
  const S = M.Store, a = S.P().activities[0], od = a.od;
  S.mutate((w) => { w.activities[0].od = od + 1; }, { preview: true });
  S.mutate((w) => { w.activities[0].od = od + 2; });
  T.ok(S.inPreview());
  S.undoLast({ quiet: true });
  T.ok(S.inPreview(), 'l\'anteprima resta aperta');
  T.eq(S.P().activities[0].od, od + 1);
  S.cancelPreview();
});
T.test('Annulla dopo una nuova attività toglie la selezione', () => {
  const S = M.Store, wid = S.P().activities[0].wbsId, sel0 = S.ui.sel;
  S.mutate((w) => { w.activities.push({ id: 'prova-sel', code: 'Z9999', name: 'Prova', wbsId: wid, type: 'task', od: 5, calId: w.calId, costs: [], assign: [] }); });
  S.ui.sel = 'prova-sel'; S.ui.cell = { id: 'prova-sel', col: 'name' }; S.ui.multi = ['prova-sel', S.P().activities[0].id];
  S.undoLast({ quiet: true });
  T.eq([S.ui.sel, S.ui.cell, S.ui.multi], [null, null, []]);
  /* anche con una selezione rimasta su un'attività che non esiste il reticolo si disegna */
  const net0 = Object.assign({}, S.ui.net);
  ['', 'wbs'].forEach((g) => { S.ui.net = Object.assign({}, net0, { group: g }); S.ui.sel = 'prova-sel'; T.ok(/class="nb"/.test(M.Views.reticolo.render(M.VH.ctx(S.P()))), 'reticolo con gruppi "' + g + '"'); });
  S.ui.net = net0; S.ui.sel = sel0; S.saveUi();
});
