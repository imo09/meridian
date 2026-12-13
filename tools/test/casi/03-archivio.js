/* archivio dei dati in IndexedDB */
T.test('salvataggio e lettura del database', async () => {
  const S = M.Store;
  if (!S.useIdb) throw new Error('IndexedDB non in uso');
  const n = S.confirmed().activities.length;
  await S.flush();
  const db = await M.Storage.loadDb();
  T.ok(db, 'database letto');
  T.eq(db.projects.find((p) => p.id === S.db.activeProject).activities.length, n, 'numero di attività');
});
T.test('immagini nell\'archivio', async () => {
  const id = await M.Storage.putAsset(new Blob(['prova di meridian'], { type: 'text/plain' }), { kind: 'prova' });
  const b = await M.Storage.getAsset(id);
  T.eq(await b.text(), 'prova di meridian');
  await M.Storage.delAsset(id);
  T.eq(await M.Storage.getAsset(id), null, 'eliminata');
});
