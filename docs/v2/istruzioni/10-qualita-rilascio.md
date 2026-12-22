# 10 - Fase 9, qualità, collaudo e rilascio (T-85 ... T-97, T-103, T-108)

Ordine: T-85, T-86, T-87, T-88, T-103, T-108, T-94, T-95, T-96, T-97; poi la fase 10 ([11-revisione.md](11-revisione.md), T-109 ... T-126); per ultimi, nel blocco B30, T-127, T-128, T-90 e T-89. Il collaudo di T-97 è obbligatorio: senza esito tutto positivo non si fa il rilascio.

Immediatezza e velocità misurate, accessibilità, test del motore, rilascio della 2.0 e verifiche su dispositivi reali.

## T-85 Immediatezza in tutta l'app

- **Backlog**: VEL-02.
- **Obiettivo**: le regole di immediatezza valgono in ogni schermata, controllate una per una.
- **Prima leggi**: T-58; tutte le viste.
- **File**: le viste che non rispettano le regole; crea `docs/v2/verifica-immediatezza.md`.
- **Passi**:
  1. Regole da controllare in ogni schermata:
     - le azioni frequenti richiedono al massimo due clic, un gesto o un tasto;
     - nessuna conferma per le azioni annullabili (eliminazioni con "Annulla" nel messaggio); conferma solo per ciò che non si annulla (dati comuni in Struttura, eliminazione di progetti, ripristino di backup);
     - modifica sul posto nelle tabelle di Struttura, Costi e ricavi, Risorse, Elenco prezzi, invece di finestre;
     - l'app ricorda l'ultima scelta (formato di export, pacchetto di stampa, Focus per progetto, sottopagina per modulo) in `S.pref('recent.lastChoices')`;
     - ogni azione risponde entro 100 ms o mostra un indicatore di avanzamento;
     - ogni comando con scorciatoia la mostra nel suggerimento e nei menu.
  2. Compiti tipici da contare (clic, tasti, gesti) e da riportare nel documento: aggiornare la percentuale di un'attività; collegare due attività; aprire i dettagli; cambiare Focus; stampare il report mensile; approvare un inserimento da campo; trovare un'attività per codice; tornare alla schermata precedente.
  3. Scrivi `docs/v2/verifica-immediatezza.md`: tabella Schermata, Regola, Esito, Correzione fatta; tabella dei compiti tipici con i conteggi.
  4. Correggi le schermate che non rispettano le regole (un commit per modulo).
- **Verifica**: tutte le righe del documento con esito positivo.
- **Commit**: `Applica le regole di immediatezza a tutta l'app` (più quelli per modulo).

## T-86 Prestazioni misurate

- **Backlog**: VEL-03.
- **Obiettivo**: tempi misurati in modo ripetibile su un progetto da 3.000 attività, con soglie che fanno fallire il controllo.
- **Prima leggi**: `M.Demo.big` (T-57); `tools/verifica.js`.
- **File**: crea `tools/prestazioni.js`, `docs/v2/prestazioni.md`.
- **Passi**:
  1. `tools/prestazioni.js` (stessa struttura di `tools/verifica.js`): apre l'app, crea con `M.Demo.big(3000)` un progetto e lo rende attivo, poi misura con `performance.now()` dentro la pagina:
     - F9 (`S.f9()`): soglia 1,50 s;
     - selezione di un'attività fino al pannello aggiornato: soglia 100 ms;
     - disegno della pagina del Gantt (`App.render()`): soglia 300 ms;
     - cambio di Focus: soglia 300 ms;
     - apertura di Costi e ricavi › Sintesi: soglia 500 ms;
     - scorrimento del Gantt di 2.000 px in 20 passi: durata dei fotogrammi (con `requestAnimationFrame`), 95° percentile sotto 50 ms;
     - ricerca "a2" con Ctrl+F fino ai risultati: soglia 150 ms.
  2. Ogni misura si ripete 5 volte e si riporta la mediana; il comando esce con errore se una mediana supera la soglia.
  3. Scrivi i risultati e il tipo di computer in `docs/v2/prestazioni.md`.
- **Verifica**: `node tools/prestazioni.js` senza errori.
- **Commit**: `Misura le prestazioni con 3.000 attività`.

## T-87 Accessibilità e contrasti

