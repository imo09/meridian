/* meridian - disposizione: misura altezze, distanze e larghezze dei comandi in ogni pagina, a quattro formati e con i due lessici, e cerca i testi tagliati.
   Regole e valori ammessi: docs/v2/revisione.md (sezione 5) e docs/v2/mock-revisione.html (tavola 1).
   Uso: node tools/disposizione.js                 misura e scrive docs/v2/disposizione.md (esce sempre con 0)
        node tools/disposizione.js --obbligatorio  esce con errore se resta un difetto
        node tools/disposizione.js --pagina=controllo/soglie --formato=computer   una pagina e un formato soli (non scrive il file)
        node tools/disposizione.js --lessico=cos   un lessico solo, pm o cos (non scrive il file) */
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
const SOLO = arg('pagina'), SOLOF = arg('formato'), SOLOL = arg('lessico');
/* i termini cambiano lunghezza con il lessico del progetto: ogni formato si prova con tutti e due */
const LESSICI = [['pm', 'Project management'], ['cos', 'Costruzioni']];
const INSIEME = 4; /* browser aperti alla volta: di più falsano le misure */

/* formati: i primi tre con le barre di scorrimento classiche (mouse), il quarto al tocco */
const FORMATI = [
  { nome: 'stretto', w: 1280, h: 800, tocco: false, alt: [28, 36] },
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
  ['testi', 'segnaposto, valori, voci scelte nei menu e scritte più larghi o più alti dello spazio visibile'],
  ['larghe', 'tabelle più larghe della scheda senza scorrimento dichiarato'],
  ['pagina', 'pagina che scorre in orizzontale'],
  ['grafici', 'testi dei grafici che escono dal loro riquadro'],
  ['barra', 'barra superiore più alta di 60 px'],
  ['scorrimento', 'Programma: la pagina scorre o la tabella mostra la sua barra verticale'],
  ['markup', 'codice HTML scritto come testo']
];

