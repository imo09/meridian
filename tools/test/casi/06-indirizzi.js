/* indirizzi profondi */
T.test('lettura di un indirizzo completo', () => {
  T.eq(M.Router.parse('#/programma/gantt?att=A1020&focus=f1'), { mod: 'programma', sub: 'gantt', params: { att: 'A1020', focus: 'f1' } });
});
T.test('scrittura di un indirizzo', () => {
  T.eq(M.Router.build({ mod: 'programma', sub: 'gantt', params: { att: 'A1020', focus: 'f1' } }), '#/programma/gantt?att=A1020&focus=f1');
  T.eq(M.Router.build(M.Router.parse('#/costi/curve')), '#/costi/curve');
});
T.test('moduli e sottopagine sconosciuti', () => {
  T.eq(M.Router.parse('#/inesistente').mod, 'portafoglio');
  T.eq(M.Router.parse('#/programma/nulla').sub, 'gantt');
  T.eq(M.Router.parse('').mod, 'portafoglio');
});
T.test('vecchi indirizzi', () => {
  const r = M.Router.parse('#/attivita');
  T.eq([r.mod, r.sub], ['programma', 'gantt']);
  T.eq(M.Router.parse('#/schedula').sub, 'schedulazione');
  T.eq(M.Router.parse('#/catalogo').sub, 'catalogo');
  T.eq(M.Router.view(M.Router.parse('#/admin')), 'admin');
});
