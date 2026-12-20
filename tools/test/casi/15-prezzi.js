/* elenco prezzi contrattuale: incolla da Excel, aggiornamento, codici doppi */
T.test('incollare tre righe crea tre voci; reincollarne una con prezzo diverso la aggiorna', () => {
  const S = M.Store; const P = () => S.P();
  const n0 = (P().priceList || []).length;
  M.Paste.open('Codice\tDescrizione\tUM\tPrezzo unitario\nEP.101\tScavo di sbancamento\tm³\t8,50\nEP.102\tCalcestruzzo C25/30\tm³\t1.120,00\nEP.103\tAcciaio B450C\tkg\t1.35', 'prices');
  T.eq(M.Paste.state.rep.ok, 3);
  M.Paste.apply();
  M.UI.closeModal();
  T.eq(P().priceList.length, n0 + 3);
  const it = (c) => P().priceList.find((x) => x.code === c);
  T.eq([it('EP.101').price, it('EP.102').price, it('EP.103').price], [8.5, 1120, 1.35]);
  T.eq(P().log[P().log.length - 1].origin, 'incolla');
  M.Paste.open('Codice\tPrezzo unitario\nEP.102\t1.150,00', 'prices');
  M.Paste.apply(); M.UI.closeModal();
  T.eq(P().priceList.length, n0 + 3);
  T.eq(it('EP.102').price, 1150);
  T.eq(it('EP.102').desc, 'Calcestruzzo C25/30');
});
T.test('riconoscimento del tipo e prezzi non validi', () => {
  M.Paste.open('Codice\tDescrizione\tUM\tPrezzo\nEP.201\tVoce\tcad\tabc', 'prices');
  T.eq(M.Paste.state.rep.errors.length, 1);
  M.UI.closeModal();
});
T.test('duecento voci incollate in meno di un secondo', () => {
  const lines = ['Codice\tDescrizione\tUM\tPrezzo unitario']; for (let i = 0; i < 200; i++) lines.push('EP.9' + String(i).padStart(3, '0') + '\tVoce ' + i + '\tm²\t' + (10 + i) + ',25');
  const t0 = performance.now();
  M.Paste.open(lines.join('\n'), 'prices'); M.Paste.apply(); M.UI.closeModal();
  const ms = performance.now() - t0;
  T.ok(ms < 1000, 'tempo ' + Math.round(ms) + ' ms');
  T.ok(M.Store.P().priceList.filter((x) => /^EP\.9/.test(x.code)).length === 200, '200 voci');
});
