# meridian 2.0 - disposizione

Esito di `node tools/disposizione.js`: misure dei comandi in 44 pagine a tre formati (computer 1.366 x 768, grande 1.920 x 1.080, tocco 1.024 x 768). Regole in [revisione.md](revisione.md), sezione 5.

Eseguito il 22/12/2026. **Difetti: 501.**

| Controllo | Cosa conta | computer | grande | tocco |
|---|---|---|---|---|
| altezze | comandi con un'altezza fuori dalle due ammesse | 0 | 0 | 0 |
| campi | campi e menu a tendina con un'altezza fuori dalle due ammesse | 0 | 0 | 0 |
| distanze | pulsanti vicini a una distanza diversa da 4, 8, 12 o 16 px | 137 | 137 | 137 |
| attaccati | comandi a meno di 8 px dall'elemento che sta sopra | 0 | 0 | 0 |
| tagliati | menu a tendina e campi troppo stretti per il loro valore | 7 | 0 | 13 |
| larghe | tabelle più larghe della scheda senza scorrimento dichiarato | 9 | 2 | 15 |
| barra | barra superiore più alta di 60 px | 0 | 0 | 44 |
| scorrimento | Programma: la pagina scorre o la tabella mostra la sua barra verticale | 0 | 0 | 0 |
| markup | codice HTML scritto come testo | 0 | 0 | 0 |

## Per pagina (somma dei tre formati)

