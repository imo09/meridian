/* meridian - disposizione: misura altezze, distanze e larghezze dei comandi in ogni pagina, a tre formati.
   Regole e valori ammessi: docs/v2/revisione.md (sezione 5) e docs/v2/mock-revisione.html (tavola 1).
   Uso: node tools/disposizione.js                 misura e scrive docs/v2/disposizione.md (esce sempre con 0)
        node tools/disposizione.js --obbligatorio  esce con errore se resta un difetto
        node tools/disposizione.js --pagina=controllo/soglie --formato=computer   una pagina e un formato soli (non scrive il file) */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8769;
const BASE = 'http://localhost:' + PORT + '/index.html';
const { pagine } = JSON.parse(fs.readFileSync(path.join(__dirname, 'pagine.json'), 'utf8'));
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : null; };
const OBBL = process.argv.includes('--obbligatorio');
const SOLO = arg('pagina'), SOLOF = arg('formato');

/* formati: i primi due con le barre di scorrimento classiche (mouse), il terzo al tocco */
const FORMATI = [
  { nome: 'computer', w: 1366, h: 768, tocco: false, alt: [28, 36] },
  { nome: 'grande', w: 1920, h: 1080, tocco: false, alt: [28, 36] },
  { nome: 'tocco', w: 1024, h: 768, tocco: true, alt: [40, 44] }
];
const CONTROLLI = [
  ['altezze', 'comandi con un\'altezza fuori dalle due ammesse'],
  ['campi', 'campi e menu a tendina con un\'altezza fuori dalle due ammesse'],
  ['distanze', 'pulsanti vicini a una distanza diversa da 4, 8, 12 o 16 px'],
  ['attaccati', 'comandi a meno di 8 px dall\'elemento che sta sopra'],
  ['tagliati', 'menu a tendina e campi troppo stretti per il loro valore'],
  ['larghe', 'tabelle più larghe della scheda senza scorrimento dichiarato'],
  ['barra', 'barra superiore più alta di 60 px'],
  ['scorrimento', 'Programma: la pagina scorre o la tabella mostra la sua barra verticale'],
  ['markup', 'codice HTML scritto come testo']
];

