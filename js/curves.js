/* meridian - libreria delle curve di distribuzione: forme normalizzate, preset, quote sui giorni lavorativi */
(function (M) {
  'use strict';
  const r2 = (x) => Math.round(x * 100) / 100;

  /* cumulata numerica di una densità su [0, 1] (regola dei trapezi, 2.000 passi) */
  function numCum(dens) {
    const N = 2000; const c = [0];
    for (let i = 1; i <= N; i++) c.push(c[i - 1] + (dens((i - 1) / N) + dens(i / N)) / 2);
    const tot = c[N];
    return (t) => { const x = Math.max(0, Math.min(1, t)) * N; const i = Math.floor(x); if (i >= N) return 1; return (c[i] + (c[i + 1] - c[i]) * (x - i)) / tot; };
  }
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const trap = (r) => { const h = 1 / (1 - r); return (t) => (t <= r ? (h * t * t) / (2 * r) : t <= 1 - r ? h * (r / 2 + t - r) : 1 - (h * (1 - t) * (1 - t)) / (2 * r)); };

  /* campiona F su n tratti: n + 1 valori da 0 a 100 */
  function sample(F, n) {
    n = n || 20;
    const p = []; for (let i = 0; i <= n; i++) p.push(r2(F(i / n) * 100));
    p[0] = 0; p[n] = 100;
    for (let i = 1; i <= n; i++) if (p[i] < p[i - 1]) p[i] = p[i - 1];
    return p;
  }

  const DEF = [
    ['costante', 'Costante (predefinita)', 'Stesso importo ogni giorno lavorativo', (t) => t],
    ['crescente', 'Lineare crescente', 'Poco all\'inizio, sempre di più verso la fine', (t) => t * t],
    ['decrescente', 'Lineare decrescente', 'Molto all\'inizio, sempre meno verso la fine', (t) => 2 * t - t * t],
    ['campana', 'Parabolica (a campana)', 'Picco a metà durata', (t) => 3 * t * t - 2 * t * t * t],
    ['iper-anticipata', 'Iperbolica anticipata', 'Concentrata subito dopo l\'inizio', (t) => Math.log(1 + 9 * t) / Math.log(10)],
    ['iper-posticipata', 'Iperbolica posticipata', 'Concentrata verso la fine', (t) => 1 - Math.log(1 + 9 * (1 - t)) / Math.log(10)],
    ['s', 'A S', 'Avvio lento, centro rapido, chiusura lenta', (t) => (sig(10 * (t - 0.5)) - sig(-5)) / (sig(5) - sig(-5))],
    ['anticipata', 'Anticipata (picco al 25%)', 'Picco nel primo quarto', numCum((t) => t * Math.pow(1 - t, 3))],
    ['posticipata', 'Posticipata (picco al 75%)', 'Picco nell\'ultimo quarto', numCum((t) => Math.pow(t, 3) * (1 - t))],
    ['triangolare', 'Triangolare', 'Sale fino a metà e poi scende', (t) => (t <= 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))],
    ['trapezio-20', 'Trapezoidale 20-60-20', 'Squadre che entrano ed escono', trap(0.2)],
    ['trapezio-10', 'Trapezoidale 10-80-10', 'Manodopera continua', trap(0.1)],
    ['cantiere', 'Cantiere tipico', 'Avvio lento, picco al 33%, coda lunga', numCum((t) => t * (1 - t) * (1 - t))],
    ['acconto', 'Acconto 30% e costante', 'Forniture: 30% al primo giorno, il resto costante', (t) => t, 30, 0],
    ['saldo', 'Costante con saldo 10% alla fine', 'Il 10% resta all\'ultimo giorno', (t) => t, 0, 10],
    ['inizio', 'Tutto all\'inizio', 'L\'intero importo al primo giorno lavorativo', (t) => t, 100, 0],
    ['fine', 'Tutto alla fine (a consegna)', 'L\'intero importo all\'ultimo giorno lavorativo', (t) => t, 0, 100]
  ];
  const PRESETS = DEF.map(([id, name, descr, F, start, end]) => ({ id, name, descr, F, start: start || 0, end: end || 0, points: sample(F, 20) }));
  const byId = (id) => PRESETS.find((p) => p.id === id) || null;

  /* curve della 1.0 a 10 pesi: si leggono con i pesi di allora, così i numeri non cambiano */
  const LEGACY = {
    bell: { name: 'Curva a S (campana)', w: [2, 5, 9, 14, 20, 20, 14, 9, 5, 2] },
    front: { name: 'Anticipata (1.0)', w: [20, 18, 15, 12, 10, 8, 7, 5, 3, 2] },
    back: { name: 'Posticipata (1.0)', w: [2, 3, 5, 7, 8, 10, 12, 15, 18, 20] }
  };
  function fromWeights(w) {
    const tot = w.reduce((a, b) => a + (Number(b) || 0), 0) || 1;
    const p = [0]; let s = 0;
    w.forEach((x) => { s += Number(x) || 0; p.push(r2((s / tot) * 100)); });
    p[p.length - 1] = 100;
    return p;
  }
  const norm = (c, extra) => Object.assign({ start: 0, end: 0 }, c, extra || {}, { points: (c.points || [0, 100]).slice() });

  /* cumulata della parte restante (0 ... 100) alla frazione t della durata: interpolazione lineare dei punti */
  function cumulative(curve, t) {
    const p = curve.points; const n = p.length - 1;
    if (t <= 0) return 0; if (t >= 1) return 100;
    const x = t * n; const i = Math.floor(x);
    return p[i] + (p[i + 1] - p[i]) * (x - i);
  }

  /* qualsiasi riferimento → { id, name, kind, start, end, points } */
  function resolve(ref, db) {
    if (ref && typeof ref === 'object' && !Array.isArray(ref)) {
      if (ref.points) return norm(ref, { kind: ref.kind || 'mano', name: ref.name || 'Personalizzata' });
      if (ref.id) return Object.assign(resolve(ref.id, db), ref.mode ? { mode: ref.mode, dataDate: ref.dataDate } : {});
    }
    if (Array.isArray(ref)) return { id: null, kind: 'mano', name: 'Personalizzata', start: 0, end: 0, points: fromWeights(ref) };
    let id = ref || 'costante';
    if (id === 'uniform' || id === 'linear') id = 'costante';
    if (id === 'start') id = 'inizio';
    if (id === 'end') id = 'fine';
    const pr = byId(id);
    if (pr) return { id: pr.id, kind: 'preset', name: pr.name, start: pr.start, end: pr.end, points: pr.points.slice() };
    if (LEGACY[id]) return { id, kind: 'preset', name: LEGACY[id].name, start: 0, end: 0, points: fromWeights(LEGACY[id].w), legacy: true };
    const c = ((db && db.curves) || []).find((x) => x.id === id);
    if (c) return { id: c.id, kind: 'libreria', name: c.name, start: Number(c.start) || 0, end: Number(c.end) || 0, points: c.points ? c.points.slice() : fromWeights(c.w || [1]) };
    const k = byId('costante');
    return { id: 'costante', kind: 'preset', name: k.name, start: 0, end: 0, points: k.points.slice() };
  }

  /* quote dei giorni lavorativi 0 ... n-1, somma 1 */
  function shares(curve, n) {
    if (n <= 0) return [];
    const c = curve.points ? curve : resolve(curve);
    const st = Math.max(0, Number(c.start) || 0), en = Math.max(0, Number(c.end) || 0);
    const rest = Math.max(0, 100 - st - en) / 100;
    const out = [];
    for (let i = 0; i < n; i++) out.push(((cumulative(c, (i + 1) / n) - cumulative(c, i / n)) / 100) * rest);
    out[0] += st / 100; out[n - 1] += en / 100;
    const tot = out.reduce((a, b) => a + b, 0);
    if (tot > 0 && Math.abs(tot - 1) > 1e-12) for (let i = 0; i < n; i++) out[i] /= tot;
    return out;
  }

  /* la parte della curva tra le frazioni di durata a e b, rinormalizzata a 100 */
  function portion(curve, a, b) {
    const c = curve.points ? curve : resolve(curve);
    a = Math.max(0, Math.min(1, a)); b = Math.max(a, Math.min(1, b === undefined ? 1 : b));
    const st = a === 0 ? Number(c.start) || 0 : 0, en = b === 1 ? Number(c.end) || 0 : 0;
    const restW = (100 - (Number(c.start) || 0) - (Number(c.end) || 0)) / 100;
    const ca = cumulative(c, a), cb = cumulative(c, b);
    const mid = (cb - ca) * restW;
    const tot = st + en + mid;
    const n = 20; const pts = [];
    for (let i = 0; i <= n; i++) pts.push(cb > ca ? r2(((cumulative(c, a + ((b - a) * i) / n) - ca) / (cb - ca)) * 100) : r2((i / n) * 100));
    pts[0] = 0; pts[n] = 100;
    if (tot <= 0) return { id: null, kind: 'mano', name: c.name, start: 0, end: 0, points: pts };
    return { id: null, kind: 'mano', name: c.name, start: r2((st / tot) * 100), end: r2((en / tot) * 100), points: pts };
  }

  /* ricampiona una curva su n tratti */
  function resample(curve, n) { const c = curve.points ? curve : resolve(curve); return Object.assign({}, c, { points: sample((t) => cumulative(c, t) / 100, n) }); }

  M.Curves = { PRESETS, LEGACY, sample, resolve, shares, portion, cumulative, fromWeights, resample, byId };
})(window.M = window.M || {});
