# meridian 2.0 - revisione di funzionamento e interfaccia

Esame completo dell'app dopo il collaudo automatico (T-97) e prima delle prove reali (T-90) e del rilascio (T-89): cosa non funziona, cosa è disposto male, come si corregge. Le soluzioni sono disegnate in [mock-revisione.html](mock-revisione.html) (otto tavole) e scritte passo per passo nelle schede [istruzioni/11-revisione.md](istruzioni/11-revisione.md) (task T-109 ... T-126, blocchi B25 ... B29).

Aggiornato al 21/12/2026.

## 1. Come è stata fatta

1. **Collaudo automatico rieseguito** (`node tools/collaudo.js`): tutto positivo, 167 test, 85 controlli di scenario, 0 errori di console. I difetti di questa revisione non sono quindi coperti dai controlli attuali: la scheda T-126 li aggiunge.
2. **Schermate guardate una per una**: le 44 pagine al computer (1.600 x 1.000), le stesse sul tablet (820 x 1.180), le 14 viste del telefono (390 x 844 e 844 x 390), più Programma, pannelli, menu e finestre a 1.366 x 768.
3. **Misure automatiche** su 44 pagine a tre formati (1.366 x 768, 1.920 x 1.080, 1.024 x 768): altezza di ogni pulsante e di ogni campo, distanza tra pulsanti vicini, distanza tra una tabella e i comandi che la seguono, menu a tendina tagliati, tabelle più larghe della scheda.
4. **Clic su ogni comando**: 550 clic automatici su tutti i comandi visibili di tutte le pagine, con controllo degli errori dopo ognuno (`node tools/clic.js`, aggiunto con la revisione: oggi 12 problemi, tutti l'errore E-01).
5. **Prove di modifica con il ruolo Amministratore** a otto larghezze di finestra (da 699 a 1.366 px), su programma corrente, copia e baseline, con mouse.
6. **Barre di scorrimento classiche** (come su Windows) accese nel browser di prova per riprodurre il Programma come lo vede chi usa un mouse.
7. **Limiti**: niente dispositivi veri, niente Safari e Firefox, niente stampa su carta, niente dati reali della 1.0. Restano compito delle prove di T-90, da fare dopo le correzioni.

## 2. Risposte alle tre segnalazioni

### 2.1 I progetti di esempio non si vedono

1. **Ci sono, ma nascosti**: Polo scolastico (800 attività), Piattaforma gestionale web (150), Convegno nazionale (60), progetto di riferimento (7) e progetto da 3.000 attività si creano solo da Amministrazione › Dati e backup, con il nome "Progetti di collaudo", e solo con il livello Esperto.
2. **La Villetta bifamiliare non è tra questi**: nasce dentro lo scenario automatico (`tools/scenari/01-villetta.js`), non esiste un generatore nell'app.
3. **All'avvio si vede solo il dimostrativo** (Edificio A, Parcheggio B, Viabilità C); chi aveva già dati nel browser vede i propri.
4. **Soluzione** (T-123, tavola 7): galleria "Progetti di esempio" aperta dal Portafoglio e dalla finestra di benvenuto, con la Villetta aggiunta, caricamento e rimozione uno alla volta.

### 2.2 Da amministratore non riesco a modificare

Con dati puliti, ruolo Amministratore, finestra da 1.366 px e programma corrente la modifica funziona (doppio clic sulla cella, digitazione, trascinamento della barra). Il blocco nasce in cinque casi, tutti riprodotti:

1. **Finestra tra 700 e 1.180 px** (portatile con zoom del browser al 125%, finestra non a tutto schermo, scala dello schermo alta): l'app passa ai comandi da tablet anche con il mouse. Il primo clic su una riga apre il foglio Dettagli, che copre tabella e Gantt; il secondo clic del doppio clic cade sul foglio e la cella non si apre. Causa: `App.isTablet()` in `js/app.js` guarda solo la larghezza; `Panels.sheet()` in `js/panels.js` apre il foglio a ogni selezione.
2. **Finestra sotto i 700 px** (o telefono, anche in orizzontale): vista telefono, sempre in sola lettura per decisione D-34. Ma il messaggio dice "Il tuo ruolo non permette questa modifica", che non è vero.
3. **Progetto baseline aperto**: sola lettura, giusto; ma lo stesso messaggio sul ruolo. In più, con una baseline aperta l'amministratore non può nemmeno creare un progetto, un nodo EPS, un calendario: i permessi generali dipendono dal progetto aperto (`S.can('structure')` in `js/views/portafoglio.js` e `js/views/struttura.js`).
4. **Colonne Inizio e Fine**: sono calcolate e non si scrivono; chi prova a cambiare una data riceve solo un avviso.
5. **Ruolo tolto per errore**: in Amministrazione › Utenti l'amministratore può cambiare il proprio ruolo. Se non ne resta nessuno, nessuno può più rimetterlo: anche "Ripristina demo" e "Ripristina" sono spenti.

**Soluzione** (T-110, T-111, T-115, tavola 6): stato di modifica sempre scritto nella barra superiore con il motivo vero e il rimedio; permessi generali indipendenti dal progetto aperto; almeno un amministratore; comandi da tablet solo con il dito; foglio Dettagli solo a richiesta; una data scritta in Inizio o Fine diventa un vincolo.

### 2.3 La barra di scorrimento in mezzo al Programma

1. **Riprodotta**: tabella (`#gl`) e Gantt (`#gr`) sono due riquadri che scorrono ognuno per conto suo (`overflow: auto` in `css/app.css`), tenuti allineati dal codice. Con le barre classiche ne compaiono due verticali, una in mezzo e una a destra.
2. **Ce n'è una terza**: anche la pagina scorre. L'altezza del Gantt è fissata a "finestra meno 230 px" (`.gw` in `css/app.css`): a 1.366 x 768 la pagina sporge di 26 px e la riga dei comandi finisce sotto la barra superiore.
3. **Soluzione** (T-113, tavola 3): la barra verticale della tabella si nasconde sotto il divisore (correzione già provata: righe allineate, rotella e dito funzionano), le barre orizzontali stanno sempre alla stessa quota, l'altezza del Gantt si calcola sullo spazio vero e la pagina non scorre.

## 3. Errori di funzionamento

| N. | Dove | Cosa succede | Causa | Task |
|---|---|---|---|---|
| E-01 | Programma › Reticolo | "+ Attività" e poi Annulla: al posto del reticolo compare "Errore nella vista" con il testo tecnico dell'errore. Lo stesso dopo "Ripristina demo" con un'attività selezionata | La selezione resta su un'attività che non esiste più; `js/views/reticolo.js` (funzione `layout`) non scarta gli id mancanti | T-112 |
| E-02 | Costi e ricavi › Ricavi e SIL | Nella tabella vuota compare codice HTML scritto come testo (`<button type="button" class="term"...`), la tabella diventa larga 2.403 px e il testo dice "la valore prodotto" | `UI.table` scrive il testo di `empty` come testo semplice; `js/views/costi.js` gli passa `UI.term(...)`; articolo fisso davanti a un termine del lessico | T-112 |
| E-03 | Tutta l'app | Ogni blocco dice "Il tuo ruolo non permette questa modifica", anche per baseline, vista telefono, anteprima in un'altra finestra | `S.can` in `js/store.js` risponde solo sì o no; 20 punti scrivono lo stesso messaggio | T-110 |
| E-04 | Portafoglio, Struttura | Con una baseline aperta l'amministratore non crea progetti né nodi EPS e non modifica calendari, risorse, codici | I permessi generali passano da `S.can('structure')`, che guarda il progetto aperto | T-110 |
| E-05 | Amministrazione › Utenti | L'unico amministratore può togliersi il ruolo o essere eliminato: nessuno può più amministrare | `userF` e `userDel` in `js/views/admin.js` non controllano che resti un amministratore | T-110 |
| E-06 | Finestre da 700 a 1.180 px | Con il mouse: il primo clic su una riga apre il foglio Dettagli sopra la tabella, il doppio clic non apre la cella | `App.isTablet()` guarda solo la larghezza; il foglio si apre a ogni selezione | T-111 |
| E-07 | Programma | Tre barre di scorrimento verticali; la pagina scorre di 26 px a 1.366 x 768 | `#gl` e `#gr` con `overflow: auto`; `.gw` alta `calc(100vh - 230px)` | T-113 |
| E-08 | Struttura › Risorse e ruoli | A 1.366 px il menu "Tipo" è largo 22 px (si vede solo la freccia) e "Calendario" 53 px ("5x") | Nessuna larghezza minima per i campi in tabella | T-119 |
| E-09 | Struttura › Registro tavole (tablet) | Il campo Titolo è largo 29 px: si legge una lettera | Come sopra | T-119 |
| E-10 | Costi e ricavi › Materiali | L'etichetta a destra della curva ("Cumulata prevista ...") è tagliata dal bordo della scheda | Il grafico non riserva spazio a destra per l'etichetta | T-112 |
| E-11 | Costi e ricavi › Curve economiche | Alla data date le etichette "PV 1.200" e "EV 960" stanno sopra le linee | Etichette senza controllo delle sovrapposizioni | T-112 |
| E-12 | Soglie, Risorse, Varianti, Progetto, Calcolo e regole | Numeri nei campi con il punto e senza formato: 0.9, 38.5, 32000, 5300000, 0.95 | Campi `type="number"` o valore grezzo | T-119 |
| E-13 | Modulo da campo, Import guidato, telefono | Il comando per scegliere un file è quello del browser, in inglese ("Choose File", "No file chosen") | `input type="file"` in vista | T-119 |
| E-14 | Risorse, Struttura | Parole in inglese: "Labor", "Nonlabor", "Material", "global", "project" | Valori interni mostrati come etichette | T-112 |
| E-15 | Dettagli (foglio del tablet) | Il riquadro "Perché è qui" copre il menu "Vincolo primario" | Colonne del pannello senza larghezza minima nel foglio | T-125 |
| E-16 | Avanzamento › Inserimento | "Inserimenti da campo" è larga 1.483 px in una scheda da 1.048: la colonna Stato e i pulsanti restano fuori vista, senza indicazione | Tabella senza priorità delle colonne | T-120 |
| E-17 | Portafoglio | Un progetto non si può eliminare: `S.deleteProject` esiste ma nessun comando la chiama | Comando mai aggiunto | T-124 |

## 4. Difetti di disposizione

### 4.1 Misure

1. **Altezze dei pulsanti**: 22 valori diversi nella stessa app, da 15 a 48 px. I più usati: 20 px (156 pulsanti), 32 (175), 34 (129), 30 (113), 40 (100).
2. **Altezze dei campi**: 24, 30, 32, 38 e 46 px; spesso due altezze nella stessa riga (Soglie: 38 e 30; Anagrafica: 38 e 30).
3. **Distanze tra pulsanti vicini**: 0 px (41 casi), 3 (46), 4 (46), 6 (18), 8 (43), 10 (8), 12 (47), 22 (15).
4. **Pulsanti attaccati a ciò che sta sopra** (meno di 8 px, quasi sempre 0): 18 righe di comandi nel conteggio dello strumento, 35 pulsanti contandoli uno per uno. Esempi: "+ Soglia" e "Monitora ora", "Apri nel Gantt", "+ Tavola", "+ Conto", "+ Risorsa", "Incolla da Excel" sotto il riquadro di import, "Duplica e modifica", "Storicizza", "Cambia nelle opzioni", "Aggiungi" sotto le note, "Salva pacchetto", "Crea in serie".
5. **Raggi**: dieci valori (2, 3, 4, 6, 7, 8, 10, 12, 16 px e pillola). La regola `.seg` è scritta due volte in `css/app.css` (righe 250 e 812) con raggio e altezza diversi.
6. **Nessuna variabile di misura** nel foglio di stile: ogni regola scrive i suoi numeri.
7. **Conteggio di partenza** dello strumento `tools/disposizione.js` (in [disposizione.md](disposizione.md)): 2.431 difetti nei tre formati. Al computer (1.366 x 768): 536 comandi e 326 campi fuori dalle due altezze ammesse, 148 distanze fuori regola, 18 righe di comandi attaccate, 11 campi tagliati, 10 tabelle più larghe della scheda, 2 difetti di scorrimento del Programma, 1 testo con codice. Al tocco (1.024 x 768): barra superiore su due righe in tutte le 44 pagine, 16 tabelle larghe, 13 campi tagliati.

### 4.2 Barra superiore

1. **Posizioni che cambiano**: in Portafoglio e Impostazioni la Cronologia non c'è e la ricerca si sposta di 52 px.
2. **Due icone i isolate** tra progetto e ricerca e tra Schedula e campanella.
3. **Due righe sotto i 1.180 px**: 108 px invece di 60.
4. **Ruolo nascosto**: l'utente è un cerchio con l'iniziale; il ruolo si legge solo nel suggerimento.

### 4.3 Intestazioni di pagina

1. **Titolo del modulo ripetuto** su tutte le sottopagine: "Avanzamento" (3 volte), "Costi e ricavi" (6), "Risorse" (3), "Struttura" (9), "Scambio dati" (2), "Amministrazione" (4), "Impostazioni" (6); il nome della sottopagina sta solo nel percorso e nel titolo della scheda.
2. **Stesso sottotitolo** su tutte le sottopagine di Controllo, anche dove non c'entra (Soglie, Issue e rischi).
3. **Titolo doppio**: "Earned Value" di pagina e subito sotto "Earned Value" di scheda.
4. **Azioni di pagina a 40 px**, comandi del Programma a 28 px, comandi di scheda a 34 px.
5. **Nomi non uniformi**: "Aggiungi: Issue" accanto a "Nuovo rischio"; "+ Soglia" con il segno più scritto; "Monitora soglie" in alto e "Monitora ora" in basso per la stessa azione.

### 4.4 Tabelle, moduli, elenchi

1. **Tabelle più larghe della scheda** senza indicazione: 10 a 1.366 px (Programmi correnti, Attività da aggiornare, Inserimenti da campo, Registro di issue e rischi, Ricavi per voce, Assegnazioni, WBS, Risorse, Permessi per ruolo), 16 a 1.024 px, 2 anche a 1.920 px.
2. **Moduli senza griglia**: etichette e campi a larghezze diverse riga per riga (Progetto, Anagrafica); l'unità di misura va a capo sotto il campo ("€" sotto Valore contrattuale).
3. **Comandi di riga** a quote diverse (cestino più in alto del pulsante accanto) e con stili diversi (con bordo in WBS, senza bordo in EPS).
4. **Elenchi di azioni** (Scambio dati › Esporta): pulsanti larghi da 42 a 58 px secondo la parola, due pulsanti uno sopra l'altro.
5. **Schede affiancate con altezze diverse** e vuoti sotto (Ciclo del mese, Risultato del progetto).

### 4.5 Pagina per pagina

1. **Programma**: tre righe sopra la tabella (comandi, Focus, Percorsi critici); una riga "Nuova attività in..." per ogni nodo WBS (9 su 28 righe nel dimostrativo); il pannello Dettagli a destra lascia al Gantt circa 200 px a 1.366.
2. **Earned Value**: etichette su una o due righe e formule a spaziatura fissa che vanno a capo: i valori dei dodici riquadri stanno a quote diverse; sotto resta una fascia vuota di 75 px.
3. **Soglie**: segno e valore della condizione uno sopra l'altro, righe alte 83 px.
4. **Modulo da campo al computer**: quattro schede con campi da 46 px pensati per il dito; una riga di tabella basterebbe.
5. **Issue e rischi**: casella "Acceso" più in basso del testo della riga; riga dei filtri in una scheda a parte.
6. **Impostazioni**: navigazione doppia (barra laterale dell'app e menu interno), con Amministrazione ripetuta.
7. **Portafoglio**: nell'albero EPS ogni nodo BASE, CURR, BKG ripete l'etichetta su due righe; i nodi BKG vuoti occupano spazio.

### 4.6 Tablet e telefono

1. **Tablet in verticale (fino a 820 px)**: tabella sopra e Gantt sotto, ognuno con il suo scorrimento: le barre non stanno accanto alle righe.
2. **Barra laterale a icone**: tre riquadri, ognuno con una freccia senza etichetta.
3. **Foglio Dettagli**: si apre a ogni tocco e copre il 60% dello schermo.
4. **Telefono**: struttura valida; manca la spiegazione della sola lettura nel Programma.

## 5. Soluzioni: i principi

1. **Tre altezze, sei distanze, quattro raggi** in variabili (`--ctl`, `--ctl-s`, `--ctl-t`, `--s1 ... --s6`, `--r1 ... --r4`): tavola 1, T-116.
2. **Quattro tipi di pulsante** (primario, secondario, discreto, pericolo) più quello a sola icona; l'azione principale è sempre l'ultima a destra: tavola 1, T-116.
3. **Una riga, una altezza**: in una riga di comandi tutto è alto uguale; 8 px tra pulsanti, 16 tra gruppi, 12 tra una tabella e i suoi comandi: tavola 1, T-116 e T-119.
4. **Un solo schema di pagina**: percorso, titolo della sottopagina con le azioni sulla stessa riga, schede: tavola 4, T-118.
5. **Barra superiore su una riga con posizioni fisse** e stato di modifica sempre visibile: tavole 2 e 6, T-117 e T-110.
6. **Programma che riempie la finestra**, una sola barra verticale, comandi su una riga: tavola 3, T-113 e T-114.
7. **Comandi al tocco solo con il dito**; stessa struttura su computer e tablet: tavola 8, T-111 e T-125.
8. **Ogni difetto misurabile ha un controllo automatico**: `tools/disposizione.js` (T-109) misura a ogni task e, con `tools/clic.js`, diventa obbligatorio nel collaudo (T-126).

## 6. Piano di lavoro

| Blocco | Task | Contenuto | Priorità |
|---|---|---|---|
| B25 | T-109, T-110, T-111, T-112 | Strumento di misura; stato di modifica e permessi; comandi al tocco solo con il dito; errori trovati | Alta |
| B26 | T-113, T-114, T-115 | Programma: una barra verticale e altezza piena; comandi su una riga; date scritte in Inizio e Fine | Alta |
| B27 | T-116, T-117, T-118, T-119 | Misure comuni; barra superiore; intestazione di pagina; tabelle, moduli, numeri e file | Alta |
| B28 | T-120, T-121, T-122 | Applicazione pagina per pagina | Media |
| B29 | T-123, T-124, T-125, T-126 | Progetti di esempio; elimina progetto; tablet; controlli della revisione | Alta |
| B30 | T-90, T-89 | Prove su dispositivi reali e rilascio della 2.0 (spostati da B24) | Alta |

Le prove reali di T-90 conviene farle dopo B29: l'interfaccia cambia e le prove fatte prima andrebbero ripetute.

## 7. Scelte proposte, da confermare

Le schede sono scritte sulla scelta consigliata (la prima di ogni riga). Se si preferisce l'altra, si scrive nel diario e si corregge la scheda prima di eseguirla.

| N. | Tema | Scelta consigliata | Alternativa | Scheda |
|---|---|---|---|---|
| D-35 | Comandi da tablet | Solo con il dito (puntatore impreciso); con il mouse resta l'app da computer anche in finestra stretta. Preferenza in Impostazioni: Automatico, Sempre, Mai | Come oggi, per larghezza | T-111 |
| D-36 | Foglio Dettagli sul tablet | Si apre a richiesta (pulsante, doppio tocco sulla barra, menu) | Come oggi, a ogni tocco | T-111 |
| D-37 | Focus e percorsi critici | Due selettori nella barra degli strumenti del Programma (cambia D-33) | Come oggi, due righe richiudibili | T-114 |
| D-38 | Riga di inserimento rapido | Solo nel gruppo dell'attività selezionata e in fondo | Come oggi, una per nodo WBS | T-114 |
| D-39 | Data scritta in Inizio o Fine | Attività non iniziata: vincolo "non prima del" o "non dopo il", con Annulla; attività iniziata: data reale | Come oggi, solo avviso | T-115 |
| D-40 | Titolo di pagina | Nome della sottopagina | Come oggi, nome del modulo | T-118 |
| D-41 | Progetti di esempio | Galleria dal Portafoglio e dal benvenuto, con la Villetta | Solo in Amministrazione, come oggi | T-123 |
| D-42 | Elimina progetto | Con conferma scrivendo il codice; ruoli Amministratore e Pianificatore | Solo Amministratore | T-124 |

## 8. Cosa resta fuori

1. **Tema scuro, server di sincronizzazione, livellamento** e le altre voci rinviate (backlog, sezione 3): non cambiano.
2. **Campo data proprio dell'app** (oggi quello del browser, che mostra il formato della lingua del browser): rinviato, voce R-12 del backlog.
3. **Telefono**: nessun cambio di struttura; solo la fascia che spiega la sola lettura e il pulsante per le foto.
