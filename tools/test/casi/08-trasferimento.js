/* esportazione e importazione di un singolo progetto */
T.test('esporta e reimporta il progetto attivo', async () => {
  const S = M.Store, p = S.P();
  S.schedule(p);
  const dati = await M.Transfer.exportProject(p);
  T.eq([dati.format, dati.schema], ['meridian-progetto', 2]);
  T.ok(dati.shared.calendars.length && dati.shared.resources.length, 'dati comuni presenti');
  T.ok(!('users' in dati) && !('prefs' in dati), 'niente utenti né preferenze');
  const n = S.db.projects.length;
  const r = await M.Transfer.importProject(JSON.parse(JSON.stringify(dati)));
  T.eq(S.db.projects.length, n + 1);
  T.eq(r.project.activities.length, p.activities.length, 'attività');
  T.eq(r.project.status, 'BKG');
  T.ok(r.project.code !== p.code, 'codice diverso');
  S.schedule(r.project);
  T.eq(M.U.fd(r.project.sched.finishDay), M.U.fd(p.sched.finishDay), 'stessa fine');
  T.eq(r.added.length, 0, 'dati comuni già presenti');
  T.ok(r.skipped.length > 0, 'dati comuni saltati');
});
T.test('file modificato rifiutato', async () => {
  const dati = JSON.parse(JSON.stringify(await M.Transfer.exportProject(M.Store.P())));
  dati.project.name = dati.project.name + 'x';
  let err = '';
  try { await M.Transfer.importProject(dati); } catch (e) { err = e.message; }
  T.eq(err, 'file modificato o danneggiato');
});
T.test('dati comuni mancanti aggiunti', async () => {
  const S = M.Store, dati = JSON.parse(JSON.stringify(await M.Transfer.exportProject(S.P())));
  const cal = dati.shared.calendars[0].id;
  S.db.calendars = S.db.calendars.filter((c) => c.id !== cal);
  const r = await M.Transfer.importProject(dati);
  T.ok(r.added.some((x) => x.kind === 'calendars' && x.id === cal), 'calendario aggiunto');
  T.ok(S.db.calendars.some((c) => c.id === cal));
});
T.test('formato e versione controllati', async () => {
  let e1 = '', e2 = '';
  try { await M.Transfer.importProject({ format: 'altro' }); } catch (e) { e1 = e.message; }
  try { await M.Transfer.importProject({ format: 'meridian-progetto', schema: 1 }); } catch (e) { e2 = e.message; }
  T.ok(/non è un progetto meridian/.test(e1), e1); T.ok(/versione del file/.test(e2), e2);
});
