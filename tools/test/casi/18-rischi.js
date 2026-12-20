/* issue e rischi quantificati: valore atteso e riserva */
T.test('rischio da 30.000,00 € al 40,00% acceso dà riserva 12.000,00 €; spento 0; opportunità da 10.000,00 € al 50,00% la riduce di 5.000,00 €', () => {
  const p = { issues: [], risks: [{ id: 'R-1', type: 'minaccia', p: 3, i: 3, status: 'Aperto', on: true, prob: 40, impact: { days: 0, cost: 30000, actId: '' } }] };
  T.eq(M.Risk.reserve(p), 12000);
  p.risks[0].on = false;
  T.eq(M.Risk.reserve(p), 0);
  p.risks[0].on = true;
  p.risks.push({ id: 'R-2', type: 'opportunità', p: 3, i: 3, status: 'Aperto', on: true, prob: 50, impact: { days: 0, cost: 10000, actId: '' } });
  T.eq(M.Risk.reserve(p), 7000);
  p.risks[0].status = 'Chiuso';
  T.eq(M.Risk.reserve(p), -5000);
});
T.test('issue certo: valore atteso pari all\'impatto; senza impatti non è quantificato; EAC con rischi', () => {
  const i = { id: 'I-1', prio: 'Alta', status: 'Aperto', on: true, impact: { days: 0, cost: 8000 } };
  T.eq(M.Risk.expected(i), 8000);
  T.ok(M.Risk.quantified(i), 'quantificato');
  T.ok(!M.Risk.quantified({ impact: { days: 0, cost: 0 } }), 'solo formalizzato');
  T.eq(M.Risk.eacWithRisk({ issues: [i], risks: [] }, { ev: { EAC: 100000 } }), 108000);
});
T.test('la finestra di modifica salva acceso, impatti e probabilità', () => {
  const S = M.Store;
  M.Views.controllo.editIR('risk', 'R-03');
  const U$ = (q) => document.querySelector(q);
  U$('#ir-on').checked = true; U$('#ir-days').value = '15'; U$('#ir-cost').value = '30000'; U$('#ir-prob').value = '70';
  const a = S.P().activities.find((x) => x.code === 'A1015'); U$('#ir-iact').value = a.id;
  M.Views.controllo.saveIR('risk', 'R-03');
  const r = S.P().risks.find((x) => x.id === 'R-03');
  T.eq([r.on, r.impact.days, r.impact.cost, r.impact.actId, r.prob], [true, 15, 30000, a.id, 70]);
  T.eq(M.Risk.expected(r), 21000);
  S.undoLast({ quiet: true });
});
