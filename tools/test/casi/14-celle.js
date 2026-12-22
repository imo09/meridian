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
T.test('data scritta in Inizio: vincolo SNET con quella data', () => {
  const S = M.Store, P = () => S.P(), U = M.U;
  const a = P().activities.find((x) => x.code === 'A1025'), d = U.isoOf(M.VH.dates(M.VH.ctx(), a).start + 7);
  const n0 = P().log.length;
  T.eq(M.Views.attivita.cellCommit(a.id, 'start', d), null);
  T.eq(P().activities.find((x) => x.id === a.id).cstr, { t: 'SNET', d });
  T.eq(P().log.length, n0 + 1);
  S.undoLast({ quiet: true });
  T.ok(!P().activities.find((x) => x.id === a.id).cstr, 'Annulla toglie il vincolo');
  T.ok(/non valida/.test(M.Views.attivita.cellCommit(a.id, 'start', 'abc') || ''), 'data non valida');
  T.eq(M.Views.attivita.cellCommit(a.id, 'start', U.isoOf(M.VH.dates(M.VH.ctx(), a).start)), null);
  T.ok(!P().activities.find((x) => x.id === a.id).cstr, 'la stessa data non crea il vincolo');
});
T.test('data scritta in Fine: cambia la durata; con la data reale di fine la cella resta in sola lettura', () => {
  const S = M.Store, P = () => S.P(), U = M.U;
  const get = (c) => P().activities.find((x) => x.code === c);
  const a = get('A1025'), cal = S.cal(a.calId || P().calId), f = M.VH.dates(M.VH.ctx(), a).finish;
  T.eq(a.od, 15);
  T.eq(M.Views.attivita.cellCommit(a.id, 'finish', U.isoOf(M.Cal.add(cal, f + 1, 5) - 1)), null);
  T.eq(get('A1025').od, 20);
  S.undoLast({ quiet: true });
  T.ok(/dopo l'inizio/.test(M.Views.attivita.cellCommit(a.id, 'finish', '01/01/20') || ''), 'fine prima dell\'inizio');
  /* in corso: la data scritta cambia la durata rimanente */
  const c = P().activities.find((x) => x.as && !x.af && x.type === 'task'), cc = S.cal(c.calId || P().calId), dd = U.dnOf(P().dataDate);
  T.eq(M.Views.attivita.cellCommit(c.id, 'finish', U.isoOf(M.Cal.add(cc, dd + 1, 9) - 1)), null);
  T.eq(P().activities.find((x) => x.id === c.id).rd, 9);
  S.undoLast({ quiet: true });
  const z = P().activities.find((x) => x.af && x.type === 'task');
  T.ok(/non si modifica/.test(M.Views.attivita.cellCommit(z.id, 'start', '01/03/27') || ''), 'inizio di una attività finita');
  T.ok(/non si modifica/.test(M.Views.attivita.cellCommit(z.id, 'finish', '01/03/27') || ''), 'fine di una attività finita');
});
