/* protezione dei dati: promemoria del backup, archiviazione persistente */
T.test('senza backup e con una modifica la campanella consiglia il backup; dopo l\'export sparisce', () => {
  const S = M.Store;
  delete S.db.meta.lastBackupAt;
  S.setPref('backup.every', 14, { render: false });
  const a = S.P().activities.find((x) => x.type === 'task' && !x.as);
  S.mutate((w) => { w.activities.find((x) => x.id === a.id).name += ' (prova)'; }, { label: 'prova', origin: 'manuale' });
  T.ok(M.App.pending().sys.some((x) => x.kind === 'backup'), 'promemoria presente');
  const dl = M.U.download; M.U.download = () => {};
  try { M.A.backup(); } finally { M.U.download = dl; }
  T.ok(S.db.meta.lastBackupAt, 'data dell\'ultimo backup scritta');
  T.ok(!M.App.pending().sys.some((x) => x.kind === 'backup'), 'promemoria sparito');
  S.setPref('backup.every', 0, { render: false });
  delete S.db.meta.lastBackupAt;
  T.ok(!M.App.pending().sys.some((x) => x.kind === 'backup'), 'con "Mai" nessun promemoria');
  S.setPref('backup.every', 14, { render: false });
});
T.test('senza navigator.storage.persist nessun errore', async () => {
  const st = navigator.storage; const p0 = st && st.persist;
  try { if (st) st.persist = undefined; const r = await M.Storage.protect(); T.ok(r === null || typeof r === 'boolean', 'esito'); }
  finally { if (st) st.persist = p0; }
  const i = await M.Storage.info(); T.ok('usage' in i && 'quota' in i, 'spazio');
});
