# meridian 2.0 - lavoro a blocchi

Il lavoro della 2.0 è diviso in 33 blocchi: **una sessione (chat) per blocco**, poi si apre una sessione nuova. I blocchi seguono l'ordine dei task (con le eccezioni del [README](README.md)) e sono dimensionati per stare dentro una sessione senza riassunti automatici del contesto.

Aggiornato al 21/12/2026.

## 1. Come si usa

1. **In ogni nuova sessione** si scrive: "Fai il prossimo blocco". `CLAUDE.md` fa leggere i documenti, il diario dice quale blocco tocca.
2. **Fine del blocco**: tutti i suoi task fatti, ognuno con verifiche, commit e push; nel diario la riga "Blocco Bnn completato"; riepilogo finale con il prossimo blocco. Poi si apre una sessione nuova.
3. **Blocco interrotto** (task bloccato, sessione chiusa): la sessione successiva riparte dal primo task non fatto dello stesso blocco.
4. **Blocchi che chiudono una fase**: contengono anche il passo "Fine della fase" (build e commit di fase) e la richiesta di unione da `v2` a `main`. È il momento consigliato per una tua occhiata all'app.

## 2. Come è fatta la stima

1. **Unità**: migliaia di token di contesto consumati dalla sessione (lettura dei documenti, dei file da modificare, scrittura del codice, esiti delle verifiche, immagini).
2. **Avvio della sessione**: circa 15 mila (`CLAUDE.md`, handoff, README, regole, diario).
3. **Un task**: da 15 mila (codice già scritto nella scheda) a 110 mila (task che toccano molte viste, come il lessico applicato o gli elementi stampabili).
4. **Limite di un blocco**: circa 300 mila, pensato per una finestra di contesto da 400 mila a 1 milione, con margine per le istruzioni di sistema e gli imprevisti. Con la finestra da 1 milione si può scrivere "Fai i prossimi due blocchi".
5. **Margine**: le stime sono indicative; se un blocco si rivela più pesante, il riassunto automatico avviene al massimo una volta e non fa perdere nulla, perché ogni task è già salvato con il suo commit.

## 3. Elenco dei blocchi

