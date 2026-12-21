/* Piattaforma gestionale web: lessico project management, profilo delle risorse per ruolo, curva trapezoidale modificata con i cursori, aggiornamento di uno sprint, anteprima what-if con i rischi accesi, progetto di studio */
exports.run = async (h) => {
  const page = await h.apri({ expert: true });
  await h.collaudo('software');
  /* lessico project management */
  await h.vai('programma/gantt');
  const lx = await h.val(() => ({ base: (M.Store.P().lexicon || {}).base, dd: M.L('dataDate'), bl: M.L('baseline'), tf: M.L('tf'), top: (document.querySelector('.top, header') || document.body).textContent }));
  h.uguale('lessico project management nelle etichette', [lx.base, lx.dd, lx.bl, lx.tf], ['pm', 'Data date', 'Baseline', 'TF']);
  h.controlla('barra superiore con "Data date"', /Data date/.test(lx.top));
  /* profilo delle risorse per ruolo: uno sviluppatore e un tester */
  await h.vai('risorse');
  for (const [id, ruolo] of [['ks_dev1', 'Sviluppatore'], ['ks_tst1', 'Tester']]) {
    await h.clic('[data-a="risPick"][data-id="' + id + '"]', { wait: 500 });
    const pr = await h.val((rid) => { const p = M.Store.P(); const r = M.Store.res(rid); const ore = p.activities.reduce((t, a) => t + (a.assign || []).filter((x) => x.resId === rid).reduce((s, x) => s + (x.bud || 0), 0), 0); const t = document.querySelector('.chart, svg') ? document.body.textContent : ''; return { ruolo: r.role, ore, grafico: !!document.querySelector('#main svg, .main svg, svg.chart'), testo: t.includes(r.name) }; }, id);
    h.controlla('profilo di ' + ruolo + ': ruolo, ore assegnate e grafico', pr.ruolo === ruolo && pr.ore > 0 && pr.grafico && pr.testo, JSON.stringify(pr));
  }
  await h.foto('profilo-risorse');
  /* curva trapezoidale 10-80-10 di uno sviluppo modificata con i cursori dell'editor */
  const act = await h.val(() => { const p = M.Store.P(); const r = (x) => p.sched.acts[x.id] || {}; const a = p.activities.find((x) => !x.as && /^Sviluppo /.test(x.name) && (x.assign || []).some((y) => y.curve && y.curve.id === 'trapezio-10') && M.U.monthKey(r(x).es) !== M.U.monthKey(r(x).ef - 1)); return { id: a.id, code: a.code }; });
  const cassa = () => h.val(() => { const c = M.Views.costi.cashRows(M.VH.ctx()); return c.list.map((x) => Math.round((x.out || 0) * 100) / 100); });
  const prima = await cassa();
  await h.vai('programma/gantt');
  await h.val((id) => { M.Views.attivita.select(id); M.Store.setPref('panels.detail.tab', 'costi', { render: false }); M.Panels.open('detail'); }, act.id);
  await page.waitForTimeout(500);
  await h.clic('[data-a="curveEdit"][data-w="asg"][data-i="0"]', { wait: 500 });
  await h.foto('editor-curva');
  const k = '#cv-svg .cvk[data-i="4"]';
  const b = await page.locator(k).boundingBox();
  await h.trascina(k, { x: b.x + b.width / 2, y: b.y - 60, width: 0, height: b.height });
  await h.clic('[data-a="cvApply"]', { wait: 600 });
  const cv = await h.val((id) => { const a = M.Store.P().activities.find((x) => x.id === id); return a.assign[0].curve; }, act.id);
  h.controlla('curva della risorsa modificata a mano dai cursori', cv && cv.kind === 'mano' && Array.isArray(cv.points), JSON.stringify(cv).slice(0, 120));
  const dopo = await cassa();
  const tot = (xs) => Math.round(xs.reduce((t, v) => t + v, 0) * 100) / 100;
  h.controlla('il cash flow cambia con la curva', JSON.stringify(prima) !== JSON.stringify(dopo));
  h.controlla('il totale del cash flow non cambia (entro un centesimo, per gli arrotondamenti dei mesi)', Math.abs(tot(dopo) - tot(prima)) <= 0.011 * dopo.length, tot(prima) + ' / ' + tot(dopo));
  await h.val(() => { if (M.Panels && M.Panels.close) M.Panels.close('detail'); });
  /* aggiornamento di uno sprint: percentuale di un'attività in corso, poi F9 */
  await h.vai('avanzamento/inserimento');
  const sp = await h.val(() => { const p = M.Store.P(); const ids = [...document.querySelectorAll('input[data-c="pe"][data-k="pct"]')].map((i) => i.getAttribute('data-id')); const a = p.activities.find((x) => ids.includes(x.id) && x.as && !x.af && /sprint/.test(x.name)) || p.activities.find((x) => ids.includes(x.id) && x.as && !x.af); return a ? { id: a.id, code: a.code, pct: Number(a.pct) || 0 } : null; });
  h.controlla('un\'attività in corso da aggiornare', !!sp);
  if (sp) {
    await h.scrivi('input[data-c="pe"][data-id="' + sp.id + '"][data-k="pct"]', String(Math.min(95, sp.pct + 20)));
    h.uguale('percentuale aggiornata su ' + sp.code, await h.val((id) => M.Store.P().activities.find((a) => a.id === id).pct, sp.id), Math.min(95, sp.pct + 20));
  }
  await page.keyboard.press('F9'); await page.waitForTimeout(1200);
  /* anteprima what-if con i rischi accesi: il programma corrente non cambia */
  const stato = () => h.val(() => { const p = M.Store.confirmed(); return { fine: p.sched.finishDay, att: JSON.stringify(p.activities.map((a) => [a.id, a.od, a.rd, a.pct])), v: p.version }; });
  const s0 = await stato();
  await h.vai('controllo/risultato');
  await h.clic('[data-a="whatIfOpen"]', { wait: 800 });
  await h.foto('what-if');
  const wi = await h.val(() => { const r = M.Views.controllo.lastWhatIf || {}; return { base: r.finishBase, risk: r.finishRisk, delta: r.delta, n: (r.items || []).length }; });
  h.controlla('what-if: rischi accesi con giorni e fine spostata in avanti', wi.n >= 2 && wi.risk > wi.base && wi.delta > 0, JSON.stringify(wi));
  h.uguale('what-if: il programma corrente non cambia', await stato(), s0);
  /* progetto di studio dalle assunzioni */
  const n0 = await h.val(() => M.Store.db.projects.length);
  await h.clic('[data-a="whatIfStudy"]', { wait: 800 });
  const st = await h.val(() => { const p = M.Store.db.projects[M.Store.db.projects.length - 1]; return { kind: p.kind, of: p.studyOf, as: (p.assumptions || []).length, status: p.status, fine: p.sched && p.sched.finishDay }; });
  h.uguale('progetto di studio creato nel nodo BKG', [await h.val(() => M.Store.db.projects.length) - n0, st.kind, st.of, st.status], [1, 'studio', 'pK-software', 'BKG']);
  h.controlla('progetto di studio con le assunzioni e la fine del what-if', st.as >= 2 && st.fine === wi.risk, JSON.stringify(st));
  h.uguale('dopo il progetto di studio il programma corrente non cambia', await stato(), s0);
};
