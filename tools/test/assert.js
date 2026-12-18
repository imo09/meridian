/* meridian - mini libreria di test, caricata nella pagina dell'app */
(function () {
  'use strict';
  const casi = [];
  const T = {
    test(nome, fn) { casi.push({ nome, fn }); },
    eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg ? msg + ': ' : '') + 'atteso ' + JSON.stringify(b) + ', ottenuto ' + JSON.stringify(a)); },
    ok(v, msg) { if (!v) throw new Error(msg || 'condizione falsa'); },
    reset() { M.Store.reset(); M.Store.ui.sel = null; },
    async run() {
      const esiti = [];
      for (const c of casi) {
        try { T.reset(); await c.fn(); esiti.push({ nome: c.nome, ok: true }); }
        catch (e) { esiti.push({ nome: c.nome, ok: false, err: e.message }); }
      }
      return esiti;
    }
  };
  window.T = T;
})();
