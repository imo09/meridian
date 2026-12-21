/* pacchetti di stampa: predefiniti, copia, ripristino */
T.test('ensure aggiunge sei pacchetti e una seconda volta nessuno; duplicate crea una copia non predefinita', () => {
  const db = {};
  T.eq(M.PrintPkg.ensure(db), 6);
  T.eq(M.PrintPkg.ensure(db), 0);
  const c = M.PrintPkg.duplicate('pkg-mensile', null, db);
  T.ok(c && !c.builtIn, 'copia non predefinita');
  T.eq(c.name, 'Report mensile di avanzamento (copia)');
  T.eq(c.items.length, 9);
  T.eq(db.printPackages.length, 7);
  T.eq(M.PrintPkg.remove('pkg-mensile', db), null);
  T.ok(M.PrintPkg.remove(c.id, db).pkg.id === c.id, 'il non predefinito si elimina');
});
T.test('restore riporta un predefinito modificato ai valori originali', () => {
  const db = {}; M.PrintPkg.ensure(db);
  const p = M.PrintPkg.get('pkg-registri', db);
  p.items.pop(); p.output = 'unico'; p.name = 'Registri miei';
  T.ok(M.PrintPkg.modified(p), 'modificato');
  M.PrintPkg.restore('pkg-registri', db);
  const r = M.PrintPkg.get('pkg-registri', db);
  T.eq(r.name, 'Registri'); T.eq(r.output, 'separati'); T.eq(r.items.length, 3);
  T.ok(!M.PrintPkg.modified(r), 'non più modificato');
  T.ok(M.Store.db.printPackages.length >= 6, 'il database dell\'app ha i predefiniti');
});
