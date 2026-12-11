# Meridian - proposte per interfaccia, uso quotidiano e identità

Proposte raccolte dalla revisione della versione 1.0: interazioni dirette nel Gantt, modifica rapida, semplificazione e riordino dell'interfaccia, collegamenti diretti tra le viste, nuova identità visiva. Nessuna modifica all'app: ogni voce dice cosa c'è oggi, cosa si propone e una priorità indicativa (Alta, Media, Bassa). Quando una voce riprende il [backlog](backlog.md) è indicato il numero (es. "backlog 31").

Identità visiva, loghi e anteprime nell'interfaccia: [identita-visiva.html](identita-visiva.html).

Aggiornato al 11/12/2026.

## A. Cosa emerge dall'analisi

1. **Una schermata che fa tutto**: Attività e Gantt riunisce tabella, Gantt, reticolo, Traccia, percorsi critici e pannello dettagli. È il punto di forza, ma è anche la vista più affollata: 16 comandi su due righe tra intestazione e barra strumenti, più di 10 icone i visibili insieme.
2. **Il pannello dettagli è sotto la piega**: su uno schermo 1600 x 1000 il pannello inizia a 1.019 px. Dopo aver selezionato un'attività bisogna scorrere la pagina per vederne i dati, e intanto il Gantt esce dalla vista.
3. **Solo clic e poca tastiera**: si seleziona con clic e frecce, si annulla con Ctrl+Z, si schedula con F9 e si incolla da Excel. Mancano trascinamento, doppio clic, menu contestuale, modifica nelle celle e selezione multipla.
4. **Ogni modifica ridisegna tutta la pagina**: è comodo per la coerenza, ma perde ciò che non viene salvato. Esempio verificato: se si allarga a mano la tabella del Gantt, la larghezza torna quella iniziale al primo clic su una riga. È anche il primo ostacolo tecnico a un trascinamento fluido (vedi 63).
5. **Collegamenti tra viste solo per modulo**: l'indirizzo contiene solo il modulo (es. `#/attivita`). Non si può aprire, salvare o condividere il link a un'attività, a una scheda del pannello o a un passo dell'avanzamento. Oggi i salti diretti sono una ventina in tutto.
6. **Navigazione per moduli tecnici, non per compiti**: 11 voci in 4 gruppi più la Guida. Chi aggiorna il cantiere ogni mese passa da Avanzamento ad Attività, Schedulazione e Baseline ed EV in un ordine che l'interfaccia mostra solo nello stepper di Avanzamento.
7. **Comandi doppi**: Schedula F9 compare nella barra superiore e di nuovo nell'intestazione di Attività. "Da ricalcolare" e "Modifiche non ancora schedulate" dicono la stessa cosa in due punti.
8. **Colori scritti direttamente nel codice**: oltre 200 codici colore in `app.css` (solo una parte passa dalle variabili) e 129 nei file JS (Gantt, reticolo, grafici, telefono). Cambiare palette oggi vuol dire toccare decine di punti. In più l'oro del marchio coincide con la baseline del Gantt e il blu del marchio è vicino al blu del consuntivo.

## B. Interazioni dirette nel Gantt

Principio comune: ogni gesto che cambia date o logica va in anteprima, come le altre modifiche (banda gialla con delta sulla fine e cambio del percorso critico). Ogni gesto ha anche il suo equivalente da tastiera e dal pannello.

