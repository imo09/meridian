# meridian 2.0 - collaudo

Esito di `node tools/collaudo.js`, il collaudo unico da eseguire prima del rilascio: il rilascio si fa solo con tutti i comandi superati.

Eseguito il 22/12/2026 11:38, durata totale 11 min 39 s.

**Esito: tutto positivo.**

| Comando | Controlla | Esito | Tempo | Sintesi |
|---|---|---|---|---|
| `node tools/verifica.js` | pagine aperte senza errori nella console, anche a telefono e tablet | superato | 1 min 25 s | 0 errori |
| `node tools/regole.js` | regole di testo e di codice | superato | 0 s | 0 violazioni |
| `node tools/test/run.js` | test nel browser, compresi i controlli trasversali | superato | 3 min 32 s | 183 superati, 0 falliti |
| `node tools/contrasti.js` | contrasti delle cinque palette | superato | 0 s | 0 coppie sotto soglia |
| `node tools/palette.js` | pagine principali nelle cinque palette | superato | 15 s | 15 immagini, 0 errori |
| `node tools/prestazioni.js` | tempi sul progetto da 3.000 attività | superato | 11 s | 0 misure oltre la soglia, 0 errori |
| `node tools/scenari.js` | scenari completi usati come una persona | superato | 2 min 40 s | 5 scenari, 86 controlli, 0 falliti |
| `node tools/disposizione.js --obbligatorio` | altezze, distanze e larghezze dei comandi in ogni pagina | superato | 1 min 12 s | 0 difetti di disposizione |
| `node tools/clic.js --obbligatorio` | ogni comando di ogni pagina senza errori | superato | 2 min 25 s | 553 clic, 0 problemi |
| `node tools/copertura.js` | ogni voce del backlog ha i suoi controlli | superato | 0 s | 117 codici del backlog, 192 controlli citati, 0 problemi |

## Problemi

Nessuno.
