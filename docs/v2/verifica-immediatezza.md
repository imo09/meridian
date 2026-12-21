# meridian 2.0 - verifica dell'immediatezza (T-85)

Controllo, schermata per schermata, delle regole di immediatezza (VEL-02). Verifica del 21/12/2026 sul progetto dimostrativo, nel browser automatico a 1.600 x 1.000.

## 1. Regole

1. **R1 - Due clic**: le azioni frequenti richiedono al massimo due clic, un gesto o un tasto.
2. **R2 - Conferme**: nessuna conferma per le azioni annullabili (eliminazione subito, con "Annulla" nel messaggio); conferma solo per ciò che non si annulla (dati comuni in Struttura, eliminazione di progetti, ripristino di backup).
3. **R3 - Modifica sul posto**: nelle tabelle di Struttura, Costi e ricavi, Risorse ed Elenco prezzi si scrive nella cella, senza finestre.
4. **R4 - Ultima scelta**: l'app ricorda formato di export, pacchetto di stampa, Focus per progetto e sottopagina per modulo in `S.pref('recent.lastChoices')`.
5. **R5 - 100 ms**: ogni azione risponde entro 100 ms o mostra un indicatore di avanzamento.
6. **R6 - Scorciatoie visibili**: ogni comando con scorciatoia la mostra nel suggerimento e nei menu.

## 2. Schermate

Tempi: mediana di 5 disegni completi della pagina (`App.render`) sul progetto dimostrativo. I tempi con 3.000 attività sono in [prestazioni.md](prestazioni.md) (T-86).

