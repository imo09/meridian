/* motore di calcolo delle date: progetti minimi con T.mini (calendario di 24 ore), confronti per differenze di giorni */
(function () {
  const U = M.U;
  const att = (s, code) => { const r = s.acts[code]; if (!r) throw new Error('manca ' + code + ' nella schedulazione'); return r; };

  T.test('motore: catena FS A 10, B 20, C 15, D 5 dura 50 giorni, tutte critiche con scorrimento totale 0', () => {
    const s = T.mini([['A', 10], ['B', 20], ['C', 15], ['D', 5]], [['A', 'B'], ['B', 'C'], ['C', 'D']]);
    T.ok(s.ok, 'schedulazione riuscita');
    T.eq(att(s, 'D').ef - att(s, 'A').es, 50, 'da inizio di A a fine di D');
    ['A', 'B', 'C', 'D'].forEach((c) => { T.ok(att(s, c).crit, c + ' critica'); T.eq(att(s, c).tf, 0, 'scorrimento totale di ' + c); });
  });

  T.test('motore: SS con lag 5, B inizia 5 giorni dopo A', () => {
    const s = T.mini([['A', 10], ['B', 8]], [['A', 'B', 'SS', 5]]);
    T.eq(att(s, 'B').es - att(s, 'A').es, 5);
  });

  T.test('motore: FF con lag 3, B finisce 3 giorni dopo A', () => {
    const s = T.mini([['A', 10], ['B', 4]], [['A', 'B', 'FF', 3]]);
    T.eq(att(s, 'B').ef - att(s, 'A').ef, 3);
  });

  T.test('motore: due rami in parallelo da 20 e 13 giorni, il ramo corto ha scorrimento totale 7', () => {
    const s = T.mini([['S', 1], ['X', 20], ['Y', 13], ['E', 1]], [['S', 'X'], ['S', 'Y'], ['X', 'E'], ['Y', 'E']]);
    T.eq(att(s, 'Y').tf, 7, 'ramo corto');
    T.eq(att(s, 'X').tf, 0, 'ramo lungo');
    T.ok(att(s, 'X').crit && !att(s, 'Y').crit, 'solo il ramo lungo è critico');
  });

  T.test('motore: "Inizio non prima del" 10 giorni dopo la data della logica, l\'attività parte alla data del vincolo e chi la segue si sposta di 10 giorni', () => {
    const acts = (cstr) => [['A', 10], ['B', 5, cstr ? { cstr } : {}], ['C', 7]];
    const rels = [['A', 'B'], ['B', 'C']];
    const s0 = T.mini(acts(null), rels);
    const vincolo = att(s0, 'B').es + 10;
    const s1 = T.mini(acts({ t: 'SNET', d: U.isoOf(vincolo) }), rels);
    T.eq(att(s1, 'B').es, vincolo, 'inizio di B alla data del vincolo');
    T.eq(att(s1, 'B').driverType, 'Vincolo', 'B guidata dal vincolo');
    T.eq(att(s1, 'C').es - att(s0, 'C').es, 10, 'spostamento del successore');
  });

  T.test('motore: attività iniziata con durata rimanente 4 e data date a metà, il rimanente parte il giorno dopo la data date', () => {
    const inizio = '2027-01-04', dd = U.dnOf(inizio) + 5;
    const s = T.mini([['A', 10, { as: inizio, pct: 60, rd: 4 }], ['B', 3]], [['A', 'B']], { inizio, dataDate: U.isoOf(dd) });
    const a = att(s, 'A');
    T.eq(a.es, U.dnOf(inizio), 'inizio reale');
    T.eq(a.rs - dd, 1, 'ripresa del rimanente');
    T.eq(a.ef - a.rs, 4, 'durata rimanente');
    T.eq(att(s, 'B').es, a.ef, 'il successore parte alla fine del rimanente');
  });

  T.test('motore: sospensione, il rimanente non riparte prima della ripresa', () => {
    const inizio = '2027-01-04', dd = U.dnOf(inizio) + 5, ripresa = dd + 10;
    const s = T.mini([['A', 10, { as: inizio, pct: 60, rd: 4, susp: { from: U.isoOf(dd), to: U.isoOf(ripresa) } }]], [], { inizio, dataDate: U.isoOf(dd) });
    const a = att(s, 'A');
    T.ok(a.rs >= ripresa, 'ripresa ' + U.fd(a.rs) + ' non prima del ' + U.fd(ripresa));
    T.eq(a.driverType, 'Sospensione');
    T.eq(a.ef - a.rs, 4, 'durata rimanente dopo la ripresa');
  });

  T.test('motore: ciclo A, B, A, la schedulazione segnala errore', () => {
    const s = T.mini([['A', 5], ['B', 5]], [['A', 'B'], ['B', 'A']]);
    T.ok(!s.ok, 'schedulazione non riuscita');
    T.eq(s.errors, 2, 'errori');
    T.ok(s.log.some((l) => l.code === 'loop'), 'voce del log sul legame circolare');
  });

  T.test('motore: Level of Effort tra due attività prende le loro date', () => {
    const s = T.mini([['X', 10], ['L', 0, { type: 'loe' }], ['Y', 6]], [['X', 'Y'], ['X', 'L', 'SS'], ['L', 'Y', 'FF']]);
    T.eq(att(s, 'L').es, att(s, 'X').es, 'inizio del LOE = inizio di X');
    T.eq(att(s, 'L').ef, att(s, 'Y').ef, 'fine del LOE = fine di Y');
    T.eq(att(s, 'L').ef - att(s, 'L').es, 16, 'durata calcolata');
  });

  T.test('motore: dati dimostrativi, fine 14/10/27, SPI 0,80, CPI 0,87', () => {
    const S = M.Store, p = S.confirmed();
    S.schedule(p);
    T.eq(U.fd(p.sched.finishDay), '14/10/27', 'fine');
    const ctx = M.VH.ctx();
    T.eq(U.num(ctx.ev.SPI), '0,80', 'SPI');
    T.eq(U.num(ctx.ev.CPI), '0,87', 'CPI');
  });
})();
