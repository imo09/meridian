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

/* articoli, preposizioni articolate e aggettivi con genere subito prima di un termine che cambia genere tra i due lessici (T-128) */
const ARTICOLI = '(il|lo|la|un|uno|una|del|dello|della|al|allo|alla|dal|dallo|dalla|nel|nello|nella|sul|sullo|sulla|col|nuova|nuovo|nessun|nessuna|questa|questo|quella|quello)';
const CAMBIA_GENERE = '(baseline|contingency|issue|prod|prodPlan|project|physPct|durPct|sv|cv|vac|tcpi)';
const RE_ARTICOLI = new RegExp("(?<![\\p{L}])" + ARTICOLI + "( ?'\\s*\\+\\s*(esc\\()?(low|lo|L|M\\.L|M\\.Lex\\.low|UI\\.term)\\((M\\.L\\()?'" + CAMBIA_GENERE + "'| ?\\{~?" + CAMBIA_GENERE + "[|}])", 'giu');

const violazioni = [];
const segnala = (f, n, regola, riga) => violazioni.push(f + ':' + n + ' [' + regola + '] ' + riga.trim().slice(0, 120));
for (const f of elenco(ROOT)) {
  if (f.startsWith('tools/')) continue;
  const righe = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  righe.forEach((riga, i) => {
    const n = i + 1;
    if (R.caratteri && /[—·]/.test(riga)) segnala(f, n, 'caratteri', riga);
    if (R.minuscole && /\bMeridian\b|MERIDIAN|\bNautargo\b/.test(riga)) segnala(f, n, 'minuscole', riga);
    if (R.minuscole && !/\.(webmanifest|json|txt)$/.test(f) && /nautargo/.test(riga.replace(/<b>nautargo<\/b>|\*\*nautargo\*\*|nautargo\.com|'nautargo'|"nautargo"/g, ''))) segnala(f, n, 'nautargo in grassetto', riga);
    if (R.software && f !== 'js/exchange.js' && !f.startsWith('docs/') && /\bP6\b|Primavera|MS Project|Microsoft Project|\bOracle\b/.test(riga)) segnala(f, n, 'software', riga);
    if (R.colori && f.startsWith('js/') && f !== 'js/palettes.js' && f !== 'js/brand.js' && /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-zA-Z])/.test(riga)) segnala(f, n, 'colori', riga);
    if (R.tasti && f.startsWith('js/') && f !== 'js/keys.js' && f !== 'js/fields.js' && /addEventListener\(\s*['"]key(down|up)/.test(riga)) segnala(f, n, 'tasti', riga);
    if (R.articoli && f.startsWith('js/')) for (const m of riga.matchAll(RE_ARTICOLI)) segnala(f, n, 'articoli', riga.slice(Math.max(0, m.index - 40), m.index + 60));
  });
}
console.log(violazioni.length + ' violazioni');
violazioni.forEach((v) => console.log(' - ' + v));
process.exit(violazioni.length ? 1 : 0);