- **Backlog**: QUA-01.
- **Obiettivo**: contrasti verificati in tutte le palette; tutto si usa anche da tastiera; etichette per chi usa un lettore di schermo.
- **Prima leggi**: [palette.md](../riferimenti/palette.md) sezione 4; `js/palettes.js`.
- **File**: crea `tools/contrasti.js`; correggi le viste segnalate.
- **Passi**:
  1. `tools/contrasti.js` legge `js/palettes.js` in Node (con `vm.runInNewContext` e un oggetto `window` finto) e calcola il rapporto di contrasto (formula della luminanza relativa) per le coppie: `--fg` su `--bg`, `--surface`, `--head`; `--muted` su `--bg`, `--surface`, `--head`; `--top-fg` e `--top-muted` su `--top`; `--primary-fg` su `--primary`; `--accent-fg` su `--accent`; `--on-fg` su `--on-bg`; `--dd-label-fg` su `--dd-label` (soglia 4,50); `--focus` su `--bg`, `--dd` su `--surface`, `--accent-light` su `--surface` (soglia 3,00). Stampa una tabella con le coppie sotto soglia ed esce con errore se ce ne sono.
  2. Tastiera: ogni gesto ha un'alternativa (pannello, menu contestuale, scorciatoia); il contorno di selezione è sempre visibile; l'ordine del tasto Tab segue la pagina; i menu e le finestre tengono il focus dentro finché sono aperti e lo restituiscono alla chiusura.
  3. Ogni pulsante fatto solo di icona ha `aria-label`; tabelle con intestazioni `th`; messaggi in una zona `aria-live` (già presente per i toast).
  4. Rispetto di "riduci animazioni" anche per l'evidenziazione `flash` e le animazioni dei pannelli.
- **Verifica**: `node tools/contrasti.js` senza errori; giro completo di una giornata tipo (aprire, aggiornare, schedulare, stampare) solo con la tastiera.
- **Commit**: `Verifica contrasti e accessibilità`.

## T-88 Test del motore di calcolo

