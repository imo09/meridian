/* meridian - prestazioni: tempi misurati su un progetto da 3.000 attività (M.Demo.big), mediana di 5 ripetizioni, errore se una mediana supera la soglia */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8765;
const BASE = 'http://localhost:' + PORT + '/index.html';
const N = 3000;
const RIPETI = 5;

/* soglie in millisecondi */
const SOGLIE = [
  { id: 'f9', nome: 'F9 (S.f9)', soglia: 1500 },
  { id: 'selezione', nome: 'Selezione di un\'attività fino al pannello Dettagli aggiornato', soglia: 100 },
  { id: 'gantt', nome: 'Disegno della pagina del Gantt (App.render)', soglia: 300 },
  { id: 'focus', nome: 'Cambio di Focus', soglia: 300 },
  { id: 'sintesi', nome: 'Apertura di Costi e ricavi › Sintesi', soglia: 500 },
  { id: 'scorrimento', nome: 'Scorrimento del Gantt di 2.000 px in 20 passi (95° percentile dei fotogrammi)', soglia: 50 },
  { id: 'ricerca', nome: 'Ricerca "a2" con Ctrl+F fino ai risultati', soglia: 150 }
];

const mediana = (v) => { const s = v.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
/* numero con la virgola, il punto delle migliaia e due decimali */
const ms = (x) => { const [i, d] = x.toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' ms'; };

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errori = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  await page.goto(BASE);
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await page.reload();
  await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
  await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); });

  /* progetto da 3.000 attività, attivo e schedulato una prima volta */
  await page.evaluate((n) => {
    const S = M.Store;
    const p = M.Demo.big(n);
    S.db.projects.push(p);
    S.setActive(p.id);
    S.schedule(p);
    location.hash = '#/programma/gantt';
  }, N);
  await page.waitForTimeout(800);
  const att = await page.evaluate(() => M.Store.P().activities.length);
  if (att !== N) errori.push('il progetto ha ' + att + ' attività invece di ' + N);

  const misure = {};
  const giri = (id, v) => { misure[id] = v; };

  /* F9 */
  giri('f9', await page.evaluate(async (k) => {
    const v = [];
    for (let i = 0; i < k; i++) { M.Store.confirmed().dirty = true; const t0 = performance.now(); const r = M.Store.f9(); v.push(performance.now() - t0); if (!r.ok) throw new Error('schedulazione non riuscita'); await new Promise((r2) => setTimeout(r2, 50)); }
    return v;
  }, RIPETI));

  /* selezione con il pannello Dettagli aperto */
  await page.evaluate(() => { M.Panels.open('detail'); });
  await page.waitForTimeout(300);
  giri('selezione', await page.evaluate(async (k) => {
    const v = [];
    const rows = [...document.querySelectorAll('#gl tr[data-id]')];
    for (let i = 0; i < k; i++) {
      const tr = rows[10 + i * 3];
      const id = tr.getAttribute('data-id');
      const code = M.Store.P().activities.find((a) => a.id === id).code;
      const t0 = performance.now();
      tr.querySelector('td').click();
      const body = document.querySelector('[data-pbody="detail"]');
      if (!body || !body.textContent.includes(code)) throw new Error('pannello Dettagli non aggiornato su ' + code);
      v.push(performance.now() - t0);
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    }
    return v;
  }, RIPETI));

  /* disegno della pagina del Gantt */
  giri('gantt', await page.evaluate(async (k) => {
    const v = [];
    for (let i = 0; i < k; i++) { const t0 = performance.now(); M.App.render(); v.push(performance.now() - t0); await new Promise((r) => setTimeout(r, 30)); }
    return v;
  }, RIPETI));

  /* cambio di Focus */
  giri('focus', await page.evaluate(async (k) => {
    const v = [];
    for (let i = 0; i < k; i++) { const t0 = performance.now(); M.Focus.apply(i % 2 ? 'full' : 'crit'); v.push(performance.now() - t0); await new Promise((r) => setTimeout(r, 30)); }
    M.Focus.apply('full');
    return v;
  }, RIPETI));

  /* scorrimento del Gantt: 20 passi da 100 px, uno per fotogramma */
  giri('scorrimento', await page.evaluate(async (k) => {
    const out = [];
    for (let i = 0; i < k; i++) {
      const gr = document.getElementById('gr'); if (!gr) throw new Error('Gantt non trovato');
      gr.scrollTop = 0;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const frames = [];
      let last = performance.now();
      await new Promise((done) => {
        let step = 0;
        const tick = (t) => {
          frames.push(t - last); last = t;
          if (step++ >= 20) { done(); return; }
          gr.scrollTop += 100;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame((t) => { last = t; gr.scrollTop += 100; step = 1; requestAnimationFrame(tick); });
      });
      const s = frames.slice().sort((a, b) => a - b);
      out.push(s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)]);
    }
    return out;
  }, RIPETI));

  /* apertura di Costi e ricavi › Sintesi dal Gantt */
  giri('sintesi', await page.evaluate(async (k) => {
    const v = [];
    for (let i = 0; i < k; i++) {
      location.hash = '#/programma/gantt';
      await new Promise((r) => setTimeout(r, 150));
      const fine = new Promise((r) => window.addEventListener('hashchange', () => setTimeout(r, 0), { once: true }));
      const t0 = performance.now();
      location.hash = '#/costi/sintesi';
      await fine;
      if (!document.querySelector('.main h1') || document.querySelector('.main h1').textContent.trim() !== 'Sintesi') throw new Error('Sintesi non aperta');
      v.push(performance.now() - t0);
    }
    return v;
  }, RIPETI));

  /* ricerca: Ctrl+F, "a2", fino ai risultati a schermo */
  await page.evaluate(() => { location.hash = '#/programma/gantt'; });
  await page.waitForTimeout(400);
  const ric = [];
  for (let i = 0; i < RIPETI; i++) {
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+f');
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'gsearch');
    await page.evaluate(() => { const i = document.getElementById('gsearch'); i.value = ''; M.Views.ricerca.close(); });
    ric.push(await page.evaluate(async () => {
      const i = document.getElementById('gsearch');
      const t0 = performance.now();
      i.value = 'a2';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => { const c = () => { const b = document.getElementById('gsearch-res'); if (b && b.querySelector('.sri')) r(); else requestAnimationFrame(c); }; c(); });
      return performance.now() - t0;
    }));
  }
  giri('ricerca', ric);

  await browser.close();
  srv.kill();

  console.log('Progetto: ' + N + ' attività; ' + RIPETI + ' ripetizioni per misura');
  console.log('Computer: ' + os.cpus()[0].model + ', ' + os.cpus().length + ' processori, ' + Math.round(os.totalmem() / 1073741824) + ' GB, ' + os.platform() + ' ' + os.release() + '; Chromium ' + browser.version());
  let fuori = 0;
  SOGLIE.forEach((s) => {
    const m = mediana(misure[s.id]);
    const ok = m <= s.soglia;
    if (!ok) fuori++;
    console.log((ok ? 'ok   ' : 'NO   ') + s.nome + ': mediana ' + ms(m) + ' (soglia ' + ms(s.soglia) + '; misure ' + misure[s.id].map(ms).join(', ') + ')');
  });
  errori.forEach((e) => console.log(' - errore: ' + e));
  console.log(fuori + ' misure oltre la soglia, ' + errori.length + ' errori');
  process.exit(fuori || errori.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
