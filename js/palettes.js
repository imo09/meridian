/* meridian - le cinque palette del marchio (docs/v2/riferimenti/palette.md, sezioni 2 e 3): unico file con i valori dei colori */
(function (M) {
  'use strict';

  /* variabili della palette funzionale che alcune palette adattano (sezione 3) */
  const ADATTA = ['g-sub', 'g-crit-2'];

  const list = {
    meridiana: {
      name: 'Meridiana', desc: 'Inchiostro e arancio',
      vars: { 'top': '#141B2D', 'top-fg': '#E6E9EF', 'top-muted': '#9AA3B5', 'top-2': '#222C43', 'top-line': '#36415C', 'primary': '#141B2D', 'primary-fg': '#FFFFFF', 'primary-hover': '#222C43', 'accent': '#F26A1B', 'accent-fg': '#141B2D', 'accent-light': '#F26A1B', 'bg': '#F7F5F0', 'surface': '#FFFFFF', 'line': '#E4DFD6', 'line-2': '#EFEBE4', 'head': '#F5F2EC', 'fg': '#1B2230', 'muted': '#5E6675', 'rail-bg': '#F2EFE9', 'on-bg': '#FDEBDD', 'on-fg': '#9A3D07', 'bar': '#F26A1B', 'dd': '#F26A1B', 'dd-label': '#F26A1B', 'dd-label-fg': '#141B2D', 'summary': '#141B2D', 'sel': '#FDF3EA', 'focus': '#D85A10' }
    },
    terracotta: {
      name: 'Terracotta', desc: 'Terracotta e ocra',
      vars: { 'top': '#2A1F1A', 'top-fg': '#F1EBE1', 'top-muted': '#BBA998', 'top-2': '#3A2C25', 'top-line': '#544237', 'primary': '#B4472C', 'primary-fg': '#FFFFFF', 'primary-hover': '#963A24', 'accent': '#D9A23F', 'accent-fg': '#2A1F1A', 'accent-light': '#B4472C', 'bg': '#F1EBE1', 'surface': '#FFFDF9', 'line': '#E0D5C4', 'line-2': '#EBE3D6', 'head': '#F7F2EA', 'fg': '#2B2420', 'muted': '#6E625A', 'rail-bg': '#EBE3D6', 'on-bg': '#F5E1D8', 'on-fg': '#8E3721', 'bar': '#B4472C', 'dd': '#B4472C', 'dd-label': '#B4472C', 'dd-label-fg': '#FFFFFF', 'summary': '#2A1F1A', 'sel': '#F8EBE4', 'focus': '#B4472C' }
    },
    petrolio: {
      name: 'Petrolio', desc: 'Petrolio e lime',
      vars: { 'top': '#072C33', 'top-fg': '#E3F0EF', 'top-muted': '#8FB0B2', 'top-2': '#0D3C44', 'top-line': '#1F5961', 'primary': '#0E5F69', 'primary-fg': '#FFFFFF', 'primary-hover': '#0B4D55', 'accent': '#C4E538', 'accent-fg': '#072C33', 'accent-light': '#5E8A0E', 'bg': '#EEF3F2', 'surface': '#FFFFFF', 'line': '#D3DFDD', 'line-2': '#E4ECEA', 'head': '#F4F8F7', 'fg': '#0F2328', 'muted': '#55686B', 'rail-bg': '#E6EEED', 'on-bg': '#E1EFEE', 'on-fg': '#0B4F57', 'bar': '#0E5F69', 'dd': '#0E5F69', 'dd-label': '#C4E538', 'dd-label-fg': '#072C33', 'summary': '#072C33', 'sel': '#E7F3F2', 'focus': '#5E8A0E' }
    },
    cantiere: {
      name: 'Cantiere', desc: 'Grafite e giallo',
      vars: { 'top': '#1F2124', 'top-fg': '#F2F1EE', 'top-muted': '#A7A9AB', 'top-2': '#2D3034', 'top-line': '#44484D', 'primary': '#1F2124', 'primary-fg': '#FFFFFF', 'primary-hover': '#2D3034', 'accent': '#FFC20E', 'accent-fg': '#1F2124', 'accent-light': '#B07D00', 'bg': '#ECEAE5', 'surface': '#FFFFFF', 'line': '#D7D3CB', 'line-2': '#E6E3DD', 'head': '#F4F2EE', 'fg': '#1F2124', 'muted': '#5C6670', 'rail-bg': '#E4E1DB', 'on-bg': '#1F2124', 'on-fg': '#FFC20E', 'bar': '#FFC20E', 'dd': '#1F2124', 'dd-label': '#FFC20E', 'dd-label-fg': '#1F2124', 'summary': '#1F2124', 'sel': '#FFF6D6', 'focus': '#B07D00', 'g-sub': '#F08A24' }
    },
    indaco: {
      name: 'Indaco', desc: 'Indaco e menta',
      vars: { 'top': '#1E1B4B', 'top-fg': '#E9E8F7', 'top-muted': '#A3A1C9', 'top-2': '#2B2768', 'top-line': '#433E8C', 'primary': '#4F46E5', 'primary-fg': '#FFFFFF', 'primary-hover': '#4338CA', 'accent': '#2DD4A7', 'accent-fg': '#1E1B4B', 'accent-light': '#0F9F7E', 'bg': '#F4F4FA', 'surface': '#FFFFFF', 'line': '#DFDEEE', 'line-2': '#EBEAF5', 'head': '#F7F7FC', 'fg': '#1A1833', 'muted': '#5E5C78', 'rail-bg': '#ECECF6', 'on-bg': '#ECEBFD', 'on-fg': '#3F37C9', 'bar': '#4F46E5', 'dd': '#0F9F7E', 'dd-label': '#2DD4A7', 'dd-label-fg': '#1E1B4B', 'summary': '#1E1B4B', 'sel': '#F0EFFD', 'focus': '#4F46E5', 'g-crit-2': '#C0267E' }
    }
  };

  let attuale = 'meridiana';

  /* applica una palette senza ricaricare: variabili, colore del browser, favicon */
  function apply(chiave) {
    const k = list[chiave] ? chiave : 'meridiana';
    const pal = list[k], root = document.documentElement;
    Object.keys(pal.vars).forEach((n) => root.style.setProperty('--' + n, pal.vars[n]));
    ADATTA.forEach((n) => { if (!(n in pal.vars)) root.style.removeProperty('--' + n); });
    attuale = k;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', pal.vars.top);
    if (M.Brand && M.Theme) {
      const svg = M.Theme.resolve(M.Brand.mark(64, 'tile')).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      let ico = document.getElementById('fav-palette');
      if (!ico) {
        ico = document.createElement('link');
        ico.id = 'fav-palette'; ico.rel = 'icon'; ico.type = 'image/svg+xml';
        const prima = document.querySelector('link[rel="icon"]');
        if (prima) prima.remove();
        document.head.appendChild(ico);
      }
      ico.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
    }
    try {
      localStorage.setItem('meridian.palette', k);
      if (M.Store && M.Store.db) localStorage.setItem('meridian.splash', M.Store.pref('splash') === false ? '0' : '1');
    } catch (e) { /* */ }
    return k;
  }

  function current() { return attuale; }

  M.Palettes = { list, apply, current };
})(window.M = window.M || {});