- **Backlog**: QUA-02.
- **Obiettivo**: casi di prova del calcolo delle date eseguiti a ogni modifica.
- **Prima leggi**: `js/cpm.js` (`schedule`, `CAL24`, `CSTR`); in `js/demo.js` la funzione `project` e la forma di un'attività; `tools/test/assert.js`.
- **File**: modifica `tools/test/assert.js`; crea `tools/test/casi/24-motore.js`.
- **Passi**:
  1. In `tools/test/assert.js` aggiungi `T.mini(attivita, legami, opzioni)`: costruisce un progetto minimo come `project()` di `js/demo.js` (calendario del progetto `M.CPM.CAL24`, cioè tutti i giorni lavorativi, data date prima dell'inizio), lo schedula con `M.CPM.schedule(p, M.Store.db, M.Store.schedOpt())` e restituisce `p.sched`. Attività scritte in breve: `['A', 10]` (codice e durata).
  2. Casi, confrontando differenze di giorni e non date assolute (così non conta se la fine è inclusa o esclusa):
     - catena FS A 10, B 20, C 15, D 5: da inizio di A a fine di D 50 giorni; tutte critiche; scorrimento totale 0;
     - SS con lag 5: B inizia 5 giorni dopo A;
     - FF con lag 3: B finisce 3 giorni dopo A;
     - due rami in parallelo da 20 e 13 giorni tra le stesse attività: il ramo corto ha scorrimento totale 7;
     - vincolo "Inizio non prima del" 10 giorni dopo la data in cui la logica farebbe partire l'attività: inizia alla data del vincolo e chi la segue si sposta di 10 giorni;
     - attività iniziata con durata rimanente 4 e data date a metà: il rimanente parte il giorno dopo la data date;
     - sospensione (T-50): il rimanente non riparte prima della ripresa;
     - ciclo A → B → A: la schedulazione segnala errore;
     - Level of Effort tra due attività: prende le loro date;
     - dati dimostrativi: fine 14/10/27, SPI 0,80, CPI 0,87 (già nel caso 01).
  3. Ogni caso ha un nome che dice cosa verifica.
- **Verifica**: `node tools/test/run.js` con tutti i casi superati.
- **Commit**: `Aggiunge i test del motore di calcolo`.

## T-103 Telefono e tablet: revisione dell'uso

- **Backlog**: MOB-01.
- **Stato**: ipotesi confermate il 21/12/2026 con le scelte consigliate: soglia del telefono a 700 px, Gantt in orizzontale sul telefono, gesti sul tablet con tocco prolungato e movimento, scambio dei dati tra telefono e computer con un file (task T-108, subito dopo).
- **Obiettivo**: l'app si usa bene sul telefono per consultare, aggiornare l'avanzamento e approvare; sul tablet con tutte le funzioni e bersagli adatti al dito. Dati leggibili a colpo d'occhio e interfaccia ordinata.
- **Prima leggi**: `js/views/mobile.js`; in `css/app.css` le regole `@media`; in `js/views/avanzamento.js` il modulo da campo e la coda senza connessione (`S.outbox`); `js/app.js` (`isPhone`, `topBell`, `bellDo`); `js/ctx.js`, `js/gestures.js`, `js/cellsel.js`, `js/statusbar.js`, `js/panels.js`, `js/views/assistente.js`; nella guida il paragrafo `g-primi-passi-aprire-telefono`.
- **File**: modifica `js/views/mobile.js`, `js/app.js`, `css/app.css`, `js/panels.js`, `js/gestures.js`, `js/ctx.js`, `js/cellsel.js`, `js/views/avanzamento.js`, `js/views/attivita.js`, `guida/index.html`, `tools/verifica.js`.
- **Criteri di leggibilità e ordine** (valgono per ogni schermata di questo task):
  - un dato principale per riquadro: etichetta piccola sopra, valore grande, unità o confronto sotto (es. "Fine prevista", "14/10/27", "+12 g sulla baseline");
  - numeri con `U.num` e `U.pct`, date con `U.fd`, allineati a destra nelle colonne; testi allineati a sinistra;
  - il colore ha sempre un significato (ritardo, critico, approvato) ed è sempre accompagnato da testo o segno (+, -, "critica"): mai solo colore;
  - sul telefono testo di almeno 14 px (12 px solo per note secondarie), righe di elenco alte almeno 48 px, una sola azione principale (pulsante pieno) per schermata, in basso a portata di pollice;
  - spaziature regolari a multipli di 8 px, al massimo due livelli di titolo per schermata, nessun elemento che esce in larghezza;
  - testi lunghi chiusi con i puntini e completi al tocco o nel suggerimento; elenchi vuoti con una frase che dice cosa fare.
- **Passi** (un commit per punto):
  1. **Soglie**: `App.isPhone()` sotto 700 px (`max-width: 699px`); tablet da 700 a 1.180 px con la classe `tablet` sul `body` (anche quando `S.ui.forcePhone` è spento). Aggiorna le regole `@media` di `css/app.css` che usano 640 px.
  2. **Telefono, schede**: quattro schede fisse in basso, con icona ed etichetta: Sintesi, Programma, Avanzamento, Altro. La scheda attiva è evidenziata (`aria-current`) e resta ricordata in `S.ui.mTab`. In alto: codice del progetto, data date e campanella.
  3. **Sintesi**: fine prevista con lo scostamento sulla baseline; SPI e CPI con il giudizio scritto ("in ritardo", "in linea"); attività in corso e prossime critiche; stato del programma (ultima schedulazione, avvisi). Seguono i criteri di leggibilità.
  4. **Programma, verticale**: in cima la scelta del Focus (elenco a discesa con gli stessi Focus del computer, `M.Focus.list`) e la ricerca per codice o nome. Ogni riga mostra codice, nome, inizio e fine, percentuale e il segno del percorso critico. Il tocco apre i dettagli in sola lettura, con il pulsante "Aggiorna" che porta al modulo da campo di quell'attività.
  5. **Programma, orizzontale** (telefono ruotato, altezza sotto 500 px): Gantt semplificato in sola lettura, con colonna fissa codice e nome, barre di consuntivo e rimanente, data date, percorso critico colorato e legenda di una riga. Scorrimento con il dito; zoom a due dita che passa tra le scale del Gantt (settimana, mese, trimestre). Nessun gesto di modifica.
  6. **Avanzamento sul telefono**: il modulo da campo di `js/views/avanzamento.js` adattato. Elenco delle attività aperte nella finestra di inserimento (in corso e prossime). Per ognuna: inizio, fine, percentuale (cursore e campo numerico), durata rimanente, nota, foto dalla fotocamera (`capture="environment"`). Bozza e Invia; senza connessione l'inserimento va nella coda esistente ed è inviato al ritorno, con il contatore "n in coda".
  7. **Approvazioni sul telefono**: chi ha il permesso apre la campanella e approva o respinge con i comandi esistenti (`bellDo`); ogni voce mostra attività, valori prima e dopo, autore e data.
  8. **Altro sul telefono**: cambio di progetto; Controllo in sola lettura (indici EV con il giudizio, soglie superate, issue aperti); Assistente IA limitato a "Copia prompt e dati" e "Condividi" (`navigator.share`; se manca, solo Copia); "Report mensile in PDF" con il pacchetto predefinito e la barra di avanzamento. T-108 aggiunge qui "Ricevi progetto" e "Invia avanzamento".
  9. **Fuori dal telefono**: modifica di struttura, legami e costi, stampe composte, gesti del Gantt, intervalli di celle e barra di stato (che compare da 700 px in su).
  10. **Tablet**: app completa; barra laterale a icone sotto 1.180 px senza cambiare la preferenza dell'utente; pannello Dettagli come foglio che sale dal basso (60% dell'altezza, maniglia in cima, si chiude trascinando giù o con Esc); bersagli di almeno 40 x 40 px (pulsanti, celle, voci di menu); tocco prolungato per i menu contestuali (T-41); barra degli strumenti del Programma a sole icone; righe Focus e Percorsi critici chiuse all'apertura.
  11. **Tablet, tabella**: tocco = cella attiva; doppio tocco = modifica (`touch-action: manipulation` sulla tabella, così il browser non ingrandisce); trascinamento dalla maniglia della cella attiva = intervallo; lo scorrimento resta al dito; barra di stato presente con i calcoli.
  12. **Tablet, gesti sul Gantt**: tieni premuto 300 ms e poi muovi = gesto (sagoma evidenziata e, se disponibile, vibrazione breve); fermo 500 ms = menu contestuale; movimento prima dei 300 ms = scorrimento. Con mouse e penna non cambia nulla.
  13. **Guida**: riscrivi il paragrafo `g-primi-passi-aprire-telefono` (non più sola lettura: le quattro schede, l'aggiornamento da campo, le approvazioni).
  14. **Verifiche automatiche**: in `tools/verifica.js` aggiungi le immagini a 390 x 844 (telefono), 844 x 390 (telefono in orizzontale) e 820 x 1.180 (tablet) per ogni pagina disponibile su quel formato, con i controlli "nessun elemento esce in larghezza dalla finestra", "nessun pulsante più piccolo di 40 x 40 px sotto i 1.180 px" e "nessun testo sotto i 12 px sul telefono".
- **Non fare**: nessuna modifica di struttura, legami e costi dal telefono; nessun servizio di rete; lo scambio tra dispositivi è di T-108.
- **Verifica**: controlli del passo 14 senza errori; immagini guardate una per una con i criteri di leggibilità; giro sul telefono "aggiorna A1030 senza connessione, invio al ritorno della rete, approvazione dalla campanella"; sul tablet modifica di una cella con doppio tocco e un gesto di durata sul Gantt.
- **Commit**: `Rivede l'uso su telefono e tablet` (più quelli per punto).

## T-108 Scambio dell'avanzamento tra telefono e computer

- **Backlog**: MOB-02.
- **Obiettivo**: senza server, il progetto arriva sul telefono e gli inserimenti da campo tornano al computer con un file, con anteprima prima dell'importazione e approvazione come gli altri inserimenti.
- **Prima leggi**: `js/transfer.js` (esportazione e importazione del singolo progetto); in `js/views/scambio.js` `importFile` e il riconoscimento di `meridian-aggiornamento`; in `js/views/avanzamento.js` `progress`, `outbox`, `validate`, `windowInfo` e le approvazioni; `js/views/mobile.js` (scheda Altro di T-103).
- **File**: modifica `js/views/mobile.js`, `js/views/scambio.js`, `js/views/avanzamento.js`, `js/transfer.js`, `js/views/impostazioni.js`, `guida/index.html`, `js/info.js`; crea `tools/test/casi/33-scambio-campo.js`.
- **Passi**:
  1. **Dal computer al telefono**: in Avanzamento › Modulo da campo il pulsante "Prepara per il telefono" scarica `<codice>_campo_<aaaa-mm-gg>.json`: il progetto esportato con `M.Transfer` e la finestra di inserimento. Si manda come si preferisce (posta, messaggi, cartella condivisa).
  2. **Sul telefono, Altro › Ricevi progetto**: si sceglie il file. Se il progetto c'è già (stesso id) si sostituisce tenendo bozze e coda; altrimenti si aggiunge e si apre. Messaggio con codice, data date e numero di attività (es. "ED-A_2026-10-31 ricevuto: data date 31/10/26, n attività").
  3. **Sul telefono, Altro › Invia avanzamento**: raccoglie gli inserimenti con stato Inviato non ancora mandati (anche quelli in coda) in un file `{ format: 'meridian-campo', version: 1, project: { id, code }, by, at, entries }`, con le foto già ridotte. Lo condivide con `navigator.share({ files })`; se manca, lo scarica. Gli inserimenti mandati si segnano con `sentAt`; il prossimo invio contiene solo i nuovi, con la scelta "Manda di nuovo tutti".
  4. **Sul computer, Scambio dati › Importa** (anche trascinando il file) riconosce `meridian-campo` e apre l'anteprima: tabella Attività, Prima, Dopo, Esito; date gg/mm/aa, percentuali con `U.pct`; righe con problemi evidenziate e con il motivo scritto (progetto diverso, attività mancante, già importato, fuori finestra, controlli di `validate`).
  5. **Importa**: aggiunge gli inserimenti validi a `p.progress` con stato Inviato e origine `campo-file`, senza doppioni (stesso id), e li registra nel registro delle immissioni. Compaiono in Avanzamento › Inserimento e approvazioni e nella campanella, e si approvano come gli altri.
  6. **Guida**: paragrafo "Dal telefono al computer" nel capitolo Avanzamento (ancora `g-avanzamento-telefono`), con i tre passaggi e un esempio; voce nel catalogo delle icone i in `js/info.js`.
  7. **Impostazioni › Interfaccia**: nella riga "Vista telefono" di `js/views/impostazioni.js` togli "in sola lettura" (resto di prima di T-103); la descrizione dice che si prova l'app come sul telefono: consultazione, aggiornamento da campo e approvazioni.
- **Non fare**: nessun servizio di rete, nessuna sincronizzazione automatica, nessuna modifica al progetto sul computer prima dell'approvazione.
- **Verifica**: `tools/test/casi/33-scambio-campo.js` (file del telefono con due inserimenti, uno con foto, importato sul computer: due righe Inviato; una seconda importazione non crea doppioni; un'attività inesistente è segnalata senza fermare le altre); giro nel browser automatico con due contesti separati, telefono 390 x 844 e computer: Prepara per il telefono, Ricevi progetto, aggiornamento di A1030, Invia avanzamento, Importa sul computer, Approva, F9 con A1030 aggiornata.
- **Commit**: `Scambia l'avanzamento tra telefono e computer con un file`.

## T-94 Progetto di riferimento con valori calcolati a mano

- **Backlog**: QUA-05.
- **Obiettivo**: un progetto piccolo i cui numeri sono stati calcolati a mano verifica date, scorrimenti, Earned Value, ricavi, risultato, rischi e what-if.
- **Prima leggi**: [progetti-collaudo.md](../riferimenti/progetti-collaudo.md) sezione 1; `tools/test/assert.js` (`T.mini` di T-88); `js/revenue.js`, `js/risk.js`.
- **File**: modifica `tools/test/assert.js`; crea `tools/test/casi/26-riferimento.js`.
- **Passi**:
  1. In `tools/test/assert.js` aggiungi `T.carica(id)`: crea il progetto di collaudo indicato, lo rende attivo e lo schedula (per ora solo `riferimento`; T-95 aggiunge gli altri).
  2. Il progetto `riferimento` si scrive nel test esattamente come nella tabella della sezione 1: attività, legami, budget, righe di ricavo sulla voce V1, avanzamento alla data date, baseline (copia del programma prima dell'avanzamento), R1, O1, I1 accesi.
  3. Un test per ogni riga della tabella dei valori attesi, confrontando i testi formattati (`U.num`, `U.fd`) con i valori della tabella.
  4. Se un valore non torna: rifai il calcolo a mano con le convenzioni del motore (la data date chiude la giornata), scrivi nel diario la causa e correggi il motore o la tabella; mai il test per farlo passare.
- **Verifica**: tutti i casi superati.
- **Commit**: `Aggiunge il progetto di riferimento con valori calcolati a mano`.

## T-95 Generatori dei progetti di collaudo

- **Backlog**: QUA-06.
- **Obiettivo**: Polo scolastico, Piattaforma gestionale web e Convegno nazionale nascono da script, sempre uguali, e si caricano nei test e nell'app.
- **Prima leggi**: [progetti-collaudo.md](../riferimenti/progetti-collaudo.md) sezioni 3, 4, 5; `js/demo.js` (forma dei dati); [modello-dati.md](../riferimenti/modello-dati.md).
- **File**: crea `js/collaudo.js`; modifica `index.html`, `js/views/admin.js`, `tools/test/assert.js`; crea `tools/test/casi/27-collaudo.js`.
- **Passi**:
  1. Crea `js/collaudo.js` con `M.Collaudo = { build(id, db) }` e un generatore pseudocasuale con seme fisso (`mulberry32(2027)`), così ogni esecuzione dà lo stesso progetto.
  2. `build('polo')`, `build('software')`, `build('convegno')` costruiscono progetto e dati comuni (calendari, risorse, codici, elenco prezzi) come descritto nelle sezioni 3, 4, 5, con lessico, curve, rischi, varianti, baseline, aggiornamenti storicizzati, sospensioni, Focus e progetti di studio indicati. Gli aggiornamenti si costruiscono come farebbe l'app (date reali, percentuali, storicizzazione del periodo), non scrivendo i risultati a mano.
  3. `build('riferimento')` usa la definizione di T-94; `build('grande')` usa `M.Demo.big(3000)`.
  4. In Amministrazione › Dati e installazione il pulsante "Carica i progetti di collaudo" (solo in modalità Esperto) aggiunge i cinque progetti in un ramo EPS "Collaudo"; un secondo pulsante li toglie.
  5. `T.carica(id)` in `tools/test/assert.js` usa `M.Collaudo.build`.
  6. Test: ogni progetto si schedula senza errori di ciclo; due esecuzioni di `build` danno lo stesso JSON; numeri di attività nei limiti della tabella (con una tolleranza del 10%).
- **Verifica**: test superati; i progetti caricati dall'app si aprono in tutte le pagine senza errori.
- **Commit**: `Aggiunge i generatori dei progetti di collaudo`.

## T-96 Scenari completi automatici

- **Backlog**: QUA-07.
- **Obiettivo**: cinque scenari usano l'app come una persona (clic, tastiera, trascinamenti) e controllano i risultati.
- **Prima leggi**: `tools/verifica.js` (struttura degli script); [progetti-collaudo.md](../riferimenti/progetti-collaudo.md); `js/learn-paths.js`.
- **File**: crea `tools/scenari.js` e la cartella `tools/scenari/` con uno script per scenario.
- **Passi**:
  1. `tools/scenari.js` avvia il server e il browser ed esegue in ordine gli scenari di `tools/scenari/`; ogni scenario restituisce l'elenco dei controlli con esito; il comando esce con errore se uno fallisce e salva le immagini dei passi in `tools/out/scenari/`.
  2. **Villetta** (`01-villetta.js`): dati del browser vuoti, benvenuto, "Crea il tuo primo piano"; il percorso guidato si completa con clic, scrittura nella riga rapida e legami trascinati (eventi del mouse simulati con `page.mouse`); poi elenco prezzi, righe di costo, baseline, un aggiornamento mensile. Controlli: 25 attività circa, percorso critico presente, baseline salvata, lessico costruzioni nelle etichette.
  3. **Giornata tipo** (`02-giornata.js`, Polo scolastico): ricerca con Ctrl+F, cambio di Focus con le righe Focus e Percorsi critici chiuse e aperte, modifica di celle, selezione di un intervallo di durate con Somma nella barra di stato uguale al valore atteso, risultato copiato e incollato in una cella, intervallo copiato con i numeri nel formato atteso, collegamento in sequenza con Ctrl+F2, gesto sposta, sospensione, F9 in modalità anteprima e conferma, Annulla e Ripeti, Indietro e Avanti, "Apri in..." da Costi e ricavi. Controlli: Cronologia con un'immissione per azione, fine del progetto cambiata come atteso dall'anteprima.
  4. **Mese tipo** (`03-mese.js`, Polo scolastico): copia datata, nuova data date, inserimento da campo dal modulo tablet e approvazione dalla campanella, aggiornamento di tre attività con un file `meridian-aggiornamento` di prova passato dall'anteprima dell'Assistente IA, F9, storicizza periodo, lettura di SPI e CPI con l'info rapida, pacchetto "Report mensile di avanzamento" con i dati incorporati, reimportazione del PDF da Scambio dati. Controlli: PDF con il numero di pagine atteso, progetto reimportato con la stessa fine e gli stessi totali.
  5. **Software** (`04-software.js`, Piattaforma gestionale web): lessico project management nelle etichette, profilo delle risorse per ruolo, curva trapezoidale modificata con i cursori dell'editor, aggiornamento di uno sprint, anteprima what-if con i rischi accesi, progetto di studio. Controlli: il cash flow cambia con la curva e il totale no; il what-if non tocca il programma corrente.
  6. **Convegno** (`05-convegno.js`): vincoli delle giornate dell'evento, scorrimento negativo dopo un ritardo nell'allestimento, curve acconto e "tutto alla fine" nel cash flow, produzione dalle iscrizioni, rapporto risultato di commessa con il grafico dell'Earned Value. Controlli: acconto del 30% nel periodo di inizio, catering nel periodo dell'evento, risultato con rischi uguale a risultato più opportunità meno rischi e issue.
- **Verifica**: `node tools/scenari.js` senza errori.
- **Commit**: `Aggiunge gli scenari completi automatici`.

## T-97 Controlli trasversali, copertura e collaudo unico

- **Backlog**: QUA-08.
- **Obiettivo**: regole che valgono su tutti i progetti, una tabella che dimostra che ogni voce del backlog è controllata, e un solo comando di collaudo obbligatorio prima del rilascio.
- **Prima leggi**: [backlog.md](../backlog.md) sezione 2; tutti gli strumenti in `tools/`.
- **File**: crea `tools/test/casi/30-trasversali.js`, `tools/copertura.js`, `tools/collaudo.js`, `docs/v2/copertura.md`.
- **Passi**:
  1. `30-trasversali.js`, per ognuno dei cinque progetti di collaudo:
     - somma delle righe di costo e delle assegnazioni uguale al BAC; somma delle righe di ricavo più varianti approvate uguale ai ricavi totali; cash flow cumulato uguale al costo a vita intera; SPI = EV / PV e CPI = EV / AC; risultato = ricavi meno costi; riserva = somma dei valori attesi accesi;
     - esportazione e reimportazione del file di progetto e del PDF con i dati: stessa fine, stessi totali; XER e MSPDI: stessa fine entro un giorno e stesse durate;
     - 20 modifiche diverse seguite da 20 Annulla: progetto identico (stesso JSON senza `log`); la Cronologia ha 40 immissioni;
     - cambio delle cinque palette e dei due lessici: nessun numero cambia;
     - nessuna richiesta di rete verso indirizzi diversi dall'origine dell'app durante tutti gli scenari (controllo con `page.on('request')`);
     - ogni pagina e sottopagina si apre senza errori; ogni voce di menu contestuale e ogni scorciatoia si esegue almeno una volta senza errori; ogni pacchetto di stampa produce un PDF con almeno una pagina;
     - il backup della 1.0 salvato da T-02 (`tools/test/dati/backup-1.0.json`) si ripristina e migra con fine, SPI, CPI e BAC uguali a `backup-1.0-attesi.json`.
  2. `docs/v2/copertura.md`: tabella con ogni codice del backlog (sezione 2) e i controlli che lo coprono: nome del test, passo di scenario o voce della prova a mano di T-90.
  3. `tools/copertura.js`: legge [backlog.md](../backlog.md) e `docs/v2/copertura.md` ed esce con errore se un codice non ha almeno un controllo o se un controllo citato non esiste.
  4. `tools/collaudo.js`: esegue in ordine verifica, regole, test, contrasti, palette, prestazioni, scenari, copertura; scrive `docs/v2/collaudo.md` con data, esito di ogni comando, tempi e problemi; esce con errore se uno fallisce.
- **Verifica**: `node tools/collaudo.js` senza errori e `docs/v2/collaudo.md` tutto positivo.
- **Commit**: `Aggiunge i controlli trasversali, la copertura e il collaudo unico`.

## T-89 Rilascio della 2.0

- **Backlog**: QUA-03, QUA-09.
- **Obiettivo**: numero di versione visibile, registro delle modifiche, documentazione aggiornata, pacchetto portable e pubblicazione.
- **Prima leggi**: `README.md`, `LEGGIMI-portable.txt`, `tools/build.py`, [backlog.md](../backlog.md). Questo task si esegue per ultimo, dopo T-97 e T-90 e dopo le eventuali correzioni nate da questi due.
- **File**: modifica `js/app.js`, `js/views/impostazioni.js`, `tools/build.py`, `index.html` (splash), `README.md`, `LEGGIMI-portable.txt`, `docs/backlog.md`; crea `docs/changelog.md`; rigenera `sw.js` e `download/meridian-portable.zip`.
- **Passi**:
  1. Costante `M.VERSION = '2.0'` in `js/app.js`, usata nella barra laterale, nella splash, nei metadati dei PDF e nei file esportati.
  2. Impostazioni › Informazioni (sezione nuova, in fondo): versione, data, collegamento al registro delle modifiche, licenze dei componenti inclusi (pdf-lib e fontkit con licenza MIT, caratteri con licenza OFL), "I dati restano nel browser di questo dispositivo".
  3. `docs/changelog.md`: una sezione "2.0" con le novità per area (identità, navigazione, pannelli, Focus, Gantt, tabella, ricavi, rischi, stampe, guida), scritte per chi usa l'app.
  4. `README.md` riscritto per la 2.0: meridian minuscolo, by **nautargo** in grassetto, cosa fa per area, architettura, pubblicazione, versione portable; nessun riferimento ad altri software.
  5. `docs/backlog.md` (quello della 1.0): in testa una nota che rimanda a `docs/v2/backlog.md`; le voci chiuse dalla 2.0 segnate "fatto in 2.0".
  6. **Avviso di nuova versione**: in `tools/build.py` il service worker generato non chiama più `skipWaiting()` da solo all'installazione: lo fa quando riceve il messaggio `{ type: 'aggiorna' }`. In `js/app.js`, quando la registrazione trova un service worker nuovo in attesa (`registration.waiting`, evento `updatefound`), la campanella e un messaggio mostrano "È disponibile una nuova versione di meridian" con il pulsante "Ricarica ora": il pulsante salva, invia il messaggio e ricarica la pagina al `controllerchange`. Senza clic l'app aperta resta sulla versione vecchia e passa alla nuova alla prossima apertura. Mai ricaricare da soli con un'anteprima non confermata o una cella in modifica.
  7. Esegui `python3 tools/build.py` e poi `node tools/collaudo.js`: il rilascio si fa solo con esito tutto positivo.
  8. Pubblicazione: come per la 1.0, unione del ramo di sviluppo in `main` con una richiesta di unione; GitHub Pages pubblica `meridian.nautargo.com`.
- **Verifica**: con l'app aperta, una seconda esecuzione di `tools/build.py` dopo una modifica fa comparire l'avviso e "Ricarica ora" porta alla versione nuova senza perdere dati; lo zip portable estratto in una cartella si apre senza connessione e mostra la versione 2.0; un backup JSON della 1.0 ripristinato nella 2.0 si apre migrato.
- **Commit**: `meridian 2.0`.

## T-90 Verifiche su dispositivi e programmi reali

- **Backlog**: QUA-04.
- **Obiettivo**: prove a mano dove i controlli automatici non arrivano, con esito scritto.
- **Prima leggi**: [backlog.md](../backlog.md) sezione 2.
- **File**: crea `docs/v2/verifiche-reali.md`.
- **Passi**:
  1. Carica i progetti di collaudo (Amministrazione › Dati, T-95) e usali per le prove. Prova e annota esito, data, dispositivo e note per:
     - browser Chrome ed Edge su Windows, Safari su Mac, Firefox: avvio, palette, pannelli, finestra separata, stampe;
     - Safari su iPad: tocco prolungato per i menu, gesti con il dito, modulo da campo, app installata;
     - telefono e tablet: i punti di T-103 e lo scambio con il computer di T-108, splash, logo;
     - Assistente IA: un giro vero con un assistente a scelta per i prompt `agg-appunti`, `crea-programma` e `relazione`: la risposta si reimporta senza correzioni a mano, i dubbi sono sensati, i numeri della relazione coincidono con quelli dell'app;
     - Excel su computer: apertura di tutte le esportazioni, numeri sommabili, date riconosciute, elenco prezzi reimportato; intervalli di celle e risultati della barra di stato copiati in Excel e da Excel incollati nella tabella;
     - file XER, PMXML e MSPDI esportati e aperti nei programmi che usano quei formati; file degli stessi formati importati in meridian;
     - PDF: Report mensile stampato in A4 e Gantt in A3 su carta; PDF con i dati reimportato su un altro computer;
     - uso senza connessione dell'app installata, compresi PDF e caratteri;
     - un database reale della 1.0 (backup JSON) ripristinato e migrato, con controllo di fine progetto, indici e costi uguali a prima;
     - due persone sullo stesso computer con utenti diversi: preferenze separate.
  2. Ogni problema trovato diventa una voce nuova in [backlog.md](../backlog.md) (codice dell'area, priorità) e, se blocca il rilascio, un task correttivo prima di T-89.
- **Verifica**: documento completo; nessun problema bloccante aperto.
- **Commit**: `Registra le verifiche su dispositivi e programmi reali`.
