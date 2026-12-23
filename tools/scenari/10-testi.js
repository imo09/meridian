/* meridian - scenario: testi al singolare, lessico, scostamenti con la parola, percorso guidato ed eliminazione degli esempi (T-134) */
'use strict';
exports.nome = 'Testi, segni e percorso';
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1366, height: 768 } });
  const testo = (sel) => h.val((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const avvisi = () => h.val(() => [...document.querySelectorAll('.toast')].map((t) => t.innerText).join(' | '));

  /* scostamenti: segno e parola */
  h.uguale('parole degli scostamenti', await h.val(() => [M.U.vsBase(-10), M.U.vsBase(2), M.U.vsBase(0), M.U.vsPrev(6), M.U.vsPrev(-3)].join(' | ')), '-10 g, ritardo | +2 g, anticipo | 0 g | +6 g, più tardi | -3 g, prima');
  await h.vai('portafoglio');
  h.controlla('Portafoglio: ritardo e anticipo scritti', /-10 g, ritardo/.test(await testo('.main')) && /\+2 g, anticipo/.test(await testo('.main')));
  await h.vai('programma/schedulazione');
  h.controlla('Schedulazione: ritardo e più tardi scritti', /-10 g, ritardo/.test(await testo('.main')) && /più tardi/.test(await testo('.main')));
  await h.vai('controllo/baseline');
  h.controlla('Baseline: ritardo scritto in ogni riga', !(await h.val(() => [...document.querySelectorAll('.main td.neg')].filter((x) => / g$/.test(x.innerText.trim())).length)));
  await h.vai('controllo/risultato');
  h.controlla('Risultato: più tardi accanto alla fine prevista', /\+10 g, più tardi/.test(await testo('.main')));

  /* singolari e codici leggibili */
  h.uguale('singolare e plurale', await h.val(() => [M.U.cnt(1, 'riga', 'righe'), M.U.cnt(0, 'riga', 'righe'), M.U.cnt(1200, 'riga', 'righe')].join(' | ')), '1 riga | 0 righe | 1.200 righe');
  const nodo = await h.val(() => {
    const w = M.Store.P().wbs, x = w.filter((y) => y.parent)[0], y = w.filter((z) => z.parent === x.parent && z !== x)[0];
    const t = M.Diff.one({ type: 'wbs', id: x.id, code: x.code, field: 'parent', before: x.parent, after: y.id });
    return { t, ok: t.includes(y.code), id: t.includes(y.id) };
  });
  h.controlla('spostamento di un nodo con il codice, non con il valore interno', nodo.ok && !nodo.id, nodo.t);
  await page.evaluate(() => { M.Store.mutate((w) => { w.activities.find((a) => a.code === 'A1030').od += 1; }, { label: 'durata' }); });
  await page.keyboard.press('F9'); await page.waitForTimeout(500);
  h.controlla('messaggio di F9 senza "1 percorsi"', !/\b1 (percorsi|errori|avvisi|modifiche|righe)\b/.test(await avvisi()), await avvisi());

  /* lessico Costruzioni */
  await h.val(() => M.Lex.set(M.Store.P(), 'cos', {}));
  await h.vai('costi/cashflow');
  const cf = await testo('.main');
  h.controlla('Cash flow: frase corretta', /incassi dopo \d+ g dalla produzione/.test(cf));
  const inglesi = [];
  for (const r of ['programma/schedulazione', 'controllo/baseline', 'struttura/wbs', 'risorse/istogrammi', 'costi/contratto', 'amministrazione/parametri']) {
    await h.vai(r);
    const m = (await testo('.main')).match(/\b([Ff]loat|cut-off|nodo WBS|Fine BL|[Nn]uova baseline)\b/);
    if (m) inglesi.push(r + ': ' + m[0]);
  }
  const larghe = [];
  for (const r of ['portafoglio', 'risorse/assegnazioni', 'costi/ricavi']) { await h.vai(r); if (await h.val(() => [...document.querySelectorAll('.main .tw')].some((e) => e.scrollWidth > e.clientWidth + 2))) larghe.push(r); }
  h.uguale('tabelle intere anche con i termini lunghi', larghe.join(', '), '');
  h.uguale('termini tradotti', inglesi.join(', '), '');
  await h.vai('costi/sintesi');
  h.uguale('riquadri della Sintesi: il testo resta dentro', await h.val(() => [...document.querySelectorAll('.kpis.k3 .kpi')].filter((k) => { const b = k.getBoundingClientRect().bottom; return [...k.querySelectorAll('p')].some((p) => p.getBoundingClientRect().bottom > b - 8 || p.scrollHeight > p.clientHeight + 1); }).length), 0);
  h.controlla('schede informative: scorrimento con l\'articolo giusto', await h.val(() => !/\b(il|del|al) scorrimento/.test(Object.keys(M.Info.I).map((k) => JSON.stringify(M.Info.I[k])).join(' ')) && M.Lex.fill('il {~float}') === 'lo scorrimento'));
  await h.val(() => M.Lex.set(M.Store.P(), 'pm', {}));

  /* percorso guidato: passi già fatti */
  await h.val(() => { M.Learn.start('primo-piano'); M.Store.setPref('learn.plan', { before: [], id: M.Store.P().id }, { render: false }); });
  const vai = (i) => h.val((x) => { M.Store.setPref('learn.current', Object.assign({}, M.Store.pref('learn.current'), { step: x - 1 }), { render: false }); M.Learn.next(); }, i);
  for (const k of [4, 6]) {
    await vai(k);
    await page.waitForTimeout(500);
    h.controlla('passo ' + (k + 1) + ' già fatto riconosciuto', /Già fatto: premi Avanti/.test(await testo('.lcard')), (await testo('.lcard')).replace(/\s+/g, ' ').slice(-120));
    await page.click('.lcard [data-a="learnSkip"]'); await page.waitForTimeout(300);
    h.controlla('passo ' + (k + 1) + ': Avanti va al passo dopo', new RegExp('^Passo ' + (k + 2), 'i').test(await testo('.lcard')));
  }
  await vai(6); await page.waitForTimeout(1500);
  h.controlla('un passo già fatto non salta da solo', /^Passo 7/i.test(await testo('.lcard')));
  await page.keyboard.press('F9'); await page.waitForTimeout(2200);
  h.controlla('un passo già fatto si chiude continuando a lavorare', /^Passo 8/i.test(await testo('.lcard')));
  await page.click('.lcard [data-a="learnExit"]');

  /* esempio eliminato dal Portafoglio: niente resti */
  const prima = await h.val(() => [M.Store.db.eps.length, M.Store.db.calendars.length, M.Store.db.resources.length].join());
  await h.collaudo('villetta');
  await h.val(() => { const p = M.Store.P(); const ids = M.Store.db.projects.filter((x) => x.collaudo && x.id !== p.id).map((x) => x.id); M.Store.deleteProject(p.id, { children: ids }); });
  h.uguale('eliminato l\'esempio: nodo, calendari e risorse come prima', await h.val(() => [M.Store.db.eps.length, M.Store.db.calendars.length, M.Store.db.resources.length].join()), prima);
};
