# Meridian 1.1 - modifiche per la prossima versione

Elenco delle modifiche da fare nella prossima versione, dopo le decisioni del 11/12/2026 sulle [proposte](proposte-interfaccia-e-uso.md) (citate come P.n). Ogni voce ha una priorità indicativa (Alta, Media, Bassa) e, dove serve, un "Fatto quando" per la verifica.

Mock interattivi (palette, logo, splash, interfaccia, cronologia, impostazioni): [mock-prossima-versione.html](mock-prossima-versione.html). File del logo: [identita/](identita/).

Aggiornato al 11/12/2026.

## A. Decisioni prese

1. **Identità**: il marchio Meridiana (V1) è confermato e predefinito. Le altre quattro palette (Terracotta, Petrolio, Cantiere, Indaco) diventano scelte nelle impostazioni, sempre con lo stesso marchio. Chiude la voce 7 del backlog.
2. **Nome**: "meridian" in Space Grotesk Bold con le due "i" ridisegnate come la barra della data date, nello stesso colore delle altre lettere.
3. **Navigazione**: per compiti, in tre riquadri; il modulo di aggiornamento mantiene il nome Avanzamento.
4. **Interfaccia modificabile**: voci trascinabili, pannelli ridimensionabili, comprimibili a tendina e agganciabili.
5. **Scorciatoie**: Ctrl+F per la ricerca; predefinite riprese da MS Project, P6, Excel e Windows; tutte personalizzabili e raggruppate nelle impostazioni.
6. **Lenti**: viste pronte e personali al posto dei filtri rapidi e del menu Layout (nome da confermare, vedi Punti aperti).
7. **Indietro e Annulla separati**, ciascuno con Avanti e Ripeti, più la cronologia delle immissioni.
8. **Gesti nel Gantt**: trascinando su un'altra barra si lega FS, sulla stessa riga si sposta; le altre azioni si scelgono nelle impostazioni.
9. **Guida integrata**: modalità guida nelle impostazioni; info rapida su funzioni e acronimi con Approfondisci al paragrafo della Guida.
10. **Altre proposte**: le voci del documento delle proposte non commentate sono incluse (sezione K).

## B. Identità e palette

11. **Nuovo logo** (Alta): sostituire `img/logo.svg`, `img/favicon.svg`, `img/maskable.svg` e `UI.logo()` con i file di `docs/identita/` (marchio, marchio negativo, icona, nome, logo, logo negativo). Fatto quando: barra superiore, avvio, telefono e stampe mostrano il nuovo logo e non resta nulla del logo a bussola.
12. **Nome disegnato** (Alta): nella barra superiore e nella splash il nome è un tracciato vettoriale, non testo, quindi non dipende dal carattere installato. Le "i" hanno il gambo arrotondato come la barra della data date e il punto tondo come il sole. Fatto quando: a 16 px di altezza si legge "meridian" e tutte le lettere hanno lo stesso colore.
13. **Palette selezionabili** (Alta): in Impostazioni > Aspetto, cinque palette. La scelta cambia barra superiore, barra laterale, pulsanti, anello di focus, linea ed etichetta della data date, barra e sole del logo, splash. Valori principali (i completi, con linee, testi e selezione, sono nel mock):

    | Palette | Barra superiore | Accento (barra del logo, Schedula) | Primario (pulsanti, link) | Sfondo | Data date nel Gantt |
    |---|---|---|---|---|---|
    | Meridiana (predefinita) | #141B2D | #F26A1B | #141B2D | #F7F5F0 | #F26A1B |
    | Terracotta | #2A1F1A | #D9A23F | #B4472C | #F1EBE1 | #B4472C |
    | Petrolio | #072C33 | #C4E538 | #0E5F69 | #EEF3F2 | #0E5F69 |
    | Cantiere | #1F2124 | #FFC20E | #1F2124 | #ECEAE5 | #1F2124 |
    | Indaco | #1E1B4B | #2DD4A7 | #4F46E5 | #F4F4FA | #0F9F7E |

    Fatto quando: in ogni palette i testi hanno un contrasto di almeno 4,50:1 e cambiare palette non richiede di ricaricare la pagina.
