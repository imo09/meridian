/* meridian - collaudo unico, obbligatorio prima del rilascio: esegue in ordine verifica, regole, test, contrasti, palette, prestazioni,
   scenari, disposizione, clic e copertura; scrive docs/v2/collaudo.md con data, esito di ogni comando, tempi e problemi; esce con errore se uno fallisce. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

const COMANDI = [
  ['verifica', 'node tools/verifica.js', 'pagine aperte senza errori nella console, anche a telefono e tablet'],
  ['regole', 'node tools/regole.js', 'regole di testo e di codice'],
  ['test', 'node tools/test/run.js', 'test nel browser, compresi i controlli trasversali'],
  ['contrasti', 'node tools/contrasti.js', 'contrasti delle cinque palette'],
  ['palette', 'node tools/palette.js', 'pagine principali nelle cinque palette'],
  ['prestazioni', 'node tools/prestazioni.js', 'tempi sul progetto da 3.000 attività'],
  ['scenari', 'node tools/scenari.js', 'scenari completi usati come una persona'],
  ['disposizione', 'node tools/disposizione.js --obbligatorio', 'altezze, distanze e larghezze dei comandi in ogni pagina'],
  ['clic', 'node tools/clic.js --obbligatorio', 'ogni comando di ogni pagina senza errori'],
  ['copertura', 'node tools/copertura.js', 'ogni voce del backlog ha i suoi controlli']
];

const pad = (n) => String(n).padStart(2, '0');
const ora = () => { const d = new Date(); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const tempo = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + pad(s % 60) + ' s'; };
const inizio = ora();
const esiti = [];
for (const [nome, cmd, cosa] of COMANDI) {
  const t0 = Date.now();
  process.stdout.write(nome + '... ');
  const r = spawnSync('bash', ['-c', cmd], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 30 * 60 * 1000 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  const ok = r.status === 0;
  const sintesi = out.filter((l) => l.trim()).slice(-1)[0] || '';
  const problemi = out.filter((l) => /^\s*NO\s/.test(l)).slice(0, 8);
  esiti.push({ nome, cmd, cosa, ok, ms: Date.now() - t0, sintesi, problemi: ok ? [] : (problemi.length ? problemi : out.slice(-5)) });
  console.log((ok ? 'ok' : 'NO') + ' (' + tempo(Date.now() - t0) + ') ' + sintesi);
}
const tutto = esiti.every((e) => e.ok);
const esc = (s) => String(s).replace(/\|/g, '/').replace(/[\u2014\u00b7]/g, '-').trim();
const righe = [
  '# meridian 2.0 - collaudo',
  '',
  'Esito di `node tools/collaudo.js`, il collaudo unico da eseguire prima del rilascio: il rilascio si fa solo con tutti i comandi superati.',
  '',
  'Eseguito il ' + inizio + ', durata totale ' + tempo(esiti.reduce((t, e) => t + e.ms, 0)) + '.',
  '',
  '**Esito: ' + (tutto ? 'tutto positivo' : 'da correggere') + '.**',
  '',
  '| Comando | Controlla | Esito | Tempo | Sintesi |',
  '|---|---|---|---|---|'
].concat(esiti.map((e) => '| `' + e.cmd + '` | ' + e.cosa + ' | ' + (e.ok ? 'superato' : '**non superato**') + ' | ' + tempo(e.ms) + ' | ' + esc(e.sintesi) + ' |'));
const ko = esiti.filter((e) => !e.ok);
righe.push('', '## Problemi', '');
if (!ko.length) righe.push('Nessuno.');
else ko.forEach((e) => { righe.push('**' + e.nome + '**:', ''); e.problemi.forEach((p) => righe.push('- ' + esc(p).slice(0, 300))); righe.push(''); });
fs.writeFileSync(path.join(ROOT, 'docs/v2/collaudo.md'), righe.join('\n') + '\n');
console.log(tutto ? 'Collaudo superato: docs/v2/collaudo.md' : 'Collaudo NON superato: vedi docs/v2/collaudo.md');
process.exit(tutto ? 0 : 1);
