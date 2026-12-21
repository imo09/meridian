/* meridian - contrasti: rapporto di contrasto (luminanza relativa) delle coppie di colori di ogni palette, errore se una coppia è sotto soglia */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

/* js/palettes.js letto con un oggetto window finto */
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'palettes.js'), 'utf8'), { window: win, document: {}, localStorage: {} });
const palette = win.M.Palettes.list;

/* coppie [testo o segno, sfondo, soglia] (docs/v2/riferimenti/palette.md, sezione 4) */
const COPPIE = [
  ['fg', 'bg', 4.5], ['fg', 'surface', 4.5], ['fg', 'head', 4.5],
  ['muted', 'bg', 4.5], ['muted', 'surface', 4.5], ['muted', 'head', 4.5],
  ['top-fg', 'top', 4.5], ['top-muted', 'top', 4.5],
  ['primary-fg', 'primary', 4.5], ['accent-fg', 'accent', 4.5],
  ['on-fg', 'on-bg', 4.5], ['dd-label-fg', 'dd-label', 4.5],
  ['focus', 'bg', 3], ['dd', 'surface', 3], ['accent-light', 'surface', 3]
];

function rgb(hex) {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('colore non valido: ' + hex);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function luminanza(hex) {
  const [r, g, b] = rgb(hex).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function rapporto(a, b) {
  const la = luminanza(a), lb = luminanza(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const num = (x) => x.toFixed(2).replace('.', ',');

const sotto = [];
let n = 0;
Object.keys(palette).forEach((k) => {
  const v = palette[k].vars;
  COPPIE.forEach(([a, b, soglia]) => {
    if (!v[a] || !v[b]) { sotto.push({ pal: palette[k].name, a, b, r: NaN, soglia, nota: 'variabile mancante' }); return; }
    const r = rapporto(v[a], v[b]);
    n++;
    if (r < soglia) sotto.push({ pal: palette[k].name, a, b, r, soglia, ca: v[a], cb: v[b] });
  });
});

console.log(n + ' coppie controllate in ' + Object.keys(palette).length + ' palette');
if (sotto.length) {
  console.log('');
  console.log('Palette      | Colore         | Sfondo     | Rapporto | Soglia');
  console.log('-------------|----------------|------------|----------|-------');
  sotto.forEach((x) => console.log(x.pal.padEnd(12) + ' | ' + ('--' + x.a + (x.ca ? ' ' + x.ca : '')).padEnd(14) + ' | ' + ('--' + x.b + (x.cb ? ' ' + x.cb : '')).padEnd(10) + ' | ' + (x.nota || num(x.r) + ':1').padEnd(8) + ' | ' + num(x.soglia) + ':1'));
}
console.log(sotto.length + ' coppie sotto soglia');
process.exit(sotto.length ? 1 : 0);
