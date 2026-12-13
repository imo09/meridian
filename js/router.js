/* meridian - indirizzi profondi: modulo, sottopagina e oggetto, es. #/programma/gantt?att=A1020 */
(function (M) {
  'use strict';

  /* per ogni modulo la vista che lo disegna e le sottopagine (la prima è la predefinita) */
  const ROUTES = {
    portafoglio: { view: 'portafoglio', subs: [] },
    programma: { view: 'attivita', subs: ['gantt', 'reticolo', 'schedulazione'], views: { schedulazione: 'schedula' } },
    avanzamento: { view: 'avanzamento', subs: ['ciclo', 'inserimento', 'campo'] },
    controllo: { view: 'controllo', subs: ['ev', 'baseline', 'risultato', 'issue-rischi', 'soglie'] },
    costi: { view: 'costi', subs: ['sintesi', 'ricavi', 'curve', 'materiali', 'cashflow', 'contratto'] },
    risorse: { view: 'risorse', subs: ['profilo', 'assegnazioni', 'anagrafica'] },
    stampe: { view: 'stampe', subs: [] },
    struttura: { view: 'struttura', subs: ['eps', 'wbs', 'calendari', 'risorse', 'codici', 'curve', 'periodi', 'tavole', 'prezzi'] },
    scambio: { view: 'scambio', subs: ['export', 'import'] },
    amministrazione: { view: 'admin', subs: ['utenti', 'calcolo', 'dati', 'catalogo'], views: { catalogo: 'catalogo' } },
    impostazioni: { view: 'impostazioni', subs: ['aspetto', 'interfaccia', 'scorciatoie', 'gesti', 'guida', 'lessico'] },
    finestra: { view: 'finestra', subs: null }
  };

  /* vecchi indirizzi della 1.0 */
  const alias = {
    attivita: 'programma/gantt',
    schedula: 'programma/schedulazione',
    admin: 'amministrazione/utenti',
    catalogo: 'amministrazione/catalogo'
  };

  function parse(hash) {
    const h = String(hash || '').replace(/^#\/?/, '');
    const q = h.indexOf('?');
    const path = (q >= 0 ? h.slice(0, q) : h).split('/').filter(Boolean).map((x) => decodeURIComponent(x));
    const params = {};
    if (q >= 0) new URLSearchParams(h.slice(q + 1)).forEach((v, k) => { params[k] = v; });
    let mod = path[0] || '', sub = path[1] || '';
    if (alias[mod]) { const a = alias[mod].split('/'); mod = a[0]; sub = a[1] || ''; }
    if (!ROUTES[mod]) { mod = 'portafoglio'; sub = ''; }
    const subs = ROUTES[mod].subs;
    if (subs && !subs.includes(sub)) sub = subs[0] || '';
    return { mod, sub, params };
  }

  function build(r) {
    r = r || {};
    const params = r.params || {};
    const keys = Object.keys(params).filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '');
    const qs = keys.map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
    return '#/' + (r.mod || 'portafoglio') + (r.sub ? '/' + encodeURIComponent(r.sub) : '') + (qs ? '?' + qs : '');
  }

  /* nome della vista in M.Views che disegna l'indirizzo */
  function view(r) {
    const R = ROUTES[r.mod] || ROUTES.portafoglio;
    return (R.views && R.views[r.sub]) || R.view;
  }

  M.Router = { ROUTES, parse, build, alias, view };
})(window.M = window.M || {});
