# meridian 2.0 - prestazioni misurate (T-86)

Tempi misurati in modo ripetibile su un progetto da 3.000 attività (VEL-03). Il controllo fallisce se una mediana supera la sua soglia.

## 1. Come si misura

1. **Comando**: `node tools/prestazioni.js` dalla radice del repository. Avvia il server locale, apre l'app in Chromium (1.600 x 1.000) con i dati dimostrativi puliti, aggiunge il progetto `M.Demo.big(3000)` (20 zone, catene FS con qualche SS, l'8,00% delle attività iniziate), lo rende attivo e apre Programma › Gantt.
2. **Ripetizioni**: ogni misura si ripete 5 volte; conta la mediana. Il comando esce con errore se una mediana supera la soglia o se in console compare un errore.
3. **Misure** (con `performance.now()` dentro la pagina):
   - F9: `S.f9()` con il progetto da ricalcolare, compresi la versione, il salvataggio e il nuovo disegno;
   - selezione: clic su una riga della tabella fino al pannello Dettagli aperto con il codice della nuova attività;
   - disegno della pagina del Gantt: `App.render()`;
   - cambio di Focus: `M.Focus.apply()` tra Percorso critico e Programma completo, con il nuovo disegno;
   - Costi e ricavi › Sintesi: dal cambio dell'indirizzo a pagina disegnata;
   - scorrimento: 20 passi da 100 px nel Gantt, uno per fotogramma; per ogni giro il 95° percentile della durata dei fotogrammi;
   - ricerca: Ctrl+F, "a2" nel campo, fino al primo risultato a schermo (comprende l'attesa di 120 ms tra un tasto e l'altro).

## 2. Risultati del 21/12/2026

Computer: Intel Xeon a 2,10 GHz, 4 processori, 16 GB, Linux 6.18; Chromium 158.

| Misura | Soglia | Mediana | Esito |
|---|---|---|---|
| F9 | 1.500,00 ms | 160,40 ms | Positivo |
| Selezione fino al pannello Dettagli | 100,00 ms | 9,00 ms | Positivo |
| Disegno della pagina del Gantt | 300,00 ms | 67,50 ms | Positivo |
| Cambio di Focus | 300,00 ms | 52,40 ms | Positivo |
| Costi e ricavi › Sintesi | 500,00 ms | 24,40 ms | Positivo |
| Scorrimento del Gantt (95° percentile dei fotogrammi) | 50,00 ms | 16,80 ms | Positivo |
| Ricerca "a2" con Ctrl+F | 150,00 ms | 126,10 ms | Positivo |

## 3. Note

1. **Variabilità**: tra due esecuzioni le mediane cambiano di qualche decina di millisecondi (F9 tra 131,80 e 160,40 ms); le soglie restano lontane, salvo la ricerca, dove l'attesa fissa di 120 ms tra un tasto e l'altro occupa gran parte del margine.
2. **Computer più lenti**: con tempi tre volte più lunghi di questi, F9, Gantt, Focus, Sintesi e selezione resterebbero sotto soglia; la ricerca no, per l'attesa fissa tra un tasto e l'altro.
