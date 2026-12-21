# meridian 2.0 - disposizione

Esito di `node tools/disposizione.js`: misure dei comandi in 44 pagine a tre formati (computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768). Regole in [revisione.md](revisione.md), sezione 5.

Eseguito il 21/12/2026. **Difetti: 2431.**

| Controllo | Cosa conta | computer | grande | tocco |
|---|---|---|---|---|
| altezze | comandi con un'altezza fuori dalle due ammesse | 536 | 536 | 105 |
| campi | campi e menu a tendina con un'altezza fuori dalle due ammesse | 326 | 326 | 0 |
| distanze | pulsanti vicini a una distanza diversa da 4, 8, 12 o 16 px | 148 | 148 | 148 |
| attaccati | comandi a meno di 8 px dall'elemento che sta sopra | 18 | 18 | 17 |
| tagliati | menu a tendina e campi troppo stretti per il loro valore | 11 | 0 | 13 |
| larghe | tabelle più larghe della scheda senza scorrimento dichiarato | 10 | 3 | 16 |
| barra | barra superiore più alta di 60 px | 0 | 0 | 44 |
| scorrimento | Programma: la pagina scorre o la tabella mostra la sua barra verticale | 2 | 2 | 1 |
| markup | codice HTML scritto come testo | 1 | 1 | 1 |

## Per pagina (somma dei tre formati)

| Pagina | altezze | campi | distanze | attaccati | tagliati | larghe | barra | scorrimento | markup |
|---|---|---|---|---|---|---|---|---|---|
| portafoglio | 28 | - | 9 | 3 | - | 1 | 1 | - | - |
| programma/gantt | 18 | - | 18 | - | - | - | 1 | 5 | - |
| programma/reticolo | 21 | 2 | 15 | 2 | - | - | 1 | - | - |
| programma/schedulazione | 36 | 12 | 9 | 9 | - | 2 | 1 | - | - |
| avanzamento/ciclo | 28 | - | 9 | 3 | - | - | 1 | - | - |
| avanzamento/inserimento | 26 | 28 | 12 | - | - | 4 | 1 | - | - |
| avanzamento/campo | 28 | 20 | 9 | - | - | - | 1 | - | - |
| controllo/ev | 21 | 6 | 9 | - | - | 1 | 1 | - | - |
| controllo/baseline | 22 | 2 | 9 | - | - | - | 1 | - | - |
| controllo/risultato | 24 | - | 9 | - | - | - | 1 | - | - |
| controllo/issue-rischi | 43 | 4 | 9 | - | - | 3 | 1 | - | - |
| controllo/soglie | 26 | 20 | 9 | 3 | - | - | 1 | - | - |
| costi/sintesi | 23 | - | 9 | - | - | 1 | 1 | - | - |
| costi/ricavi | 23 | - | 9 | - | - | 3 | 1 | - | 3 |
| costi/curve | 22 | - | 9 | - | - | - | 1 | - | - |
| costi/materiali | 22 | 2 | 9 | - | - | - | 1 | - | - |
| costi/cashflow | 22 | - | 9 | - | - | - | 1 | - | - |
| costi/contratto | 26 | 12 | 9 | - | - | - | 1 | - | - |
| risorse/profilo | 24 | - | 9 | - | - | 1 | 1 | - | - |
| risorse/assegnazioni | 20 | - | 9 | - | - | 2 | 1 | - | - |
| risorse/anagrafica | 22 | 12 | 9 | - | - | - | 1 | - | - |
| stampe | 37 | 2 | 9 | 3 | - | - | 1 | - | - |
| struttura/eps | 28 | 18 | 12 | 3 | - | - | 1 | - | - |
| struttura/wbs | 34 | 72 | 24 | - | - | 2 | 1 | - | - |
| struttura/calendari | 32 | 12 | 9 | 3 | - | - | 1 | - | - |
| struttura/risorse | 26 | 80 | 9 | - | 8 | 2 | 1 | - | - |
| struttura/codici | 32 | 14 | 9 | 6 | 6 | 2 | 1 | - | - |
| struttura/curve | 32 | 30 | 15 | - | - | 1 | 1 | - | - |
| struttura/periodi | 24 | 2 | 9 | 3 | - | - | 1 | - | - |
| struttura/tavole | 28 | 26 | 12 | - | 6 | 1 | 1 | - | - |
| struttura/prezzi | 28 | - | 9 | 3 | - | - | 1 | - | - |
| scambio/export | 36 | - | 9 | - | - | - | 1 | - | - |
| scambio/import | 20 | - | 9 | 3 | - | - | 1 | - | - |
| scambio/assistente | 37 | 2 | 9 | 6 | - | - | 1 | - | - |
| amministrazione/utenti | 24 | 12 | 12 | - | 4 | 2 | 1 | - | - |
| amministrazione/calcolo | 18 | 26 | 9 | - | - | - | 1 | - | - |
| amministrazione/dati | 33 | - | 9 | - | - | - | 1 | - | - |
| amministrazione/catalogo | 20 | 2 | 9 | - | - | - | 1 | - | - |
| impostazioni/aspetto | 22 | - | 9 | - | - | - | 1 | - | - |
| impostazioni/interfaccia | 58 | - | 9 | - | - | - | 1 | - | - |
| impostazioni/scorciatoie | 20 | 2 | 9 | - | - | - | 1 | - | - |
| impostazioni/gesti | 16 | 16 | 9 | - | - | - | 1 | - | - |
| impostazioni/guida | 26 | - | 9 | - | - | - | 1 | - | - |
| impostazioni/lessico | 21 | 216 | 9 | 3 | - | 1 | 1 | - | - |