9. **Trascina una barra su un'altra per legarle** (Alta, backlog 31): come in MS Project. Si parte dalla barra di A1020 e si rilascia su A1030: nasce il legame. Il lato di partenza (inizio o fine della prima barra) e il lato di rilascio (inizio o fine della seconda) danno il tipo: fine con inizio FS, inizio con inizio SS, fine con fine FF, inizio con fine SF. Durante il gesto una linea elastica e un'etichetta "A1020 → A1030 FS, fine progetto +3 g" mostrano l'effetto calcolato al volo. I legami che creano un loop vengono rifiutati subito.
10. **Trascina il bordo destro per cambiare durata** (Alta): aggancio ai giorni lavorativi del calendario dell'attività, etichetta "Durata 40 → 45 g, fine 24/11/26". Sulle attività iniziate cambia la durata rimanente, non l'originale.
11. **Trascina l'intera barra** (Media): con la logica CPM una barra non si sposta da sola. Al rilascio Meridian propone un vincolo "Inizio non prima del" oppure un lag sul legame spingente, a scelta (vedi Punti aperti, 73). Il gesto resta coerente con P6.
12. **Disegna una nuova attività** (Media): trascinando su una riga vuota del Gantt nasce un'attività con la durata disegnata, nella WBS della riga.
13. **Legami selezionabili** (Alta): un clic sulla freccia apre un riquadro con tipo, lag, margine e spingente, tutti modificabili; Canc elimina il legame. Al passaggio del mouse si evidenziano predecessore e successore.
14. **Doppio clic su riga o barra** (Alta): apre il pannello dettagli sulla scheda più utile, Stato se l'attività è in corso, Legami negli altri casi.
15. **Menu contestuale con il tasto destro** (Alta): Aggiungi successore, Aggiungi predecessore, Inserisci attività sotto, Collega alla selezione, Traccia da qui, Filtra la catena, Leve, Duplica, Elimina, Copia ID, Aggiungi nota, Apri in Avanzamento.
16. **Collega in sequenza le attività selezionate** (Alta): Ctrl o Maiusc + clic per selezionare più righe, poi Ctrl+F2 le lega in FS nell'ordine di selezione, Ctrl+Maiusc+F2 scollega. Sono le stesse scorciatoie di MS Project, quindi chi arriva da lì le conosce già.
17. **Avanzamento trascinando** (Bassa): per chi ha il permesso di avanzamento, trascinare la parte consuntivata della barra imposta la percentuale. Utile in riunione di cantiere, sul tablet.
18. **Scheda al passaggio del mouse** (Media): al posto del titolo SVG di oggi, una scheda con date, durata, TF, driver, frase "perché è qui", baseline e delta.
19. **Zoom e spostamento come nel reticolo** (Media): Ctrl+rotella cambia la scala del tempo centrata sul puntatore; trascinamento orizzontale tenendo premuta la barra spaziatrice; pulsanti "Vai alla data date" e "Adatta alla selezione".
20. **Stessi gesti nel reticolo** (Media): maniglia a destra del nodo da trascinare su un altro nodo per legare, doppio clic per i dettagli, tasto destro per il menu della voce 15.
21. **Trascina le righe sui gruppi** (Media): trascinando una riga su un'intestazione WBS, o su un gruppo per codice, si cambia WBS o codice. Con più righe selezionate il cambio è in blocco.

## C. Tabella come un foglio di calcolo

22. **Modifica nelle celle** (Alta, backlog 30): F2, doppio clic o digitazione diretta; Invio e Tab per spostarsi, Esc per annullare la cella. Valgono le stesse regole del pannello: permessi, anteprima, validazioni.
23. **Colonna Predecessori scrivibile** (Alta): testo come `A1010 FS+2; A1020 SS`, letto dallo stesso interprete già usato nella scheda Legami, con completamento automatico dei codici.
24. **Riga di inserimento rapido** (Alta): in fondo a ogni gruppo WBS una riga "+ Nuova attività in CIV.FON". Si scrive il nome, Tab, la durata, Invio: l'attività nasce legata FS alla precedente (scelta disattivabile).
25. **Copia verso il basso e riempimento** (Media): Ctrl+D e maniglia di riempimento su più celle, come in Excel.
26. **Barra delle azioni per la selezione multipla** (Alta): con due o più righe selezionate compare una barra con Collega in sequenza, Imposta WBS, calendario, codice e vincolo, Elimina, Esporta selezione.
27. **Intestazioni di colonna attive** (Media): si trascinano per riordinare, si allargano dal bordo, hanno un menu con Ordina, Filtra per valore, Raggruppa per questa colonna, Nascondi. Le scelte restano nel layout (backlog 17).
28. **Divisore tabella e Gantt visibile e ricordato** (Alta): oggi è un angolo di ridimensionamento poco visibile e la larghezza si perde a ogni clic (voce 4). Proposta: divisore verticale con presa, doppio clic per le posizioni pronte (solo tabella, metà e metà, solo Gantt), larghezza salvata nelle preferenze.

