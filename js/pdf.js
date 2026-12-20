/* meridian - libreria PDF caricata solo quando serve (pdf-lib e fontkit in js/vendor) e caratteri TTF statici per i PDF */
(function (M) {
  'use strict';
  const LIBS = ['js/vendor/pdf-lib.min.js', 'js/vendor/fontkit.umd.min.js'];
  const FONTS = { regular: 'SourceSans3-400.ttf', bold: 'SourceSans3-700.ttf', italic: 'SourceSans3-400i.ttf', title: 'SpaceGrotesk-700.ttf', mono: 'IBMPlexMono-400.ttf' };
  let loading = null;
  const bytes = {};

  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = () => res(); s.onerror = () => rej(new Error('Impossibile caricare ' + src));
      document.head.appendChild(s);
    });
  }

  const Pdf = {
    /* aggiunge i due script solo la prima volta; si risolve quando window.PDFLib e window.fontkit esistono */
    load() {
      if (window.PDFLib && window.fontkit) return Promise.resolve();
      if (!loading) loading = Promise.all(LIBS.map(script)).then(() => { if (!window.PDFLib || !window.fontkit) throw new Error('Libreria PDF non disponibile'); }).catch((e) => { loading = null; throw e; });
      return loading;
    },
    /* registra fontkit e incorpora i caratteri di fonts/pdf (sottoinsieme dei glifi usati) */
    async fonts(doc) {
      await Pdf.load();
      doc.registerFontkit(window.fontkit);
      const out = {};
      for (const [k, file] of Object.entries(FONTS)) {
        if (!bytes[file]) { const r = await fetch('fonts/pdf/' + file); if (!r.ok) throw new Error('Carattere ' + file + ' non trovato'); bytes[file] = await r.arrayBuffer(); }
        out[k] = await doc.embedFont(bytes[file], { subset: true });
      }
      return out;
    },
    FONTS
  };
  M.Pdf = Pdf;
})(window.M = window.M || {});
