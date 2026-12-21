/* PDF con i dati del progetto: allegato, rilettura, reimportazione */
T.test('un PDF di una pagina con i dati del progetto si rilegge e si reimporta con lo stesso numero di attività', async () => {
  const p = M.Store.P();
  const n = p.activities.length;
  const tpl = M.PrintTpl.get('tpl-std-v');
  const d = M.PrintLayout.compose([{ title: 'Prova', blocks: [{ type: 'title', text: 'Prova con i dati' }] }], tpl, {});
  T.eq(d.pages.length, 1);
  const dati = await M.Transfer.exportProject(p);
  const bytes = await M.Pdf.render(d.pages, tpl, M.PrintTpl.context(p), { beforeSave: (doc) => M.Pdf.attachProject(doc, dati) });
  const back = await M.Pdf.readProject(bytes);
  T.ok(back && back.format === 'meridian-progetto', 'dati riletti');
  T.eq(back.project.activities.length, n);
  const r = await M.Transfer.importProject(back);
  T.eq(r.project.activities.length, n);
  T.eq(r.project.status, 'BKG');
});
T.test('un PDF senza allegato non contiene dati da reimportare', async () => {
  const tpl = M.PrintTpl.get('tpl-std-v');
  const d = M.PrintLayout.compose([{ title: 'Prova', blocks: [{ type: 'text', text: 'Senza dati' }] }], tpl, {});
  const bytes = await M.Pdf.render(d.pages, tpl, M.PrintTpl.context(), {});
  T.eq(await M.Pdf.readProject(bytes), null);
});
