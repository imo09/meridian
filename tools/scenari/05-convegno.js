/* Convegno nazionale di due giorni: giornate con vincolo, scorrimento negativo dopo un ritardo nell'allestimento, acconto e "tutto alla fine" nel cash flow, produzione dalle iscrizioni, rapporto con risultato di commessa ed Earned Value */
const fs = require('fs');

exports.run = async (h) => {
  const page = await h.apri({ expert: true });
  await h.collaudo('convegno');
  await h.vai('programma/gantt');
  await h.val(() => { if (M.Panels && M.Panels.close) M.Panels.close('detail'); });
  /* giornate dell'evento con il vincolo obbligatorio sull'inizio */
  const ev = await h.val(() => { const p = M.Store.P(); return p.activities.filter((a) => a.cstr && a.cstr.t === 'MSO').map((a) => ({ id: a.id, code: a.code, d: a.cstr.d, es: M.U.isoOf(p.sched.acts[a.id].es) })); });
  h.uguale('giornate dell\'evento il 13 e il 14/03/27 con vincolo obbligatorio sull\'inizio', ev.map((x) => [x.d, x.es]), [['2027-03-13', '2027-03-13'], ['2027-03-14', '2027-03-14']]);
  h.controlla('programma senza scorrimento negativo prima del ritardo', await h.val(() => Object.values(M.Store.P().sched.acts).every((r) => r.tf === null || r.tf === undefined || r.tf >= 0)));
  /* ritardo nell'allestimento: la durata del progetto dell'allestimento cresce oltre il suo scorrimento */
  const all = await h.val(() => { const p = M.Store.P(); const w = p.wbs.find((x) => x.name === 'Allestimento').id; const a = p.activities.find((x) => x.wbsId === w && !x.as && x.type === 'task'); return { id: a.id, code: a.code, od: a.od, tf: p.sched.acts[a.id].tf, as: !!a.as }; });
  await h.val((id) => M.Views.attivita.select(id), all.id);
  await page.waitForTimeout(300);
  const cella = '#gl tr[data-id="' + all.id + '"] td[data-col="' + (all.as ? 'rd' : 'od') + '"]';
  await page.locator(cella).scrollIntoViewIfNeeded();
  await h.clic(cella);
  await page.keyboard.type(String(all.od + all.tf + 6));
  await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.keyboard.press('F9'); await page.waitForTimeout(1200);
  const neg = await h.val((ids) => { const p = M.Store.P(); return { min: Math.min(...Object.values(p.sched.acts).map((r) => r.tf).filter((x) => x !== null && x !== undefined)), giorni: ids.map((id) => M.U.isoOf(p.sched.acts[id].es)) }; }, ev.map((x) => x.id));
  h.controlla('scorrimento negativo dopo il ritardo nell\'allestimento', neg.min < 0, neg.min);
  h.uguale('le giornate dell\'evento restano ferme', neg.giorni, ['2027-03-13', '2027-03-14']);
  await h.foto('scorrimento-negativo');
  /* cash flow: acconto del 30% della sede nel periodo di inizio (flusso pianificato della baseline), catering tutto alla fine, nel periodo dell'evento (previsione) */
  await h.vai('costi');
  const cf = await h.val(() => {
    const ctx = M.VH.ctx(), p = ctx.p, U = M.U;
    const linea = (nome, s) => { const a = p.activities.find((x) => x.name === nome); const r = s.acts[a.id]; const l = a.costs[0]; const cal = M.Store.cal(a.calId || p.calId) || M.CPM.DEFAULT_CAL; const per = {}; let primo = null; M.Costs.spread(M.Costs.lineAmount(l), r.es, r.ef, cal, M.Costs.totalCurve(M.Store.db, a, l.curve), (d, v) => { if (primo === null) primo = v; const k = U.monthKey(d); per[k] = (per[k] || 0) + v; }); return { tot: M.Costs.lineAmount(l), primo, inizio: U.monthKey(r.es), fine: U.monthKey(r.ef - 1), per }; };
    const sede = linea('Contratto con la sede', ctx.bls), cat = linea('Catering', ctx.s);
    const curve = M.Costs.curves(p, ctx.s, ctx.bl, ctx.bls, M.Store.db, ctx.ev); const pv = (k) => { const i = curve.findIndex((x) => x.key === k); return i < 0 ? 0 : curve[i].pv - (i ? curve[i - 1].pv : 0); };
    const rows = M.Views.costi.cashRows(ctx).list; const mese = (k) => (rows.find((x) => x.key === k) || {}).out || 0;
    return { sede: { tot: sede.tot, primo: sede.primo, mese: sede.per[sede.inizio], pv: pv(sede.inizio) }, cat: { tot: cat.tot, mesi: Object.keys(cat.per).map(Number), evento: U.monthKey(U.dnOf('2027-03-13')), mese: mese(U.monthKey(U.dnOf('2027-03-13'))) } };
  });
  h.controlla('acconto del 30% della sede il primo giorno (più la quota costante del giorno), nel periodo di inizio del flusso pianificato', cf.sede.primo >= cf.sede.tot * 0.3 - 0.01 && cf.sede.primo < cf.sede.tot * 0.5 && cf.sede.pv >= cf.sede.mese - 0.01 && cf.sede.mese >= cf.sede.tot * 0.3, JSON.stringify(cf.sede));
  h.controlla('catering tutto nel periodo dell\'evento, anche nella previsione del cash flow', cf.cat.mesi.length === 1 && cf.cat.mesi[0] === cf.cat.evento && cf.cat.mese >= cf.cat.tot * 0.9, JSON.stringify(cf.cat));
  await h.foto('cash-flow');
  /* produzione dalle iscrizioni: 140 iscritti a 250,00 € */
  const pr = await h.val(() => { const ctx = M.VH.ctx(), p = ctx.p; const a = p.activities.find((x) => x.name === 'Raccolta delle iscrizioni'); const l = M.Revenue.line(a.rev[0], p, a, ctx.s.acts[a.id]); return { fatti: a.rev[0].qtyDone, prod: l.prod, tot: M.Revenue.project(p, ctx).prod }; });
  h.uguale('produzione dalle iscrizioni: 140 x 250,00 €', [pr.fatti, pr.prod], [140, 35000]);
  h.controlla('la produzione del progetto comprende le iscrizioni', pr.tot >= pr.prod, JSON.stringify(pr));
  /* risultato di commessa: con rischi = risultato + opportunità - rischi - issue */
  await h.vai('controllo/risultato');
  const rs = await h.val(() => {
    const p = M.Store.P(), d = M.Views.controllo.resultData(M.VH.ctx());
    const accesi = (p.issues || []).concat(p.risks || []).filter((x) => x.on && x.status !== 'Chiuso');
    const val = (x) => (x.type ? (Number(x.impact.cost) || 0) * (Number(x.prob) || 0) / 100 : Number(x.impact.cost) || 0);
    const opp = accesi.filter((x) => x.type === 'opportunità').reduce((t, x) => t + val(x), 0);
    const rischi = accesi.filter((x) => x.type === 'minaccia').reduce((t, x) => t + val(x), 0);
    const iss = accesi.filter((x) => !x.type).reduce((t, x) => t + val(x), 0);
    return { res: d.res1, fin: d.fin1, atteso: d.res1 + opp - rischi - iss, testo: document.body.textContent.includes(M.U.num(d.fin1)) };
  });
  h.controlla('risultato con rischi = risultato + opportunità - rischi - issue', Math.abs(rs.fin - rs.atteso) < 0.005 && rs.testo, JSON.stringify(rs));
  /* rapporto: risultato di commessa ed Earned Value in un PDF */
  await h.vai('stampe');
  if (await h.val(() => ((M.Store.ui.print || {}).items || []).length)) await h.clic('[data-a="prClear"]');
  await page.check('input[data-c="prPick"][data-id="risultato"]'); await page.waitForTimeout(200);
  await page.check('input[data-c="prPick"][data-id="ev"]'); await page.waitForTimeout(200);
  const items = await h.val(() => (M.Store.ui.print || {}).items.map((x) => x.printable));
  h.uguale('rapporto con risultato di commessa ed Earned Value', items, ['risultato', 'ev']);
  const pdf = await h.scarica('[data-a="prDownload"]');
  const info = await h.val(async (b64) => { await M.Pdf.load(); const d = await window.PDFLib.PDFDocument.load(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))); return d.getPageCount(); }, fs.readFileSync(pdf.percorso).toString('base64'));
  h.controlla('PDF del rapporto con almeno due pagine', info >= 2, info);
  const graf = await h.val(() => M.Printables.blocks('ev', M.Printables.defaults('ev'), M.VH.ctx()).some((b) => b.kind === 'chart' || b.type === 'chart' || b.chart || b.svg));
  h.controlla('l\'Earned Value del rapporto contiene il grafico', graf);
};
