/* libreria delle curve di distribuzione */
T.test('ogni preset: quote su 37 giorni con somma 1 e nessuna negativa', () => {
  M.Curves.PRESETS.forEach((p) => {
    const q = M.Curves.shares(M.Curves.resolve(p.id), 37);
    const s = q.reduce((a, b) => a + b, 0);
    T.ok(Math.abs(s - 1) < 1e-9, p.id + ' somma ' + s);
    T.ok(q.every((x) => x >= 0), p.id + ' quota negativa');
  });
});
T.test('valori a metà durata come da tabella', () => {
  const at = (id) => M.U.num(M.Curves.cumulative(M.Curves.resolve(id), 0.5));
  T.eq(['costante', 'campana', 's', 'triangolare', 'trapezio-20', 'trapezio-10'].map(at), ['50,00', '50,00', '50,00', '50,00', '50,00', '50,00']);
  T.eq(['crescente', 'decrescente', 'iper-anticipata', 'iper-posticipata', 'anticipata', 'posticipata', 'cantiere'].map(at), ['25,00', '75,00', '74,04', '25,96', '81,25', '18,75', '68,75']);
});
T.test('costante su 10 giorni: 0,1 al giorno; crescente: 25% nella prima metà; inizio: tutto il primo giorno', () => {
  M.Curves.shares(M.Curves.resolve('costante'), 10).forEach((x) => T.ok(Math.abs(x - 0.1) < 1e-12, 'costante ' + x));
  const q = M.Curves.shares(M.Curves.resolve('crescente'), 20);
  T.ok(Math.abs(q.slice(0, 10).reduce((a, b) => a + b, 0) - 0.25) < 1e-9, 'crescente prima metà');
  const i = M.Curves.shares(M.Curves.resolve('inizio'), 12);
  T.eq(i[0], 1); T.ok(i.slice(1).every((x) => x === 0), 'resto a zero');
  const f = M.Curves.shares(M.Curves.resolve('fine'), 12);
  T.eq(f[11], 1);
});
T.test('parte di una curva costante: ancora costante; quote iniziale e finale', () => {
  const p = M.Curves.portion(M.Curves.resolve('costante'), 0.5, 1);
  M.Curves.shares(p, 8).forEach((x) => T.ok(Math.abs(x - 0.125) < 1e-9, 'quota ' + x));
  const a = M.Curves.portion(M.Curves.resolve('acconto'), 0.5, 1);
  T.eq(a.start, 0);
  const s = M.Curves.portion(M.Curves.resolve('saldo'), 0.5, 1);
  T.ok(s.end > 10, 'il saldo pesa di più sul residuo: ' + s.end);
});
T.test('curva dimostrativa cv_cls su 20 giorni: stessi importi della 1.0', () => {
  const w = [3, 6, 10, 14, 17, 17, 14, 10, 6, 3]; const tot = w.reduce((a, b) => a + b, 0);
  const old = []; for (let i = 0; i < 20; i++) old.push(w[Math.min(9, Math.floor(((i + 0.5) / 20) * 10))]);
  const ot = old.reduce((a, b) => a + b, 0);
  const q = M.Curves.shares(M.Curves.resolve('cv_cls', M.Store.db), 20);
  old.forEach((x, i) => T.ok(Math.abs(x / ot * 12000 - q[i] * 12000) < 0.005, 'giorno ' + i));
  void tot;
});
T.test('curve della 1.0 e id vecchi riconosciuti', () => {
  T.eq(M.Curves.resolve('uniform').id, 'costante');
  T.eq(M.Curves.resolve('linear').id, 'costante');
  T.eq(M.Curves.resolve('start').id, 'inizio');
  T.eq(M.Curves.resolve('end').id, 'fine');
  T.eq(M.Curves.resolve('bell').points.length, 11);
});
