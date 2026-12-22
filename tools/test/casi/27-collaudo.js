/* progetti di collaudo generati da script (M.Collaudo) */
(function () {
  /* numero di attività atteso (progetti-collaudo.md), con tolleranza del 10% */
  const ATTESE = { riferimento: 7, polo: 800, software: 150, convegno: 60, grande: 3000 };
  const senza = (b) => JSON.stringify(b.projects.map((p) => Object.assign({}, p, { sched: undefined })));
  M.Collaudo.IDS.forEach((id) => {
    T.test('collaudo ' + id + ': due costruzioni danno lo stesso JSON; si schedula senza errori di ciclo; attività nei limiti', () => {
      const b1 = M.Collaudo.build(id), b2 = M.Collaudo.build(id);
      T.eq(senza(b1), senza(b2), 'stesso JSON');
      const p = T.carica(id);
      const s = p.sched;
      T.ok(s && s.ok, 'schedulazione riuscita');
      T.ok(!(s.log || []).some((l) => l.code === 'loop'), 'nessun ciclo');
      T.ok(!(s.log || []).some((l) => l.lvl === 'err'), 'nessun errore: ' + (s.log || []).filter((l) => l.lvl === 'err').map((l) => l.text).slice(0, 3).join('; '));
      const n = p.activities.filter((a) => a.type !== 'wbs').length, att = ATTESE[id];
      T.ok(n >= att * 0.9 && n <= att * 1.1, n + ' attività, attese ' + att);
      const bl = M.Store.baseline(p);
      if (id !== 'grande') T.ok(bl && bl.sched && bl.sched.ok, 'baseline');
      T.eq(M.Store.db.activeProject, p.id);
    });
  });
  T.test('collaudo: install mette i cinque progetti nel ramo EPS Esempi, remove li toglie e lascia gli altri', () => {
    const S = M.Store, prima = S.db.projects.length;
    const ps = M.Collaudo.install();
    T.eq(ps.map((p) => p.epsId), ['eK_c', 'eK_c', 'eK_c', 'eK_c', 'eK_c']);
    T.ok(S.db.eps.some((e) => e.id === 'eK' && e.name === 'Esempi'), 'ramo EPS');
    T.ok(S.db.projects.some((p) => p.kind === 'studio' && p.studyOf === 'pK-polo' && p.assumptions.length), 'progetto di studio del Polo');
    const polo = S.proj('pK-polo');
    T.eq(polo.periodHistory.length, 3); T.ok(polo.activities.some((a) => a.susp) && polo.activities.some((a) => a.splitFrom), 'sospensione e attività divisa');
    T.eq((polo.focus || []).length, 3); T.eq(polo.drawings.length, 30); T.eq(polo.priceList.length, 200);
    T.eq((polo.issues || []).length + (polo.risks || []).length, 12); T.eq(polo.changes.filter((c) => c.status === 'Approvata').length, 1);
    T.eq(M.Collaudo.remove(), 10, 'cinque progetti, quattro baseline e un progetto di studio');
    T.eq(S.db.projects.length, prima);
    T.ok(!S.db.eps.some((e) => e.id === 'eK'), 'ramo tolto');
    T.ok(!S.db.calendars.some((c) => c.collaudo), 'calendari del collaudo tolti');
  });
  T.test('esempi: la villetta ha almeno 20 attività, lessico costruzioni, baseline e avanzamento coerente; si toglie da sola', () => {
    const S = M.Store, prima = S.db.projects.length;
    T.eq(M.Collaudo.ESEMPI, ['villetta', 'polo', 'software', 'convegno']);
    T.ok(M.Collaudo.ESEMPI.concat(M.Collaudo.ESPERTO).every((id) => M.Collaudo.INFO[id] && M.Collaudo.NAMES[id]), 'dati della galleria');
    T.ok(!M.Collaudo.IDS.includes('villetta'), 'fuori dall\'elenco del collaudo');
    const [p, conv] = M.Collaudo.install(['villetta', 'convegno']);
    const acts = p.activities.filter((a) => a.type === 'task');
    T.eq(acts.length, M.Collaudo.INFO.villetta.n); T.ok(acts.length >= 20, 'almeno 20 attività');
    T.eq([p.esempio, p.lexicon.base, p.wbs.length, p.priceList.length], ['villetta', 'cos', 6, 15]);
    T.ok(p.sched.ok && !(p.sched.log || []).some((l) => l.lvl === 'err'), 'si schedula senza errori');
    const bl = S.baseline(p); T.ok(bl && bl.sched.ok && bl.esempio === 'villetta', 'baseline');
    const U = M.U, d0 = U.dnOf(p.plannedStart), quota = (U.dnOf(p.dataDate) - d0) / (bl.sched.finishDay - d0);
    T.ok(quota > 0.27 && quota < 0.4, 'data date a circa un terzo della durata: ' + quota);
    T.ok(acts.some((a) => a.af) && acts.some((a) => a.as && !a.af) && acts.some((a) => !a.as), 'attività finite, in corso e da iniziare');
    T.ok(acts.every((a) => (!a.as || a.as <= p.dataDate) && (!a.af || a.af <= p.dataDate)), 'date reali entro la data date');
    const cal = S.db.calendars.length, n = M.Collaudo.remove(S.db, ['villetta']);
    T.eq(n, 2, 'la villetta e la sua baseline');
    T.ok(!M.Collaudo.loaded('villetta') && M.Collaudo.loaded('convegno') === conv, 'il convegno resta');
    T.eq(S.db.calendars.length, cal, 'i dati comuni restano finché c\'è un esempio');
    T.ok(S.db.eps.some((e) => e.id === 'eK'), 'il ramo Esempi resta');
    M.Collaudo.remove(S.db, ['convegno']);
    T.eq(S.db.projects.length, prima);
    T.ok(!S.db.eps.some((e) => e.id === 'eK') && !S.db.calendars.some((c) => c.collaudo), 'con l\'ultimo esempio se ne vanno il ramo e i dati comuni');
  });
})();
