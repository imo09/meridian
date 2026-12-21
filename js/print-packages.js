/* meridian - pacchetti di stampa: selezioni del Centro stampe salvate, comuni a tutti i progetti, con i sei predefiniti modificabili e ripristinabili */
(function (M) {
  'use strict';
  const U = M.U;
  const S = () => M.Store;

  const I = (printable, title, paper, orient, opts) => ({ printable, title, paper, orient, opts: opts || {} });
  /* i sei pacchetti predefiniti (stampe.md, sezione 4) */
  const BUILTIN = [
    { id: 'pkg-mensile', name: 'Report mensile di avanzamento', builtIn: true, pageTemplateId: 'tpl-std-o', output: 'unico', toc: true, embedData: false,
      items: [I('sintesi', 'Sintesi del progetto', 'A4', 'portrait'), I('gantt', 'Programma completo', 'A3', 'landscape', { focusId: 'full', baseline: true, fitPages: 1, legend: true }), I('critico', 'Percorso critico', 'A4', 'landscape', { paths: 3 }), I('scostamenti', 'Scostamenti sulla fine', 'A4', 'portrait', { only: true }), I('ev', 'Earned Value', 'A4', 'landscape'), I('cashflow', 'Cash flow e SIL', 'A4', 'landscape'), I('issue', 'Issue log', 'A4', 'landscape', { all: false }), I('rischi', 'Registro dei rischi', 'A4', 'landscape', { all: false }), I('risultato', 'Risultato di commessa', 'A4', 'portrait')] },
    { id: 'pkg-lookahead', name: 'Look-ahead di cantiere', builtIn: true, pageTemplateId: 'tpl-gantt-a3', output: 'unico', toc: false, embedData: false,
      items: [I('lookahead', 'Look-ahead 4 settimane', 'A3', 'landscape', { weeks: '4' }), I('avanzamento', 'Avanzamento del periodo', 'A4', 'landscape')] },
    { id: 'pkg-committente', name: 'Programma per il committente', builtIn: true, pageTemplateId: 'tpl-cliente', output: 'unico', toc: false, embedData: false,
      items: [I('gantt', 'Programma lavori', 'A3', 'landscape', { focusId: 'full', summary: true, baseline: true, fitPages: 1, legend: true }), I('critico', 'Percorso critico', 'A4', 'landscape', { paths: 2 }), I('sintesi', 'Sintesi del progetto', 'A4', 'portrait')] },
    { id: 'pkg-registri', name: 'Registri', builtIn: true, pageTemplateId: 'tpl-std-o', output: 'separati', toc: false, embedData: false,
      items: [I('issue', 'Issue log', 'A4', 'landscape', { all: true }), I('rischi', 'Registro dei rischi', 'A4', 'landscape', { all: true }), I('tavole', 'Registro tavole', 'A4', 'portrait')] },
    { id: 'pkg-risultato', name: 'Risultato di commessa', builtIn: true, pageTemplateId: 'tpl-std-v', output: 'unico', toc: true, embedData: false,
      items: [I('risultato', 'Risultato di commessa', 'A4', 'portrait'), I('costi', 'Costi per WBS', 'A4', 'landscape', { dim: 'wbs' }), I('cashflow', 'Cash flow e SIL', 'A4', 'landscape'), I('rischi', 'Registro dei rischi', 'A4', 'landscape', { all: false })] },
    { id: 'pkg-qualita', name: 'Controllo del programma', builtIn: true, pageTemplateId: 'tpl-std-v', output: 'unico', toc: true, embedData: false,
      items: [I('qualita', 'Controlli di qualità', 'A4', 'portrait'), I('critico', 'Percorso critico', 'A4', 'landscape', { paths: 3 }), I('scostamenti', 'Scostamenti sulla fine', 'A4', 'portrait', { only: true })] }
  ];
  const KEYS = ['name', 'pageTemplateId', 'output', 'toc', 'embedData', 'items'];

  /* aggiunge i predefiniti mancanti (stesso id) senza toccare quelli modificati; restituisce quanti ne ha aggiunti */
  function ensure(db) {
    if (!db) return 0;
    db.printPackages = db.printPackages || [];
    let n = 0;
    BUILTIN.forEach((p) => { if (!db.printPackages.some((x) => x.id === p.id)) { db.printPackages.push(U.clone(p)); n++; } });
    return n;
  }
  const dbOf = (db) => db || S().db;
  function list(db) { return (dbOf(db).printPackages || []).slice(); }
  function get(id, db) { return list(db).find((p) => p.id === id) || null; }
  const original = (id) => BUILTIN.find((p) => p.id === id) || null;
  /* un predefinito è modificato se differisce dall'originale nei campi salvati */
  function modified(p) { const o = p && original(p.id); if (!o || !p.builtIn) return false; return KEYS.some((k) => JSON.stringify(p[k]) !== JSON.stringify(o[k])); }
  /* salva (sostituisce per id oppure aggiunge) */
  function save(pkg, db) {
    db = dbOf(db); ensure(db);
    const p = U.clone(pkg); if (!p.id) p.id = U.uid('pkg');
    const i = db.printPackages.findIndex((x) => x.id === p.id);
    if (i >= 0) db.printPackages[i] = p; else db.printPackages.push(p);
    return p;
  }
  function duplicate(id, name, db) {
    const src = get(id, db); if (!src) return null;
    const p = Object.assign(U.clone(src), { id: U.uid('pkg'), name: name || src.name + ' (copia)', builtIn: false });
    dbOf(db).printPackages.push(p);
    return p;
  }
  /* toglie un pacchetto non predefinito; restituisce il pacchetto e la sua posizione per l'annullamento */
  function remove(id, db) {
    db = dbOf(db); const i = (db.printPackages || []).findIndex((x) => x.id === id);
    if (i < 0 || db.printPackages[i].builtIn) return null;
    const [p] = db.printPackages.splice(i, 1);
    return { pkg: p, index: i };
  }
  function restore(id, db) {
    db = dbOf(db); const o = original(id); if (!o) return null;
    const i = (db.printPackages || []).findIndex((x) => x.id === id);
    const p = U.clone(o);
    if (i >= 0) db.printPackages[i] = p; else db.printPackages.push(p);
    return p;
  }

  M.PrintPkg = { BUILTIN, ensure, list, get, save, duplicate, remove, restore, modified };
})(window.M = window.M || {});
