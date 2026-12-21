/* meridian - clic: in ogni pagina preme ogni comando visibile (data-a) e controlla che l'app non mostri errori.
   Trova: "Errore nella vista", errori in console, testi come undefined, NaN, [object Object].
   Uso: node tools/clic.js                 elenca i problemi (esce sempre con 0)
        node tools/clic.js --obbligatorio  esce con errore se ne resta uno */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8770;
const BASE = 'http://localhost:' + PORT + '/index.html';
const { pagine } = JSON.parse(fs.readFileSync(path.join(__dirname, 'pagine.json'), 'utf8'));
const OBBL = process.argv.includes('--obbligatorio');
/* comandi da non premere: cambiano utente o dati di tutta l'app, aprono altre finestre, avviano percorsi guidati */
const SALTA = /^(resetDemo|backup|phonePreview|soloOpen|panelWindow|testLoad|testRemove|learnStart|pathStart|switchUser|userDel|install)$/;

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
  const page = await ctx.newPage();
  /* le finestre aperte dai comandi si chiudono subito */
  ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
  const errori = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.goto(BASE);
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await page.reload();
  await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
  const vai = async (r) => { await page.goto(BASE + '#/' + r); await page.waitForTimeout(250); };
  const problemi = []; let clic = 0;
  for (const r of pagine) {
    /* dati puliti a ogni pagina: la selezione della pagina precedente resta, come dopo "Ripristina demo" */
    await page.evaluate(() => { M.Store.reset(); M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
    await vai(r);
    const nomi = await page.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !e.disabled; }; return [...new Set([...document.querySelectorAll('#main [data-a], .top [data-a]')].filter(vis).map((e) => e.getAttribute('data-a')))]; });
    for (const a of nomi) {
      if (SALTA.test(a)) continue;
      const n0 = errori.length;
      const ok = await page.evaluate((a) => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !e.disabled; }; const e = [...document.querySelectorAll('#main [data-a="' + a + '"], .top [data-a="' + a + '"]')].find(vis); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return true; }, a).catch(() => false);
      if (!ok) continue;
      clic++;
      await page.waitForTimeout(120);
      const st = await page.evaluate(() => ({ err: [...document.querySelectorAll('#main .card h2')].some((h) => h.textContent === 'Errore nella vista'), testo: (document.querySelector('.modal') || {}).innerText || '', hash: location.hash })).catch(() => ({ err: false, testo: '', hash: '' }));
      if (st.err) problemi.push(r + ' [' + a + ']: Errore nella vista');
      if (errori.length > n0) problemi.push(r + ' [' + a + ']: ' + errori.slice(n0).join(' / ').replace(/\s+/g, ' ').slice(0, 200));
      const brutto = /.{0,30}(undefined|NaN|\[object Object\]).{0,30}/.exec(st.testo); if (brutto) problemi.push(r + ' [' + a + ']: nella finestra "' + brutto[0].replace(/\s+/g, ' ') + '"');
      for (let k = 0; k < 3; k++) await page.keyboard.press('Escape');
      await page.evaluate(() => { while (M.UI.modalOpen()) M.UI.closeModal(); M.UI.closePop(); }).catch(() => {});
      if (st.err || st.hash.replace(/^#\/?/, '').split('?')[0] !== r) await vai(r);
    }
    const testo = await page.evaluate(() => { const m = document.getElementById('main'); const t = m ? m.innerText : ''; return (t.match(/.{0,30}(undefined|NaN|\[object Object\]|Infinity).{0,30}/g) || []).slice(0, 3).map((x) => x.replace(/\s+/g, ' ')); }).catch(() => []);
    testo.forEach((t) => problemi.push(r + ': nella pagina "' + t + '"'));
  }
  await browser.close(); srv.kill();
  const unici = [...new Set(problemi)];
  unici.forEach((p) => console.log(' - ' + p));
  console.log(clic + ' clic, ' + unici.length + ' problemi');
  process.exit(OBBL && unici.length ? 1 : 0);
})();