| Blocco | Task | Contenuto | Peso stimato (migliaia di token) | Chiude la fase |
|---|---|---|---|---|
| B01 | T-01, T-02, T-03, T-04, T-05, T-06, T-07 | Strumenti di verifica e di test, backup della 1.0, migrazione dei dati; archivio IndexedDB, preferenze, colori del foglio di stile | 220 | - |
| B02 | T-08, T-09, T-10, T-11 | Colori di disegni e grafici, gestore delle scorciatoie; indirizzi profondi, ridisegno di una regione | 220 | - |
| B03 | T-12, T-13, T-14, T-15, T-16 | Registro delle immissioni, esportazione del singolo progetto; nomi minuscoli, niente altri software, nuovo logo | 235 | fase 1 |
| B04 | T-17, T-18, T-19, T-20, T-21, T-22, T-23 | Icone, palette, palette funzionale, carattere, splash; barra laterale a riquadri e sottopagine | 275 | fase 2 |
| B05 | T-24, T-25, T-26, T-27, T-28, T-29 | Preferiti, barra laterale a tendina, gestore dei pannelli; pannello dettagli, finestra separata, pannello Schedulazione | 285 | - |
| B06 | T-30, T-31, T-32, T-33, T-34, T-35 | Barra superiore, campanella, pagina Impostazioni; indietro e Avanti, Annulla e Ripeti, Cronologia | 290 | fase 3 |
| B07 | T-36, T-37, T-38, T-39, T-40 | Versioni complete, ricerca con Ctrl+F, Vai a e Sostituisci; focus e barra dei Focus | 265 | - |
| B08 | T-41, T-42, T-43, T-44 | Menu contestuale, Apri in con evidenziazione; KPI cliccabili, registro del lessico | 195 | - |
| B09 | T-45, T-46, T-47, T-48 | Lessico applicato a tutta l'app; motore dei gesti, lega, sposta | 265 | fase 4 |
| B10 | T-49, T-50, T-51, T-52, T-53 | Altri gesti, sospensione e Dividi, impostazioni dei gesti; menu contestuali di Gantt e reticolo, zoom e scheda | 275 | - |
| B11 | T-54, T-55, T-56, T-57, T-58 | Tabella: celle modificabili, inserimento rapido, selezione multipla; intestazioni e divisore, solo righe visibili, niente conferme | 270 | fase 5 |
| B12 | T-104, T-98, T-99, T-105 | Revisione dopo la fase 5: Programma compatto, intervalli di celle con copia e incolla, barra di stato con i calcoli, protezione dei dati nel browser | 280 | revisione |
| B13 | T-91, T-92, T-93, T-59 | Libreria delle curve, editor con cursori; curve su attività, risorse e costi; elenco prezzi | 220 | - |
| B14 | T-60, T-61, T-62, T-63, T-64, T-65 | Righe di ricavo, calcolo di ricavi e margine; modulo Costi e ricavi, elimina e chiudi issue e rischi; rischi quantificati, what-if e progetto di studio | 300 | - |
| B15 | T-66, T-67, T-68, T-69 | Registro di issue e rischi, risultato di commessa; libreria PDF e caratteri, modelli di pagina | 200 | fase 6 |
| B16 | T-70, T-71, T-72, T-73 | Elementi stampabili, composizione delle pagine; generazione del PDF, Centro stampe | 265 | - |
| B17 | T-74, T-75, T-76, T-100, T-101, T-102 | Pacchetti, PDF con i dati, Excel con stile; Assistente IA: estratto dei dati, prompt, reimportazione con anteprima | 290 | fase 7 |
| B18 | T-77, T-78 capitoli 1-6 | Struttura della guida; Primi passi, Portafoglio, Struttura, Programma, Avanzamento, Controllo | 240 | - |
| B19 | T-78 capitoli 7-12, T-79 | Costi e ricavi, Risorse, Stampe, Scambio dati, Impostazioni, Navigazione; Glossario | 235 | - |
| B20 | T-80, T-81, T-82, T-83, T-106 | Info rapida, livelli e pannello Guida, controllo delle ancore; motore dei percorsi guidati, Il tuo primo piano; correzioni emerse scrivendo la guida | 275 | - |
| B21 | T-84, T-107, T-85, T-86, T-87, T-88 | Aggiornamento mensile guidato; immediatezza in tutta l'app, prestazioni, accessibilità e contrasti, test del motore | 275 | fase 8 (con T-84) |
| B22 | T-103 | Telefono e tablet con le ipotesi confermate: soglie, quattro schede, Programma con Gantt in orizzontale, modulo da campo e approvazioni sul telefono; tablet con foglio dei dettagli, bersagli da 40 px, tabella e gesti al dito; verifiche a tre formati | 260 | - |
| B23 | T-108, T-94, T-95, T-96 | Scambio dell'avanzamento tra telefono e computer con un file; progetto di riferimento, generatori dei progetti di collaudo, scenari completi automatici | 280 | - |
| B24 | T-97 | Controlli trasversali, copertura, collaudo unico. Chiuso il 21/12/2026: T-90 e T-89 passano al blocco B30, dopo la revisione | 110 | - |
| B25 | T-109 (fatto), T-110, T-111, T-112 | Revisione: strumento di misura; stato di modifica e permessi; comandi al tocco solo con il dito; errori trovati | 265 | - |
| B26 | T-113, T-114, T-115 | Programma: una sola barra verticale e altezza piena; comandi su una riga; date scritte in Inizio e Fine | 205 | - |
| B27 | T-116, T-117, T-118, T-119 | Misure comuni; barra superiore su una riga; intestazione di pagina e nomi dei comandi; tabelle, moduli, numeri e file | 295 | - |
| B28 | T-120, T-121, T-122 | Applicazione pagina per pagina: Avanzamento e Controllo; Costi e ricavi, Risorse, Stampe; Struttura, Scambio dati, Amministrazione, Impostazioni | 285 | - |
| B29 | T-123, T-124, T-125, T-126 | Progetti di esempio in vista; elimina progetto; tablet e finestre strette; controlli della revisione nel collaudo | 280 | fase 10 |
| B30 | T-127 (fatto), T-128 (fatto) | Ultimi testi tagliati; lessico Costruzioni corretto in tutta l'app | 120 | - |
| B31 | T-129, T-130, T-131, T-132, T-133, T-134, T-135 | Correzioni dopo le 65 prove al computer: date e cursore, Programma, avvisi e pannelli, ricavi, grafici e PDF, testi | 300 | fase 11 |
| B33 | T-136, T-137, T-138 | Correzioni dopo le prove su Windows, eseguite prima del rilascio: scambio con altri programmi, Excel, pannello Dettagli, sospensione, lessico | 150 | fase 12 |
| B32 | T-90, T-89 | Prove rimaste su dispositivi e programmi reali (con te), rilascio della 2.0 | 120 | fase 9 |

## 4. Cosa guardare a fine fase (facoltativo, consigliato)

1. **Fase 1 (B03)**: l'app funziona come la 1.0; la larghezza della tabella del Gantt resta dopo un clic.
2. **Fase 2 (B04)**: logo, nome, splash e le cinque palette.
3. **Fase 3 (B06)**: barra laterale, pannelli agganciabili, pagina Impostazioni.
4. **Fase 4 (B09)**: Indietro e Annulla, Cronologia, ricerca, Focus, menu contestuali, lessico.
5. **Fase 5 (B11)**: gesti nel Gantt e tabella come un foglio di calcolo. **Revisione (B12)**: Programma compatto con le righe Focus e Percorsi critici chiuse, intervalli copiati in Excel, barra di stato con somma, media e calcoli tra date.
6. **Fase 6 (B15)**: curve con cursori, ricavi, rischi, risultato di commessa.
7. **Fase 7 (B17)**: Centro stampe e un PDF del report mensile; un aggiornamento fatto passando dall'Assistente IA.
8. **Fase 8 (B21)**: guida, info rapida, percorsi guidati.
9. **Fase 9 (B24, poi B30 e B32)**: esito del collaudo in `docs/v2/collaudo.md`; gli ultimi testi tagliati (T-127), il lessico Costruzioni (T-128), sono nel blocco B30; le prove sui dispositivi (T-90) e il rilascio (T-89) nel blocco B32, dopo le correzioni.
10. **Fase 10 (B25 ... B29)**: la revisione descritta in [revisione.md](revisione.md), con i mock in [mock-revisione.html](mock-revisione.html). Dopo B25: stato di modifica nella barra superiore e modifica possibile anche in una finestra stretta. Dopo B26: Programma con una sola barra verticale. Dopo B27: pulsanti e campi con le stesse altezze. Dopo B29: galleria degli esempi, eliminazione di un progetto, `docs/v2/disposizione.md` a zero difetti.