## Elenco dei difetti puntuali

Altezze, campi e distanze dipendono dalle regole comuni del foglio di stile: il dettaglio si legge con `node tools/disposizione.js --pagina=<pagina> --formato=computer`.

| Formato | Pagina | Controllo | Cosa |
|---|---|---|---|
| computer | portafoglio | attaccati | 0 px sotto div.tw: button.btn "Nuova copia di simulazione" |
| computer | portafoglio | larghe | 785 px in 688: Programmi correnti |
| computer | programma/gantt | scorrimento | la pagina scorre di 26 px |
| computer | programma/gantt | scorrimento | barra verticale della tabella in vista (15 px) |
| computer | programma/reticolo | attaccati | 0 px sotto div: button.btn.sm "Immagine" |
| computer | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Aggiungi legame" |
| computer | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Apri" |
| computer | programma/schedulazione | attaccati | 0 px sotto div.logi: a.btn.sm "Vedi scostamenti" |
| computer | avanzamento/ciclo | attaccati | 0 px sotto dl.kv: a.btn.sm "Cambia nelle opzioni" |
| computer | avanzamento/inserimento | larghe | 1138 px in 1033: Attività da aggiornare nel periodo 0 |
| computer | avanzamento/inserimento | larghe | 1483 px in 1033: Inserimenti da campo i |
| computer | controllo/issue-rischi | larghe | 1228 px in 750: Registro i |
| computer | controllo/soglie | attaccati | 0 px sotto div.tw: button.btn.sm "+ Soglia" |
| computer | costi/ricavi | larghe | 2403 px in 1033: Ricavi per voce |
| computer | costi/ricavi | markup | Nessuna riga di ricavo: la valore prodotto a ricavo è stimata dal valo |
| computer | risorse/assegnazioni | larghe | 862 px in 748: Assegnazioni i |
| computer | stampe | attaccati | 0 px sotto div.pr-pk: button.btn.sm "Salva pacchetto..." |
| computer | struttura/eps | attaccati | 2 px sotto div.tr: button.ibx "Aggiungi figlio" |
| computer | struttura/wbs | larghe | 707 px in 599: WBS i |
| computer | struttura/calendari | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi periodo non lavorat" |
| computer | struttura/risorse | tagliati | 22 px: select "Labor" |
| computer | struttura/risorse | tagliati | 53 px: select "5x8 Italia 2026-27" |
| computer | struttura/risorse | tagliati | 22 px: select "Nonlabor" |
| computer | struttura/risorse | tagliati | 22 px: select "Material" |
| computer | struttura/risorse | larghe | 979 px in 763: Risorse (RBS) i |
| computer | struttura/codici | attaccati | 0 px sotto p.ey: button.ibx "Rimuovi" |
| computer | struttura/codici | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi valore" |
| computer | struttura/codici | tagliati | 23 px: select "Numero" |
| computer | struttura/codici | tagliati | 23 px: select "Semaforo" |
| computer | struttura/codici | tagliati | 23 px: select "Testo" |
| computer | struttura/codici | larghe | 387 px in 380: Campi personalizzati (UDF) i |
| computer | struttura/periodi | attaccati | 0 px sotto div.tw: button.btn.sm "Crea in serie" |
| computer | struttura/prezzi | attaccati | 0 px sotto div.tw: button.btn.sm "Voce" |
| computer | scambio/import | attaccati | 0 px sotto div.drop: button.btn "Incolla da Excel" |
| computer | scambio/assistente | attaccati | 0 px sotto div.as-grid: button.btn.sm "Duplica e modifica" |
| computer | scambio/assistente | attaccati | 0 px sotto textarea.inp: label.btn "Carica un file" |
| computer | amministrazione/utenti | tagliati | 48 px: select "Amministratore" |
| computer | amministrazione/utenti | tagliati | 48 px: select "Controllo costi" |
| computer | amministrazione/utenti | tagliati | 48 px: select "Capocantiere (campo)" |
| computer | amministrazione/utenti | tagliati | 48 px: select "Sola lettura" |
| computer | amministrazione/utenti | larghe | 682 px in 407: Permessi per ruolo i |
| computer | impostazioni/lessico | attaccati | 0 px sotto p.help: button.btn.sm "Usa questo lessico per i nuo" |
| grande | portafoglio | attaccati | 0 px sotto div.tw: button.btn "Nuova copia di simulazione" |
| grande | programma/gantt | scorrimento | la pagina scorre di 26 px |
| grande | programma/gantt | scorrimento | barra verticale della tabella in vista (15 px) |
| grande | programma/reticolo | attaccati | 0 px sotto div: button.btn.sm "Immagine" |
| grande | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Aggiungi legame" |
| grande | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Apri" |
| grande | programma/schedulazione | attaccati | 0 px sotto div.logi: a.btn.sm "Vedi scostamenti" |
| grande | avanzamento/ciclo | attaccati | 0 px sotto dl.kv: a.btn.sm "Cambia nelle opzioni" |
| grande | controllo/issue-rischi | larghe | 1228 px in 1193: Registro i |
| grande | controllo/soglie | attaccati | 0 px sotto div.tw: button.btn.sm "+ Soglia" |
| grande | costi/ricavi | larghe | 2403 px in 1587: Ricavi per voce |
| grande | costi/ricavi | markup | Nessuna riga di ricavo: la valore prodotto a ricavo è stimata dal valo |
| grande | stampe | attaccati | 0 px sotto div.pr-pk: button.btn.sm "Salva pacchetto..." |
| grande | struttura/eps | attaccati | 2 px sotto div.tr: button.ibx "Aggiungi figlio" |
| grande | struttura/calendari | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi periodo non lavorat" |
| grande | struttura/codici | attaccati | 0 px sotto p.ey: button.ibx "Rimuovi" |
| grande | struttura/codici | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi valore" |
| grande | struttura/periodi | attaccati | 0 px sotto div.tw: button.btn.sm "Crea in serie" |
| grande | struttura/prezzi | attaccati | 0 px sotto div.tw: button.btn.sm "Voce" |
| grande | scambio/import | attaccati | 0 px sotto div.drop: button.btn "Incolla da Excel" |
| grande | scambio/assistente | attaccati | 0 px sotto div.as-grid: button.btn.sm "Duplica e modifica" |
| grande | scambio/assistente | attaccati | 0 px sotto textarea.inp: label.btn "Carica un file" |
| grande | amministrazione/utenti | larghe | 682 px in 592: Permessi per ruolo i |
| grande | impostazioni/lessico | attaccati | 0 px sotto p.help: button.btn.sm "Usa questo lessico per i nuo" |
| tocco | portafoglio | attaccati | 0 px sotto div.tw: button.btn "Nuova copia di simulazione" |
| tocco | portafoglio | barra | 108 px |
| tocco | programma/gantt | barra | 108 px |
| tocco | programma/gantt | scorrimento | la pagina scorre di 40 px |
| tocco | programma/reticolo | barra | 108 px |
| tocco | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Aggiungi legame" |
| tocco | programma/schedulazione | attaccati | 0 px sotto div.logi: button.btn.sm "Apri" |
| tocco | programma/schedulazione | attaccati | 0 px sotto div.logi: a.btn.sm "Vedi scostamenti" |
| tocco | programma/schedulazione | larghe | 888 px in 874: Controlli di qualità del programma i |
| tocco | programma/schedulazione | larghe | 1028 px in 874: Storico versioni i |
| tocco | programma/schedulazione | barra | 108 px |
| tocco | avanzamento/ciclo | attaccati | 0 px sotto dl.kv: a.btn.sm "Cambia nelle opzioni" |
| tocco | avanzamento/ciclo | barra | 108 px |
| tocco | avanzamento/inserimento | larghe | 1138 px in 874: Attività da aggiornare nel periodo 0 |
| tocco | avanzamento/inserimento | larghe | 1483 px in 874: Inserimenti da campo i |
| tocco | avanzamento/inserimento | barra | 108 px |
| tocco | avanzamento/campo | barra | 108 px |
| tocco | controllo/ev | larghe | 883 px in 874: Confronti i |
| tocco | controllo/ev | barra | 108 px |
| tocco | controllo/baseline | barra | 108 px |
| tocco | controllo/risultato | barra | 108 px |
| tocco | controllo/issue-rischi | larghe | 1236 px in 874: Registro i |
| tocco | controllo/issue-rischi | barra | 108 px |
| tocco | controllo/soglie | attaccati | 0 px sotto div.tw: button.btn.sm "+ Soglia" |
| tocco | controllo/soglie | barra | 108 px |
| tocco | costi/sintesi | larghe | 880 px in 874: Aggregazione dei costi i |
| tocco | costi/sintesi | barra | 108 px |
| tocco | costi/ricavi | larghe | 2403 px in 874: Ricavi per voce |
| tocco | costi/ricavi | barra | 108 px |
| tocco | costi/ricavi | markup | Nessuna riga di ricavo: la valore prodotto a ricavo è stimata dal valo |
| tocco | costi/curve | barra | 108 px |
| tocco | costi/materiali | barra | 108 px |
| tocco | costi/cashflow | barra | 108 px |
| tocco | costi/contratto | barra | 108 px |
| tocco | risorse/profilo | larghe | 638 px in 629: Profilo di utilizzo - Squadra carpen |
| tocco | risorse/profilo | barra | 108 px |
| tocco | risorse/assegnazioni | larghe | 862 px in 629: Assegnazioni i |
| tocco | risorse/assegnazioni | barra | 108 px |
| tocco | risorse/anagrafica | barra | 108 px |
| tocco | stampe | attaccati | 0 px sotto div.pr-pk: button.btn.sm "Salva pacchetto..." |
| tocco | stampe | barra | 108 px |
| tocco | struttura/eps | attaccati | 2 px sotto div.tr: button.ibx "Aggiungi figlio" |
| tocco | struttura/eps | barra | 108 px |
| tocco | struttura/wbs | larghe | 707 px in 493: WBS i |
| tocco | struttura/wbs | barra | 108 px |
| tocco | struttura/calendari | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi periodo non lavorat" |
| tocco | struttura/calendari | barra | 108 px |
| tocco | struttura/risorse | tagliati | 40 px: select "Labor" |
| tocco | struttura/risorse | tagliati | 53 px: select "5x8 Italia 2026-27" |
| tocco | struttura/risorse | tagliati | 40 px: select "Nonlabor" |
| tocco | struttura/risorse | tagliati | 40 px: select "Material" |
| tocco | struttura/risorse | larghe | 1005 px in 874: Risorse (RBS) i |
| tocco | struttura/risorse | barra | 108 px |
| tocco | struttura/codici | attaccati | 0 px sotto div.tags: button.btn.sm "Aggiungi valore" |
| tocco | struttura/codici | attaccati | 0 px sotto p.ey: button.ibx "Rimuovi" |
| tocco | struttura/codici | tagliati | 40 px: select "Numero" |
| tocco | struttura/codici | tagliati | 40 px: select "Semaforo" |
| tocco | struttura/codici | tagliati | 40 px: select "Testo" |
| tocco | struttura/codici | larghe | 412 px in 327: Campi personalizzati (UDF) i |
| tocco | struttura/codici | barra | 108 px |
| tocco | struttura/curve | larghe | 537 px in 460: Curve di distribuzione i |
| tocco | struttura/curve | barra | 108 px |
| tocco | struttura/periodi | attaccati | 0 px sotto div.tw: button.btn.sm "Crea in serie" |
| tocco | struttura/periodi | barra | 108 px |
| tocco | struttura/tavole | tagliati | 29 px: campo "Pianta fondazioni e pali" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Carpenterie piano tipo" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Piante architettoniche" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto meccanic" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto elettric" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Sistemazioni esterne" |
| tocco | struttura/tavole | larghe | 883 px in 874: Registro tavole - ED-A_2026-10-31 i |
| tocco | struttura/tavole | barra | 108 px |
| tocco | struttura/prezzi | attaccati | 0 px sotto div.tw: button.btn.sm "Voce" |
| tocco | struttura/prezzi | barra | 108 px |
| tocco | scambio/export | barra | 108 px |
| tocco | scambio/import | attaccati | 0 px sotto div.drop: button.btn "Incolla da Excel" |
| tocco | scambio/import | barra | 108 px |
| tocco | scambio/assistente | attaccati | 0 px sotto div.as-grid: button.btn.sm "Duplica e modifica" |
| tocco | scambio/assistente | attaccati | 0 px sotto textarea.inp: label.btn "Carica un file" |
| tocco | scambio/assistente | barra | 108 px |
| tocco | amministrazione/utenti | barra | 108 px |
| tocco | amministrazione/calcolo | barra | 108 px |
| tocco | amministrazione/dati | barra | 108 px |
| tocco | amministrazione/catalogo | barra | 108 px |
| tocco | impostazioni/aspetto | barra | 108 px |
| tocco | impostazioni/interfaccia | barra | 108 px |
| tocco | impostazioni/scorciatoie | barra | 108 px |
| tocco | impostazioni/gesti | barra | 108 px |
| tocco | impostazioni/guida | barra | 108 px |
| tocco | impostazioni/lessico | attaccati | 0 px sotto p.help: button.btn.sm "Usa questo lessico per i nuo" |
| tocco | impostazioni/lessico | larghe | 667 px in 618: tabella |
| tocco | impostazioni/lessico | barra | 108 px |