14. **Logo su fondo chiaro** (Media): su stampe e documenti la barra del marchio usa la variante scura dell'accento: Meridiana #F26A1B, Terracotta #B4472C, Petrolio #5E8A0E, Cantiere #B07D00, Indaco #0F9F7E.
15. **Colore del browser e favicon** (Media): `theme-color` e favicon si aggiornano alla palette scelta. L'icona dell'app installata e il manifest restano nella palette predefinita, perché il manifest è unico per tutti.
16. **Splash di avvio** (Media): sostituisce il riquadro `.boot` di `index.html`. Fondo della barra superiore, barre che entrano da sinistra, barra della data date che scende, sole, nome, "by nautargo", barra di caricamento nell'accento, numero di versione. Dura circa 1,5 s e solo durante il caricamento; compare ferma con "riduci animazioni" del sistema o se disattivata nelle impostazioni. Fatto quando: riaprendo l'app con una palette diversa dalla predefinita non c'è un lampo di colori sbagliati, perché uno script in testa a `index.html` legge la palette prima del primo disegno.
17. **Palette funzionale comune** (Alta): percorsi critici, sub-critiche, consuntivo, rimanente, baseline, Level of Effort, Traccia e stati non cambiano con la palette. La baseline passa dall'oro al grigio #9AA3AF. Adattamenti: con Cantiere le sub-critiche diventano #F08A24, con Indaco il percorso critico 2 diventa #C0267E. Va aggiornato anche il testo dell'icona i della baseline ("barre gialle").
18. **Carattere dei titoli** (Media): Space Grotesk (licenza OFL), pesi 500 e 700, in woff2 latin e latin-ext dentro `fonts/`, per l'uso offline e la versione portable. Testo (Source Sans 3) e codici (IBM Plex Mono) restano invariati.

## C. Barra laterale e disposizione

19. **Tre riquadri** (Alta): Lavori (Portafoglio); Progetto aperto (Programma, Avanzamento, Controllo, Costi, Risorse); Configurazione (Struttura, Scambio dati, Amministrazione). Ogni riquadro ha bordo e titolo e si può comprimere.
20. **Sottopagine a fisarmonica** (Alta): le schede di ogni modulo diventano sottovoci della barra laterale, con una sezione aperta alla volta (disattivabile).
    - Programma: Gantt, Reticolo, Schedulazione.
    - Avanzamento: Ciclo di aggiornamento, Inserimento e approvazioni, Modulo da campo.
    - Controllo: Earned Value, Baseline, Issue e rischi, Soglie (oggi tutto in una pagina, da dividere).
    - Costi: Sintesi, Curve economiche, Materiali, Cash flow, Contratto e varianti.
    - Risorse: Profilo di utilizzo, Assegnazioni, Anagrafica.
    - Struttura: EPS e OBS, Progetto e WBS, Calendari, Risorse e ruoli, Codici e UDF, Curve e conti, Financial periods, Registro tavole.
    - Scambio dati: Export, Import e incolla.
    - Amministrazione: Utenti e ruoli, Calcolo e regole, Dati e installazione.

    Fatto quando: ogni scheda di oggi si raggiunge con un clic dalla barra laterale.
21. **Voci trascinabili** (Media): al passaggio del mouse compare una presa a sinistra della voce; trascinando si cambia l'ordine e una linea mostra dove cadrà. L'ordine resta per utente; da tastiera si sposta con Alt+Maiusc+frecce.
22. **Bordi trascinabili e chiusura a tendina** (Alta): barra laterale e pannelli laterali (dettagli, Guida, Cronologia, Schedulazione) si allargano trascinando il bordo. Doppio clic sul bordo o il pulsante "-" li chiudono a tendina, lasciando una linguetta sul bordo per riaprirli. Ctrl+B per la barra laterale, Ctrl+J per il pannello dettagli. Fatto quando: larghezze e stato restano dopo un clic, un cambio di pagina e un riavvio (oggi la larghezza della tabella del Gantt si perde al primo clic su una riga).
23. **Ripristina disposizione** (Media): in Impostazioni > Interfaccia, per tornare alla disposizione predefinita.
24. **Barra superiore** (Media): logo, progetto con data date e baseline su due righe, stato del calcolo, ricerca, Annulla e Ripeti, Cronologia, Schedula, notifiche, Guida, Impostazioni, utente. Un solo pulsante Schedula in tutta l'app (P.43).

## D. Pannelli agganciabili

