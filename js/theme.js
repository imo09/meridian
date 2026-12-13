/* meridian - tema: legge i valori attuali delle variabili dei colori, anche per le immagini esportate */
(function (M) {
  'use strict';
  const Theme = {
    /* valore attuale di una variabile, es. value('g-actual') */
    value(nome) { return getComputedStyle(document.documentElement).getPropertyValue('--' + nome).trim(); },
    /* sostituisce ogni var(--nome) con il suo valore: un SVG trasformato in immagine non vede le variabili della pagina */
    resolve(testo) { return String(testo).replace(/var\(--([a-z0-9-]+)\)/gi, (m, n) => Theme.value(n) || m); }
  };
  M.Theme = Theme;
})(window.M = window.M || {});
