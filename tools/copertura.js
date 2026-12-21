/* meridian - copertura del backlog: ogni codice della sezione 2 di docs/v2/backlog.md deve avere almeno un controllo in docs/v2/copertura.md,
   e ogni controllo citato deve esistere. Un controllo si scrive tra apici inversi come `percorso#testo`: il file indicato (dalla radice del
   repository) esiste e contiene il testo dopo #, cioè il nome del test, il controllo dello scenario o la voce della prova a mano. */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

const backlog = fs.readFileSync(path.join(ROOT, 'docs/v2/backlog.md'), 'utf8');
const sez = backlog.split(/^## /m).find((s) => s.startsWith('2.')) || '';
const codici = [...sez.matchAll(/^- \*\*([A-Z]{3}-\d{2})\*\*/gm)].map((m) => m[1]);
const tabella = fs.readFileSync(path.join(ROOT, 'docs/v2/copertura.md'), 'utf8');
const righe = new Map();
tabella.split('\n').forEach((l) => {
  const m = /^\|\s*([A-Z]{3}-\d{2})\s*\|(.*)\|\s*$/.exec(l);
  if (m) righe.set(m[1], [...m[2].matchAll(/`([^`]+)`/g)].map((x) => x[1]));
});
const problemi = [];
const cache = new Map();
const leggi = (f) => { if (!cache.has(f)) { const p = path.join(ROOT, f); cache.set(f, fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null); } return cache.get(f); };
let controlli = 0;
codici.forEach((c) => {
  const cs = righe.get(c);
  if (!cs || !cs.length) { problemi.push(c + ': nessun controllo'); return; }
  cs.forEach((x) => {
    controlli++;
    const i = x.indexOf('#');
    const f = i < 0 ? x : x.slice(0, i), t = i < 0 ? '' : x.slice(i + 1);
    const testo = leggi(f);
    if (testo === null) problemi.push(c + ': il file ' + f + ' non esiste');
    else if (t && !testo.includes(t)) problemi.push(c + ': in ' + f + ' non c\'è "' + t + '"');
  });
});
[...righe.keys()].filter((c) => !codici.includes(c)).forEach((c) => problemi.push(c + ': codice non presente nel backlog'));
problemi.forEach((p) => console.log('NO   ' + p));
console.log(codici.length + ' codici del backlog, ' + controlli + ' controlli citati, ' + problemi.length + ' problemi');
process.exit(problemi.length ? 1 : 0);
