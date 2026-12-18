/* lessico: termini del progetto aperto */
T.test('lessico costruzioni e voce personalizzata', () => {
  const p = M.Store.P();
  T.ok(M.Lex.set(p, 'cos', {}));
  T.eq(M.L('ac'), 'Consuntivo costi');
  M.Lex.set(p, 'cos', { ac: 'Spese' });
  T.eq(M.L('ac'), 'Spese');
  M.Lex.set(p, 'cos', { ac: ['Spese', 'Spese sostenute'] });
  T.eq([M.L('ac'), M.L('ac', 'esteso')], ['Spese', 'Spese sostenute']);
  T.eq(M.Store.P().log[M.Store.P().log.length - 1].changes[0].field, 'lexicon');
});
T.test('lessico project management: forma breve ed estesa', () => {
  M.Lex.set(M.Store.P(), 'pm', {});
  T.eq(M.L('spi'), 'SPI');
  T.eq(M.L('spi', 'esteso'), 'Indice di performance della schedulazione');
  T.eq(M.L('activity'), 'Attività');
});
T.test('chiave sconosciuta tra parentesi quadre', () => {
  const w = console.warn; let n = 0; console.warn = () => { n++; };
  try { T.eq(M.L('nonEsiste'), '[nonEsiste]'); } finally { console.warn = w; }
  T.eq(n, 1);
});
T.test('ogni termine ha le due forme nei due lessici', () => {
  Object.entries(M.Lex.TERMS).forEach(([k, t]) => { ['pm', 'cos'].forEach((b) => { T.ok(Array.isArray(t[b]) && t[b].length === 2 && t[b][0] && t[b][1], k + ' ' + b); }); });
  T.ok(Object.keys(M.Lex.TERMS).length >= 70, 'termini: ' + Object.keys(M.Lex.TERMS).length);
});
