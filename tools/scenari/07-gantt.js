/* Gantt e comandi: barra in vista, menu nello schermo, riga rapida, colonne ferme */
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1280, height: 585 } });
  await h.vai('programma/gantt');
  await page.evaluate(() => M.Panels.close('detail')); await page.waitForTimeout(200);
  const vista = () => page.evaluate(() => { const gr = document.getElementById('gr'), b = M.Gesture.barBox(M.Store.ui.sel); return { id: M.Store.ui.sel, x: gr.scrollLeft, dentro: !!b && b.x2 > gr.scrollLeft && b.x1 < gr.scrollLeft + gr.clientWidth }; });

  /* ricerca con Invio, poi un'altra pagina e ritorno */
  await page.keyboard.press('Control+f'); await page.keyboard.type('A1050'); await page.waitForTimeout(400); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  const v1 = await vista();
  h.controlla('Invio dalla ricerca: la barra è in vista', v1.id === 'A1050' && v1.dentro, JSON.stringify(v1));
  await page.evaluate(() => { location.hash = '#/controllo/ev'; }); await page.waitForTimeout(400);
  await page.keyboard.press('Alt+ArrowLeft'); await page.waitForTimeout(500);
  h.uguale('la scala del tempo resta dove era', (await vista()).x, v1.x);
  h.controlla('la freccia Avanti si vede quando serve', await page.locator('.crumb [data-a="forward"]').isVisible());

  /* menu del clic destro su uno schermo basso */
  await page.evaluate(() => document.querySelector('#gl tr[data-id="A1050"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
  const b = await page.evaluate(() => { const r = document.querySelector('#gr g.gb[data-id="A1050"] [data-part]').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  await page.mouse.click(b.x + 20, b.y + 4, { button: 'right' }); await page.waitForTimeout(300);
  const m = await page.locator('.ctxm').boundingBox();
  h.controlla('il menu sta nello schermo', !!m && m.y >= 0 && m.y + m.height <= 585, JSON.stringify(m));
  await page.mouse.move(m.x + 40, m.y + 200); await page.mouse.wheel(0, 600); await page.waitForTimeout(300);
  await h.foto('menu');
  await page.locator('.ctxi', { hasText: 'Stile di questa barra' }).click(); await page.waitForTimeout(300);
  h.controlla('l\'ultima voce si raggiunge con la rotella', /Stile di A1050/.test(await page.locator('.modal h2').innerText()));
  await page.keyboard.press('Escape');

  /* Visualizza > Colonne: il riquadro si chiude e Applica si può premere */
  await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(300);
  await h.clic('[data-a="viewMenu"]'); await h.clic('[data-a="colsOpen"]'); await page.waitForTimeout(200);
  h.uguale('il riquadro Visualizza si chiude', await page.locator('.pop').count(), 0);
  await h.clic('.modal-f .btn-p');
  h.uguale('Applica chiude la finestra', await page.locator('.modal').count(), 0);

  /* ID e Nome fermi */
  await page.evaluate(() => { document.getElementById('gl').scrollLeft = 200; }); await page.waitForTimeout(200);
  const f = await page.evaluate(() => { const gl = document.getElementById('gl'), l = gl.getBoundingClientRect().left, td = gl.querySelectorAll('tr.ar td'), th = gl.querySelectorAll('thead th'); return [td[0], th[0]].map((e) => Math.round(e.getBoundingClientRect().left - l)).concat([td[1], th[1]].map((e) => Math.round(e.getBoundingClientRect().left - l - td[0].offsetWidth))); });
  h.uguale('ID e Nome fermi scorrendo di lato', f.join(), '0,0,0,0');
  await h.foto('colonne');

  /* riga rapida: ordine di scrittura, legame mai dopo una fine */
  const q = page.locator('#gl tr.qrow .qin').last(); await q.scrollIntoViewIfNeeded(); await q.click();
  await page.keyboard.type('Prova uno'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  await page.keyboard.type('Prova due'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const n = await page.evaluate(() => { const r = M.Views.attivita.rows, i = r.findIndex((x) => x.a && x.a.name === 'Prova uno'); return [i > 0 && !!r[i - 1].a, !!r[i + 1].a && r[i + 1].a.name, M.Store.P().rels.some((z) => z.pred === r[i].a.id && z.succ === r[i + 1].a.id)]; });
  h.uguale('le attività nuove restano in fondo al gruppo, in ordine e legate', JSON.stringify(n), JSON.stringify([true, 'Prova due', true]));
  await page.evaluate(() => { M.Store.mutate((w) => { w.wbs.push({ id: 'W-T130', code: 'T130', name: 'Fine', parent: null }); w.activities.push(M.VH.newActivity(w, { id: 'T130F', wbsId: 'W-T130', name: 'Fine lavori', type: 'finish', od: 0 })); }, { label: 'prova' }); });
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const r = M.Views.attivita.rows.find((x) => x.q && x.wbsId === 'W-T130'); return r ? r.after : 'manca'; });
  h.controlla('dopo una fine lavori la riga rapida non lega', g === null || g === 'manca', String(g));

  /* legame creato con i legami nascosti */
  await page.evaluate(() => M.Gesture.linkTo('A1025', 'A1062')); await page.waitForTimeout(300);
  await page.locator('.toast button', { hasText: 'Mostra i legami' }).last().click(); await page.waitForTimeout(300);
  h.controlla('l\'avviso mostra i legami nascosti', await page.evaluate(() => !!(M.Focus.effective().gantt || {}).links));
  await h.foto('legame');
};
