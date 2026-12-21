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
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + '#/portafoglio');
  await page.reload();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, 'telefono.png') });
  await browser.close();
  srv.kill();
  console.log(errori.length + ' errori');
  errori.forEach((e) => console.log(' - ' + e));
  process.exit(errori.length ? 1 : 0);
})();
