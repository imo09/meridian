/* meridian - indirizzi profondi: modulo, sottopagina e oggetto (es. #/programma/gantt?att=A1020) */
(function (M) {
  'use strict';

  /* per ogni modulo la vista che lo disegna e le sottopagine (la prima è la predefinita); views: vista per sottopagina */
  const ROUTES = {
    portafoglio: { view: 'portafoglio', subs: [] },
    programma: { view: 'attivita', subs: ['gantt', 'reticolo', 'schedulazione'], views: { gantt: 'attivita', reticolo: 'attivita', schedulazione: 'schedula' } },
    avanzamento: { view: 'avanzamento', subs: ['ciclo', 'inserimento', 'campo'] },
    controllo: { view: 'controllo', subs: ['ev', 'baseline', 'risultato', 'issue-rischi', 'soglie'] },
    costi: { view: 'costi', subs: ['sintesi', 'ricavi', 'curve', 'materiali', 'cashflow', 'contratto'] },
    risorse: { view: 'risorse', subs: ['profilo', 'assegnazioni', 'anagrafica'] },
    stampe: { view: 'stampe', subs: [] },
    struttura: { view: 'struttura', subs: ['eps', 'wbs', 'calendari', 'risorse', 'codici', 'curve', 'periodi', 'tavole', 'prezzi'] },
    scambio: { view: 'scambio', subs: ['export', 'import'] },
    amministrazione: { view: 'admin', subs: ['utenti', 'calcolo', 'dati', 'catalogo'], views: { catalogo: 'catalogo' } },
    impostazioni: { view: 'impostazioni', subs: ['aspetto', 'interfaccia', 'scorciatoie', 'gesti', 'guida', 'lessico'] },
    finestra: { view: 'finestra', subs: [], free: true }
  };

  /* vecchi indirizzi della 1.0 */
  const alias = {
    attivita: 'programma/gantt',
    schedula: 'programma/schedulazione',
    admin: 'amministrazione/utenti',
    catalogo: 'amministrazione/catalogo'
  };

  function parse(hash) {
    let h = String(hash || '').replace(/^#/, '').replace(/^\/+/, '');
    const q = h.indexOf('?');
    const qs = q >= 0 ? h.slice(q + 1) : '';
    if (q >= 0) h = h.slice(0, q);
    let parts = h.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (parts.length && alias[parts[0]]) parts = alias[parts[0]].split('/').concat(parts.slice(1));
    let mod = parts[0] || 'portafoglio';
    if (!ROUTES[mod]) mod = 'portafoglio';
    const R = ROUTES[mod];
    let sub = parts[1] || '';
    if (R.free) sub = sub || '';
    else if (!R.subs.includes(sub)) sub = R.subs[0] || '';
    const params = {};
    if (qs) qs.split('&').forEach((kv) => {
      if (!kv) return;
      const i = kv.indexOf('=');
      const k = i >= 0 ? kv.slice(0, i) : kv, v = i >= 0 ? kv.slice(i + 1) : '';
      try { params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { params[k] = v; }
    });
    return { mod, sub, params };
  }

  function build(o) {
    o = o || {};
    const mod = o.mod || 'portafoglio';
    const keys = Object.keys(o.params || {}).filter((k) => o.params[k] !== undefined && o.params[k] !== null && o.params[k] !== '');
    return '#/' + encodeURIComponent(mod) + (o.sub ? '/' + encodeURIComponent(o.sub) : '') + (keys.length ? '?' + keys.map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(o.params[k])).join('&') : '');
  }

  /* nome della vista (M.Views) che disegna un indirizzo */
  function view(r) { const R = ROUTES[r.mod] || ROUTES.portafoglio; return (R.views && R.views[r.sub]) || R.view; }

  M.Router = { ROUTES, parse, build, alias, view };
})(window.M = window.M || {});