| Schermata | Regola | Esito | Correzione fatta |
|---|---|---|---|
| Tutte | R4 | Positivo | Nuovi `App.remember` e `App.recall` su `recent.lastChoices`: `sub` (sottopagina per modulo), `focus` (Focus per progetto), `export`, `printPkg`. La barra laterale e il percorso aprono un modulo sull'ultima sottopagina vista |
| Tutte | R5 | Positivo | Disegno di ogni pagina tra 5 e 29 ms. F9 con più di 500 attività: prima il messaggio "Calcolo di n attività in corso...", il cursore di attesa e il pulsante Schedula disattivato, poi il calcolo |
| Tutte | R6 | Positivo | Barra superiore (ricerca, Annulla, Ripeti, Cronologia, Schedula, Guida, Impostazioni), frecce Indietro e Avanti, Comprimi già con la combinazione. Aggiunta ai pannelli Dettagli e Cronologia (Chiudi e linguetta) |
| Portafoglio | R1 | Positivo | Apertura di un progetto con un clic sulla riga; cambio progetto dalla barra superiore in due clic |
| Portafoglio | R2 | Positivo | Nessuna eliminazione nella pagina; l'eliminazione dei progetti resta con conferma |
| Programma › Gantt | R1 | Positivo | Percentuale, legame, durata e spostamento con un gesto sulla barra; Focus con un clic o Alt+1 ... Alt+9 |
| Programma › Gantt | R2 | Positivo | Eliminazioni di attività, legami, assegnazioni, righe di costo e step senza conferma, con Annulla (T-58); Focus eliminato con Annulla |
| Programma › Gantt | R4 | Positivo | Focus ricordato per progetto: al cambio di progetto torna l'ultimo Focus usato in quel progetto |
| Programma › Gantt | R5 | Positivo | Disegno 21 ms, selezione 1 ms, cambio di Focus 21 ms, F9 23 ms |
| Programma › Gantt | R6 | Positivo | Aggiunte le combinazioni ai pulsanti Attività (Ins) e Traccia (T) e alle loro voci nel menu con i tre puntini; menu contestuali già con la colonna dei tasti |
| Programma › Reticolo | R1, R6 | Positivo | Stesso menu contestuale del Gantt con le combinazioni (Stampa quest'area Ctrl+P) |
| Programma › Schedulazione | R1, R5 | Positivo | Schedula con F9 o un clic; disegno 15 ms |
| Avanzamento › Ciclo del mese | R1 | Positivo | Ogni passo del ciclo con un pulsante; data date dalla barra superiore in un clic |
| Avanzamento › Ciclo del mese | R2 | Positivo | La storicizzazione del periodo chiede conferma: scrive i valori del mese e non si annulla |
| Avanzamento › Inserimento e approvazioni | R1 | Positivo | Approva in due clic dalla campanella o in un clic dalla riga |
| Avanzamento › Modulo da campo | R1, R5 | Positivo | Invio in un clic; disegno 8 ms |
| Controllo › Earned Value, Baseline, Risultato | R1, R5 | Positivo | Indici cliccabili con il riquadro rapido; disegno tra 15 e 29 ms |
| Controllo › Issue e rischi | R2 | Positivo | Eliminazione di issue e rischi con Annulla (già presente) |
| Controllo › Soglie | R2 | Positivo | L'eliminazione di una soglia avveniva senza messaggio: ora "Soglia SPI eliminata." con Annulla |
| Controllo › Soglie | R3 | Positivo | Parametro, WBS, condizione, priorità e responsabile modificabili nella riga |
| Costi e ricavi › Sintesi, Curve, Materiali, Cash flow | R1, R5 | Positivo | Sola lettura e collegamenti ai dettagli; disegno tra 6 e 15 ms |
| Costi e ricavi › Ricavi e SIL | R3 | Positivo | Righe dei ricavi nel pannello Dettagli dell'attività, nelle celle |
| Costi e ricavi › Contratto e varianti | R2 | Positivo | L'eliminazione di una variante avveniva senza messaggio: ora "Eliminata EX-01." con Annulla |
| Costi e ricavi › Contratto e varianti | R3 | Positivo | Tipo, descrizione e importi modificabili nella riga |
| Risorse › Profilo di utilizzo | R1, R5 | Positivo | Risorsa scelta con un clic nell'elenco; disegno 10 ms |
| Risorse › Assegnazioni | R3 | Positivo | Le assegnazioni del progetto aperto portano con un clic all'attività, dove si modificano nelle celle del pannello Dettagli; nessuna finestra |
| Risorse › Anagrafica (RBS) | R3 | Positivo | L'anagrafica era in sola lettura con il rimando a Struttura: ora tipo, composizione, unità predefinite e massime, prezzo e calendario si modificano sul posto (stesso comando di Struttura › Risorse e ruoli) |
| Stampe | R1 | Positivo | Con il pacchetto ricordato: Stampe nella barra laterale, poi Scarica |
| Stampe | R2 | Positivo | Pacchetto eliminato con Annulla; l'eliminazione di un modello di pagina chiede conferma perché sposta i pacchetti sul modello Standard e non si annulla |
| Stampe | R4 | Positivo | Il pacchetto caricato resta scelto e si segna in `printPkg`; nell'elenco l'ultimo pacchetto usato porta la nota "ultimo usato" quando ne è scelto un altro |
| Stampe | R5 | Positivo | Generazione del PDF con barra di avanzamento e Annulla |
| Struttura › EPS e OBS | R2 | Positivo | L'eliminazione di un nodo OBS (dato comune, non si annulla) avveniva senza conferma: ora chiede conferma |
| Struttura › Progetto e WBS | R2 | Positivo | L'eliminazione di un nodo WBS vuoto avveniva senza messaggio: ora "Eliminato il nodo ..." con Annulla |
| Struttura › Calendari | R2 | Positivo | L'eliminazione di un giorno non lavorativo (calendario comune) ora chiede conferma |
| Struttura › Risorse e ruoli | R2 | Positivo | L'eliminazione di una risorsa ora chiede conferma |
| Struttura › Codici e campi | R2 | Positivo | L'eliminazione di un valore di codice o di un campo ora chiede conferma |
| Struttura › Curve e conti | R2 | Positivo | L'eliminazione di una curva della libreria e di un conto di costo ora chiede conferma |
| Struttura › Curve e conti | R3 | Positivo | Il nome di una curva personalizzata si cambiava con una finestra: ora si scrive nella tabella |
| Struttura › Registro tavole | R2 | Positivo | L'eliminazione di una tavola avveniva senza messaggio: ora "Eliminata la tavola ..." con Annulla |
| Struttura (tutte le tabelle) | R3 | Positivo | Codici, nomi, tipi, unità, prezzi, calendari e date modificabili nelle celle |
| Struttura › Elenco prezzi | R2, R3 | Positivo | Celle modificabili sul posto con il controllo del codice doppio; eliminazione con Annulla (già presente) |
| Scambio dati › Esporta | R4 | Positivo | L'ultimo export usato è in evidenza (pulsante pieno, suggerimento "Ultimo export usato") |
| Scambio dati › Importa | R1 | Positivo | Trascinamento del file o Incolla da Excel; anteprima prima di applicare |
| Scambio dati › Assistente IA | R2 | Positivo | Prompt personale eliminato con Annulla (già presente) |
| Amministrazione › Utenti e permessi | R2 | Positivo | L'eliminazione di un utente (dato comune) avveniva senza conferma: ora chiede conferma |
| Amministrazione › Dati e backup | R2 | Positivo | Ripristino di un backup e dei dati dimostrativi con conferma |
| Impostazioni (tutte) | R2 | Positivo | Ripristino di disposizione, combinazioni e lessico con conferma: non entrano in Annulla |
| Impostazioni › Scorciatoie | R6 | Positivo | Elenco completo delle combinazioni, modificabili |

## 3. Compiti tipici

Conteggio dal punto di partenza indicato, con il mouse e con la tastiera. Il testo digitato (codice, valore) non si conta.

| Compito | Partenza | Mouse | Tastiera | Esito |
|---|---|---|---|---|
| Aggiornare la percentuale di un'attività | Programma › Gantt | 1 gesto (trascina la parte consuntivata) oppure 1 clic sulla cella % e Invio | Frecce fino alla cella, F2, valore, Invio | Positivo |
| Collegare due attività | Programma › Gantt | 1 gesto (trascina da una barra all'altra) | Selezione delle due righe e Ctrl+F2 | Positivo |
| Aprire i dettagli | Programma › Gantt | 1 clic sulla riga (pannello aperto) oppure clic e Ctrl+J | Maiusc+F2 | Positivo |
| Cambiare Focus | Programma › Gantt | 1 clic sul Focus | Alt+1 ... Alt+9 | Positivo |
| Stampare il report mensile | qualsiasi pagina | 2 clic (Stampe, Scarica) con il pacchetto ricordato; 3 la prima volta (Stampe, Report mensile, Scarica) | Ctrl+F, "stampe", Invio, poi Tab fino a Scarica e Invio | Positivo |
| Approvare un inserimento da campo | qualsiasi pagina | 2 clic (campanella, Approva) | Tab fino alla campanella, Invio, Tab, Invio | Positivo |
| Trovare un'attività per codice | qualsiasi pagina | 1 clic nella ricerca e il codice | Ctrl+G, codice, Invio | Positivo |
| Tornare alla schermata precedente | qualsiasi pagina | 1 clic sulla freccia Indietro | Alt+Freccia sinistra | Positivo |

## 4. Prova

Nel browser automatico: aperta Costi e ricavi › Curve economiche, la voce Costi e ricavi della barra laterale porta a `#/costi/curve`; Focus "Percorso critico" nel primo programma corrente, "Programma completo" nel secondo, ritorno al primo con "Percorso critico"; dopo un export XER il pulsante XER è in evidenza; eliminazione di una risorsa con la finestra "Eliminare la risorsa ...?" e conferma; eliminazione di una variante con il messaggio e Annulla che la riporta; F9 su un progetto da 1.200 attività con il messaggio di calcolo prima del risultato; nessun errore in console.
