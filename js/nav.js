/* meridian - barra laterale: riquadri e voci dei moduli */
(function (M) {
  'use strict';

  /* riquadri della barra laterale: id, titolo e voci (modulo, icona); etichette da M.Router */
  const BOXES = [
    { id: 'lavori', title: 'Lavori', items: [['portafoglio', 'grid']] },
    { id: 'progetto', title: 'Progetto aperto', items: [['programma', 'bars'], ['avanzamento', 'refresh'], ['controllo', 'gauge'], ['costi', 'euro'], ['risorse', 'users'], ['stampe', 'print']] },
    { id: 'config', title: 'Configurazione', items: [['struttura', 'tree'], ['scambio', 'exchange'], ['amministrazione', 'cog']] }
  ];

  /* voci pronte di un riquadro: { mod, icon, label } */
  function items(box) {
    return box.items.filter(([mod]) => M.Router.ready(mod)).map(([mod, icon]) => ({ mod, icon, label: M.Router.label(mod) }));
  }

  M.Nav = { BOXES, items };
})(window.M = window.M || {});
