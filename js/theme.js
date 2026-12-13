/* meridian - colori del tema: legge le variabili CSS e le risolve nei disegni esportati come immagine */
(function (M) {
  'use strict';
  const Theme = {
    /* valore attuale di una variabile, es. value('g-actual') */
    value(nome) { return getComputedStyle(document.documentElement).getPropertyValue('--' + String(nome).replace(/^--/, '')).trim(); },
    /* sostituisce ogni var(--nome) con il valore attuale: un SVG trasformato in immagine non vede le variabili della pagina */
    resolve(testo) { return String(testo).replace(/var\(--([a-zA-Z0-9_-]+)\)/g, (m, n) => Theme.value(n) || m); }
  };
  M.Theme = Theme;
})(window.M = window.M || {});
