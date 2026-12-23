# meridian 2.0 - disposizione

Esito di `node tools/disposizione.js`: misure dei comandi in 44 pagine a quattro formati (stretto 1.280 x 800, computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768), ognuno con i due lessici (Project management e Costruzioni). Regole in [revisione.md](revisione.md), sezione 5.

Eseguito il 23/12/2026. **Difetti: 12.**

| Controllo | Cosa conta | stretto | computer | grande | tocco |
|---|---|---|---|---|---|
| altezze | comandi con un'altezza fuori dalle due ammesse | 0 | 0 | 0 | 0 |
| campi | campi e menu a tendina con un'altezza fuori dalle due ammesse | 0 | 0 | 0 | 0 |
| distanze | pulsanti vicini a una distanza diversa da 4, 8, 12 o 16 px | 0 | 0 | 0 | 0 |
| attaccati | comandi a meno di 8 px dall'elemento che sta sopra | 0 | 0 | 0 | 0 |
| tagliati | menu a tendina e campi troppo stretti per il loro valore | 0 | 0 | 0 | 0 |
| testi | segnaposto, valori, voci scelte nei menu e scritte più larghi o più alti dello spazio visibile | 4 | 4 | 0 | 4 |
| larghe | tabelle più larghe della scheda senza scorrimento dichiarato | 0 | 0 | 0 | 0 |
| pagina | pagina che scorre in orizzontale | 0 | 0 | 0 | 0 |
| grafici | testi dei grafici che escono dal loro riquadro | 0 | 0 | 0 | 0 |
| barra | barra superiore più alta di 60 px | 0 | 0 | 0 | 0 |
| scorrimento | Programma: la pagina scorre o la tabella mostra la sua barra verticale | 0 | 0 | 0 | 0 |
| markup | codice HTML scritto come testo | 0 | 0 | 0 | 0 |

## Per pagina (somma dei quattro formati e dei due lessici)

| Pagina | altezze | campi | distanze | attaccati | tagliati | testi | larghe | pagina | grafici | barra | scorrimento | markup |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| struttura/risorse | - | - | - | - | - | 12 | - | - | - | - | - | - |

## Elenco dei difetti puntuali

Altezze, campi e distanze dipendono dalle regole comuni del foglio di stile: il dettaglio si legge con `node tools/disposizione.js --pagina=<pagina> --formato=computer`.

| Formato | Lessico | Pagina | Controllo | Cosa |
|---|---|---|---|---|
| stretto | Project management | struttura/risorse | testi | menu "Manodopera": 89 px in 75 |
| stretto | Project management | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 88 |
| stretto | Costruzioni | struttura/risorse | testi | menu "Manodopera": 89 px in 75 |
| stretto | Costruzioni | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 88 |
| computer | Project management | struttura/risorse | testi | menu "Manodopera": 89 px in 77 |
| computer | Project management | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 95 |
| computer | Costruzioni | struttura/risorse | testi | menu "Manodopera": 89 px in 77 |
| computer | Costruzioni | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 95 |
| tocco | Project management | struttura/risorse | testi | menu "Manodopera": 89 px in 73 |
| tocco | Project management | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 81 |
| tocco | Costruzioni | struttura/risorse | testi | menu "Manodopera": 89 px in 73 |
| tocco | Costruzioni | struttura/risorse | testi | menu "5x8 Italia 2026-27": 114 px in 81 |
