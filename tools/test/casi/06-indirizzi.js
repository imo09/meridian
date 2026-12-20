/* indirizzi profondi */
T.test('lettura di un indirizzo completo', () => {
  T.eq(M.Router.parse('#/programma/gantt?att=A1020&focus=f1'), { mod: 'programma', sub: 'gantt', params: { att: 'A1020', focus: 'f1' } });
});
T.test('scrittura di un indirizzo', () => {
  T.eq(M.Router.build({ mod: 'programma', sub: 'gantt', params: { att: 'A1020', focus: 'f1' } }), '#/programma/gantt?att=A1020&focus=f1');
  T.eq(M.Router.build(M.Router.parse('#/controllo/soglie')), '#/controllo/soglie');
});
T.test('modulo e sottopagina sconosciuti', () => {
  T.eq(M.Router.parse('#/nessuno').mod, 'portafoglio');
  T.eq(M.Router.parse('#/costi/nessuna').sub, 'sintesi');
  T.eq(M.Router.parse('').mod, 'portafoglio');
});
T.test('vecchi indirizzi', () => {
  const r = M.Router.parse('#/attivita');
  T.eq(r.mod + '/' + r.sub, 'programma/gantt');
  T.eq(M.Router.parse('#/schedula').sub, 'schedulazione');
  T.eq(M.Router.view(M.Router.parse('#/catalogo')), 'catalogo');
  T.eq(M.Router.view(M.Router.parse('#/admin')), 'admin');
});
