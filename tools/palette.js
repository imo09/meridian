/* meridian - immagini delle pagine principali in ognuna delle cinque palette, in tools/out/palette-<chiave>-<pagina>.png */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8766;
const BASE = 'http://localhost:' + PORT + '/index.html';
const PALETTE = ['meridiana', 'terracotta', 'petrolio', 'cantiere', 'indaco'];
const PAGINE = ['portafoglio', 'programma/gantt', 'controllo'];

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
  await page.waitForTimeout(700);
  let n = 0;
  for (const k of PALETTE) {
    for (const r of PAGINE) {
      await page.goto(BASE + '#/' + r);
      await page.waitForTimeout(300);
      await page.evaluate((chiave) => { M.Store.setPref('palette', chiave); return M.Store.flush(); }, k);
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(out, 'palette-' + k + '-' + r.replace(/\//g, '_') + '.png') });
      n++;
    }
  }
  await browser.close();
  srv.kill();
  console.log(n + ' immagini, ' + errori.length + ' errori');
  errori.forEach((e) => console.log(' - ' + e));
  process.exit(errori.length ? 1 : 0);
})();
