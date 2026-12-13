# Diario dello sviluppo 2.0

A fine blocco si aggiunge la riga "Blocco Bnn completato".

| Data | Blocco | Task | Verifiche | Note |
|---|---|---|---|---|
| 13/12/26 | B01 | T-01 | verifica.js: 0 errori, 12 immagini | Test e regole non ancora disponibili (T-02, T-03) |
| 13/12/26 | B01 | T-02 | verifica: 0 errori; test: 2 superati, 0 falliti | Backup 1.0 salvato: fine 14/10/27, SPI 0,80, CPI 0,87, BAC 4.800.000,00 |
| 13/12/26 | B01 | T-03 | verifica: 0 errori; test: 2/2; regole: 0 violazioni | Prova di controllo: con minuscole accesa compaiono violazioni in README.md |
| 13/12/26 | B01 | T-04 | verifica: 0 errori; test: 4/4; regole: 0; M.Store.db.meta.schema = 2 | |
| 13/12/26 | B01 | T-05 | verifica: 0 errori; test: 6/6; regole: 0; due schede: la conferma nella prima segnala il conflitto nella seconda; il riavvio conserva i dati; passaggio da localStorage con copia in meridian.db.v1.backup | Il passo 9 (foto da campo con putAsset) richiede di toccare anche js/views/avanzamento.js, non elencato nella scheda; js/app.js riempie le immagini con data-asset dopo il disegno |
| 13/12/26 | B01 | T-06 | verifica: 0 errori; test: 9/9; regole: 0 | Il passo 5 aggiunge il caso 'prefs' in js/app.js |
| 13/12/26 | B01 | T-07 | verifica: 0 errori; test: 9/9; regole: 0; in css/app.css i codici colore restano solo nel blocco :root | Alias della 1.0 tenuti (ancora usati); per ruolo: riga selezionata --sel, data date --dd, barra di baseline --g-baseline, barre riassuntive --summary; nessuna variabile nuova |
| 13/12/26 | B01 | Blocco B01 completato | T-01 ... T-07 fatti; verifica 0 errori, 9 test superati, regole 0 violazioni | Prossimo blocco: B02 (T-08 ... T-11) |
| 13/12/26 | B02 | T-08 | verifica: 0 errori; test: 9/9; regole: 0 con colori accesa; immagine esportata dal reticolo colorata come a schermo | traceColors resta nei dati (nel progetto dimostrativo con le due variabili della Traccia); tolti da Amministrazione i due selettori di colore della Traccia, non più usati; forme dei disegni invariate |
| 13/12/26 | B02 | T-09 | verifica: 0 errori; test: 12/12; regole: 0 con tasti accesa; prova con tasti veri: frecce nella tabella, Ctrl+Z, F9, Esc e Invio nella finestra di richiesta funzionano come prima | Registrate ora: schedule, close, print, undo, rowUp, rowDown, trace; la funzione key() della tabella diventa moveSel(d); rowUp e rowDown aggiunte a scorciatoie.md |
| 13/12/26 | B02 | T-10 | verifica: 0 errori (12 pagine nuove); test: 16/16; regole: 0; #/programma/gantt?att=A1090 apre il Gantt con A1090 selezionata e visibile; Indietro e Avanti del browser cambiano pagina; i vecchi indirizzi (#/attivita) funzionano | Fuori dall'elenco della scheda, per il passo 5: js/keys.js usa App.view() al posto di App.route(); in js/views/attivita.js il pulsante Gantt/Reticolo cambia indirizzo; in js/views/scambio.js il collegamento al reticolo punta a #/programma/reticolo. S.ui.view resta come stato interno, allineato all'indirizzo |
| 13/12/26 | B02 | T-11 | verifica: 0 errori; test: 16/16; regole: 0; tabella allargata a 740 px: resta dopo 5 clic su attività diverse (il pannello dettagli cambia) e dopo il riavvio; tempo di una selezione 0,90 ms contro 21,90 ms del ridisegno completo | La larghezza passa come variabile --glw nello stile di #gl, così sotto 820 px la tabella resta a tutta larghezza; si salva solo quando l'utente la trascina |
| 13/12/26 | B02 | Blocco B02 completato | T-08 ... T-11 fatti; verifica 0 errori, 16 test superati, regole 0 violazioni (colori e tasti accese) | Prossimo blocco: B03 (T-12 ... T-16, chiude la fase 1), in una sessione nuova |
