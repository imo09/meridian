/* tabella: modifica nelle celle */
T.test('durata da cella: cambia od e lascia un\'immissione', () => {
  const S = M.Store, P = () => S.P();
  const a = P().activities.find((x) => !x.as && x.type === 'task');
  const n0 = (P().log || []).length, od = a.od;
  T.eq(M.Views.attivita.cellCommit(a.id, 'od', String(od + 3)), null);
  T.eq(P().activities.find((x) => x.id === a.id).od, od + 3);
  T.eq(P().log.length, n0 + 1);
  T.eq(P().log[P().log.length - 1].origin, 'manuale');
  S.undoLast({ quiet: true });
});
T.test('Predecessori scritti come testo creano il legame', () => {
  const S = M.Store, P = () => S.P();
  const a = P().activities.find((x) => x.code === 'A1065'), b = P().activities.find((x) => x.code === 'A1010');
  T.eq(M.Views.attivita.cellCommit(a.id, 'preds', 'A1010 FS+2'), null);
  const r = P().rels.filter((x) => x.succ === a.id);
  T.eq(r.length, 1);
  T.eq([r[0].pred, r[0].type, r[0].lag], [b.id, 'FS', 2]);
  S.undoLast({ quiet: true });
});
T.test('valori rifiutati: la cella dice il motivo', () => {
  const P = () => M.Store.P();
  const a = P().activities.find((x) => x.as && !x.af);
  T.ok(/precedere/.test(M.Views.attivita.cellCommit(a.id, 'af', '01/01/20') || ''), 'fine prima dell\'inizio');
  T.ok(/inesistente/.test(M.Views.attivita.cellCommit(a.id, 'preds', 'ZZ99 FS') || ''), 'predecessore inesistente');
  T.ok(/0 e 100/.test(M.Views.attivita.cellCommit(a.id, 'pct', '140') || '') || /calcolata|modifica/.test(M.Views.attivita.cellCommit(a.id, 'pct', '140') || ''), 'percentuale');
});