25. **Pannello dettagli agganciabile** (Alta): a destra (predefinito), in basso o in una finestra mobile nella pagina. Si sceglie dai pulsanti nell'intestazione del pannello o in Impostazioni > Interfaccia.
26. **Ridistribuzione delle schede** (Alta): schede da 9 a 5 (Stato, Generale, Legami, Risorse e costi, Note e tavole). A destra e in finestra si vede una scheda alla volta; in basso Stato, Legami e Risorse e costi stanno affiancate in tre colonne, Generale e Note e tavole restano schede.
27. **Finestra separata del browser** (Bassa): il pannello si stacca in una finestra per un secondo monitor, sincronizzata con selezione e dati con lo stesso meccanismo già usato per i conflitti tra schede.
28. **Stesso sistema per gli altri pannelli** (Media): Guida, Cronologia, Schedulazione (parametri e log). Fatto quando: posizione e dimensione di ogni pannello si ricordano per utente e dispositivo.

## E. Navigazione, Annulla e Cronologia

29. **Indietro e Avanti** (Alta): Alt+← e Alt+→, tasti laterali del mouse, frecce dritte a sinistra del percorso in alto, pulsanti del browser. Riportano schermata, sottopagina, attività selezionata, lente e scorrimento, senza cambiare i dati. Richiedono gli indirizzi profondi (es. `#/programma/gantt/A1020`, P.51).
30. **Annulla e Ripeti** (Alta): Ctrl+Z, Ctrl+Y e Ctrl+Maiusc+Z, con frecce curve nella barra superiore. Più livelli, e il suggerimento dice cosa si annulla ("Annulla: durata rimanente A1020 15 → 12 g"). Agiscono sulle immissioni non ancora confermate in una versione e seguono la modalità di ricalcolo; in anteprima annullano le modifiche dell'anteprima. Per tornare oltre l'ultima versione si usa Ripristina versione (backlog 14). Oggi Ctrl+Z annulla una modifica alla volta e Ripeti non è raggiungibile, anche se la pila esiste nell'archivio dei dati.
31. **Cronologia delle immissioni** (Alta): pannello agganciabile (Ctrl+Maiusc+H o icona orologio) con ora, utente, oggetto, campo, valore prima e dopo, origine (manuale, incolla, import, approvazione da campo, Traccia, gesto nel Gantt). Separatori a ogni versione confermata con la sua nota; filtri (tutte, mie, dalla versione N, solo l'attività selezionata); Vai e Annulla fino a qui; export in Excel. Realizza le voci 10 e 11 del backlog.
32. **Icone e posizioni distinte** (Alta): frecce dritte per la navigazione, frecce curve per le immissioni, orologio per la cronologia, mai nello stesso gruppo di pulsanti.

## F. Ricerca e scorciatoie

33. **Ricerca con Ctrl+F** (Alta): un solo campo nella barra superiore per attività (ID e nome), tavole, risorse, lenti, pagine e comandi, con risultati raggruppati e la scorciatoia accanto a ogni comando. Sostituisce la palette con Ctrl+K proposta in precedenza; la ricerca nella barra del Gantt resta come filtro.
34. **Trova e sostituisci** (Media): Ctrl+H su nomi, codici e UDF delle attività, con anteprima delle sostituzioni.
35. **Vai a** (Media): Ctrl+G apre l'attività per ID e la centra nel Gantt. In MS Project è F5, che nel browser ricarica la pagina.
36. **Scorciatoie predefinite** (Alta): dove esiste un'abitudine si usa quella; "Meridian" indica le funzioni proprie.

    | Gruppo | Azione | Tasti | Origine |
    |---|---|---|---|
    | Generale | Schedula o conferma l'anteprima | F9 | P6, MS Project |
    | Generale | Cerca attività, lenti, pagine e comandi | Ctrl+F | Office, MS Project |
    | Generale | Trova e sostituisci | Ctrl+H | Office, MS Project |
    | Generale | Guida sull'elemento attivo | F1 | Windows |
    | Generale | Impostazioni | Ctrl+, | VS Code |
    | Generale | Stampa la vista | Ctrl+P | comune |
    | Generale | Elenco delle scorciatoie | ? | Gmail, GitHub |
    | Generale | Chiudi riquadro o finestra | Esc | comune |
    | Navigazione | Indietro e Avanti | Alt+← e Alt+→ | browser |
    | Navigazione | Vai a un'attività | Ctrl+G | Excel |
    | Navigazione | Barra laterale | Ctrl+B | VS Code |
    | Navigazione | Pannello dettagli | Ctrl+J | VS Code |
    | Navigazione | Lente da 1 a 9 | Alt+1 ... Alt+9 | Meridian |
    | Navigazione | Vai alla data date | D | Meridian |
    | Modifica e tabella | Annulla | Ctrl+Z | comune |
    | Modifica e tabella | Ripeti | Ctrl+Y, Ctrl+Maiusc+Z | comune |
    | Modifica e tabella | Cronologia delle immissioni | Ctrl+Maiusc+H | Meridian |
    | Modifica e tabella | Modifica la cella | F2 | Excel |
    | Modifica e tabella | Conferma e scendi o sali | Invio, Maiusc+Invio | Excel |
    | Modifica e tabella | Cella successiva o precedente | Tab, Maiusc+Tab | Excel |
    | Modifica e tabella | Riempi verso il basso | Ctrl+D | Excel, MS Project |
    | Modifica e tabella | Copia, taglia, incolla | Ctrl+C, Ctrl+X, Ctrl+V | comune |
    | Modifica e tabella | Seleziona tutto | Ctrl+A | comune |
    | Modifica e tabella | Menu contestuale | Maiusc+F10 | Windows |
    | Modifica e tabella | Elimina con conferma | Canc | comune |
    | Programma e Gantt | Nuova attività sotto la selezione | Ins | P6, MS Project |
    | Programma e Gantt | Collega le selezionate (FS) | Ctrl+F2 | MS Project |
    | Programma e Gantt | Scollega | Ctrl+Maiusc+F2 | MS Project |
    | Programma e Gantt | Informazioni attività (pannello dettagli) | Maiusc+F2 | MS Project |
    | Programma e Gantt | Rientro e riduci rientro del nodo WBS | Alt+Maiusc+→ e Alt+Maiusc+← | MS Project |
    | Programma e Gantt | Traccia dall'attività | T | Meridian |
    | Programma e Gantt | Zoom della scala del tempo | Ctrl+rotella | comune |
    | Programma e Gantt | Spostamento orizzontale | Spazio+trascina | app di grafica |
    | Programma e Gantt | Annulla il gesto in corso | Esc | comune |

37. **Impostazioni > Scorciatoie** (Alta): elenco per gruppo, ogni gruppo nel suo riquadro; ricerca per comando o per combinazione; clic sulla combinazione e pressione dei nuovi tasti per cambiarla; avviso di conflitto con proposta di sostituzione; le combinazioni riservate dal browser (Ctrl+N, Ctrl+T, Ctrl+W, Ctrl+Tab) non si possono assegnare; Ripristina predefinite; Stampa elenco.
38. **Un solo gestore delle scorciatoie** (Alta): una mappa azione → tasti usata da app, menu, suggerimenti e impostazioni. Oggi F9, Ctrl+Z e le frecce sono scritti direttamente nel codice.

## G. Gesti nel Gantt

39. **Su un'altra barra: lega FS** (Alta, predefinito): si rilascia sulla barra di arrivo; durante il gesto una linea elastica e un suggerimento mostrano l'effetto sulla fine. Alt al rilascio chiede il tipo (SS, FF, SF). I legami che creano un loop vengono rifiutati subito.
40. **Sulla stessa riga: sposta** (Alta, predefinito): crea un vincolo "Inizio non prima del" alla nuova data, come fa MS Project quando si trascina un'attività. Aggancio ai giorni lavorativi del calendario dell'attività e suggerimento con la nuova data. Sulle attività già iniziate il gesto è disattivato (vedi Punti aperti).
41. **Altri gesti** (Media): il bordo destro cambia la durata (la rimanente se l'attività è iniziata); trascinando su una riga vuota nasce un'attività; la parte consuntivata imposta la percentuale (spento di default); gli stessi gesti valgono nel reticolo, con una maniglia sul nodo.
42. **Impostazioni > Gesti del Gantt** (Media): per ogni gesto si sceglie l'azione.
    - Su un'altra barra: lega FS (predefinito), lega e chiedi il tipo, tipo dai lati di partenza e arrivo, disattivato.
    - Sulla stessa riga: sposta con vincolo (predefinito), sposta con lag sul legame spingente, chiedi ogni volta, disattivato.
    - Bordo destro: cambia la durata (predefinito), disattivato.
    - Riga vuota: crea un'attività (predefinito), disattivato.
    - Parte consuntivata: disattivato (predefinito), imposta la percentuale.
    - Alt durante il gesto: chiedi cosa fare (predefinito), azione alternativa.
    - Aggancio: giorni lavorativi (predefinito), giorni di calendario.
43. **Regole comuni dei gesti** (Alta): seguono la modalità di ricalcolo (anteprima da confermare oppure Da ricalcolare); finiscono nella Cronologia con origine "gesto nel Gantt"; si annullano con Ctrl+Z, o con Esc durante il gesto; rispettano i permessi del ruolo; hanno un equivalente da tastiera o dal pannello; sul tablet il menu si apre con un tocco prolungato.
44. **Altre interazioni del Gantt** (Alta): legami cliccabili da modificare o eliminare, doppio clic per il pannello dettagli, menu contestuale, collegamento della selezione con Ctrl+F2, scheda al passaggio del mouse (da P.13 a P.18).

## H. Lenti

45. **Cos'è una lente** (Alta): una combinazione salvata di filtro, raggruppamento, ordinamento, colonne e larghezze, scala del tempo e opzioni del Gantt (baseline, legami, linea di avanzamento). Sostituisce i menu Layout e Filtro della barra strumenti (backlog 17 e 19).
46. **Lenti pronte** (Alta): Programma completo, Percorso critico, Look-ahead 2 settimane, Look-ahead 4 settimane, In corso, Prossimi 60 giorni, Con avvisi del log, Modificate da me, Spostate dall'anteprima, Con tavole revisionate.
47. **Lenti personali** (Alta): Salva lente dallo stato corrente; modifica di nome, colore del pallino, condizioni E/O su qualsiasi campo, colonne e scala; duplica, elimina, riordina trascinando; ambito personale, di progetto o globale (backlog 18); Alt+1 ... Alt+9 per le prime nove.
48. **Una lente attiva alla volta** (Media): se dopo averla scelta si cambia qualcosa a mano, un pallino segnala "modificata" con Salva e Ripristina. Ogni lente è stampabile con il suo modello di pagina (backlog 22).

## I. Guida integrata

49. **Modalità guida nelle impostazioni** (Alta): Impostazioni > Guida con tre livelli: Disattivata, Essenziale (solo le icone dei concetti chiave, come oggi a guida spenta), Completa. L'interruttore esce dalla barra laterale; l'icona "?" in alto apre la Guida e mostra se la modalità è attiva.
50. **Info rapida** (Alta): icona i accanto a funzioni e campi, e acronimi riconosciuti nel testo con sottolineatura a puntini. Il riquadro mostra nome per esteso, definizione in una riga, formula, lettura del valore corrente (es. "0,80: si è prodotto l'80,00% del lavoro previsto"), cosa fare e il pulsante Approfondisci. Usa il catalogo delle icone i già esistente (`js/info.js`) e le frasi degli indici già scritte.
51. **Approfondisci al paragrafo giusto** (Alta): apre la Guida sull'ancora del paragrafo (es. SPI e CPI al 14.2) in un pannello agganciabile, oppure in una nuova scheda se scelto. Le voci oggi senza ancora (Earned Schedule, Modalità guida, Base ed Esperto) richiedono un paragrafo nuovo "Funzioni proprie di Meridian".
52. **Glossario degli acronimi** (Alta): BAC, PV, EV, AC, SV, CV, SPI, CPI, EAC, ETC, VAC, TCPI, ES, TF, FF, LOE, DD, CPM, WBS, OBS, EPS, CBS, RBS, UDF, BASE, CURR, BKG, FS, SS, SF, DCMA. FF ha due significati (free float e legame fine-fine): il riquadro sceglie in base al contesto. Il glossario si cerca con Ctrl+F.
53. **F1 e acronimi a guida spenta** (Media): F1 apre l'info dell'elemento con il focus; a guida spenta gli acronimi mostrano comunque il nome per esteso al passaggio del mouse (opzione).
54. **Verifica automatica delle ancore** (Media): un controllo segnala le voci del catalogo senza ancora o con un'ancora che non esiste nella Guida.

## J. Impostazioni

55. **Nuova pagina Impostazioni** (Alta): dal menu utente, dall'ingranaggio in alto e con Ctrl+,. Sezioni personali: Aspetto (palette, densità, tema, animazione di avvio), Interfaccia (pannelli, barra laterale, sottopagine, ordine dei moduli, Base ed Esperto, ripristino), Scorciatoie, Gesti del Gantt, Guida. In fondo i collegamenti ad Amministrazione: Calcolo e regole, Utenti e permessi, Dati e backup.
56. **Dove si salvano** (Alta): per utente e dispositivo, dentro il backup JSON. Con il server (backlog 44) seguiranno l'utente su ogni dispositivo.
57. **Nome in Amministrazione** (Bassa): la scheda "Impostazioni" di Amministrazione diventa "Calcolo e regole", per non avere due pagine con lo stesso nome.

## K. Altre modifiche confermate dalle proposte

58. **Tabella come foglio di calcolo** (Alta): da P.22 a P.27: modifica nelle celle, colonna Predecessori scrivibile, riga di inserimento rapido, Ctrl+D, barra della selezione multipla, intestazioni di colonna attive.
59. **Divisore tabella e Gantt** (Alta): P.28, visibile, con posizioni pronte e larghezza ricordata.
60. **Collegamenti tra viste** (Alta): da P.51 a P.56: indirizzi profondi, KPI che aprono l'elenco che li genera, codici attività cliccabili ovunque, anteprima navigabile, percorso in alto cliccabile.
61. **Approvazioni dalla campanella** (Media): P.36.
62. **Attività selezionata visibile in tutti i moduli** (Media): P.37.
63. **Base ed Esperto più netti** (Media): P.48, con la scelta in Impostazioni > Interfaccia.
64. **Avvisi correggibili nel Gantt e stati vuoti che guidano** (Media): P.35 e P.49.
65. **Albero EPS compatto** (Media): P.50.

## L. Prerequisiti tecnici

66. **Ridisegno parziale** (Alta): aggiornare solo la parte toccata (riga, Gantt, pannello) invece di tutta la pagina. Serve a trascinamenti fluidi, pannelli agganciabili e larghezze che restano.
67. **Colori in variabili CSS** (Alta): oltre 200 codici colore in `app.css` e 129 nei file JS diventano variabili della palette e della palette funzionale (P.64). È il prerequisito di 13.
68. **Preferenze** (Alta): un unico oggetto per utente e dispositivo (palette, disposizione, larghezze, ordine delle voci, pannelli, scorciatoie, gesti, guida, lenti personali), con numero di versione e migrazione dei dati salvati.
69. **Gestore dei gesti** (Media): eventi pointer (mouse, penna, dito), soglia minima prima che un clic diventi trascinamento, ricalcolo al rilascio o a intervalli, Esc per annullare.
70. **Accessibilità** (Media): focus visibile nel colore della palette, contrasti verificati per ogni palette, alternativa da tastiera per ogni gesto, etichette sui pulsanti fatti solo di icona.
71. **Test** (Alta): oltre ai test del motore (backlog 57), test di scorciatoie, gesti, Annulla e Ripeti, Cronologia e cambio di palette.
72. **Build** (Media): `tools/build.py` include i nuovi file (carattere, logo) e aggiorna `sw.js` e lo zip portable; i file di `docs/` restano fuori dall'app.

## M. Ordine di lavoro

73. **Fase 1, basi**: 66, 67, 68, 38.
74. **Fase 2, identità**: da 11 a 18, con la sezione Aspetto di 55.
75. **Fase 3, disposizione**: da 19 a 28.
76. **Fase 4, lavoro quotidiano**: da 29 a 37, da 45 a 57.
77. **Fase 5, Gantt e tabella**: da 39 a 44, da 58 a 65.

## Punti aperti

78. **Nome delle Lenti**: (a) Lenti, (b) Viste rapide, (c) Inquadrature, (d) Rotte.
79. **Variante della "i"** (mock, sezione Logo): (a) sole staccato, consigliata, (b) sole attaccato, (c) meridiano passante.
80. **Numero della versione**: (a) 1.1, (b) 2.0, visto il cambio di identità e di navigazione.
81. **Riordino delle voci nella barra laterale**: (a) anche tra riquadri diversi, (b) solo dentro il proprio riquadro.
82. **Finestra separata del browser (voce 27)**: (a) in questa versione, (b) nella successiva.
83. **Trascinamento sulla stessa riga di un'attività già iniziata (voce 40)**: (a) disattivato, (b) chiede se cambiare la durata rimanente.
