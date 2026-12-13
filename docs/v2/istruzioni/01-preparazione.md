# 01 - Preparazione (T-01 ... T-03)

Strumenti che tutti i task successivi usano per verificarsi da soli. Il codice qui sotto è già stato provato sulla versione 1.0: va copiato così com'è.

## T-01 Verifica automatica delle pagine

- **Backlog**: BAS-01.
- **Obiettivo**: un comando che apre ogni pagina dell'app, raccoglie gli errori della console e salva un'immagine di ciascuna.
- **Prima leggi**: [00-come-lavorare.md](00-come-lavorare.md), `index.html`, `js/app.js` (righe 10-20, elenco `NAV`).
- **File**: crea `tools/verifica.js`, `tools/pagine.json`, `docs/v2/diario.md`; modifica `.gitignore` (crealo se non c'è).
- **Passi**:
  1. Crea `tools/pagine.json` con le pagine di oggi (i task T-10 e T-22 lo aggiorneranno):
```json
{ "pagine": ["portafoglio", "struttura", "attivita", "schedula", "risorse", "costi", "avanzamento", "controllo", "scambio", "admin", "catalogo"] }
```
  2. Crea `tools/verifica.js`:
```js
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
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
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
```
  3. Aggiungi a `.gitignore` la riga `tools/out/`.
  4. Crea `docs/v2/diario.md` con il titolo `# Diario dello sviluppo 2.0` e una tabella con colonne Data, Blocco, Task, Verifiche, Note. A fine blocco si aggiunge la riga "Blocco Bnn completato".
- **Non fare**: non installare Playwright con npm: nell'ambiente è già disponibile. Non cambiare file dell'app.
- **Verifica**: `node tools/verifica.js` stampa `0 errori` e crea 12 immagini in `tools/out/`.
- **Commit**: `Aggiunge la verifica automatica delle pagine`.

## T-02 Test nel browser

- **Backlog**: BAS-01.
- **Obiettivo**: eseguire test scritti in JavaScript dentro la pagina vera dell'app, con i dati dimostrativi ricreati prima di ogni test.
- **Prima leggi**: `js/store.js` (funzioni `reset`, `schedule`), `js/views/common.js` (funzione `VH.ctx`).
- **File**: crea `tools/test/assert.js`, `tools/test/run.js`, `tools/test/casi/01-dati-dimostrativi.js`, `tools/test/salva-backup-1.0.js`, `tools/test/dati/backup-1.0.json`, `tools/test/dati/backup-1.0-attesi.json`.
- **Passi**:
  1. Crea `tools/test/assert.js`:
```js
/* meridian - mini libreria di test, caricata nella pagina dell'app */
(function () {
  'use strict';
  const casi = [];
  const T = {
    test(nome, fn) { casi.push({ nome, fn }); },
    eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg ? msg + ': ' : '') + 'atteso ' + JSON.stringify(b) + ', ottenuto ' + JSON.stringify(a)); },
    ok(v, msg) { if (!v) throw new Error(msg || 'condizione falsa'); },
    reset() { M.Store.reset(); M.Store.ui.sel = null; },
    async run() {
      const esiti = [];
      for (const c of casi) {
        try { T.reset(); await c.fn(); esiti.push({ nome: c.nome, ok: true }); }
        catch (e) { esiti.push({ nome: c.nome, ok: false, err: e.message }); }
      }
      return esiti;
    }
  };
  window.T = T;
})();
```
  2. Crea `tools/test/run.js` (usa la porta 8766, così non si scontra con un server già aperto sulla 8765):
```js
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
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.waitForFunction(() => window.M && M.App && M.Store && M.Store.db);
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
```
  3. Crea il primo caso, che fissa i valori del progetto dimostrativo:
```js
/* valori del progetto dimostrativo (README): fine 14/10/27, SPI 0,80, CPI 0,87 */
T.test('fine prevista del progetto dimostrativo', () => {
  const S = M.Store, p = S.confirmed();
  S.schedule(p);
  T.eq(M.U.fd(p.sched.finishDay), '14/10/27');
});
T.test('indici SPI e CPI del progetto dimostrativo', () => {
  const ctx = M.VH.ctx();
  T.eq(M.U.num(ctx.ev.SPI), '0,80', 'SPI');
  T.eq(M.U.num(ctx.ev.CPI), '0,87', 'CPI');
});
```
  4. Regola per i casi successivi: un file per area, nome `NN-area.js` (es. `05-cronologia.js`), test con nomi in italiano, nessun test dipende da un altro.
  5. Salva subito, prima di qualsiasi modifica all'app, il backup dei dati dimostrativi della 1.0 con i valori attesi: serve ai controlli di migrazione di T-97. Crea `tools/test/salva-backup-1.0.js` (già provato) ed eseguilo una volta: crea `tools/test/dati/backup-1.0.json` e `tools/test/dati/backup-1.0-attesi.json` (fine 14/10/27, SPI 0,80, CPI 0,87, BAC 4.800.000,00). Entrambi i file vanno nel commit.
     ```js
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
     ```
- **Non fare**: non modificare `js/` per far passare un test.
- **Verifica**: `node tools/test/run.js` stampa `2 superati, 0 falliti`.
- **Commit**: `Aggiunge i test nel browser`.

## T-03 Controllo delle regole

- **Backlog**: BAS-01.
- **Obiettivo**: un comando che controlla le regole di testo e di codice. Le regole si accendono una alla volta nei task che le rendono possibili.
- **Prima leggi**: [00-come-lavorare.md](00-come-lavorare.md), sezione 1.
- **File**: crea `tools/regole.js`, `tools/regole.json`.
- **Passi**:
  1. Crea `tools/regole.json` (solo la regola dei caratteri accesa):
```json
{
  "caratteri": true,
  "minuscole": false,
  "software": false,
  "colori": false,
  "tasti": false
}
```
  2. Crea `tools/regole.js`:
```js
/* meridian - controllo delle regole di testo e di codice. Le regole si accendono in tools/regole.json */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'regole.json'), 'utf8'));
const SALTA = ['js/vendor/', 'tools/out/', 'node_modules/', '.git/', 'download/', 'docs/identita-visiva.html', 'docs/mock-prossima-versione.html', 'docs/proposte-interfaccia-e-uso.md', 'docs/prossima-versione.md', 'docs/v2/', 'Lesson '];
const ESTENSIONI = ['.js', '.css', '.html', '.md', '.json', '.webmanifest'];

function elenco(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    const rel = path.relative(ROOT, p).replace(/\\/g, '/') + (d.isDirectory() ? '/' : '');
    if (SALTA.some((s) => rel.startsWith(s))) return [];
    if (d.isDirectory()) return elenco(p);
    return ESTENSIONI.includes(path.extname(d.name)) ? [rel] : [];
  });
}

const violazioni = [];
const segnala = (f, n, regola, riga) => violazioni.push(f + ':' + n + ' [' + regola + '] ' + riga.trim().slice(0, 120));
for (const f of elenco(ROOT)) {
  if (f.startsWith('tools/')) continue;
  const righe = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  righe.forEach((riga, i) => {
    const n = i + 1;
    if (R.caratteri && /[\u2014\u00B7]/.test(riga)) segnala(f, n, 'caratteri', riga);
    if (R.minuscole && /\bMeridian\b|MERIDIAN|\bNautargo\b/.test(riga)) segnala(f, n, 'minuscole', riga);
    if (R.minuscole && !/\.(webmanifest|json|txt)$/.test(f) && /nautargo/.test(riga.replace(/<b>nautargo<\/b>|\*\*nautargo\*\*|nautargo\.com|'nautargo'|"nautargo"/g, ''))) segnala(f, n, 'nautargo in grassetto', riga);
    if (R.software && f !== 'js/exchange.js' && !f.startsWith('docs/') && /\bP6\b|Primavera|MS Project|Microsoft Project|\bOracle\b/.test(riga)) segnala(f, n, 'software', riga);
    if (R.colori && f.startsWith('js/') && f !== 'js/palettes.js' && /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-zA-Z])/.test(riga)) segnala(f, n, 'colori', riga);
    if (R.tasti && f.startsWith('js/') && f !== 'js/keys.js' && /addEventListener\(\s*['"]key(down|up)/.test(riga)) segnala(f, n, 'tasti', riga);
  });
}
console.log(violazioni.length + ' violazioni');
violazioni.forEach((v) => console.log(' - ' + v));
process.exit(violazioni.length ? 1 : 0);
```
  3. Quando accendere le altre regole: `minuscole` alla fine di T-14, `software` alla fine di T-15, `colori` alla fine di T-08, `tasti` alla fine di T-09. Chi accende una regola deve lasciare `0 violazioni`.
- **Non fare**: non aggiungere eccezioni a `SALTA` per nascondere violazioni: si correggono i file.
- **Verifica**: `node tools/regole.js` stampa `0 violazioni`. Prova di controllo: accendendo per un momento `minuscole` compaiono violazioni in `README.md` (poi rispegnerla).
- **Commit**: `Aggiunge il controllo delle regole`.
