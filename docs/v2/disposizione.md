# meridian 2.0 - disposizione

Esito di `node tools/disposizione.js`: misure dei comandi in 44 pagine a tre formati (computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768). Regole in [revisione.md](revisione.md), sezione 5.

Eseguito il 22/12/2026. **Difetti: 61.**

| Controllo | Cosa conta | computer | grande | tocco |
|---|---|---|---|---|
| altezze | comandi con un'altezza fuori dalle due ammesse | 0 | 0 | 0 |
| campi | campi e menu a tendina con un'altezza fuori dalle due ammesse | 0 | 0 | 0 |
| distanze | pulsanti vicini a una distanza diversa da 4, 8, 12 o 16 px | 5 | 5 | 5 |
| attaccati | comandi a meno di 8 px dall'elemento che sta sopra | 0 | 0 | 0 |
| tagliati | menu a tendina e campi troppo stretti per il loro valore | 7 | 0 | 13 |
| larghe | tabelle più larghe della scheda senza scorrimento dichiarato | 9 | 2 | 15 |
| barra | barra superiore più alta di 60 px | 0 | 0 | 0 |
| scorrimento | Programma: la pagina scorre o la tabella mostra la sua barra verticale | 0 | 0 | 0 |
| markup | codice HTML scritto come testo | 0 | 0 | 0 |

## Per pagina (somma dei tre formati)

| Pagina | altezze | campi | distanze | attaccati | tagliati | larghe | barra | scorrimento | markup |
|---|---|---|---|---|---|---|---|---|---|
| portafoglio | - | - | - | - | - | 1 | - | - | - |
| avanzamento/inserimento | - | - | 3 | - | - | 4 | - | - | - |
| controllo/issue-rischi | - | - | - | - | - | 3 | - | - | - |
| risorse/assegnazioni | - | - | - | - | - | 2 | - | - | - |
| struttura/wbs | - | - | - | - | - | 2 | - | - | - |
| struttura/risorse | - | - | - | - | 8 | 2 | - | - | - |
| struttura/codici | - | - | - | - | 6 | 2 | - | - | - |
| struttura/curve | - | - | 6 | - | - | 1 | - | - | - |
| struttura/tavole | - | - | 3 | - | 6 | 1 | - | - | - |
| amministrazione/utenti | - | - | 3 | - | - | 2 | - | - | - |
| programma/schedulazione | - | - | - | - | - | 2 | - | - | - |
| controllo/ev | - | - | - | - | - | 1 | - | - | - |
| costi/sintesi | - | - | - | - | - | 1 | - | - | - |
| risorse/profilo | - | - | - | - | - | 1 | - | - | - |
| impostazioni/lessico | - | - | - | - | - | 1 | - | - | - |

## Elenco dei difetti puntuali

Altezze, campi e distanze dipendono dalle regole comuni del foglio di stile: il dettaglio si legge con `node tools/disposizione.js --pagina=<pagina> --formato=computer`.

| Formato | Pagina | Controllo | Cosa |
|---|---|---|---|
| computer | portafoglio | larghe | 785 px in 688: Programmi correnti |
| computer | avanzamento/inserimento | larghe | 1138 px in 1033: Attività da aggiornare nel periodo 0 |
| computer | avanzamento/inserimento | larghe | 1475 px in 1033: Inserimenti da campo i |
| computer | controllo/issue-rischi | larghe | 1224 px in 750: Registro i |
| computer | risorse/assegnazioni | larghe | 862 px in 748: Assegnazioni i |
| computer | struttura/wbs | larghe | 707 px in 599: WBS i |
| computer | struttura/risorse | tagliati | 26 px: select "Manodopera" |
| computer | struttura/risorse | tagliati | 53 px: select "5x8 Italia 2026-27" |
| computer | struttura/risorse | tagliati | 26 px: select "Mezzi" |
| computer | struttura/risorse | tagliati | 26 px: select "Materiali" |
| computer | struttura/risorse | larghe | 979 px in 763: Risorse (RBS) i |
| computer | struttura/codici | tagliati | 26 px: select "Numero" |
| computer | struttura/codici | tagliati | 26 px: select "Semaforo" |
| computer | struttura/codici | tagliati | 26 px: select "Testo" |
| computer | struttura/codici | larghe | 386 px in 380: Campi personalizzati (UDF) i |
| computer | amministrazione/utenti | larghe | 682 px in 412: Permessi per ruolo i |
| grande | controllo/issue-rischi | larghe | 1224 px in 1205: Registro i |
| grande | amministrazione/utenti | larghe | 682 px in 597: Permessi per ruolo i |
| tocco | programma/schedulazione | larghe | 884 px in 874: Controlli di qualità del programma i |
| tocco | programma/schedulazione | larghe | 1020 px in 874: Storico versioni i |
| tocco | avanzamento/inserimento | larghe | 1138 px in 874: Attività da aggiornare nel periodo 0 |
| tocco | avanzamento/inserimento | larghe | 1475 px in 874: Inserimenti da campo i |
| tocco | controllo/ev | larghe | 883 px in 874: Confronti i |
| tocco | controllo/issue-rischi | larghe | 1236 px in 874: Registro i |
| tocco | costi/sintesi | larghe | 880 px in 874: Aggregazione dei costi i |
| tocco | risorse/profilo | larghe | 638 px in 629: Profilo di utilizzo - Squadra carpen |
| tocco | risorse/assegnazioni | larghe | 862 px in 629: Assegnazioni i |
| tocco | struttura/wbs | larghe | 707 px in 493: WBS i |
| tocco | struttura/risorse | tagliati | 40 px: select "Manodopera" |
| tocco | struttura/risorse | tagliati | 53 px: select "5x8 Italia 2026-27" |
| tocco | struttura/risorse | tagliati | 40 px: select "Mezzi" |
| tocco | struttura/risorse | tagliati | 40 px: select "Materiali" |
| tocco | struttura/risorse | larghe | 1005 px in 874: Risorse (RBS) i |
| tocco | struttura/codici | tagliati | 40 px: select "Numero" |
| tocco | struttura/codici | tagliati | 40 px: select "Semaforo" |
| tocco | struttura/codici | tagliati | 40 px: select "Testo" |
| tocco | struttura/codici | larghe | 412 px in 327: Campi personalizzati (UDF) i |
| tocco | struttura/curve | larghe | 537 px in 460: Curve di distribuzione i |
| tocco | struttura/tavole | tagliati | 29 px: campo "Pianta fondazioni e pali" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Carpenterie piano tipo" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Piante architettoniche" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto meccanic" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto elettric" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Sistemazioni esterne" |
| tocco | struttura/tavole | larghe | 879 px in 874: Registro tavole - ED-A_2026-10-31 i |
| tocco | impostazioni/lessico | larghe | 667 px in 618: tabella |
