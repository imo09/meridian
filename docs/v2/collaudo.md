# meridian 2.0 - collaudo

Esito di `node tools/collaudo.js`, il collaudo unico da eseguire prima del rilascio: il rilascio si fa solo con tutti i comandi superati.

Eseguito il 23/12/2026 08:48, durata totale 11 min 55 s.

**Esito: tutto positivo.**

| Comando | Controlla | Esito | Tempo | Sintesi |
|---|---|---|---|---|
| `node tools/verifica.js` | pagine aperte senza errori nella console, anche a telefono e tablet | superato | 1 min 25 s | 0 errori |
| `node tools/regole.js` | regole di testo e di codice | superato | 0 s | 0 violazioni |
| `node tools/test/run.js` | test nel browser, compresi i controlli trasversali | superato | 3 min 14 s | 186 superati, 0 falliti |
| `node tools/contrasti.js` | contrasti delle cinque palette | superato | 0 s | 0 coppie sotto soglia |
| `node tools/palette.js` | pagine principali nelle cinque palette | superato | 14 s | 15 immagini, 0 errori |
| `node tools/prestazioni.js` | tempi sul progetto da 3.000 attività | superato | 11 s | 0 misure oltre la soglia, 0 errori |
| `node tools/scenari.js` | scenari completi usati come una persona | superato | 3 min 30 s | 10 scenari, 161 controlli, 0 falliti |
| `node tools/disposizione.js --obbligatorio` | altezze, distanze e larghezze dei comandi in ogni pagina | superato | 1 min 04 s | 0 difetti di disposizione |
| `node tools/clic.js --obbligatorio` | ogni comando di ogni pagina senza errori | superato | 2 min 18 s | 555 clic, 0 problemi |
| `node tools/copertura.js` | ogni voce del backlog ha i suoi controlli | superato | 0 s | 145 codici del backlog, 240 controlli citati, 0 problemi |

## Problemi

Nessuno.