function misura(f) {
  const out = { altezze: [], campi: [], distanze: [], attaccati: [], tagliati: [], testi: [], larghe: [], pagina: [], grafici: [], barra: [], scorrimento: [], markup: [] };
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
  /* testi tagliati: si misura il testo, mai scrollWidth dell'elemento (le aree di tocco allargate con ::after non sono testo).
     Un testo tagliato è ammesso solo se lo scrive l'utente e si legge intero nel suggerimento (title); segnaposto, menu, intestazioni,
     etichette e pulsanti (DELLAPP) devono stare sempre nel loro spazio */
  const DELLAPP = '.top small, .top .est, .top .tst, th, label, legend, h1, h2, h3, .ey, .lbl, .btn, .btn-p, .btn-d, .btn-g';
  const pulito = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const nelTitolo = (el, t) => { for (let e = el, i = 0; e && i < 5; e = e.parentElement, i++) { const tt = e.getAttribute('title'); if (tt && pulito(tt).toLowerCase().includes(pulito(t).toLowerCase())) return true; } return false; };
  const penna = document.createElement('canvas').getContext('2d');
  const largo = (t, cs) => { penna.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; penna.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; return penna.measureText(cs.textTransform === 'uppercase' ? t.toUpperCase() : t).width; };
  const app = document.getElementById('app') || main;
  const pagina = (el) => (el.closest('.top') ? 'barra superiore, ' : '');
  [...app.querySelectorAll('input, select')].filter(vis).filter((i) => !/^(checkbox|radio|range|color|file|hidden)$/.test(i.type)).forEach((i) => {
    const cs = getComputedStyle(i); const spazio = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let t, tipo;
    if (i.tagName === 'SELECT') { t = i.options[i.selectedIndex] ? i.options[i.selectedIndex].text : ''; tipo = 'menu'; }
    else if (i.type === 'date') { t = '00/00/0000'; tipo = 'data'; }
    else if (i.value) { t = i.value; tipo = 'campo'; } else { t = i.placeholder; tipo = 'segnaposto'; }
    if (!t) return;
    /* 20 px per la freccia dei menu e 40 per il simbolo del calendario, che il browser disegna dentro il campo */
    const serve = largo(t, cs) + (tipo === 'data' ? 40 : tipo === 'menu' ? 20 : 0);
    if (serve > spazio + 1 && !(tipo === 'campo' && nelTitolo(i, t))) out.testi.push(pagina(i) + tipo + ' "' + t.slice(0, 60) + '": ' + Math.ceil(serve) + ' px in ' + Math.floor(spazio));
  });
  const scritte = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  for (let n = scritte.nextNode(); n; n = scritte.nextNode()) {
    const el = n.parentElement, t = pulito(n.textContent); if (!t || !el || el.closest('svg, option, script, style, .sr, [aria-hidden="true"]') || !vis(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const q = rg.getBoundingClientRect(); if (!q.width) continue;
    let sx = true, sy = true, mx = 0, my = 0;
    /* si risale fino a un contenitore che scorre: quello che esce da lì si raggiunge scorrendo */
    for (let e = el; e && e !== document.body && (sx || sy); e = e.parentElement) {
      const cs = getComputedStyle(e); if (cs.display === 'inline' || cs.display === 'contents') continue;
      const b = e.getBoundingClientRect(), l = b.left + e.clientLeft, a = b.top + e.clientTop;
      if (sx && /hidden|clip/.test(cs.overflowX)) mx = Math.max(mx, q.right - (l + e.clientWidth), l - q.left);
      if (sy && /hidden|clip/.test(cs.overflowY)) my = Math.max(my, q.bottom - (a + e.clientHeight), a - q.top);
      if (/auto|scroll/.test(cs.overflowX)) sx = false;
      if (/auto|scroll/.test(cs.overflowY)) sy = false;
      if (cs.position === 'fixed') break;
    }
    if ((mx > 1 || my > 4) && (el.closest(DELLAPP) || !nelTitolo(el, t))) out.testi.push(pagina(el) + 'scritta "' + t.slice(0, 60) + '" in ' + nome(el).split(' "')[0] + ': ' + (mx > 1 ? Math.ceil(mx) + ' px in larghezza' : Math.ceil(my) + ' px in altezza'));
  }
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
  /* la pagina non scorre mai di lato */
  [document.documentElement, main].forEach((e) => { const x = e.scrollWidth - e.clientWidth; if (x > 1 && (e !== main || /auto|scroll/.test(getComputedStyle(main).overflowX))) out.pagina.push('la pagina scorre di lato di ' + x + ' px'); });
  /* scritte dei grafici dentro il riquadro del disegno */
  [...main.querySelectorAll('svg text')].filter((t) => pulito(t.textContent) && vis(t)).forEach((t) => {
    const r = t.getBoundingClientRect(), b = t.ownerSVGElement.getBoundingClientRect(), x = Math.max(r.right - b.right, b.left - r.left, r.bottom - b.bottom, b.top - r.top);
    if (x > 1) out.grafici.push('scritta "' + pulito(t.textContent).slice(0, 60) + '" fuori di ' + Math.ceil(x) + ' px');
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
  /* un browser per formato e lessico: ognuno ha i suoi dati */
  const scelti = FORMATI.filter((x) => !SOLOF || x.nome === SOLOF);
  scelti.forEach((f) => { tot[f.nome] = {}; CONTROLLI.forEach(([k]) => { tot[f.nome][k] = 0; }); });
  const prove = LESSICI.filter(([l]) => !SOLOL || l === SOLOL).flatMap(([l, nl]) => scelti.map((f) => [f, l, nl]));
  const prova = async ([f, lessico, nomeL]) => {
    const browser = await chromium.launch(f.tocco ? {} : { args: ['--disable-features=OverlayScrollbar,OverlayScrollbars'], ignoreDefaultArgs: ['--hide-scrollbars'] });
    const ctx = await browser.newContext({ viewport: { width: f.w, height: f.h }, hasTouch: f.tocco });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errori.push(f.nome + ', ' + lessico + ' - ' + e.message));
    await page.goto(BASE);
    await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
    await page.reload();
    await page.waitForFunction(() => window.M && M.Store && M.Store.db && M.App);
    await page.evaluate(() => { M.Store.setPref('learn.offered', true, { render: false }); while (M.UI.modalOpen()) M.UI.closeModal(); return M.Store.flush(); });
    await page.evaluate((base) => { M.Store.db.projects.forEach((p) => { p.lexicon = { base, custom: (p.lexicon && p.lexicon.custom) || {} }; }); return M.Store.flush(); }, lessico);
    for (const r of pagine.filter((x) => !SOLO || x === SOLO)) {
      await page.goto(BASE + '#/' + r); await page.reload();
      await page.waitForSelector('#main'); await page.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(450);
      const m = await page.evaluate(misura, f);
      CONTROLLI.forEach(([k]) => { tot[f.nome][k] += m[k].length; m[k].forEach((x) => righe.push([f.nome, nomeL, r, k, x])); });
    }
    await browser.close();
  };
  await Promise.all(Array.from({ length: INSIEME }, async () => { while (prove.length) await prova(prove.shift()); }));
  srv.kill();
  righe.sort((a, b) => FORMATI.findIndex((f) => f.nome === a[0]) - FORMATI.findIndex((f) => f.nome === b[0]));
  const somma = Object.values(tot).reduce((s, t) => s + Object.values(t).reduce((a, b) => a + b, 0), 0);
  const nomi = Object.keys(tot);
  const md = ['# meridian 2.0 - disposizione', '', 'Esito di `node tools/disposizione.js`: misure dei comandi in ' + pagine.length + ' pagine a quattro formati (stretto 1.280 x 800, computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768), ognuno con i due lessici (Project management e Costruzioni). Regole in [revisione.md](revisione.md), sezione 5.', '',
    'Eseguito il ' + new Date().toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }) + '. **Difetti: ' + somma + '.**', '',
    '| Controllo | Cosa conta | ' + nomi.join(' | ') + ' |', '|---|---|' + nomi.map(() => '---').join('|') + '|']
    .concat(CONTROLLI.map(([k, d]) => '| ' + k + ' | ' + d + ' | ' + nomi.map((n) => tot[n][k]).join(' | ') + ' |'));
  /* per pagina: somma dei formati; poi l'elenco dei difetti puntuali (quelli di altezza, campo e distanza si leggono con --pagina) */
  const perPag = {}; righe.forEach(([, , r, k]) => { perPag[r] = perPag[r] || {}; perPag[r][k] = (perPag[r][k] || 0) + 1; });
  md.push('', '## Per pagina (somma dei quattro formati e dei due lessici)', '', '| Pagina | ' + CONTROLLI.map(([k]) => k).join(' | ') + ' |', '|---|' + CONTROLLI.map(() => '---').join('|') + '|');
  Object.keys(perPag).forEach((r) => md.push('| ' + r + ' | ' + CONTROLLI.map(([k]) => perPag[r][k] || '-').join(' | ') + ' |'));
  const SISTEMA = ['altezze', 'campi', 'distanze'];
  const puntuali = righe.filter((x) => !SISTEMA.includes(x[3]));
  md.push('', '## Elenco dei difetti puntuali', '', 'Altezze, campi e distanze dipendono dalle regole comuni del foglio di stile: il dettaglio si legge con `node tools/disposizione.js --pagina=<pagina> --formato=computer`.', '');
  if (!puntuali.length) md.push('Nessun difetto.');
  else { md.push('| Formato | Lessico | Pagina | Controllo | Cosa |', '|---|---|---|---|---|'); puntuali.forEach((x) => md.push('| ' + x.map((c) => String(c).replace(/\|/g, '/').replace(/[\u2014\u00b7]/g, '-')).join(' | ') + ' |')); }
  if (!SOLO && !SOLOF && !SOLOL) fs.writeFileSync(path.join(ROOT, 'docs/v2/disposizione.md'), md.join('\n') + '\n');
  nomi.forEach((n) => console.log(n + ': ' + CONTROLLI.map(([k]) => k + ' ' + tot[n][k]).join(', ')));
  if (SOLO || SOLOF || SOLOL) righe.forEach((x) => console.log(' - ' + x.join(' | ')));
  if (errori.length) console.log('errori di pagina: ' + errori.length + ' - ' + errori.slice(0, 3).join(' | '));
  console.log(somma + ' difetti di disposizione');
  process.exit(OBBL && (somma || errori.length) ? 1 : 0);
})();
