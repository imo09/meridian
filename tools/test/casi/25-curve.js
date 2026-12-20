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
/* curve previsionali su attività, risorse e costi (T-93) */
const miniPV = (a, r) => { const b = new Map(); M.Costs.plannedSpread({ activities: [a], calId: M.Store.P().calId }, { acts: { [a.id]: r } }, M.Store.db, undefined, b); return b; };
T.test('riga da 10.000,00 € con "Tutto alla fine": tutto nel periodo dell\'ultimo giorno', () => {
  const p = M.Store.P(); const a0 = p.activities.find((x) => !x.as && x.type === 'task' && p.sched.acts[x.id]);
  const a = Object.assign(M.U.clone(a0), { assign: [], costs: [{ id: 'c1', qty: 1, unit: 10000, curve: 'fine' }] });
  const r = p.sched.acts[a.id];
  const b = miniPV(a, r);
  const cal = M.Store.cal(a.calId || p.calId) || M.CPM.DEFAULT_CAL;
  const last = M.Cal.prevWorkEnd(cal, r.ef) - 1;
  T.eq([...b.keys()], [M.U.monthKey(last)]);
  T.ok(Math.abs(b.get(M.U.monthKey(last)) - 10000) < 1e-6, 'importo');
});
T.test('cambiare curva non cambia il totale dell\'attività', () => {
  const p = M.Store.P(); const a0 = p.activities.find((x) => (x.costs || []).length && p.sched.acts[x.id]);
  const tot = (ref) => { const a = M.U.clone(a0); a.curve = ref; (a.assign || []).forEach((x) => { x.curve = 'attivita'; }); (a.costs || []).forEach((l) => { l.curve = 'attivita'; delete l.dist; }); let s = 0; miniPV(a, p.sched.acts[a.id]).forEach((v) => { s += v; }); return s; };
  const t1 = tot('costante'), t2 = tot('campana'), t3 = tot('fine');
  T.ok(Math.abs(t1 - t2) < 1e-6 && Math.abs(t1 - t3) < 1e-6, t1 + ' ' + t2 + ' ' + t3);
  T.ok(t1 > 0, 'budget');
});
T.test('attività in corso: il residuo segue la parte della curva dopo la data date', () => {
  const S = M.Store; const p = S.P(); const a = p.activities.find((x) => x.as && !x.af && p.sched.acts[x.id]);
  const r = p.sched.acts[a.id];
  const c1 = M.Costs.residualCurve(S.db, p, Object.assign({}, a, { curve: 'costante' }), r, 'attivita');
  M.Curves.shares(c1, 9).forEach((x) => T.ok(Math.abs(x - 1 / 9) < 1e-9, 'costante sul residuo resta costante'));
  const cal = S.cal(a.calId || p.calId) || M.CPM.DEFAULT_CAL; const as = M.U.dnOf(a.as), DD = M.U.dnOf(p.dataDate);
  const f = M.Cal.between(cal, as, DD + 1) / M.Cal.between(cal, as, r.ef);
  const c2 = M.Costs.residualCurve(S.db, p, Object.assign({}, a, { curve: 'crescente' }), r, 'attivita');
  const exp = M.Curves.portion(M.Curves.resolve('crescente'), f, 1);
  T.eq(c2.points, exp.points);
  const days = []; M.Costs.spread(1000, Math.max(r.rs || r.es, DD + 1), r.ef, cal, c2, (d) => days.push(d));
  T.ok(days.length && days.every((d) => d > DD), 'nessun importo prima della data date');
});
T.test('righe nuove "Come l\'attività" e curva salvata con un\'immissione', () => {
  const S = M.Store; const p = S.P(); const a = p.activities.find((x) => (x.costs || []).length);
  S.ui.sel = a.id; const n0 = (S.P().log || []).length;
  M.Views.detail.setCurve('act', -1, 'campana');
  T.eq(S.P().activities.find((x) => x.id === a.id).curve, 'campana');
  T.eq(S.P().log.length, n0 + 1);
  T.ok(/Curva attività .*Parabolica/.test(S.P().log[S.P().log.length - 1].label), S.P().log[S.P().log.length - 1].label);
  M.Views.detail.setCurve('cl', 0, 'attivita');
  const l = S.P().activities.find((x) => x.id === a.id).costs[0];
  T.eq([l.curve, l.dist], ['attivita', undefined]);
  T.eq(M.Costs.totalCurve(S.db, S.P().activities.find((x) => x.id === a.id), l.curve, l.dist).id, 'campana');
});
