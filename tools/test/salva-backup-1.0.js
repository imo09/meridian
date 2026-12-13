/* meridian - salva una volta sola il backup dei dati dimostrativi della 1.0, per i controlli di migrazione */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'dati', 'backup-1.0.json');
(async () => {
  if (fs.existsSync(OUT)) { console.log('esiste già: non lo sovrascrivo'); return; }
  const srv = spawn('python3', ['-m', 'http.server', '8767'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8767/index.html');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.waitForFunction(() => window.M && M.Store && M.Store.db);
  const dati = await page.evaluate(() => {
    const S = M.Store, p = S.confirmed(); S.schedule(p);
    const ctx = M.VH.ctx();
    return { db: S.db, attesi: { fine: M.U.fd(p.sched.finishDay), spi: M.U.num(ctx.ev.SPI), cpi: M.U.num(ctx.ev.CPI), bac: M.U.num(ctx.ev.BAC) } };
  });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(dati.db));
  fs.writeFileSync(path.join(__dirname, 'dati', 'backup-1.0-attesi.json'), JSON.stringify(dati.attesi, null, 2));
  console.log('salvato', OUT, dati.attesi);
  await browser.close();
  srv.kill();
})();
