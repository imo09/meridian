/* archivio dei dati in IndexedDB */
T.test('salvataggio e rilettura del database', async () => {
  const S = M.Store;
  T.ok(S.useIdb, 'IndexedDB attivo');
  const n = S.confirmed().activities.length;
  await S.flush();
  const db = await M.Storage.loadDb();
  T.ok(db, 'database salvato');
  T.eq(db.projects.find((p) => p.id === S.confirmed().id).activities.length, n, 'numero di attività');
});
T.test('immagini nell\'archivio a parte', async () => {
  const id = await M.Storage.putAsset(new Blob(['ciao meridian'], { type: 'text/plain' }), { kind: 'prova' });
  const b = await M.Storage.getAsset(id);
  T.eq(await b.text(), 'ciao meridian');
  await M.Storage.delAsset(id);
  T.eq(await M.Storage.getAsset(id), null, 'immagine tolta');
});
