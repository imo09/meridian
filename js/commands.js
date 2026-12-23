/* meridian - elenco dei comandi: azioni di M.Keys e comandi senza scorciatoia, per la ricerca e i menu */
(function (M) {
  'use strict';
  const extra = [];

  /* va alla pagina se serve, poi esegue fn dopo il disegno */
  function goThen(mod, sub, fn) {
    const r = M.App.route();
    if (r.mod === mod && (!sub || r.sub === sub)) { fn(); return; }
    window.addEventListener('hashchange', () => setTimeout(fn, 0), { once: true });
    M.App.go(mod, sub);
  }

  const Commands = {
    goThen,
    /* c: { id, label, run, keys (id dell'azione di M.Keys o ''), when } */
    add(c) { const i = extra.findIndex((x) => x.id === c.id); if (i >= 0) extra[i] = c; else extra.push(c); return c; },
    list() {
      const keys = M.Keys.list().filter((a) => !a.hidden).map((a) => ({ id: a.id, label: a.label, keys: a.id, when: a.when, run: a.run }));
      return keys.concat(extra.map((c) => Object.assign({ keys: '', when: () => true }, c)));
    },
    get(id) { return Commands.list().find((c) => c.id === id) || null; },
    /* esegue un comando; le azioni di M.Keys ricevono un evento vuoto */
    run(id) { const c = Commands.get(id); if (!c) return false; c.run({}); return true; }
  };

  const A = (name) => () => { if (M.A[name]) M.A[name](); };
  Commands.add({ id: 'cmdNewProject', get label() { return M.L('projNew'); }, run: () => goThen('portafoglio', '', A('newProject')) });
  Commands.add({ id: 'cmdAddAct', label: 'Nuova attività', run: () => goThen('programma', 'gantt', A('addAct')) });
  Commands.add({ id: 'cmdSaveBaseline', get label() { return 'Salva ' + M.Lex.low(M.L('baseline')); }, run: () => goThen('controllo', 'baseline', A('saveBaseline')) });
  Commands.add({ id: 'cmdTraceExport', label: 'Esporta catena della Traccia', run: () => goThen('programma', 'gantt', A('traceExport')) });
  Commands.add({ id: 'cmdMonitor', label: 'Monitora soglie', run: () => goThen('controllo', 'soglie', A('monitorTh')) });
  Commands.add({ id: 'cmdCycleCopy', label: 'Copia datata in BKG', run: () => goThen('avanzamento', 'ciclo', A('cycleCopy')) });
  M.Router.subsReady('impostazioni').forEach((s) => Commands.add({ id: 'cmdSet_' + s, label: 'Apri impostazioni: ' + M.Router.label('impostazioni', s), run: () => M.App.go('impostazioni', s) }));

  M.Commands = Commands;
})(window.M = window.M || {});
