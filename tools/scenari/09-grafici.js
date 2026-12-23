/* meridian - scenario: grafici leggibili a schermo e in stampa, finestre che si aprono dall'inizio (T-133) */
'use strict';
exports.nome = 'Grafici e finestre';
exports.run = async (h) => {
  const page = await h.apri({ viewport: { width: 1280, height: 720 } });
  for (const w of [1024, 1280, 1366]) {
    await page.setViewportSize({ width: w, height: 720 });
    const piccoli = [];
    for (const r of ['controllo/ev', 'controllo/risultato', 'costi/curve', 'costi/materiali', 'costi/cashflow', 'risorse/istogrammi']) {
      await h.vai(r);
      const k = await h.val(() => Math.min(...[...document.querySelectorAll('.main svg.chart')].map((s) => 11 * s.getBoundingClientRect().width / s.viewBox.baseVal.width)));
      if (k < 10) piccoli.push(r + ' ' + k.toFixed(1));
    }
    h.uguale('testi dei grafici di almeno 10 px a ' + w, piccoli.join(', '), '');
  }
  await page.setViewportSize({ width: 1280, height: 585 });
  await h.vai('costi/curve');
  h.controlla('costi per mese senza scritte sopra le barre', !(await h.val(() => [...document.querySelectorAll('svg[aria-label="Costi per mese"] text.lbl')].length)));

  /* editor delle curve e anteprima dei tempi: dall'inizio, con le parti alla loro altezza */
  await h.val(() => { const t = M.U.dnOf('2026-11-02'), days = []; for (let i = 0; i < 120; i++) if (M.U.weekday(t + i) < 5) days.push(t + i); M.CurveEditor.open({ curve: 'attivita', days, amount: 100000, onApply() {} }); });
  await page.waitForTimeout(200);
  const e = await h.val(() => { const s = document.querySelector('#cv-svg').getBoundingClientRect(), p = document.querySelector('.cvpre'); return [document.querySelector('.modal-b').scrollTop, Math.round(s.height) >= 236, p.scrollHeight <= p.clientHeight + 1]; });
  h.uguale('editor delle curve dall\'inizio, grafico e forme interi', JSON.stringify(e), '[0,true,true]');
  await h.val(() => { M.UI.closeModal(); M.Store.mutate((x) => { x.risks.slice(0, 3).forEach((r) => { r.on = true; r.impact = { days: 5, cost: 1000, actId: 'A1030' }; r.prob = 50; }); }, { label: 'rischi' }); });
  await h.vai('controllo/risultato'); await page.click('[data-a=whatIfOpen]'); await page.waitForTimeout(200);
  const a = await h.val(() => { const t = document.querySelector('.modal-b .tw'); return [document.querySelector('.modal-b').scrollTop, t.querySelectorAll('tbody tr').length, t.scrollHeight <= t.clientHeight + 1]; });
  h.uguale('elementi applicati: tre righe visibili', JSON.stringify(a), '[0,3,true]');
  await h.val(() => M.UI.closeModal());

  /* stampa: i grafici conservano linee e caratteri */
  const s = await h.val(async () => {
    const b = M.Printables.blocks('ev', {}, M.VH.ctx()), g = b.find((x) => x.type === 'svg');
    const im = await M.Pdf.svgImage(g.svg, g.w, g.h); const t = decodeURIComponent(im.src);
    const linea = t.match(/<line[^>]*stroke-dasharray:5px, 4px[^>]*>/) || t.match(/<line[^>]*stroke-dasharray:5[^>]*>/);
    const testi = [...g.svg.matchAll(/<text[^>]*>([^<]*)</g)].map((x) => x[1]);
    return { linea: !!linea && !/stroke:none/.test(linea[0]), carattere: t.includes('@font-face'), piccolo: /font-size:11px/.test(t), doppie: testi.filter((x) => /^(\S+) \1 /.test(x)).length, valori: ['pv', 'ev', 'ac'].every((k) => testi.some((x) => x.startsWith(M.Lex.label(k) + ' '))) };
  });
  h.uguale('grafico stampato con linea della data, carattere e valori', JSON.stringify(s), '{"linea":true,"carattere":true,"piccolo":true,"doppie":0,"valori":true}');
};
