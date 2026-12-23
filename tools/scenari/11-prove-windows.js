/* Difetti trovati dalle prove su Windows del 23/12/2026: barra della sospensione, pannello Dettagli che resta dov'è, lessico Costruzioni nelle etichette, etichette del reticolo, anteprima senza lettore PDF */
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1366, height: 640 } });
  const tasti = (t) => page.keyboard.type(t, { delay: 30 });
  const A = await h.val(() => M.Store.P().activities.find((x) => x.code === 'A1020').id);
  const det = (k) => '[data-pbody="detail"] [data-c="af"][data-k="' + k + '"]';
  const alto = () => h.val(() => document.querySelector('[data-pbody="detail"]').scrollTop);

  /* sospensione scritta con la tastiera nel pannello, con il pannello scorso */
  await h.vai('programma/gantt');
  await h.val((id) => { M.Views.attivita.select(id); M.Panels.open('detail'); }, A);
  await page.waitForTimeout(300);
  await page.locator(det('suspFrom')).scrollIntoViewIfNeeded();
  await page.locator(det('suspFrom')).focus(); await page.waitForTimeout(100);
  await h.val(() => { const e = document.querySelector('[data-pbody="detail"]'); e.scrollTop = Math.min(e.scrollHeight - e.clientHeight, 260); });
  const y0 = await alto();
  h.controlla('il pannello è scorso', y0 > 60, y0);
  await tasti('15102026'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  h.controlla('dopo la data di sospensione il pannello resta dov\'era', Math.abs((await alto()) - y0) < 3, y0 + ' > ' + (await alto()));
  await page.locator(det('suspTo')).focus(); await page.waitForTimeout(80);
  const y1 = await alto();
  await tasti('09112026'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  h.controlla('dopo la data di ripresa il pannello resta dov\'era', Math.abs((await alto()) - y1) < 3, y1 + ' > ' + (await alto()));
  await page.keyboard.press('F9'); await page.waitForTimeout(700);
  h.controlla('anche dopo F9', Math.abs((await alto()) - y1) < 3, y1 + ' > ' + (await alto()));
  const b = await h.val((id) => {
    const g = document.querySelector('#gsvg .gb[data-id="' + id + '"], svg .gb[data-id="' + id + '"]'), n = (e, k) => Number(e.getAttribute(k));
    const act = g.querySelector('[data-part="act"]'), s = g.querySelector('.gsusp'), r = g.querySelector('[data-part="rem"]');
    return { act: n(act, 'x') + n(act, 'width'), s0: n(s, 'x'), s1: n(s, 'x') + n(s, 'width'), rem: n(r, 'x'), as: n(act, 'x') };
  }, A);
  const gg = await h.val(() => { const U = M.U; return { as: U.dnOf('2026-09-21'), f: U.dnOf('2026-10-15'), t: U.dnOf('2026-11-09') }; });
  const px = (b.rem - b.as) / (gg.t - gg.as);
  h.controlla('la parte eseguita si ferma al 15/10/26', Math.abs(b.act - (b.as + px * (gg.f - gg.as))) < 1, JSON.stringify(b));
  h.controlla('il vuoto va dal 15/10/26 al 09/11/26', Math.abs(b.s0 - b.act) < 1 && Math.abs(b.s1 - b.rem) < 1, JSON.stringify(b));
  h.uguale('fine con la sospensione', await h.val(() => M.U.fd(M.Store.P().sched.finishDay)), '21/10/27');
  await h.foto('sospensione');
  await h.val(() => { document.querySelector('[data-a="suspDel"]').scrollIntoView(); });
  const y2 = await alto();
  await page.click('[data-a="suspDel"]'); await page.waitForTimeout(300);
  h.controlla('Togli sospensione: il pannello non torna in cima', (await alto()) > 0 || y2 < 3, y2 + ' > ' + (await alto()));
  await page.keyboard.press('F9'); await page.waitForTimeout(600);
  h.uguale('tolta la sospensione la fine torna', await h.val(() => M.U.fd(M.Store.P().sched.finishDay)), '14/10/27');
  /* un'altra attività: si riparte dall'alto */
  const B = await h.val(() => M.Store.P().activities.find((x) => x.code === 'A1030').id);
  await h.val((id) => { M.Views.attivita.select(id); M.App.render(true); }, B); await page.waitForTimeout(200);
  h.uguale('cambiando attività il pannello parte dall\'alto', await alto(), 0);

  /* lessico Costruzioni */
  await h.val(() => { M.Panels.close('detail'); M.Lex.set(M.Store.P(), 'cos', {}); });
  await h.vai('portafoglio'); await page.waitForTimeout(200);
  const tx = await h.val(() => document.getElementById('app').innerText);
  h.controlla('Portafoglio: Commesse correnti e Nuova commessa', /commesse correnti/i.test(tx) && /Nuova commessa/.test(tx) && !/Progetti correnti|Nuovo progetto|Progetto aperto/i.test(tx));
  h.controlla('barra laterale: Commessa aperta', /commessa aperta/i.test(tx));
  await h.foto('portafoglio-costruzioni');
  await page.click('[data-a="newProject"]'); await page.waitForTimeout(200);
  h.controlla('finestra Nuova commessa', await h.val(() => /Nuova commessa/.test(document.querySelector('.modal').innerText) && /Crea commessa/.test(document.querySelector('.modal').innerText)));
  await h.foto('nuova-commessa');
  await page.keyboard.press('Escape');
  await h.vai('controllo/baseline'); await page.waitForTimeout(200);
  h.controlla('ruoli al maschile', await h.val(() => { const t = document.getElementById('app').innerText; return /Primario/.test(t) && /Terziario/.test(t) && !/Primaria|Secondaria|non assegnata\b/.test(t); }));
  await h.foto('ruoli');
  await h.vai('stampe'); await page.waitForTimeout(300);
  h.controlla('Stampe: Registro criticità e Programma a breve di cantiere', await h.val(() => { const t = document.getElementById('app').innerText; return /Registro criticità/.test(t) && /Programma a breve di cantiere/.test(t) && !/Criticità log|Look-ahead di cantiere/.test(t); }));
  await h.foto('stampe-costruzioni');
  await h.vai('costi/ricavi'); await page.waitForTimeout(200);
  h.controlla('Ricavi: stima', await h.val(() => /stima: nessuna riga di ricavo/.test(document.getElementById('app').innerText)));
  await h.val(() => M.Lex.set(M.Store.P(), 'pm', {}));

  /* reticolo: l'etichetta di un legame sta accanto al suo nodo di arrivo */
  await h.vai('programma/reticolo'); await page.waitForTimeout(300);
  const sel = await page.$('select[data-c="netScope"]');
  if (sel) { await sel.selectOption('all'); await page.waitForTimeout(400); }
  h.controlla('etichette dei legami sopra i nodi', await h.val(() => { const l = [...document.querySelectorAll('#netsvg .nlag')]; const nb = [...document.querySelectorAll('#netsvg .nb')]; return l.length > 3 && (l[0].compareDocumentPosition(nb[nb.length - 1]) & 2) !== 0; }));
  await h.foto('reticolo');

  /* browser che non mostra i PDF nella pagina */
  await h.val(() => { Object.defineProperty(navigator, 'pdfViewerEnabled', { value: false, configurable: true }); });
  await h.vai('stampe'); await page.waitForTimeout(300);
  await page.click('[data-a="prPkg"][data-id="pkg-risultato"]'); await page.waitForTimeout(300);
  await page.click('[data-a="prPreview"]');
  await page.waitForSelector('.modal .warnbox', { timeout: 60000 });
  h.controlla('senza lettore PDF: messaggio e pulsante Scarica al posto del riquadro vuoto', await h.val(() => { const m = document.querySelector('.modal'); return /premi Scarica/.test(m.innerText) && !m.querySelector('iframe') && !!m.querySelector('[data-a="prSaveLast"]'); }));
  await h.foto('anteprima-senza-lettore');
};
