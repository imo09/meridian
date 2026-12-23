/* Campi scritti con la tastiera, tasto per tasto: date intere, cursore che resta dove serve, clic su un pulsante dopo aver scritto, Tab nella tabella, sospensione senza ripresa */
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1366, height: 768 } });
  const att = (code) => h.val((c) => { const a = M.Store.P().activities.find((x) => x.code === c); return { id: a.id, od: a.od, as: a.as || '', af: a.af || '', pct: a.pct, rd: a.rd, susp: a.susp || null }; }, code);
  const attivo = () => h.val(() => { const a = document.activeElement; return a && a !== document.body ? [a.getAttribute('data-c') || '', a.getAttribute('data-id') || '', a.getAttribute('data-k') || ''].join('|') : ''; });
  const tasti = (t) => page.keyboard.type(t, { delay: 30 });
  /* il cursore sul giorno della data */
  const suData = async (sel) => { await page.locator(sel).first().focus(); await page.waitForTimeout(80); };

  /* esce dalla data: il primo Tab passa per il pulsante del calendario del browser */
  const esci = async () => { await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(300); };

  /* Inserimento e approvazioni */
  await h.vai('avanzamento/inserimento');
  const A = await att('A1020'), campo = (k, id) => '[data-c="pe"][data-id="' + (id || A.id) + '"][data-k="' + k + '"]';
  await suData(campo('as'));
  await tasti('15112026');
  h.uguale('data scritta a metà: non si salva prima di uscire dal campo', (await att('A1020')).as, A.as);
  await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  h.uguale('Inserimento: 15/11/2026 scritta con la tastiera', (await att('A1020')).as, '2026-11-15');
  h.uguale('dopo Invio il cursore resta sulla data', await attivo(), 'pe|' + A.id + '|as');
  await suData(campo('as'));
  await tasti('220926'); await esci();
  h.uguale('anno a due cifre: 22/09/26', (await att('A1020')).as, '2026-09-22');
  await suData(campo('as'));
  await tasti('22091026'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  h.uguale('anno non valido: resta la data di prima', (await att('A1020')).as, '2026-09-22');
  const B = await h.val(() => document.querySelector('[data-c="pe"][data-k="pct"]').getAttribute('data-id'));
  const attB = () => h.val((id) => { const a = M.Store.P().activities.find((x) => x.id === id); return { pct: a.pct, rd: a.rd }; }, B);
  await page.locator(campo('pct', B)).focus();
  await page.keyboard.press('Control+a'); await tasti('55'); await page.keyboard.press('Tab'); await page.waitForTimeout(250);
  h.uguale('% scritta e confermata con Tab', (await attB()).pct, 55);
  h.uguale('dopo Tab il cursore è sulla durata rimanente', await attivo(), 'pe|' + B + '|rd');
  await page.keyboard.press('Control+a'); await tasti('9');
  await page.click('[data-a="f9"]'); await page.waitForTimeout(500);
  h.uguale('clic su Schedula subito dopo aver scritto: il valore è salvato', (await attB()).rd, 9);
  h.uguale('e il programma è schedulato con un solo clic', await h.val(() => !!M.Store.confirmed().dirty), false);

  /* pannello Dettagli accanto alla tabella */
  await h.vai('programma/gantt');
  await h.val((id) => { M.Views.attivita.select(id); M.Panels.open('detail'); }, A.id);
  const od = (await att('A1020')).od;
  await h.clic('#gl tr[data-id="' + A.id + '"] td[data-col="od"]');
  const det = (k) => '[data-pbody="detail"] [data-c="af"][data-k="' + k + '"]';
  await suData(det('suspFrom'));
  await tasti('15102026'); await esci();
  let a = await att('A1020');
  h.uguale('Sospesa dal scritta con la tastiera', a.susp && a.susp.from, '2026-10-15');
  h.uguale('la durata nella tabella non cambia', a.od, od);
  h.controlla('senza ripresa un avviso la chiede', /data di ripresa/.test(await h.val(() => document.querySelector('[data-pbody="detail"]').textContent)));
  h.uguale('il cursore passa a Riprende il', await attivo(), 'af||suspTo');
  await tasti('09112026'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  a = await att('A1020');
  h.uguale('Riprende il scritta con la tastiera', a.susp && a.susp.to, '2026-11-09');
  h.uguale('durata ancora invariata', a.od, od);
  await h.foto('sospensione');

  /* Tab nella tabella */
  await h.clic('#gl tr[data-id="' + A.id + '"] td[data-col="name"]');
  const c0 = await h.val(() => M.Store.ui.cell.col);
  await page.keyboard.press('Tab');
  const c1 = await h.val(() => M.Store.ui.cell.col);
  h.controlla('Tab va alla cella a destra', c1 !== c0, c0 + ' > ' + c1);
  await page.keyboard.press('Shift+Tab');
  h.uguale('Maiusc+Tab torna indietro', await h.val(() => M.Store.ui.cell.col), c0);
};
