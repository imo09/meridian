/* Giornata tipo sul Polo scolastico: ricerca, Focus, celle, intervalli e barra di stato, legami, gesti, sospensione, anteprima, Annulla e Ripeti, Indietro e Avanti, "Apri in..." */
exports.run = async (h) => {
  const page = await h.apri({ expert: true, viewport: { width: 1600, height: 1000 } });
  await h.collaudo('polo');
  await h.vai('programma/gantt');
  await h.val(() => { if (M.Panels && M.Panels.close) M.Panels.close('detail'); });
  const log = () => h.val(() => (M.Store.P().log || []).length);
  const att = (id) => h.val((x) => { const a = M.Store.P().activities.find((y) => y.id === x); return a ? { od: a.od, cstr: a.cstr || null, susp: a.susp || null, code: a.code } : null; }, id);
  /* ricerca con Ctrl+F: codice, Invio, attività selezionata */
  const trova = async (code) => {
    /* la stessa ricerca due volte di seguito non cambia l'indirizzo: prima si torna al Gantt senza attività (vedi diario, T-96) */
    if (await h.val((c) => location.hash.includes('att=' + c), code)) await h.vai('programma/gantt');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+f');
    await page.keyboard.press('Control+a');
    await page.keyboard.type(code);
    await page.waitForTimeout(400);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
  };
  /* attività da usare: una fila di sei attività non iniziate e senza vincoli, una iniziata da sospendere */
  const scelta = await h.val(() => {
    const p = M.Store.P();
    /* sei righe consecutive del Gantt, attività non iniziate senza vincoli */
    const rs = M.Views.attivita.rows.map((r) => r.a || null);
    const ok = (a) => a && a.type === 'task' && !a.as && !a.cstr && !a.susp;
    const i = rs.findIndex((a, k) => k > 300 && rs.slice(k, k + 6).every(ok));
    const fila = rs.slice(i, i + 6);
    const iniz = p.activities.find((a) => a.as && !a.af && a.type === 'task' && !a.susp);
    return { fila: fila.map((a) => ({ id: a.id, code: a.code, od: a.od })), iniz: { id: iniz.id, code: iniz.code } };
  });
  const [A, B, C, D, E, F] = scelta.fila;
  await trova(A.code);
  h.uguale('Ctrl+F trova ' + A.code + ' e la seleziona', await h.val(() => M.Store.ui.sel), A.id);
  await h.foto('ricerca');
  /* Focus: righe Focus e Percorsi critici chiuse; si aprono, si sceglie il Focus Impianti, si richiudono */
  h.controlla('riga Focus chiusa all\'apertura', await h.val(() => !!document.querySelector('.fbar.closed')));
  await h.clic('.fbar .fold');
  await h.clic('[data-a="focusPick"][data-id="KP-F2"]', { wait: 500 });
  const imp = await h.val(() => M.Views.attivita.rows.filter((r) => r.a).map((r) => r.a.name));
  h.controlla('Focus Impianti: solo attività con "Impianto" nel nome', imp.length > 20 && imp.every((n) => /Impianto/.test(n)), imp.length + ' righe');
  await h.clic('[data-a="focusPick"][data-id="full"]', { wait: 500 });
  await h.clic('.fbar .fold');
  h.controlla('riga Focus richiusa', await h.val(() => !!document.querySelector('.fbar.closed')));
  /* modifica di una cella: durata di A */
  const l0 = await log();
  await trova(A.code);
  const cella = (id, k) => '#gl tr[data-id="' + id + '"] td[data-col="' + k + '"]';
  await h.clic(cella(A.id, 'od'));
  await page.keyboard.type('12');
  await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  h.uguale('durata di ' + A.code + ' scritta nella cella', (await att(A.id)).od, 12);
  h.uguale('una immissione per la modifica della cella', (await log()) - l0, 1);
  /* intervallo di cinque durate (B ... F): somma nella barra di stato */
  await page.keyboard.press('Escape');
  await h.clic(cella(B.id, 'od'));
  await page.click(cella(F.id, 'od'), { modifiers: ['Shift'] }); await page.waitForTimeout(500);
  const attesa = await h.val((ids) => ids.reduce((t, id) => t + M.Store.P().activities.find((a) => a.id === id).od, 0), [B.id, C.id, D.id, E.id, F.id]);
  const somma = await h.val(() => { const b = document.querySelector('#sbr .sbi[data-k="somma"]'); return b ? b.textContent : ''; });
  h.controlla('Somma nella barra di stato uguale a ' + attesa, /Somma/.test(somma) && Number(somma.replace(/[^\d,]/g, '').replace(',', '.')) === attesa, somma);
  await h.foto('intervallo');
  /* il risultato si copia con un clic e si incolla nella durata di A */
  await h.clic('#sbr .sbi[data-k="somma"]');
  const copiato = await h.val(() => M.CellSel.lastCopy);
  h.uguale('risultato copiato nel formato comune', copiato, String(attesa));
  const l1 = await log();
  await page.keyboard.press('Escape');
  await h.clic(cella(A.id, 'od'));
  await page.keyboard.press('Control+v'); await page.waitForTimeout(500);
  h.uguale('risultato incollato nella durata di ' + A.code, (await att(A.id)).od, attesa);
  h.uguale('una immissione per l\'incolla', (await log()) - l1, 1);
  /* intervallo copiato: una riga per cella, interi senza separatori */
  await page.keyboard.press('Escape');
  await h.clic(cella(B.id, 'od'));
  await page.click(cella(D.id, 'od'), { modifiers: ['Shift'] }); await page.waitForTimeout(300);
  await page.keyboard.press('Control+c'); await page.waitForTimeout(300);
  const txt = await h.val(() => M.CellSel.lastCopy);
  h.uguale('intervallo copiato con i numeri nel formato atteso', txt, [B.od, C.od, D.od].join('\n'));
  await page.keyboard.press('Escape');
  /* collegamento in sequenza: Ctrl+clic su due righe, poi Ctrl+F2 */
  const l2 = await log(), r0 = await h.val(() => M.Store.P().rels.length);
  await h.clic(cella(C.id, 'code'));
  await page.click(cella(E.id, 'code'), { modifiers: ['Control'] }); await page.waitForTimeout(300);
  await page.keyboard.press('Control+F2'); await page.waitForTimeout(500);
  const legato = await h.val(([c, e]) => M.Store.P().rels.some((r) => r.pred === c && r.succ === e), [C.id, E.id]);
  h.controlla('Ctrl+F2 collega ' + C.code + ' a ' + E.code, legato, (await h.val(() => M.Store.P().rels.length)) - r0);
  h.uguale('una immissione per il collegamento', (await log()) - l2, 1);
  /* gesto sposta: la barra di F trascinata verso destra di 10 giorni crea il vincolo di inizio */
  await page.keyboard.press('F9'); await page.waitForTimeout(1500);
  await trova(F.code);
  const l3 = await log();
  const barF = '#gr g.gb[data-id="' + F.id + '"] [data-part]:not([data-part="edge"])';
  await page.locator(barF).first().scrollIntoViewIfNeeded();
  const bb = await page.locator(barF).first().boundingBox();
  const px = await h.val(() => (M.Views.attivita.geom || {}).px || 0);
  await h.trascina(barF, { x: bb.x + bb.width * 0.4 + Math.max(40, px * 10), y: bb.y, width: 0, height: bb.height }, { fx: 0.4 });
  const vinc = (await att(F.id)).cstr;
  h.controlla('gesto sposta: vincolo di inizio su ' + F.code, vinc && vinc.t === 'SNET', JSON.stringify(vinc));
  h.uguale('una immissione per il gesto', (await log()) - l3, 1);
  await h.foto('gesto');
  /* sospensione dal menu contestuale dell'attività iniziata */
  await trova(scelta.iniz.code);
  const l4 = await log();
  await page.click(cella(scelta.iniz.id, 'name'), { button: 'right' }); await page.waitForTimeout(300);
  await h.clic('.ctxm .ctxi:has-text("Sospensione")', { wait: 600 });
  const dd = await h.val(() => M.Store.P().dataDate);
  const piu = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  await h.scrivi('input[data-k="suspFrom"]', piu(dd, -3));
  await h.scrivi('input[data-k="suspTo"]', piu(dd, 20));
  const su = (await att(scelta.iniz.id)).susp;
  h.controlla('sospensione con ripresa su ' + scelta.iniz.code, su && su.to === piu(dd, 20), JSON.stringify(su));
  h.controlla('immissioni della sospensione: al massimo due (inizio e ripresa)', (await log()) - l4 >= 1 && (await log()) - l4 <= 2, (await log()) - l4);
  await h.val(() => { if (M.Panels && M.Panels.close) M.Panels.close('detail'); });
  await page.keyboard.press('F9'); await page.waitForTimeout(1500);
  /* F9 in modalità anteprima: la durata di un'attività critica cresce di 15 giorni, la fine prevista dall'anteprima si conferma */
  await h.vai('programma/schedulazione');
  await h.clic('input[name="rm"][value="preview"]');
  const crit = await h.val(() => { const p = M.Store.confirmed(); const a = p.activities.find((x) => x.type === 'task' && !x.as && (p.sched.acts[x.id] || {}).crit && (p.sched.acts[x.id] || {}).tf === 0 && !x.cstr); return { id: a.id, code: a.code, od: a.od, fine: p.sched.finishDay }; });
  await h.vai('programma/gantt');
  await trova(crit.code);
  await h.clic(cella(crit.id, 'od'));
  await page.keyboard.type(String(crit.od + 15));
  await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  const pv = await h.val(() => { const d = M.Store.previewDiff(); return { on: M.Store.inPreview(), d: d ? d.dFinish : null, to: d ? d.finishTo : null }; });
  h.controlla('anteprima aperta dalla modifica', pv.on);
  await h.foto('anteprima');
  await page.keyboard.press('F9'); await page.waitForTimeout(500);
  await h.clic('[data-a="previewDoConfirm"]', { wait: 900 });
  const dopo = await h.val(() => ({ pv: M.Store.inPreview(), fine: M.Store.confirmed().sched.finishDay }));
  h.controlla('anteprima confermata con F9', !dopo.pv);
  h.uguale('fine del progetto cambiata come mostrato dall\'anteprima', dopo.fine, pv.to);
  h.controlla('la fine si sposta in avanti di ' + pv.d + ' giorni lavorativi', pv.d > 0 && dopo.fine > crit.fine, JSON.stringify(pv));
  await h.vai('programma/schedulazione');
  await h.clic('input[name="rm"][value="manual"]');
  await h.vai('programma/gantt');
  /* Annulla e Ripeti sulla durata di A */
  const l5 = await log(), odA = (await att(A.id)).od;
  await trova(A.code);
  await h.clic(cella(A.id, 'od'));
  await page.keyboard.type(String(odA + 3));
  await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500);
  h.uguale('Annulla riporta la durata di ' + A.code, (await att(A.id)).od, odA);
  await page.keyboard.press('Control+y'); await page.waitForTimeout(500);
  h.uguale('Ripeti la rimette', (await att(A.id)).od, odA + 3);
  h.uguale('tre immissioni: modifica, Annullato, Ripetuto', (await log()) - l5, 3);
  /* Indietro e Avanti */
  await h.vai('costi');
  await page.keyboard.press('Alt+ArrowLeft'); await page.waitForTimeout(500);
  h.controlla('Indietro torna al Gantt', /programma\/gantt/.test(await h.val(() => location.hash)), await h.val(() => location.hash));
  await page.keyboard.press('Alt+ArrowRight'); await page.waitForTimeout(500);
  h.controlla('Avanti torna a Costi e ricavi', /costi/.test(await h.val(() => location.hash)), await h.val(() => location.hash));
  /* "Apri in..." da Costi e ricavi: una voce della struttura lavori aperta nel Gantt */
  const riga = 'tr[data-ctx="wbs"][data-id]';
  await page.locator(riga).first().scrollIntoViewIfNeeded();
  const wid = await page.locator(riga).first().getAttribute('data-id');
  await page.click(riga + ' >> nth=0', { button: 'right' }); await page.waitForTimeout(300);
  await h.clic('.ctxm .ctxi:has-text("Apri in")', { wait: 300 });
  await h.foto('apri-in');
  await h.clic('.ctxm .ctxi:has-text("Gantt")', { wait: 700 });
  const dove = await h.val(() => ({ hash: location.hash, sel: M.Store.ui.wbsSel || M.Store.ui.sel }));
  h.controlla('"Apri in..." porta la voce ' + wid + ' nel Gantt', /programma\/gantt/.test(dove.hash), JSON.stringify(dove));
  /* Cronologia: un'immissione per azione, in testa le ultime */
  await h.clic('[data-a="historyPanel"]', { wait: 600 });
  const cron = await h.val(() => (M.Store.P().log || []).slice(-3).map((e) => e.label));
  h.controlla('Cronologia con le ultime azioni (modifica, Annullato, Ripetuto)', /Annullato/.test(cron.join(' ')) && /Ripetuto/.test(cron.join(' ')), cron.join(' | '));
  await h.foto('cronologia');
};