| Pagina | altezze | campi | distanze | attaccati | tagliati | larghe | barra | scorrimento | markup |
|---|---|---|---|---|---|---|---|---|---|
| portafoglio | - | - | 9 | - | - | 1 | 1 | - | - |
| programma/gantt | - | - | 9 | - | - | - | 1 | - | - |
| programma/reticolo | - | - | 9 | - | - | - | 1 | - | - |
| programma/schedulazione | - | - | 9 | - | - | 2 | 1 | - | - |
| avanzamento/ciclo | - | - | 9 | - | - | - | 1 | - | - |
| avanzamento/inserimento | - | - | 12 | - | - | 4 | 1 | - | - |
| avanzamento/campo | - | - | 9 | - | - | - | 1 | - | - |
| controllo/ev | - | - | 9 | - | - | 1 | 1 | - | - |
| controllo/baseline | - | - | 9 | - | - | - | 1 | - | - |
| controllo/risultato | - | - | 9 | - | - | - | 1 | - | - |
| controllo/issue-rischi | - | - | 9 | - | - | 3 | 1 | - | - |
| controllo/soglie | - | - | 9 | - | - | - | 1 | - | - |
| costi/sintesi | - | - | 9 | - | - | 1 | 1 | - | - |
| costi/ricavi | - | - | 9 | - | - | - | 1 | - | - |
| costi/curve | - | - | 9 | - | - | - | 1 | - | - |
| costi/materiali | - | - | 9 | - | - | - | 1 | - | - |
| costi/cashflow | - | - | 9 | - | - | - | 1 | - | - |
| costi/contratto | - | - | 9 | - | - | - | 1 | - | - |
| risorse/profilo | - | - | 9 | - | - | 1 | 1 | - | - |
| risorse/assegnazioni | - | - | 9 | - | - | 2 | 1 | - | - |
| risorse/anagrafica | - | - | 9 | - | - | - | 1 | - | - |
| stampe | - | - | 9 | - | - | - | 1 | - | - |
| struttura/eps | - | - | 9 | - | - | - | 1 | - | - |
| struttura/wbs | - | - | 9 | - | - | 2 | 1 | - | - |
| struttura/calendari | - | - | 9 | - | - | - | 1 | - | - |
| struttura/risorse | - | - | 9 | - | 8 | 2 | 1 | - | - |
| struttura/codici | - | - | 9 | - | 6 | 2 | 1 | - | - |
| struttura/curve | - | - | 15 | - | - | 1 | 1 | - | - |
| struttura/periodi | - | - | 9 | - | - | - | 1 | - | - |
| struttura/tavole | - | - | 12 | - | 6 | 1 | 1 | - | - |
| struttura/prezzi | - | - | 9 | - | - | - | 1 | - | - |
| scambio/export | - | - | 9 | - | - | - | 1 | - | - |
| scambio/import | - | - | 9 | - | - | - | 1 | - | - |
| scambio/assistente | - | - | 9 | - | - | - | 1 | - | - |
| amministrazione/utenti | - | - | 12 | - | - | 2 | 1 | - | - |
| amministrazione/calcolo | - | - | 9 | - | - | - | 1 | - | - |
| amministrazione/dati | - | - | 9 | - | - | - | 1 | - | - |
| amministrazione/catalogo | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/aspetto | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/interfaccia | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/scorciatoie | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/gesti | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/guida | - | - | 9 | - | - | - | 1 | - | - |
| impostazioni/lessico | - | - | 9 | - | - | 1 | 1 | - | - |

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
| tocco | portafoglio | barra | 112 px |
| tocco | programma/gantt | barra | 112 px |
| tocco | programma/reticolo | barra | 112 px |
| tocco | programma/schedulazione | larghe | 884 px in 874: Controlli di qualità del programma i |
| tocco | programma/schedulazione | larghe | 1020 px in 874: Storico versioni i |
| tocco | programma/schedulazione | barra | 112 px |
| tocco | avanzamento/ciclo | barra | 112 px |
| tocco | avanzamento/inserimento | larghe | 1138 px in 874: Attività da aggiornare nel periodo 0 |
| tocco | avanzamento/inserimento | larghe | 1475 px in 874: Inserimenti da campo i |
| tocco | avanzamento/inserimento | barra | 112 px |
| tocco | avanzamento/campo | barra | 112 px |
| tocco | controllo/ev | larghe | 883 px in 874: Confronti i |
| tocco | controllo/ev | barra | 112 px |
| tocco | controllo/baseline | barra | 112 px |
| tocco | controllo/risultato | barra | 112 px |
| tocco | controllo/issue-rischi | larghe | 1236 px in 874: Registro i |
| tocco | controllo/issue-rischi | barra | 112 px |
| tocco | controllo/soglie | barra | 112 px |
| tocco | costi/sintesi | larghe | 880 px in 874: Aggregazione dei costi i |
| tocco | costi/sintesi | barra | 112 px |
| tocco | costi/ricavi | barra | 112 px |
| tocco | costi/curve | barra | 112 px |
| tocco | costi/materiali | barra | 112 px |
| tocco | costi/cashflow | barra | 112 px |
| tocco | costi/contratto | barra | 112 px |
| tocco | risorse/profilo | larghe | 638 px in 629: Profilo di utilizzo - Squadra carpen |
| tocco | risorse/profilo | barra | 112 px |
| tocco | risorse/assegnazioni | larghe | 862 px in 629: Assegnazioni i |
| tocco | risorse/assegnazioni | barra | 112 px |
| tocco | risorse/anagrafica | barra | 112 px |
| tocco | stampe | barra | 112 px |
| tocco | struttura/eps | barra | 112 px |
| tocco | struttura/wbs | larghe | 707 px in 493: WBS i |
| tocco | struttura/wbs | barra | 112 px |
| tocco | struttura/calendari | barra | 112 px |
| tocco | struttura/risorse | tagliati | 40 px: select "Manodopera" |
| tocco | struttura/risorse | tagliati | 53 px: select "5x8 Italia 2026-27" |
| tocco | struttura/risorse | tagliati | 40 px: select "Mezzi" |
| tocco | struttura/risorse | tagliati | 40 px: select "Materiali" |
| tocco | struttura/risorse | larghe | 1005 px in 874: Risorse (RBS) i |
| tocco | struttura/risorse | barra | 112 px |
| tocco | struttura/codici | tagliati | 40 px: select "Numero" |
| tocco | struttura/codici | tagliati | 40 px: select "Semaforo" |
| tocco | struttura/codici | tagliati | 40 px: select "Testo" |
| tocco | struttura/codici | larghe | 412 px in 327: Campi personalizzati (UDF) i |
| tocco | struttura/codici | barra | 112 px |
| tocco | struttura/curve | larghe | 537 px in 460: Curve di distribuzione i |
| tocco | struttura/curve | barra | 112 px |
| tocco | struttura/periodi | barra | 112 px |
| tocco | struttura/tavole | tagliati | 29 px: campo "Pianta fondazioni e pali" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Carpenterie piano tipo" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Piante architettoniche" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto meccanic" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Schema impianto elettric" |
| tocco | struttura/tavole | tagliati | 29 px: campo "Sistemazioni esterne" |
| tocco | struttura/tavole | larghe | 879 px in 874: Registro tavole - ED-A_2026-10-31 i |
| tocco | struttura/tavole | barra | 112 px |
| tocco | struttura/prezzi | barra | 112 px |
| tocco | scambio/export | barra | 112 px |
| tocco | scambio/import | barra | 112 px |
| tocco | scambio/assistente | barra | 112 px |
| tocco | amministrazione/utenti | barra | 112 px |
| tocco | amministrazione/calcolo | barra | 112 px |
| tocco | amministrazione/dati | barra | 112 px |
| tocco | amministrazione/catalogo | barra | 112 px |
| tocco | impostazioni/aspetto | barra | 112 px |
| tocco | impostazioni/interfaccia | barra | 112 px |
| tocco | impostazioni/scorciatoie | barra | 112 px |
| tocco | impostazioni/gesti | barra | 112 px |
| tocco | impostazioni/guida | barra | 112 px |
| tocco | impostazioni/lessico | larghe | 667 px in 618: tabella |
| tocco | impostazioni/lessico | barra | 112 px |
