/* meridian - scenari completi automatici: l'app usata come una persona (clic, tastiera, trascinamenti), con i controlli dei risultati.
   Esegue in ordine gli script di tools/scenari/, salva le immagini dei passi in tools/out/scenari/ ed esce con errore se un controllo fallisce.
   Uso: node tools/scenari.js [parte del nome di uno scenario] */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8768;
const ORIGIN = 'http://localhost:' + PORT;
const BASE = ORIGIN + '/index.html';
const OUT = path.join(__dirname, 'out', 'scenari');

(async () => {
  const filtro = process.argv[2] || '';
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  /* lingua italiana anche per i campi del browser: le date si scrivono gg/mm/aaaa */
  const browser = await chromium.launch({ args: ['--lang=it-IT'], env: Object.assign({}, process.env, { LANGUAGE: 'it', LANG: 'it_IT.UTF-8' }) });
  const dir = path.join(__dirname, 'scenari');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f.includes(filtro)).sort();
  const tutti = [];
  /* richieste verso indirizzi diversi dall'origine dell'app (T-97) */
  const esterne = [];
  for (const f of files) {
    const sc = require(path.join(dir, f));
    const nome = f.replace(/\.js$/, '');
    const controlli = [];
    const errori = [];
    let n = 0;
    const t0 = Date.now();
    /* strumenti passati allo scenario */
    const h = {
      BASE, ORIGIN,
      /* nuova finestra con i dati del browser vuoti; opzioni: viewport, expert, welcome (lascia il benvenuto del primo avvio), progetti (id di collaudo da caricare) */
      async apri(o) {
        o = o || {};
        const ctx = await browser.newContext({ viewport: o.viewport || { width: 1600, height: 1000 }, acceptDownloads: true, hasTouch: !!o.touch, locale: 'it-IT' });
        await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
        const page = await ctx.newPage();
        page.setDefaultTimeout(10000);
        page.on('pageerror', (e) => errori.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
        page.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) esterne.push(nome + ': ' + u); });
        await page.goto(BASE);
        await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
        if (!o.welcome) await page.evaluate((x) => { M.Store.setPref('learn.offered', true, { render: false }); if (x) M.Store.setPref('expert', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); }, !!o.expert);
        h.page = page;
        return page;
      },
      /* carica un progetto dalla galleria degli esempi (Portafoglio) e lo apre dal Portafoglio */
      async collaudo(id) {
        const page = h.page;
        await h.vai('portafoglio');
        await page.click('[data-a="exGallery"]');
        await page.click('.ex [data-a="exLoad"][data-id="' + id + '"]');
        await page.waitForSelector('.ex [data-a="exOpen"][data-id="' + id + '"]', { timeout: 20000 });
        await page.click('.modal-f [data-a="closeModal"]');
        await page.click('[data-a="openProject"][data-id="pK-' + id + '"]');
        await page.waitForFunction((pid) => M.Store.db.activeProject === pid, 'pK-' + id);
        await page.waitForTimeout(300);
      },
      async vai(route) { await h.page.evaluate((r) => { location.hash = '#/' + r; }, route); await h.page.waitForTimeout(450); },
      async clic(sel, o) { await h.page.click(sel, o); await h.page.waitForTimeout((o && o.wait) || 250); },
      async scrivi(sel, testo) { await h.page.fill(sel, String(testo)); await h.page.dispatchEvent(sel, 'change'); await h.page.waitForTimeout(150); },
      val(fn, arg) { return h.page.evaluate(fn, arg); },
      async attendi(fn, arg, ms) { await h.page.waitForFunction(fn, arg, { timeout: ms || 8000 }); },
      /* trascina con il mouse dal centro di un elemento al centro di un altro (o a un punto { x, y }) */
      async trascina(da, a, o) {
        const page = h.page;
        const box = async (s) => (typeof s === 'string' ? page.locator(s).first().boundingBox() : s);
        const b1 = await box(da), b2 = await box(a);
        if (!b1 || !b2) throw new Error('elemento non trovato per il trascinamento: ' + (b1 ? a : da));
        const x1 = b1.x + (b1.width || 0) * ((o && o.fx) !== undefined ? o.fx : 0.5), y1 = b1.y + (b1.height || 0) / 2;
        const x2 = b2.x + (b2.width || 0) * ((o && o.tx) !== undefined ? o.tx : 0.5), y2 = b2.y + (b2.height || 0) / 2;
        await page.mouse.move(x1, y1); await page.mouse.down();
        const steps = 12;
        for (let i = 1; i <= steps; i++) { await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps); await page.waitForTimeout(16); }
        await page.waitForTimeout(120);
        await page.mouse.up();
        await page.waitForTimeout(350);
      },
      /* file scaricato dal clic su un elemento: { nome, percorso } */
      async scarica(sel) {
        const [d] = await Promise.all([h.page.waitForEvent('download', { timeout: 60000 }), h.page.click(sel)]);
        const p = path.join(OUT, nome + '-' + d.suggestedFilename());
        await d.saveAs(p);
        return { nome: d.suggestedFilename(), percorso: p };
      },
      async foto(t) { n++; await h.page.screenshot({ path: path.join(OUT, nome + '-' + String(n).padStart(2, '0') + '-' + t + '.png') }); },
      controlla(t, ok, dettaglio) { controlli.push({ t, ok: !!ok, d: ok ? '' : String(dettaglio === undefined ? '' : dettaglio) }); },
      uguale(t, v, atteso) { const ok = JSON.stringify(v) === JSON.stringify(atteso); controlli.push({ t, ok, d: ok ? '' : 'atteso ' + JSON.stringify(atteso) + ', ottenuto ' + JSON.stringify(v) }); }
    };
    try { await sc.run(h); }
    catch (e) { const ln = e.message.split('\n'); controlli.push({ t: 'scenario completato senza interruzioni', ok: false, d: ln[0] + ' ' + (ln.find((x) => /waiting for|locator\(/.test(x)) || '').trim() + ' ' + (e.stack || '').split('\n').filter((x) => x.includes('scenari/')).slice(0, 1).join('').trim() }); try { await h.foto('errore'); } catch (e2) { /* */ } }
    h.controlla('nessun errore nella console', !errori.length, errori.slice(0, 3).join(' | '));
    if (h.page) await h.page.context().close();
    const ko = controlli.filter((c) => !c.ok);
    console.log((ko.length ? 'NO   ' : 'ok   ') + nome + ' (' + controlli.length + ' controlli, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
    controlli.forEach((c) => console.log('     ' + (c.ok ? 'ok ' : 'NO ') + c.t + (c.ok ? '' : ' - ' + c.d)));
    tutti.push({ nome, controlli });
  }
  await browser.close();
  srv.kill();
  const esito = { scenari: tutti, esterne };
  fs.writeFileSync(path.join(OUT, 'esito.json'), JSON.stringify(esito, null, 1));
  if (esterne.length) console.log('NO   richieste verso indirizzi esterni: ' + esterne.slice(0, 5).join(', '));
  const ko = tutti.reduce((t, s) => t + s.controlli.filter((c) => !c.ok).length, 0);
  console.log(tutti.length + ' scenari, ' + tutti.reduce((t, s) => t + s.controlli.length, 0) + ' controlli, ' + ko + ' falliti');
  process.exit(ko || esterne.length ? 1 : 0);
})();