function misura(f) {
  const out = { altezze: [], campi: [], distanze: [], attaccati: [], tagliati: [], larghe: [], barra: [], scorrimento: [], markup: [] };
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden], [data-misura="libera"]'); };
  const nome = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (el.textContent || el.value || el.getAttribute('aria-label') || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 28) + '"';
  const ok = (h) => f.alt.some((a) => Math.abs(h - a) <= 1);
  const main = document.getElementById('main'); if (!main) return out;
  const zone = [main, document.querySelector('.top')].filter(Boolean);
  const tutti = (sel) => zone.flatMap((z) => [...z.querySelectorAll(sel)]).filter(vis);
  /* comandi: pulsanti con una classe di pulsante; nei segmenti si misura il contenitore */
  const CMD = '.btn, .btn-p, .btn-d, .btn-g, .ib, .ibx, .tib, .sbtn, .tav';
  const cmd = tutti(CMD).filter((b) => !b.closest('.seg, .tgrp'));
  cmd.forEach((b) => { const h = Math.round(b.getBoundingClientRect().height); if (!ok(h)) out.altezze.push(h + ' px: ' + nome(b)); });
  tutti('.seg, .tgrp').forEach((s) => { const h = Math.round(s.getBoundingClientRect().height); if (!ok(h)) out.altezze.push(h + ' px: ' + nome(s)); });
  /* campi: fuori dalla tabella del Programma, che ha le sue celle */
  tutti('input.inp, select, input[type="text"], input[type="number"], input[type="date"], input[type="search"]').filter((i) => !i.closest('#gl, .sbar, .top')).forEach((i) => {
    const r = i.getBoundingClientRect(); const h = Math.round(r.height);
    if (!ok(h)) out.campi.push(h + ' px: ' + nome(i));
    if (i.tagName === 'SELECT') { const t = i.options[i.selectedIndex] ? i.options[i.selectedIndex].text : ''; if (r.width < 56 && t.length > 2) out.tagliati.push(Math.round(r.width) + ' px: select "' + t.slice(0, 24) + '"'); }
    else if (i.value && i.scrollWidth > i.clientWidth + 2 && r.width < 96) out.tagliati.push(Math.round(r.width) + ' px: campo "' + i.value.slice(0, 24) + '"');
  });
  /* distanze tra comandi fratelli sulla stessa riga */
  cmd.forEach((b) => {
    const n = b.nextElementSibling; if (!n || !vis(n) || !n.matches(CMD)) return;
    if (b.parentElement.closest('.seg, .tgrp, .schedb')) return;
    const r1 = b.getBoundingClientRect(), r2 = n.getBoundingClientRect(); if (Math.abs(r1.top - r2.top) > 8) return;
    const g = Math.round(r2.left - r1.right);
    if (![4, 8, 12, 16].some((a) => Math.abs(g - a) <= 1)) out.distanze.push(g + ' px tra ' + nome(b) + ' e ' + nome(n));
  });
  /* comandi attaccati all'elemento sopra: si risale alla riga che contiene il comando */
  const viste = new Set();
  cmd.filter((b) => main.contains(b)).forEach((b) => {
    let box = b;
    while (box.parentElement && box.parentElement !== main) { const cs = getComputedStyle(box.parentElement); if (cs.display.indexOf('flex') >= 0 && cs.flexDirection.indexOf('row') === 0 && box.parentElement.children.length > 1 && box.parentElement.getBoundingClientRect().height < 80) box = box.parentElement; else break; }
    if (viste.has(box)) return; viste.add(box);
    const prev = box.previousElementSibling; if (!prev || !vis(prev) || !/^(TABLE|DIV|UL|OL|DL|TEXTAREA|P|SECTION)$/.test(prev.tagName)) return;
    const pr = prev.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (pr.width < 200 || br.left - pr.left > 40 || br.top < pr.bottom - 1) return;
    const gap = Math.round(br.top - pr.bottom);
    if (gap < 8) out.attaccati.push(gap + ' px sotto ' + prev.tagName.toLowerCase() + (prev.className ? '.' + String(prev.className).split(' ')[0] : '') + ': ' + nome(b));
  });
  /* tabelle più larghe del contenitore: ammesse solo con data-scroll (prima colonna ferma e ombra di scorrimento) */
  [...main.querySelectorAll('.tw, .tbl-w')].filter(vis).forEach((c) => {
    if (c.scrollWidth <= c.clientWidth + 2 || c.closest('[data-scroll]')) return;
    const card = c.closest('.card'); const h2 = card && card.querySelector('h2');
    out.larghe.push(c.scrollWidth + ' px in ' + c.clientWidth + ': ' + (h2 ? h2.textContent.trim().slice(0, 36) : 'tabella'));
  });
  /* barra superiore su una riga */
  const top = document.querySelector('.top'); if (top && window.innerWidth >= 700 && top.getBoundingClientRect().height > 61) out.barra.push(Math.round(top.getBoundingClientRect().height) + ' px');
  /* Programma: la pagina non scorre e la tabella non mostra la barra verticale */
  const gl = document.getElementById('gl');
  if (gl) {
    const extra = document.documentElement.scrollHeight - window.innerHeight; if (extra > 1) out.scorrimento.push('la pagina scorre di ' + extra + ' px');
    const sb = gl.offsetWidth - gl.clientWidth;
    if (sb > 0) { const r = gl.getBoundingClientRect(); const el = document.elementFromPoint(r.right - Math.round(sb / 2), r.top + r.height / 2); if (el === gl) out.scorrimento.push('barra verticale della tabella in vista (' + sb + ' px)'); }
  }
  /* codice HTML scritto come testo */
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) { if (/<\/?(button|span|div|b|a)[ >]/.test(t.textContent)) out.markup.push(t.textContent.trim().slice(0, 70)); }
  Object.keys(out).forEach((k) => { out[k] = [...new Set(out[k])]; });
  return out;
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const righe = []; const tot = {}; const errori = [];
  for (const f of FORMATI.filter((x) => !SOLOF || x.nome === SOLOF)) {
    const browser = await chromium.launch(f.tocco ? {} : { args: ['--disable-features=OverlayScrollbar,OverlayScrollbars'], ignoreDefaultArgs: ['--hide-scrollbars'] });
    const ctx = await browser.newContext({ viewport: { width: f.w, height: f.h }, hasTouch: f.tocco });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errori.push(f.nome + ' - ' + e.message));
    await page.goto(BASE);
    await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
    await page.reload();
    await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
    await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
    tot[f.nome] = {}; CONTROLLI.forEach(([k]) => { tot[f.nome][k] = 0; });
    for (const r of pagine.filter((x) => !SOLO || x === SOLO)) {
      await page.goto(BASE + '#/' + r); await page.reload(); await page.waitForTimeout(450);
      const m = await page.evaluate(misura, f);
      CONTROLLI.forEach(([k]) => { tot[f.nome][k] += m[k].length; m[k].forEach((x) => righe.push([f.nome, r, k, x])); });
    }
    await browser.close();
  }
  srv.kill();
  const somma = Object.values(tot).reduce((s, t) => s + Object.values(t).reduce((a, b) => a + b, 0), 0);
  const nomi = Object.keys(tot);
  const md = ['# meridian 2.0 - disposizione', '', 'Esito di `node tools/disposizione.js`: misure dei comandi in ' + pagine.length + ' pagine a tre formati (computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768). Regole in [revisione.md](revisione.md), sezione 5.', '',
    'Eseguito il ' + new Date().toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }) + '. **Difetti: ' + somma + '.**', '',
    '| Controllo | Cosa conta | ' + nomi.join(' | ') + ' |', '|---|---|' + nomi.map(() => '---').join('|') + '|']
    .concat(CONTROLLI.map(([k, d]) => '| ' + k + ' | ' + d + ' | ' + nomi.map((n) => tot[n][k]).join(' | ') + ' |'));
  /* per pagina: somma dei tre formati; poi l'elenco dei difetti puntuali (quelli di altezza, campo e distanza si leggono con --pagina) */
  const perPag = {}; righe.forEach(([, r, k]) => { perPag[r] = perPag[r] || {}; perPag[r][k] = (perPag[r][k] || 0) + 1; });
  md.push('', '## Per pagina (somma dei tre formati)', '', '| Pagina | ' + CONTROLLI.map(([k]) => k).join(' | ') + ' |', '|---|' + CONTROLLI.map(() => '---').join('|') + '|');
  Object.keys(perPag).forEach((r) => md.push('| ' + r + ' | ' + CONTROLLI.map(([k]) => perPag[r][k] || '-').join(' | ') + ' |'));
  const SISTEMA = ['altezze', 'campi', 'distanze'];
  const puntuali = righe.filter((x) => !SISTEMA.includes(x[2]));
  md.push('', '## Elenco dei difetti puntuali', '', 'Altezze, campi e distanze dipendono dalle regole comuni del foglio di stile: il dettaglio si legge con `node tools/disposizione.js --pagina=<pagina> --formato=computer`.', '');
  if (!puntuali.length) md.push('Nessun difetto.');
  else { md.push('| Formato | Pagina | Controllo | Cosa |', '|---|---|---|---|'); puntuali.forEach((x) => md.push('| ' + x.map((c) => String(c).replace(/\|/g, '/').replace(/[\u2014\u00b7]/g, '-')).join(' | ') + ' |')); }
  if (!SOLO && !SOLOF) fs.writeFileSync(path.join(ROOT, 'docs/v2/disposizione.md'), md.join('\n') + '\n');
  nomi.forEach((n) => console.log(n + ': ' + CONTROLLI.map(([k]) => k + ' ' + tot[n][k]).join(', ')));
  if (SOLO || SOLOF) righe.forEach((x) => console.log(' - ' + x.join(' | ')));
  if (errori.length) console.log('errori di pagina: ' + errori.length + ' - ' + errori.slice(0, 3).join(' | '));
  console.log(somma + ' difetti di disposizione');
  process.exit(OBBL && (somma || errori.length) ? 1 : 0);
})();
