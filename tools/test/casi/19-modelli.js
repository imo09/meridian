/* modelli di pagina: campi automatici e predefiniti */
T.test('i campi automatici si sostituiscono con i valori, le date in gg/mm/aa', () => {
  T.eq(M.PrintTpl.fields('Pagina {pagina} di {pagine} - {progetto}', { pagina: 2, pagine: 5, progetto: 'ED-A' }), 'Pagina 2 di 5 - ED-A');
  T.eq(M.PrintTpl.fields('Data date {datadate}', { datadate: '2026-10-31' }), 'Data date 31/10/26');
  T.eq(M.PrintTpl.fields('{titolo}|{sconosciuto}', {}), '|{sconosciuto}');
});
T.test('ensure su un database vuoto aggiunge quattro modelli e una seconda volta nessuno; i modificati restano', () => {
  const db = {};
  T.eq(M.PrintTpl.ensure(db), 4);
  T.eq(db.pageTemplates.length, 4);
  T.eq(M.PrintTpl.ensure(db), 0);
  db.pageTemplates[0].name = 'Mio modello';
  db.pageTemplates.splice(3, 1);
  T.eq(M.PrintTpl.ensure(db), 1);
  T.eq(db.pageTemplates[0].name, 'Mio modello');
  T.ok(M.Store.db.pageTemplates.length >= 4, 'il database dell\'app ha i predefiniti');
});
