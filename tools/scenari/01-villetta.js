/* Villetta bifamiliare: primo avvio, percorso guidato "Il tuo primo piano" fatto con clic, riga rapida e legami trascinati; poi elenco prezzi, righe di costo, baseline e un aggiornamento mensile */
const WBS = ['Scavi e fondazioni', 'Strutture', 'Copertura', 'Impianti', 'Finiture'];
const ATT = [
  [['Tracciamento', 2], ['Scavo di sbancamento', 4], ['Magrone', 2], ['Getto fondazioni', 5], ['Impermeabilizzazione fondazioni', 3]],
  [['Pilastri piano terra', 6], ['Solaio piano terra', 7], ['Pilastri primo piano', 6], ['Solaio primo piano', 7], ['Murature perimetrali', 10]],
  [['Struttura del tetto', 6], ['Isolamento della copertura', 3], ['Manto di copertura', 5], ['Lattonerie', 2]],
  [['Impianto elettrico', 12], ['Impianto idrico-sanitario', 10], ['Impianto di riscaldamento', 10], ['Fotovoltaico', 4], ['Collaudo impianti', 2]],
  [['Intonaci', 10], ['Massetti', 5], ['Pavimenti e rivestimenti', 10], ['Serramenti', 4], ['Tinteggiature', 6], ['Pulizia e consegna', 2]]
];

