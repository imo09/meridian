/* registro delle immissioni */
T.test('modifica della durata registrata', () => {
  const S = M.Store, a = S.P().activities.find((x) => x.code === 'A1020'), od = a.od;
  S.mutate((w) => { w.activities.find((x) => x.id === a.id).od = od + 5; });
  const e = S.P().log[S.P().log.length - 1];
  T.eq(e.origin, 'manuale'); T.eq(e.changes.length, 1);
  const c = e.changes[0];
  T.eq([c.type, c.code, c.field, c.before, c.after], ['act', 'A1020', 'od', od, od + 5]);
  T.eq(e.label, 'Durata originale A1020 ' + od + ' → ' + (od + 5) + ' g');
  T.eq(e.by, S.user().name);
});
T.test('aggiunta di un legame', () => {
  const S = M.Store, p = S.P(), a = p.activities.find((x) => x.code === 'A1040'), b = p.activities.find((x) => x.code === 'A1065');
  S.mutate((w) => { w.rels.push({ id: 'r-prova', pred: a.id, succ: b.id, type: 'FS', lag: 0 }); }, { origin: 'gesto' });
  const e = S.P().log[S.P().log.length - 1];
  T.eq([e.changes[0].type, e.changes[0].field, e.origin], ['rel', '+', 'gesto']);
  T.eq(e.label, 'Aggiunta legame A1040 → A1065');
});
T.test('niente immissione senza cambiamenti e per i soli risultati del calcolo', () => {
  const S = M.Store, n = (S.P().log || []).length;
  S.mutate(() => {}); S.mutate((w) => { w.sched = null; }, { affects: false });
  T.eq(S.P().log.length, n);
});
T.test('più modifiche in una immissione', () => {
  const S = M.Store;
  S.mutate((w) => { w.activities.slice(0, 3).forEach((a) => { a.name = a.name + ' bis'; }); }, { origin: 'incolla' });
  const e = S.P().log[S.P().log.length - 1];
  T.eq(e.changes.length, 3); T.ok(/e altre 2 modifiche$/.test(e.label), e.label);
});
T.test('dati comuni nel registro del progetto aperto', () => {
  const S = M.Store, before = M.Diff.snapDb(S.db);
  S.db.calendars[0].name = 'Calendario di prova';
  S.logDb(null, M.Diff.db(before, S.db));
  const e = S.P().log[S.P().log.length - 1];
  T.eq([e.changes[0].type, e.changes[0].field, e.changes[0].after], ['cal', 'name', 'Calendario di prova']);
});
