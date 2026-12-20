/* issue e rischi: elimina, chiudi, riapri; le soglie non ricreano gli issue chiusi */
T.test('eliminare I-014 lo toglie e Ctrl+Z lo rimette', () => {
  const S = M.Store; const has = () => (S.P().issues || []).some((x) => x.id === 'I-014');
  T.ok(has(), 'I-014 presente');
  const btn = document.createElement('button'); btn.setAttribute('data-k', 'iss'); btn.setAttribute('data-id', 'I-014');
  M.A.irDel(btn);
  T.ok(!has(), 'I-014 eliminato');
  T.eq(S.P().log[S.P().log.length - 1].label, 'Elimina ' + M.L('issue').toLowerCase() + ' I-014');
  S.undoLast({ quiet: true });
  T.ok(has(), 'I-014 rimesso da Annulla');
});
T.test('chiuso I-015 e rilanciato il monitoraggio con la stessa data date, I-015 non si ricrea', () => {
  const S = M.Store; const P = () => S.P();
  const btn = document.createElement('button'); btn.setAttribute('data-k', 'iss'); btn.setAttribute('data-id', 'I-015');
  M.A.irClose(btn);
  const i15 = P().issues.find((x) => x.id === 'I-015');
  T.eq([i15.status, i15.closedDataDate], ['Chiuso', P().dataDate]);
  T.ok(!!i15.closedAt, 'data di chiusura');
  const n0 = P().issues.length;
  M.A.monitorTh();
  T.eq(P().issues.length, n0, 'nessun issue nuovo');
  T.ok(P().issues.filter((x) => x.source === 'soglia').every((x) => !!x.thresholdId), 'issue da soglia abbinati alla loro soglia');
  M.A.irReopen(btn);
  T.eq(P().issues.find((x) => x.id === 'I-015').status, 'Aperto');
});
T.test('un rischio si chiude, sparisce dagli aperti e si riapre', () => {
  const S = M.Store; const P = () => S.P();
  const btn = document.createElement('button'); btn.setAttribute('data-k', 'risk'); btn.setAttribute('data-id', 'R-05');
  M.A.irClose(btn);
  T.eq(P().risks.find((x) => x.id === 'R-05').status, 'Chiuso');
  location.hash = '#/controllo/issue-rischi'; M.App.render();
  T.ok(!document.querySelector('#main [data-ctx="risk"][data-id="R-05"]'), 'non mostrato con il filtro Aperti');
  M.A.irReopen(btn);
  T.eq(P().risks.find((x) => x.id === 'R-05').status, 'Aperto');
});
