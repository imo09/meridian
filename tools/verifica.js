/* meridian - verifica: apre ogni pagina, raccoglie gli errori della console e salva le immagini in tools/out */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8765;
const BASE = 'http://localhost:' + PORT + '/index.html';
const { pagine } = JSON.parse(fs.readFileSync(path.join(__dirname, 'pagine.json'), 'utf8'));

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const out = path.join(__dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const errori = [];
  /* pagina in un contesto nuovo con i dati dimostrativi; tocco: schermo a tocco (accende i comandi al tocco, T-111) */
  const apri = async (w, h, tocco) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!tocco });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errori.push(page.url() + ' - ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errori.push(page.url() + ' - ' + m.text()); });
    await page.goto(BASE);
    /* benvenuto del primo avvio già visto (T-83): la finestra non copre pagine e test */
    await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
    await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
    return page;
  };
  let page = await apri(1600, 1000);
  for (const r of pagine) {
    await page.goto(BASE + '#/' + r);
    await page.reload();
    await page.waitForTimeout(700);
    /* un solo titolo per pagina, uguale all'ultima voce del percorso (T-118) */
    const tit = await page.evaluate(() => ({ h: [...document.querySelectorAll('h1')].map((x) => x.textContent.trim()), p: ((document.querySelector('.crumb [aria-current="page"]') || {}).textContent || '').trim() }));
    if (tit.h.length !== 1 || tit.h[0] !== tit.p) errori.push(r + ' - titolo di pagina "' + tit.h.join('", "') + '", percorso "' + tit.p + '"');
    await page.screenshot({ path: path.join(out, r.replace(/\//g, '_') + '.png') });
  }
  /* Programma compatto (T-104, T-114): a 1.280 x 720 i comandi stanno su una riga e la tabella comincia entro 140 px */
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(BASE + '#/programma/gantt');
  await page.reload();
  await page.waitForTimeout(700);
  const misura = () => page.evaluate(() => { const gl = document.getElementById('gl'); return gl ? { top: Math.round(gl.getBoundingClientRect().top) } : null; });
  const tabella = await misura();
  if (!tabella || tabella.top > 140) errori.push('programma/gantt 1280x720 - la tabella comincia a ' + (tabella ? tabella.top : '?') + ' px (massimo 140)');
  await page.screenshot({ path: path.join(out, 'programma_compatto.png') });
  /* il Programma riempie la finestra e la pagina non scorre (T-113) */
  for (const [w, h] of [[1366, 768], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(300);
    const extra = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    if (extra > 0) errori.push('programma/gantt ' + w + 'x' + h + ' - la pagina scorre di ' + extra + ' px');
  }
  await page.click('.ptool [data-a="focusPop"]');
  await page.screenshot({ path: path.join(out, 'programma_focus_aperti.png') });
  await page.keyboard.press('Escape');
  /* telefono, tablet (T-103) e finestra stretta (T-111): immagini e controlli di larghezza, bersagli e testo */
  const formati = [
    { nome: 'telefono', w: 390, h: 844, testo: true, tocco: true },
    { nome: 'telefono-orizz', w: 844, h: 390, testo: true, tocco: true },
    { nome: 'tablet', w: 820, h: 1180, testo: false, tocco: true },
    /* finestra stretta con il mouse: restano i comandi da computer (T-111) */
    { nome: 'stretta', w: 1024, h: 768, testo: false, tocco: false, pagine: ['programma/gantt', 'controllo/ev', 'struttura/wbs'] }
  ];
  /* sul telefono: le quattro schede e gli stati principali; sul tablet: tutte le pagine */
  const viste = [
    ['sintesi', { mTab: 'sintesi' }], ['programma', { mTab: 'programma' }], ['programma-dettagli', { mTab: 'programma', mOpen: 'A1030' }],
    ['avanzamento', { mTab: 'avanzamento', mAct: null }], ['avanzamento-modulo', { mTab: 'avanzamento', mAct: 'A1030' }], ['altro', { mTab: 'altro' }], ['campanella', { mTab: 'sintesi', bell: true }]
  ];
  const controlli = (testo, tocco) => page.evaluate(([testo, tocco]) => {
    const out = []; const vw = window.innerWidth;
    const vis = (el) => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]'); };
    const nome = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
    /* nessun elemento esce in larghezza: fuori dalla finestra e non tagliato da un contenitore che scorre */
    if (document.documentElement.scrollWidth > vw + 1) out.push('la pagina è larga ' + document.documentElement.scrollWidth + ' px');
    document.querySelectorAll('body *').forEach((el) => {
      if (!vis(el)) return; const r = el.getBoundingClientRect(); if (r.right <= vw + 1 && r.left >= -1) return;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (getComputedStyle(p).overflowX !== 'visible') { const pr = p.getBoundingClientRect(); if (pr.right <= vw + 1 && pr.left >= -1) return; } }
      out.push('esce in larghezza: ' + nome(el));
    });
    /* comandi al tocco accesi solo con il dito */
    if (document.body.classList.contains('tablet') && !tocco) out.push('comandi al tocco accesi senza tocco');
    if (tocco && !document.body.classList.contains('tablet') && !document.body.classList.contains('phone')) out.push('comandi al tocco spenti con il tocco');
    /* con il tocco: bersagli di almeno 40 x 40 px; conta l'area di tocco allargata con ::after (come l'icona i); i collegamenti nel testo (.lnk) restano esclusi */
    if (tocco) document.querySelectorAll('button, a.btn, a.btn-p, a.btn-d, [role="button"], select').forEach((el) => {
      if (!vis(el) || el.classList.contains('lnk')) return;
      const r = el.getBoundingClientRect(); let W = r.width, H = r.height;
      const af = getComputedStyle(el, '::after'); if (af.content !== 'none' && af.position === 'absolute') { const n = (v) => -Math.min(0, parseFloat(v) || 0); W += n(af.left) + n(af.right); H += n(af.top) + n(af.bottom); }
      if (W < 39.5 || H < 39.5) out.push('pulsante di ' + Math.round(W) + ' x ' + Math.round(H) + ' px: ' + nome(el));
    });
    /* testo di almeno 12 px sul telefono */
    if (testo) {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        const el = t.parentElement; if (!t.textContent.trim() || !el || !vis(el) || /SCRIPT|STYLE|TITLE/.test(el.tagName)) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 11.95) out.push('testo di ' + fs + ' px: ' + nome(el));
      }
    }
    return [...new Set(out)];
  }, [testo, !!tocco]);
  for (const f of formati) {
    await page.context().close();
    page = await apri(f.w, f.h, f.tocco);
    const elenco = f.nome === 'tablet' || f.pagine ? (f.pagine || pagine).map((r) => [r.replace(/\//g, '_'), r]) : viste.map(([n, v]) => [n, v]);
    for (const [n, v] of elenco) {
      if (typeof v === 'string') { await page.goto(BASE + '#/' + v); await page.reload(); await page.waitForTimeout(600); }
      else {
        await page.goto(BASE + '#/portafoglio');
        await page.evaluate((v) => { const S = M.Store; const id = (c) => (c ? (S.confirmed().activities.find((a) => a.code === c) || {}).id : c); S.ui.mTab = v.mTab; S.ui.mOpen = id(v.mOpen) || null; S.ui.mAct = 'mAct' in v ? id(v.mAct) : S.ui.mAct; S.saveUi(); }, v);
        await page.reload(); await page.waitForTimeout(600);
        if (v.bell) { await page.click('.mhd [data-a="bellMenu"]'); await page.waitForTimeout(250); }
      }
      /* tablet: tabella e Gantt affiancati, alla stessa altezza e senza vuoti; nella tabella si vedono le prime tre colonne (T-125) */
      if (f.nome === 'tablet' && v === 'programma/gantt') (await page.evaluate(() => {
        const R = (id) => document.getElementById(id).getBoundingClientRect(), gl = R('gl'), gr = R('gr'), sp = R('gsplit'), out = [];
        const fineTab = gl.right - (document.getElementById('gl').offsetWidth - document.getElementById('gl').clientWidth);
        if (Math.abs(gl.top - gr.top) > 1) out.push('tabella e Gantt non alla stessa altezza: ' + Math.round(gl.top) + ' e ' + Math.round(gr.top) + ' px');
        if (Math.abs(fineTab - sp.left) > 1) out.push('la tabella finisce a ' + Math.round(fineTab) + ' px e il divisore comincia a ' + Math.round(sp.left) + ' px');
        const th = document.querySelectorAll('#gl thead th')[2]; if (th && th.getBoundingClientRect().right > sp.left + 1) out.push('la terza colonna della tabella è tagliata');
        return out;
      })).forEach((e) => errori.push(f.nome + ' ' + n + ' - ' + e));
      (await controlli(f.testo, f.tocco)).forEach((e) => errori.push(f.nome + ' ' + f.w + 'x' + f.h + ' ' + n + ' - ' + e));
      await page.screenshot({ path: path.join(out, f.nome + '_' + n + '.png') });
    }
  }
  await browser.close();
  srv.kill();
  console.log(errori.length + ' errori');
  errori.forEach((e) => console.log(' - ' + e));
  process.exit(errori.length ? 1 : 0);
})();
