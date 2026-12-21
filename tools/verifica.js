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
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errori = [];
  page.on('pageerror', (e) => errori.push(page.url() + ' - ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(page.url() + ' - ' + m.text()); });
  await page.goto(BASE);
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await page.reload();
  /* benvenuto del primo avvio già visto (T-83): la finestra non copre pagine e test */
  await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
  await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
  for (const r of pagine) {
    await page.goto(BASE + '#/' + r);
    await page.reload();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, r.replace(/\//g, '_') + '.png') });
  }
  /* Programma compatto (T-104): a 1.280 x 720 con le righe chiuse la tabella comincia entro 190 px; con una riga aperta il Gantt resta alto almeno 300 px */
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(BASE + '#/programma/gantt');
  await page.reload();
  await page.waitForTimeout(700);
  const misura = () => page.evaluate(() => { const gl = document.getElementById('gl'), gr = document.getElementById('gr'); return gl && gr ? { top: Math.round(gl.getBoundingClientRect().top), h: Math.round(Math.min(gr.getBoundingClientRect().bottom, window.innerHeight) - gr.getBoundingClientRect().top) } : null; });
  const chiuse = await misura();
  if (!chiuse || chiuse.top > 190) errori.push('programma/gantt 1280x720 - la tabella comincia a ' + (chiuse ? chiuse.top : '?') + ' px (massimo 190)');
  await page.screenshot({ path: path.join(out, 'programma_compatto.png') });
  await page.click('.fbar .fold');
  await page.waitForTimeout(300);
  const aperta = await misura();
  if (!aperta || aperta.h < 300) errori.push('programma/gantt 1280x720 - con la riga Focus aperta il Gantt è alto ' + (aperta ? aperta.h : '?') + ' px (minimo 300)');
  await page.screenshot({ path: path.join(out, 'programma_focus_aperti.png') });
  await page.click('.fbar .fold');
  /* telefono e tablet (T-103): immagini a tre formati e controlli di larghezza, bersagli e testo */
  const formati = [
    { nome: 'telefono', w: 390, h: 844, testo: true },
    { nome: 'telefono-orizz', w: 844, h: 390, testo: true },
    { nome: 'tablet', w: 820, h: 1180, testo: false }
  ];
  /* sul telefono: le quattro schede e gli stati principali; sul tablet: tutte le pagine */
  const viste = [
    ['sintesi', { mTab: 'sintesi' }], ['programma', { mTab: 'programma' }], ['programma-dettagli', { mTab: 'programma', mOpen: 'A1030' }],
    ['avanzamento', { mTab: 'avanzamento', mAct: null }], ['avanzamento-modulo', { mTab: 'avanzamento', mAct: 'A1030' }], ['altro', { mTab: 'altro' }], ['campanella', { mTab: 'sintesi', bell: true }]
  ];
  const controlli = (testo) => page.evaluate((testo) => {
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
    /* bersagli di almeno 40 x 40 px; conta l'area di tocco allargata con ::after (come l'icona i); i collegamenti nel testo (.lnk) restano esclusi */
    document.querySelectorAll('button, a.btn, a.btn-p, a.btn-d, [role="button"], select').forEach((el) => {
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
  }, testo);
  for (const f of formati) {
    await page.setViewportSize({ width: f.w, height: f.h });
    const elenco = f.nome === 'tablet' ? pagine.map((r) => [r.replace(/\//g, '_'), r]) : viste.map(([n, v]) => [n, v]);
    for (const [n, v] of elenco) {
      if (typeof v === 'string') { await page.goto(BASE + '#/' + v); await page.reload(); await page.waitForTimeout(600); }
      else {
        await page.goto(BASE + '#/portafoglio');
        await page.evaluate((v) => { const S = M.Store; const id = (c) => (c ? (S.confirmed().activities.find((a) => a.code === c) || {}).id : c); S.ui.mTab = v.mTab; S.ui.mOpen = id(v.mOpen) || null; S.ui.mAct = 'mAct' in v ? id(v.mAct) : S.ui.mAct; S.saveUi(); }, v);
        await page.reload(); await page.waitForTimeout(600);
        if (v.bell) { await page.click('.mhd [data-a="bellMenu"]'); await page.waitForTimeout(250); }
      }
      (await controlli(f.testo)).forEach((e) => errori.push(f.nome + ' ' + f.w + 'x' + f.h + ' ' + n + ' - ' + e));
      await page.screenshot({ path: path.join(out, f.nome + '_' + n + '.png') });
    }
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  await browser.close();
  srv.kill();
  console.log(errori.length + ' errori');
  errori.forEach((e) => console.log(' - ' + e));
  process.exit(errori.length ? 1 : 0);
})();
