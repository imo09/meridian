/* meridian - esegue i test di tools/test/casi nella pagina dell'app */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PORT = 8766;

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto('http://localhost:' + PORT + '/index.html');
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await page.reload();
  /* benvenuto del primo avvio già visto (T-83): la finestra non copre pagine e test */
  await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
  await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
  await page.addScriptTag({ path: path.join(__dirname, 'assert.js') });
  const dir = path.join(__dirname, 'casi');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) await page.addScriptTag({ path: path.join(dir, f) });
  const esiti = await page.evaluate(() => T.run());
  await browser.close();
  srv.kill();
  const ko = esiti.filter((e) => !e.ok);
  esiti.forEach((e) => console.log((e.ok ? 'ok   ' : 'NO   ') + e.nome + (e.ok ? '' : ' - ' + e.err)));
  console.log(esiti.length - ko.length + ' superati, ' + ko.length + ' falliti');
  process.exit(ko.length ? 1 : 0);
})();
