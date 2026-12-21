/* meridian - indirizzi profondi: modulo, sottopagina e oggetto, es. #/programma/gantt?att=A1020 */
(function (M) {
  'use strict';

  /* per ogni modulo la vista che lo disegna e le sottopagine (la prima è la predefinita);
     label è l'etichetta nella barra laterale, ready dice se la pagina ha già una vista (le voci con ready false non compaiono) */
  const ROUTES = {
    portafoglio: { view: 'portafoglio', label: 'Portafoglio', ready: true, subs: [] },
    programma: { view: 'attivita', label: 'Programma', ready: true, subs: ['gantt', 'reticolo', 'schedulazione'], views: { schedulazione: 'schedula' },
      pages: { gantt: { label: 'Gantt' }, reticolo: { label: 'Reticolo' }, schedulazione: { label: 'Schedulazione' } } },
    avanzamento: { view: 'avanzamento', label: 'Avanzamento', ready: true, subs: ['ciclo', 'inserimento', 'campo'],
      pages: { ciclo: { label: 'Ciclo del mese' }, inserimento: { label: 'Inserimento e approvazioni' }, campo: { label: 'Modulo da campo' } } },
    controllo: { view: 'controllo', label: 'Controllo', ready: true, subs: ['ev', 'baseline', 'risultato', 'issue-rischi', 'soglie'],
      pages: { ev: { label: 'Earned Value' }, baseline: { label: '{baseline}' }, risultato: { label: '{result}' }, 'issue-rischi': { label: '{issue} e rischi' }, soglie: { label: 'Soglie' } } },
    costi: { view: 'costi', label: 'Costi e ricavi', ready: true, subs: ['sintesi', 'ricavi', 'curve', 'materiali', 'cashflow', 'contratto'],
      pages: { sintesi: { label: 'Sintesi' }, ricavi: { label: 'Ricavi e SIL' }, curve: { label: 'Curve economiche' }, materiali: { label: 'Materiali' }, cashflow: { label: 'Cash flow' }, contratto: { label: 'Contratto e varianti' } } },
    risorse: { view: 'risorse', label: 'Risorse', ready: true, subs: ['profilo', 'assegnazioni', 'anagrafica'],
      pages: { profilo: { label: 'Profilo di utilizzo' }, assegnazioni: { label: 'Assegnazioni' }, anagrafica: { label: 'Anagrafica (RBS)' } } },
    stampe: { view: 'stampe', label: 'Stampe', ready: true, subs: [] },
    struttura: { view: 'struttura', label: 'Struttura', ready: true, subs: ['eps', 'wbs', 'calendari', 'risorse', 'codici', 'curve', 'periodi', 'tavole', 'prezzi'],
      pages: { eps: { label: 'EPS e OBS' }, wbs: { label: '{project} e {wbs}' }, calendari: { label: 'Calendari' }, risorse: { label: 'Risorse e ruoli' }, codici: { label: 'Codici e campi' }, curve: { label: 'Curve e conti' }, periodi: { label: 'Periodi finanziari' }, tavole: { label: 'Registro tavole' }, prezzi: { label: 'Elenco prezzi' } } },
    scambio: { view: 'scambio', label: 'Scambio dati', ready: true, subs: ['export', 'import', 'assistente'], views: { assistente: 'assistente' },
      pages: { export: { label: 'Esporta' }, import: { label: 'Importa' }, assistente: { label: 'Assistente IA' } } },
    amministrazione: { view: 'admin', label: 'Amministrazione', ready: true, subs: ['utenti', 'calcolo', 'dati', 'catalogo'], views: { catalogo: 'catalogo' },
      pages: { utenti: { label: 'Utenti e permessi' }, calcolo: { label: 'Calcolo e regole' }, dati: { label: 'Dati e backup' }, catalogo: { label: 'Catalogo info' } } },
    impostazioni: { view: 'impostazioni', label: 'Impostazioni', ready: true, subs: ['aspetto', 'interfaccia', 'scorciatoie', 'gesti', 'guida', 'lessico'],
      pages: { aspetto: { label: 'Aspetto' }, interfaccia: { label: 'Interfaccia' }, scorciatoie: { label: 'Scorciatoie' }, gesti: { label: 'Gesti' }, guida: { label: 'Guida', ready: false }, lessico: { label: 'Lessico' } } },
    finestra: { view: 'finestra', label: 'Finestra separata', ready: false, subs: null }
  };

  /* etichetta e stato di un modulo o di una sottopagina */
  function label(mod, sub) {
    const R = ROUTES[mod];
    if (!R) return '';
    const f = (t) => (M.Lex ? M.Lex.fill(t) : t);
    if (!sub) return f(R.label);
    return f(((R.pages || {})[sub] || {}).label || sub);
  }
  function ready(mod, sub) {
    const R = ROUTES[mod];
    if (!R || R.ready === false) return false;
    if (!sub) return true;
    const pg = (R.pages || {})[sub];
    return !!pg && pg.ready !== false;
  }
  /* sottopagine pronte di un modulo, nell'ordine */
  function subsReady(mod) { return ((ROUTES[mod] || {}).subs || []).filter((s) => ready(mod, s)); }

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

  M.Router = { ROUTES, parse, build, alias, view, label, ready, subsReady };
})(window.M = window.M || {});