## D. Velocità nel lavoro di tutti i giorni

29. **Palette dei comandi con Ctrl+K** (Alta, amplia backlog 56): un campo unico per andare a un'attività (A1020), a un modulo ("cash flow"), a un progetto (PK-B), a una tavola o per lanciare un comando ("nuova baseline", "esporta catena"). Accanto a ogni comando compare la scorciatoia, così si impara usandola.
30. **Scorciatoie essenziali** (Alta): Ins nuova attività sotto la selezione, Ctrl+F2 collega, Canc elimina con conferma, Ctrl+Y ripeti (la pila delle modifiche da ripetere esiste già nell'archivio dei dati), T Traccia, G e R per Gantt e Reticolo, / per la ricerca, ? per l'elenco delle scorciatoie.
31. **Filtri rapidi a pulsante** (Alta): accanto alla ricerca, pulsanti combinabili Critiche, In corso, Prossimi 60 g, Con avvisi del log, Modificate da me. Il menu Filtro resta per i filtri salvati (backlog 19).
32. **Recenti e preferiti** (Media): nel selettore del progetto gli ultimi tre progetti aperti e le viste salvate preferite (es. "ED-A look-ahead 4 settimane").
33. **Look-ahead in un clic** (Alta): pulsante "Prossime 2 o 4 settimane" che filtra, porta la scala a settimane e prepara la stampa per il cantiere (backlog 21).
34. **Annulla e Ripeti visibili** (Media, backlog 15): pulsanti nella barra superiore con il nome dell'azione, es. "Annulla: durata A1020 40 → 45".
35. **Avvisi da correggere sul posto** (Media): le righe del log di schedulazione hanno già "Apri" e "Aggiungi legame". Lo stesso nel Gantt: un segno sulla riga dell'attività segnalata (es. "nessun successore") che apre direttamente la correzione.
36. **Approvazioni dalla barra superiore** (Media): il contatore su Avanzamento diventa un elenco che si apre dalla campanella, con Approva e Respingi direttamente nel riquadro.
37. **Contesto che segue l'utente** (Media): l'attività selezionata è già condivisa tra i moduli; renderla visibile con un'etichetta nella barra superiore (A1020 Fondazioni) che resta mentre si passa a Risorse, Costi o Avanzamento. Un clic riporta al Gantt.

## E. Riordino della navigazione

38. **Navigazione per compiti** (Alta): da 11 voci tecniche a 7 voci in 3 gruppi, con nomi che dicono cosa si fa.
    - Lavori: **Portafoglio**.
    - Progetto aperto: **Programma** (oggi Attività e Gantt, con Schedulazione dentro), **Aggiornamento** (oggi Avanzamento), **Controllo** (Baseline ed EV, issue e rischi), **Costi**, **Risorse**.
    - Impostazioni: **Struttura**, con dentro Scambio dati, Amministrazione e Catalogo info.
    Guida P6 e catalogo restano raggiungibili dall'icona "?" in alto.
39. **Schedulazione dentro Programma** (Alta): parametri e log diventano un pannello laterale che si apre dalla freccia accanto a Schedula e dalla scritta "Da ricalcolare". I percorsi critici sono già nella barra sopra il Gantt. Spariscono il passaggio tra due moduli e il pulsante "Torna al Gantt".
40. **Scambio dati dove serve** (Media): Importa nel Portafoglio e in Struttura, Esporta nel menu "..." di ogni vista. Il modulo Scambio dati resta come pagina di riepilogo in Impostazioni.
41. **Barra laterale comprimibile** (Media): solo icone (64 px) con etichetta al passaggio del mouse, si recuperano circa 150 px per il Gantt. Modalità guida, Esperto e Vista telefono passano nel menu utente.
42. **Barra superiore più leggera** (Media): restano progetto (con data date e baseline in un'unica etichetta su due righe), stato del calcolo, palette comandi, Annulla, Schedula, notifiche e utente. La baseline si cambia da Controllo; un clic sulla data date apre il passo 2 di Aggiornamento.
43. **Un solo Schedula** (Alta): solo nella barra superiore. Nelle intestazioni delle viste spariscono il doppione e la scritta "Modifiche non ancora schedulate".

## F. Semplificazione delle schermate

44. **Pannello dettagli a destra, ridimensionabile** (Alta): dal fondo della pagina a un pannello laterale accanto al Gantt, come Informazioni attività di MS Project, comprimibile. Il Gantt resta visibile mentre si modifica. Su schermi stretti il pannello torna sotto.
45. **Schede del pannello da 9 a 5** (Alta): Generale (con Codici e UDF in una sezione apribile), Stato (con Passi), Legami, Risorse e costi (le due tabelle una sopra l'altra), Note e tavole. L'intestazione con ID, nome, stato e "perché è qui" resta sempre visibile.
46. **Barra strumenti di Attività su una riga** (Alta): a sinistra Vista (Gantt, Reticolo, Tabella), ricerca e filtri rapidi; a destra Traccia e un menu "Visualizza" con Baseline, Legami, Linea di avanzamento, scala del tempo, colonne, layout e raggruppamento.
47. **Icone i più discrete** (Media): in Modalità guida restano come oggi; fuori dalla modalità guida compaiono solo al passaggio del mouse sull'etichetta, e le barre strumenti si accorciano.
48. **Base ed Esperto più netti** (Media, backlog 53): in Base si nascondono i campi P6 avanzati (tipo di durata, tipo %, curve), le colonne tecniche (Tipo driver, Successori spinti) e le Leve.
49. **Stati vuoti che guidano** (Bassa): ogni tabella vuota propone l'azione successiva, es. "Nessuna risorsa assegnata: Assegna risorsa o Incolla da Excel".
50. **Albero EPS più compatto** (Media): una riga per lavoro con BASE, CURR e BKG affiancati come etichette, invece di tre livelli annidati. Un clic su CURR apre il Programma.

## G. Collegamenti diretti tra le viste

51. **Indirizzi profondi** (Alta): `#/programma/A1020/legami`, `#/aggiornamento/passo-3`, `#/costi/cash-flow`, `#/controllo/wbs/CIV`. Il pulsante Indietro del browser torna alla vista precedente con filtro e scorrimento.
52. **Ogni numero porta alla sua origine** (Alta): un KPI o un totale apre l'elenco che lo genera. "-10 g" nel Portafoglio apre il Programma filtrato sul percorso critico; SPI 0,80 apre il Controllo con le attività in ritardo; un totale WBS in Costi apre il Gantt filtrato su quella WBS; una sovrallocazione in Risorse apre le attività coinvolte.
53. **Dal Gantt alle altre viste** (Alta): dal menu contestuale e dal pannello: Apri in Aggiornamento (la riga dell'attività nel passo 3), Costi dell'attività, Profilo della risorsa, Tavole collegate nel registro.
54. **Dalle altre viste al Gantt** (Alta): ogni codice attività, in qualsiasi tabella, diventa un link che apre il Programma con l'attività selezionata, centrata ed evidenziata per qualche secondo. Oggi lo fanno solo alcune tabelle.
55. **Anteprima navigabile** (Media): "Vedi cosa cambia" apre il Gantt con il filtro "Spostate dall'anteprima" e le colonne Delta inizio e Delta fine, invece della sola tabella in finestra.
56. **Percorso cliccabile in alto** (Bassa): ENTERPRISE > ED-A > CURR, già presente in Struttura, in tutte le viste e con ogni livello cliccabile.

## H. Nuova identità visiva

57. **Perché cambiare**: il logo attuale (bussola con M a tre barre e ago dorato) e la palette blu notte, oro e azzurro sono ordinati ma generici per un software gestionale. L'oro coincide con la baseline del Gantt e il blu è vicino al consuntivo: il marchio usa colori che nel programma hanno già un significato.
58. **Idea guida**: il meridiano è la linea verticale del mezzogiorno. Nel Gantt quella linea esiste già ed è la data date, che separa il fatto dal da fare. Il marchio può nascere da lì.
59. **Le cinque versioni** (dettaglio, loghi, palette e anteprime nell'interfaccia in [identita-visiva.html](identita-visiva.html)):
    - V1 Meridiana: inchiostro e arancio segnale. Barre di Gantt tagliate da una linea verticale: a sinistra piene (fatto), a destra chiare (da fare).
    - V2 Arcate: terracotta e travertino. Una "m" fatta da due archi, come un acquedotto o un ponte, con il sole allo zenit sopra il pilastro centrale.
    - V3 Carta nautica: petrolio e lime. Globo con meridiani e un punto "siamo qui"; lega Meridian al marchio nautargo.
    - V4 Cantiere: grafite e giallo. M a gradini come una cascata di attività, leggibile all'aperto sul tablet.
    - V5 Reticolo: indaco e menta. M disegnata come un percorso tra nodi, con il nodo spingente evidenziato.
60. **Palette funzionale separata dal marchio** (Alta): i colori con un significato (percorsi critici, sub-critiche, consuntivo, rimanente, baseline, stati, Traccia) diventano una palette fissa, uguale per tutte le versioni. Il marchio colora solo cornice, navigazione, pulsanti, anello di focus e linea della data date. La baseline passa dall'oro al grigio ardesia, come nel Tracking Gantt di MS Project.
61. **Dove entra l'identità nell'app** (Alta): barra superiore, barra laterale, pulsante principale, anello di focus, linea ed etichetta della data date, riassuntivi WBS, schermata di avvio, icone dell'app (favicon, 192, 512, maskable, apple-touch), colore del tema nel manifest e in `index.html`, intestazione del telefono e delle stampe.
62. **Raccomandazione**: V1 Meridiana per chiarezza e coerenza con il prodotto, perché il segno è letteralmente un Gantt con la data date. V3 se si vuole legare Meridian alla famiglia nautargo. V4 è la migliore sul campo ma la più dura per l'ufficio.

## I. Prerequisiti tecnici

63. **Aggiornamento parziale della vista** (Alta): per trascinamenti fluidi (sezione B) e per non perdere larghezze e stati (voce 4), ridisegnare solo il Gantt o la riga toccata invece di tutta la pagina. Durante il trascinamento si aggiorna solo il disegno.
64. **Colori in variabili** (Alta): portare in variabili CSS i colori di `app.css` e dei file JS prima di cambiare identità. Dopo, cambiare palette o aggiungere il tema scuro (backlog 54) significa modificare un solo blocco.
65. **Calcolo veloce durante i gesti** (Media): durante il trascinamento il ricalcolo va fatto al rilascio o a intervalli (es. ogni 150 ms) e, sui progetti grandi, in un processo separato del browser; va insieme alle prestazioni con migliaia di attività (backlog 52).
66. **Tastiera e tocco** (Media): ogni gesto del mouse ha un comando da tastiera e una versione per tablet (tocco prolungato per il menu contestuale, maniglie più grandi).

## J. Ordine suggerito

67. **Primo blocco, subito utile e a basso rischio**: 44 pannello a destra, 28 divisore, 43 un solo Schedula, 51 e 54 collegamenti, 29 palette comandi, 31 filtri rapidi.
68. **Secondo blocco, velocità di inserimento**: da 22 a 26 tabella come foglio, 9 trascina per legare, 13 legami selezionabili, 15 menu contestuale, 16 collega in sequenza, con 63 come prerequisito.
69. **Terzo blocco, riordino e identità**: da 38 a 42 navigazione, 45 e 46 pannello e barra strumenti, 64 colori in variabili, poi la versione scelta dell'identità (da 57 a 62).

## Punti aperti

70. **Versione dell'identità**: (a) V1 Meridiana, (b) V2 Arcate, (c) V3 Carta nautica, (d) V4 Cantiere, (e) V5 Reticolo, (f) un mix, es. il segno di V1 con la palette di V3.
71. **Nomi delle voci di navigazione**: (a) nomi per compiti come alla voce 38 (Programma, Aggiornamento, Controllo), (b) nomi attuali vicini a P6.
72. **Posizione del pannello dettagli**: (a) a destra come alla voce 44, (b) in basso, fisso e ridimensionabile, con il Gantt sempre visibile sopra.
73. **Trascinamento dell'intera barra (voce 11)**: (a) crea un vincolo, (b) cambia il lag del legame spingente, (c) chiede ogni volta, (d) non consentito.
