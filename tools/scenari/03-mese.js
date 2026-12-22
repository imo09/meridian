/* Mese tipo sul Polo scolastico: copia datata, nuova data date, inserimento da campo dal tablet approvato dalla campanella, tre attività aggiornate con un file dell'Assistente IA, F9, storicizza, SPI e CPI con l'info rapida, Report mensile con i dati incorporati, reimportazione del PDF */
const fs = require('fs');
const path = require('path');

exports.run = async (h) => {
  /* contesto a tocco per il passo sul tablet; il resto del mese si fa con i comandi da computer */
  const page = await h.apri({ expert: true, touch: true });
  const tocco = (v) => h.val((v) => M.Store.setPref('interface.touch', v), v);
  await tocco('off');
  await h.collaudo('polo');
  const P = () => h.val(() => { const p = M.Store.confirmed(); return { id: p.id, code: p.code, dd: p.dataDate, step: p.cycleStep || 1, dirty: p.dirty, fine: p.sched.finishDay, n: M.Store.db.projects.length }; });
  const p0 = await P();
  /* passo 1: copia datata nel nodo BKG */
  await h.vai('avanzamento');
  await h.clic('[data-a="cycleCopy"]', { wait: 600 });
  const copia = await h.val((dd) => M.Store.db.projects.some((p) => p.status === 'BKG' && p.code === 'POLO_' + dd), p0.dd);
  h.controlla('copia datata POLO_' + p0.dd + ' nel nodo BKG', copia);
  /* passo 2: nuova data date a fine settembre */
  await h.scrivi('#cy-dd', '2026-09-30');
  await h.clic('[data-a="cycleDD"]', { wait: 500 });
  h.uguale('nuova data date 30/09/26', (await P()).dd, '2026-09-30');
  /* inserimento da campo dal modulo del tablet */
  await page.setViewportSize({ width: 820, height: 1180 });
  await tocco('auto');
  await h.vai('avanzamento/campo');
  h.controlla('comandi al tocco accesi sul tablet', await h.val(() => document.body.classList.contains('tablet')));
  const act = await h.val(() => { const p = M.Store.confirmed(); const a = p.activities.find((x) => x.as && !x.af && x.type === 'task' && !x.susp && !(x.steps || []).length); return { id: a.id, code: a.code, pct: Number(a.pct) || 0, rd: a.rd }; });
  const form = 'form.fcard[data-id="' + act.id + '"]';
  await page.locator(form).scrollIntoViewIfNeeded();
  await h.scrivi(form + ' [name="pct"]', String(Math.min(99, act.pct + 10)));
  await h.scrivi(form + ' [name="rd"]', String(Math.max(1, (act.rd || 5) - 3)));
  await h.scrivi(form + ' [name="note"]', 'Avanzamento di settembre');
  await h.clic(form + ' [data-a="feCheck"]', { wait: 400 });
  await h.clic('[data-a="feSend"]', { wait: 600 });
  await h.foto('modulo-tablet');
  await tocco('off');
  await page.setViewportSize({ width: 1600, height: 1000 });
  /* approvazione dalla campanella */
  const entry = await h.val((id) => (M.Store.confirmed().progress.filter((e) => e.actId === id && e.status === 'Inviato').pop() || {}).id, act.id);
  h.controlla('inserimento da campo inviato', !!entry);
  await h.vai('programma/gantt');
  await h.clic('[data-a="bellMenu"]', { wait: 400 });
  await h.foto('campanella');
  await h.clic('[data-a="bellDo"][data-v="ok"][data-id="' + entry + '"]', { wait: 600 });
  const appr = await h.val(([eid, aid]) => { const p = M.Store.confirmed(); return { st: (p.progress.find((e) => e.id === eid) || {}).status, pct: p.activities.find((a) => a.id === aid).pct }; }, [entry, act.id]);
  h.uguale('approvato dalla campanella e applicato', appr, { st: 'Approvato', pct: Math.min(99, act.pct + 10) });
  await page.keyboard.press('Escape');
  /* tre attività aggiornate con un file meridian-aggiornamento passato dall'anteprima dell'Assistente IA */
  const tre = await h.val(() => { const p = M.Store.confirmed(); return p.activities.filter((x) => x.as && !x.af && x.type === 'task' && !x.susp && !(x.steps || []).length).slice(1, 4).map((a) => ({ code: a.code, as: a.as, pct: Number(a.pct) || 0, rd: a.rd })); });
  const ops = tre.map((a) => ({ op: 'avanzamento', code: a.code, as: a.as, af: null, pct: Math.min(98, a.pct + 15), rd: Math.max(1, (a.rd || 4) - 2), note: 'Aggiornato dall\'assistente' }));
  const file = path.join(__dirname, '..', 'out', 'scenari', '03-mese-aggiornamento.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'Ecco l\'aggiornamento di settembre.\n\n' + JSON.stringify({ format: 'meridian-aggiornamento', schema: 1, project: (await P()).code, dataDate: '2026-09-30', ops, dubbi: ['Per una attività manca la nota del capocantiere'] }, null, 2));
  const l0 = await h.val(() => (M.Store.confirmed().log || []).length);
  await h.vai('scambio/import');
  await page.setInputFiles('#imp-file', file); await page.waitForTimeout(700);
  await h.foto('anteprima-assistente');
  await h.clic('[data-a="asApply"]', { wait: 700 });
  const dopoAs = await h.val((codes) => { const p = M.Store.confirmed(); return { pct: codes.map((c) => p.activities.find((a) => a.code === c).pct), log: (p.log || []).slice(-1).map((e) => e.origin)[0] }; }, tre.map((a) => a.code));
  h.uguale('tre attività aggiornate dal file dell\'assistente', dopoAs.pct, ops.map((o) => o.pct));
  h.uguale('immissione con origine Assistente IA', dopoAs.log, 'assistente');
  h.controlla('una sola immissione per l\'aggiornamento', (await h.val(() => (M.Store.confirmed().log || []).length)) - l0 === 1);
  /* F9, poi storicizza il periodo dal ciclo del mese */
  await h.vai('avanzamento');
  if ((await P()).step === 3) await h.clic('[data-a="cycleNext"]');
  await page.keyboard.press('F9'); await page.waitForTimeout(2500);
  await h.vai('avanzamento');
  await h.clic('[data-a="cycleF9"]', { wait: 400 });
  const ph0 = await h.val(() => (M.Store.confirmed().periodHistory || []).length);
  await h.clic('.stepbox [data-a="storePeriod"]', { wait: 400 });
  await h.clic('[data-a="modalOk"]', { wait: 600 });
  const ph = await h.val(() => (M.Store.confirmed().periodHistory || []).slice(-1)[0] || {});
  h.controlla('periodo di settembre storicizzato', ph.end === '2026-09-30' && (await h.val(() => (M.Store.confirmed().periodHistory || []).length)) === ph0 + 1, JSON.stringify(ph));
  /* SPI e CPI letti con l'info rapida */
  await h.vai('controllo/ev');
  const ev = await h.val(() => { const e = M.VH.ctx(M.Store.confirmed()).ev; return { spi: M.U.num(e.SPI), cpi: M.U.num(e.CPI) }; });
  for (const k of ['SPI', 'CPI']) {
    await h.clic('[data-a="info"][data-id="' + k + '"]', { wait: 400 });
    const t = await h.val(() => { const p = document.querySelector('.pop'); return p ? p.textContent : ''; });
    h.controlla('info rapida di ' + k + ' con il valore ' + ev[k.toLowerCase()], t.includes(ev[k.toLowerCase()]), t.slice(0, 120));
    await page.keyboard.press('Escape');
  }
  await h.foto('earned-value');
  /* pacchetto "Report mensile di avanzamento" con i dati incorporati */
  await h.vai('stampe');
  await h.clic('[data-a="prPkg"][data-id="pkg-mensile"]', { wait: 400 });
  await page.check('input[data-c="prEmbed"]'); await page.waitForTimeout(200);
  /* pagine attese: l'impaginazione degli elementi del pacchetto, calcolata prima di scaricare */
  const attese = await h.val(() => {
    const s = M.Store.ui.print || {}; const ctx = M.VH.ctx();
    const tpl = M.PrintTpl.get(s.tplId) || M.PrintTpl.list()[0];
    const items = s.items.map((it) => { const el = M.Printables.get(it.printable); return el ? { title: it.title || el.label, blocks: M.Printables.blocks(it.printable, it.opts, ctx), paper: it.paper || el.paper || tpl.paper, orient: it.orient || el.orient || tpl.orient } : null; }).filter(Boolean);
    return M.PrintLayout.compose(items, tpl, { toc: s.toc }).pages.length;
  });
  const pdf = await h.scarica('[data-a="prDownload"]');
  await page.waitForTimeout(500);
  const info = await h.val(async (b64) => { await M.Pdf.load(); const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const d = await window.PDFLib.PDFDocument.load(bytes); const dati = await M.Pdf.readProject(bytes); return { pagine: d.getPageCount(), dati: !!dati }; }, fs.readFileSync(pdf.percorso).toString('base64'));
  h.controlla('PDF del report mensile con il numero di pagine atteso (' + attese + ')', attese && info.pagine === attese, JSON.stringify(info));
  h.controlla('PDF con i dati del progetto incorporati', info.dati);
  /* reimportazione del PDF da Scambio dati: stessa fine e stessi totali */
  const prima = await h.val(() => { const p = M.Store.confirmed(); const e = M.VH.ctx(p).ev; return { fine: p.sched.finishDay, bac: Math.round(e.BAC), ac: Math.round(e.AC), n: p.activities.length }; });
  await h.vai('scambio/import');
  await page.setInputFiles('#imp-file', pdf.percorso); await page.waitForTimeout(1500);
  await h.foto('pdf-reimportato');
  const nuovo = await h.val(() => { const p = M.Store.db.projects[M.Store.db.projects.length - 1]; return p.id; });
  await h.clic('[data-a="transferOpen"]', { wait: 800 });
  const dopo = await h.val((id) => { const p = M.Store.proj(id); M.Store.schedule(p); const e = M.VH.ctx(p).ev; return { fine: p.sched.finishDay, bac: Math.round(e.BAC), ac: Math.round(e.AC), n: p.activities.length, att: M.Store.db.activeProject === id }; }, nuovo);
  h.controlla('progetto reimportato e aperto', dopo.att);
  h.uguale('progetto reimportato con la stessa fine e gli stessi totali', { fine: dopo.fine, bac: dopo.bac, ac: dopo.ac, n: dopo.n }, prima);
};
