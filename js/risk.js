/* meridian - issue e rischi quantificati: valore atteso, riserva per rischi, costo a vita intera con rischi, anteprima what-if dei tempi */
(function (M) {
  'use strict';

  /* i rischi hanno un tipo (minaccia o opportunità), gli issue no */
  const isRisk = (x) => !!x && (x.type === 'minaccia' || x.type === 'opportunità');
  const isOpen = (x) => x.status !== 'Chiuso';
  const imp = (x) => x.impact || {};

  /* valore atteso economico: impatto × probabilità / 100 per i rischi, impatto per gli issue (certi); negativo per le opportunità (risparmi) */
  function expected(x) {
    const cost = Number(imp(x).cost) || 0;
    const v = isRisk(x) ? (cost * (Number(x.prob) || 0)) / 100 : cost;
    return x.type === 'opportunità' ? -v : v;
  }
  /* elementi accesi e aperti (issue e rischi) */
  const active = (p) => (p.issues || []).concat(p.risks || []).filter((x) => x.on && isOpen(x));
  /* riserva: somma dei valori attesi degli elementi accesi e aperti */
  function reserve(p) { return active(p).reduce((t, x) => t + expected(x), 0); }
  function eacWithRisk(p, ctx) { return ((ctx && ctx.ev && ctx.ev.EAC) || 0) + reserve(p); }
  /* vero se ha almeno un impatto (giorni o euro) */
  function quantified(x) { return !!(Number(imp(x).days) || Number(imp(x).cost)); }

  M.Risk = { isRisk, isOpen, expected, active, reserve, eacWithRisk, quantified };
})(window.M = window.M || {});
