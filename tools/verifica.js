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
  for (const r of pagine) {
    await page.goto(BASE + '#/' + r);
    await page.reload();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, r.replace(/\//g, '_') + '.png') });
  }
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
