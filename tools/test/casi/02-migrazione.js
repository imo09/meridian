/* migrazione dei dati allo schema 2 */
T.test('migrazione dallo schema 1', () => {
  const db = M.Demo.build(); db.meta.schema = 1; delete db.prefs; db.projects.forEach((p) => { delete p.log; delete p.lexicon; });
  const n = db.projects[0].activities.length;
  T.eq(M.Migrate.run(db), true); T.eq(db.meta.schema, 2);
  T.ok(db.prefs[db.users[0].id], 'preferenze'); T.eq(db.projects[0].lexicon.base, 'pm'); T.eq(db.projects[0].activities.length, n, 'attività intatte');
  T.eq(M.Migrate.run(db), false, 'seconda esecuzione');
});
T.test('probabilità dei rischi', () => {
  const db = M.Demo.build(); db.meta.schema = 1; const p = db.projects.find((x) => (x.risks || []).length);
  p.risks.forEach((r) => { delete r.prob; }); M.Migrate.run(db);
  T.eq(p.risks[0].prob, 70);
});