exports.run = async (h) => {
  const page = await h.apri({ welcome: true, viewport: { width: 1600, height: 1300 } });
  /* benvenuto del primo avvio: lessico delle costruzioni, poi "Crea il tuo primo piano" */
  await h.attendi(() => !!document.querySelector('.modal-bg .welc'));
  await h.foto('benvenuto');
  await h.clic('[data-a="welcomeLex"][data-v="cos"]');
  await h.clic('[data-a="welcomePick"][data-k="plan"]', { wait: 600 });
  const passo = () => h.val(() => { const a = M.Learn.active(); return a ? a.index : -1; });
  const attendiPasso = async (i) => { await h.attendi((x) => { const a = M.Learn.active(); return a && a.index >= x; }, i, 6000); await page.waitForTimeout(200); };
  /* passo 1: crea il piano */
  await h.vai('portafoglio');
  await h.clic('[data-a="newProject"]');
  await h.scrivi('#np-code', 'VIL-01');
  await h.scrivi('#np-name', 'Villetta bifamiliare');
  await h.scrivi('#np-start', '2027-03-01');
  await h.clic('[data-a="newProjectOk"]', { wait: 600 });
  await attendiPasso(1);
  /* passo 2: il calendario resta 5x8 Italia */
  await h.clic('.learn [data-a="learnSkip"], [data-a="learnSkip"]', { wait: 500 });
  await attendiPasso(2);
  /* passo 3: cinque voci della struttura lavori allo stesso livello */
  await h.vai('struttura/wbs');
  /* prima le cinque voci sotto la radice, poi i nomi: il passo si chiude da solo alla terza voce con il nome */
  const nuove = [];
  for (let k = 0; k < WBS.length; k++) {
    await h.clic('[data-a="wbsPick"] >> nth=0', { wait: 150 });
    await h.clic('[data-a="wbsAdd"]', { wait: 200 });
    nuove.push(await h.val(() => M.Store.ui.wbsSel));
  }
  for (let k = 0; k < WBS.length; k++) {
    await page.fill('input[data-c="wbsName"][data-id="' + nuove[k] + '"]', WBS[k]);
    await page.dispatchEvent('input[data-c="wbsName"][data-id="' + nuove[k] + '"]', 'change');
  }
  await h.foto('struttura-lavori');
  await attendiPasso(3);
  /* passo 4: attività scritte nella riga rapida (nome, Tab, durata, Invio); i legami si fanno poi trascinando, quindi "lega alla precedente" si spegne dal menu Visualizza */
  await h.vai('programma/gantt');
  await h.val(() => { if (M.Panels && M.Panels.close) M.Panels.close('detail'); });
  await h.clic('[data-a="viewMenu"]');
  await h.clic('[data-a="quickLinkTgl"]');
  h.uguale('riga rapida senza legame automatico', await h.val(() => M.Store.pref('quickLink')), false);
  const wid = await h.val((nomi) => nomi.map((n) => M.Store.P().wbs.find((w) => w.name === n).id), WBS);
  for (let g = 0; g < WBS.length; g++) {
    /* la riga rapida sta solo nell'ultimo gruppo: negli altri si apre con il + sull'intestazione */
    const piu = '#gl .gadd[data-id="' + wid[g] + '"]';
    await page.hover('#gl tr.grp:has(.gadd[data-id="' + wid[g] + '"])');
    await page.click(piu); await page.waitForTimeout(150);
    for (const [nome, dur] of ATT[g]) {
      const q = '#gl tr.qrow[data-wbs="' + wid[g] + '"] .qin';
      await page.click(q);
      await page.keyboard.type(nome);
      await page.keyboard.press('Tab');
      await page.keyboard.type(String(dur));
      await page.keyboard.press('Enter');
      await page.waitForTimeout(220);
    }
  }
  await h.foto('attivita-scritte');
  await attendiPasso(5);
  /* passo 6: F9 per vedere le barre, poi legami trascinati da una barra all'altra: in sequenza dentro ogni gruppo e tra un gruppo e il successivo */
  await page.keyboard.press('F9'); await page.waitForTimeout(800);
  const ids = await h.val((nomi) => nomi.map((g) => g.map(([n]) => M.Store.P().activities.find((a) => a.name === n).id)), ATT);
  const coppie = [];
  ids.forEach((g, k) => { for (let i = 1; i < g.length; i++) coppie.push([g[i - 1], g[i]]); if (k < ids.length - 1) coppie.push([g[g.length - 1], ids[k + 1][0]]); });
  const prima = await h.val(() => M.Store.P().rels.length);
  const barra = (id) => '#gr g.gb[data-id="' + id + '"] [data-part]:not([data-part="edge"])';
  for (const [x, y] of coppie) {
    await page.locator(barra(x)).first().scrollIntoViewIfNeeded();
    await h.trascina(barra(x), barra(y), { fx: 0.4, tx: 0.4 });
  }
  const dopo = await h.val(() => M.Store.P().rels.length);
  h.uguale(coppie.length + ' legami creati trascinando le barre', dopo - prima, coppie.length);
  await h.foto('legami');
  await attendiPasso(6);
  /* passo 7: F9 */
  await page.keyboard.press('F9'); await page.waitForTimeout(900);
  await attendiPasso(7);
  /* passo 8: baseline salvata e assegnata */
  await h.vai('controllo/baseline');
  await h.clic('[data-a="saveBaseline"]');
  await h.clic('[data-a="saveBaselineOk"]', { wait: 600 });
  const bl = await h.val(() => M.Store.db.projects.filter((p) => p.status === 'BASE' && p.work === M.Store.P().work).map((p) => p.id).pop());
  if (bl && !(await h.val(() => !!M.Store.baseline(M.Store.P(), 'project')))) await page.selectOption('select[data-c="blAssign"][data-k="project"]', bl);
  await page.waitForTimeout(1600);
  const fine = await h.val(() => ({ fatto: (M.Store.pref('learn.done') || []).includes('primo-piano'), attivo: !!M.Learn.active() }));
  h.controlla('percorso guidato "Il tuo primo piano" completato', fine.fatto, JSON.stringify(fine) + ' passo ' + (await passo()));
  await h.foto('fine-percorso');
  while (await h.val(() => M.UI.modalOpen())) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  /* elenco prezzi di 15 voci incollato da Excel */
  await h.vai('struttura/prezzi');
  await h.clic('[data-a="pricePaste"]');
  const righe = ['Codice\tDescrizione\tUM\tPrezzo unitario'].concat(Array.from({ length: 15 }, (_, i) => 'V' + String(i + 1).padStart(2, '0') + '\tVoce ' + (i + 1) + ' della villetta\ta corpo\t' + (1000 + i * 250) + ',00'));
  await page.fill('#paste-ta', righe.join('\n'));
  await page.dispatchEvent('#paste-ta', 'input'); await page.waitForTimeout(500);
  await h.clic('[data-a="pasteApply"]', { wait: 600 });
  while (await h.val(() => M.UI.modalOpen())) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  h.uguale('elenco prezzi di 15 voci', await h.val(() => (M.Store.P().priceList || []).length), 15);
  /* righe di costo a corpo dal pannello Dettagli */
  await h.vai('programma/gantt');
  for (const n of ['Getto fondazioni', 'Solaio piano terra', 'Manto di copertura']) {
    await page.click('#gl tr[data-id="' + (await h.val((x) => M.Store.P().activities.find((a) => a.name === x).id, n)) + '"] td >> nth=1');
    await h.val(() => { M.Store.setPref('panels.detail.tab', 'costi', { render: false }); M.Panels.open('detail'); });
    await page.waitForTimeout(400);
    await h.clic('[data-a="clAdd"]');
    await h.scrivi('input[data-c="cl"][data-k="unit"] >> nth=-1', '25000');
  }
  h.uguale('tre righe di costo a corpo', await h.val(() => M.Store.P().activities.filter((a) => (a.costs || []).some((l) => Number(l.unit) === 25000)).length), 3);
  /* aggiornamento mensile: due attività iniziate e una finita, data di aggiornamento a fine marzo, F9 */
  await h.vai('avanzamento');
  /* ciclo del mese: la copia datata si salta ("Già fatta, avanti"), poi la nuova data di aggiornamento */
  await h.clic('[data-a="cycleNext"]');
  await h.scrivi('#cy-dd', '2027-03-31');
  await h.clic('[data-a="cycleDD"]');
  await h.vai('avanzamento/inserimento');
  const [t1, t2] = await h.val(() => ['Tracciamento', 'Scavo di sbancamento'].map((n) => M.Store.P().activities.find((a) => a.name === n).id));
  await page.check('input[data-c="pe"][data-id="' + t1 + '"][data-k="started"]'); await page.waitForTimeout(300);
  /* l'attività finita esce dall'elenco delle attività da aggiornare: un clic, senza attendere la spunta */
  await page.click('input[data-c="pe"][data-id="' + t1 + '"][data-k="finished"]'); await page.waitForTimeout(400);
  await page.check('input[data-c="pe"][data-id="' + t2 + '"][data-k="started"]'); await page.waitForTimeout(300);
  await h.scrivi('input[data-c="pe"][data-id="' + t2 + '"][data-k="pct"]', '40');
  const t3 = await h.val(() => M.Store.P().activities.find((a) => a.name === 'Magrone').id);
  await page.check('input[data-c="pe"][data-id="' + t3 + '"][data-k="started"]'); await page.waitForTimeout(300);
  await page.keyboard.press('F9'); await page.waitForTimeout(900);
  await h.foto('aggiornamento');
  /* controlli */
  const r = await h.val(() => {
    const p = M.Store.P(), s = p.sched || { acts: {} };
    const acts = p.activities.filter((a) => a.type !== 'wbs' && a.type !== 'start' && a.type !== 'finish');
    return { n: acts.length, crit: acts.filter((a) => (s.acts[a.id] || {}).crit).length, bl: !!M.Store.baseline(p, 'project'), iniz: acts.filter((a) => a.as && !a.af).length, fin: acts.filter((a) => a.af).length, dirty: p.dirty, lex: (p.lexicon || {}).base, etich: M.L('dataDate'), tf: M.L('tf') };
  });
  h.controlla('circa 25 attività (da 22 a 28)', r.n >= 22 && r.n <= 28, r.n);
  h.controlla('percorso critico presente', r.crit > 0, r.crit);
  h.controlla('baseline salvata e assegnata', r.bl);
  h.uguale('aggiornamento: due attività iniziate e una finita', [r.iniz, r.fin], [2, 1]);
  h.controlla('programma ricalcolato dopo l\'aggiornamento', !r.dirty);
  h.uguale('lessico costruzioni nelle etichette', [r.lex, r.etich, r.tf], ['cos', 'Data di aggiornamento', 'Scorrimento totale']);
  const testo = await page.textContent('body');
  h.controlla('etichette dell\'interfaccia nel lessico costruzioni', /Data di aggiornamento/.test(testo) && !/Data date/.test(testo));
};
