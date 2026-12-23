/* Pagine, avvisi e pannelli: cambio di pagina dall'alto, avvisi limitati, Dettagli a richiesta, riquadri nello schermo, tabelle che non scorrono di lato */
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1280, height: 585 } });
  /* cambio di pagina */
  await h.vai('portafoglio');
  await page.evaluate(() => window.scrollTo(0, 400)); await page.waitForTimeout(300);
  await h.vai('costi/cashflow');
  h.uguale('una pagina nuova si apre dall\'alto', await h.val(() => Math.round(window.scrollY)), 0);
  await page.keyboard.press('Alt+ArrowLeft'); await page.waitForTimeout(500);
  h.uguale('Indietro riprende il punto', await h.val(() => Math.round(window.scrollY)), 400);

  /* riquadri della barra superiore */
  for (const [a, t] of [['bellMenu', 'Notifiche'], ['userMenu', 'menu utente']]) {
    await h.clic('.top [data-a="' + a + '"]');
    const r = await h.val(() => ({ d: document.querySelector('.pop').getBoundingClientRect().right, w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
    h.controlla(t + ': dentro lo schermo', r.d <= r.w && r.sw <= r.w, JSON.stringify(r));
    await page.keyboard.press('Escape');
  }

  /* tabelle larghe */
  for (const w of [1280, 1366, 1536]) {
    await page.setViewportSize({ width: w, height: 730 });
    const larghe = [];
    for (const r of ['portafoglio', 'controllo/issue-rischi', 'avanzamento/inserimento', 'risorse/assegnazioni', 'struttura/risorse', 'amministrazione/utenti']) {
      await h.vai(r);
      const n = await h.val(() => Math.max(0, ...[...document.querySelectorAll('#main .tw')].map((e) => e.scrollWidth - e.clientWidth)));
      if (n > 2) larghe.push(r + ' +' + n);
    }
    h.controlla('tabelle intere a ' + w + ' px', !larghe.length, larghe.join(', '));
  }

  /* pannello Dettagli a richiesta */
  await page.setViewportSize({ width: 1366, height: 768 });
  await h.vai('programma/gantt');
  await h.clic('#gl tr[data-id="A1020"] td[data-col="name"]');
  h.uguale('scegliere un\'attività non apre i Dettagli', await page.locator('[data-pbody="detail"]').count(), 0);
  await page.keyboard.press('Shift+F2'); await page.waitForTimeout(300);
  h.uguale('Maiusc+F2 apre i Dettagli', await page.locator('[data-pbody="detail"]').count(), 1);
  const strette = [];
  for (const t of ['stato', 'legami', 'costi', 'generale', 'note']) {
    await h.clic('[data-a="detTab"][data-t="' + t + '"]');
    const n = await h.val(() => Math.max(0, ...[...document.querySelectorAll('[data-pbody="detail"], [data-pbody="detail"] .tw')].map((e) => e.scrollWidth - e.clientWidth)));
    if (n > 2) strette.push(t + ' +' + n);
    if (t === 'costi') await h.foto('dettagli-costi');
  }
  h.controlla('nei Dettagli nessuna scheda scorre di lato', !strette.length, strette.join(', '));
  await h.vai('controllo/ev'); await h.vai('programma/gantt');
  h.uguale('aperti, restano aperti', await page.locator('[data-pbody="detail"]').count(), 1);

  /* avvisi */
  await h.val(() => { for (let i = 1; i <= 9; i++) M.UI.toast('Avviso ' + i, 'info'); M.UI.toast('Avviso 9', 'info'); });
  h.uguale('al massimo tre avvisi, senza doppioni', (await page.locator('.toast').allInnerTexts()).join(), 'Avviso 7,Avviso 8,Avviso 9');
  await h.val(() => { M.Store.mutate((w) => { w.activities[3].name = 'Uno'; }, { label: 'uno' }); M.UI.toast('Fatto uno', 'ok', { action: { label: 'Annulla', run() {} } }); M.Store.mutate((w) => { w.activities[3].name = 'Due'; }, { label: 'due' }); });
  h.controlla('un Annulla superato sparisce', !(await page.locator('.toast').allInnerTexts()).some((t) => /Fatto uno/.test(t)));
  await h.val(() => { M.A.colsOpen(); M.UI.toast('Avviso con la finestra aperta', 'warn'); }); await page.waitForTimeout(200);
  const c = await h.val(() => { const t = document.querySelector('.toast').getBoundingClientRect(); return [document.querySelectorAll('.toast').length, [...document.querySelectorAll('.modal-f button, .modal-h button')].some((b) => { const r = b.getBoundingClientRect(); return r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top; })]; });
  h.uguale('con una finestra aperta un solo avviso, lontano dai pulsanti', JSON.stringify(c), '[1,false]');
  await page.keyboard.press('Escape');

  /* finestra separata chiusa */
  const [w] = await Promise.all([page.context().waitForEvent('page'), page.click('[data-a="panelWin"][data-id="detail"]')]);
  await w.waitForTimeout(500); await w.close(); await page.waitForTimeout(1200);
  h.uguale('chiusa la finestra separata il pannello torna qui', await page.locator('[data-pbody="detail"]').count(), 1);
};
