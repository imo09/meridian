# 06 - Fase 5, Gantt e tabella (T-46 ... T-58) e revisione (T-104, T-98, T-99, T-105)

Gesti diretti sul Gantt, sospensione delle attività iniziate, menu contestuali di Gantt e reticolo, tabella come un foglio di calcolo, velocità con molte attività.

## T-46 Motore dei gesti

- **Backlog**: GAN-01.
- **Obiettivo**: un motore comune per i trascinamenti sul Gantt (mouse, penna, dito) che disegna solo una sagoma e un suggerimento, senza ridisegnare la pagina, e registra la modifica al rilascio.
- **Prima leggi**: in `js/views/attivita.js` `ganttHtml` (funzione `X`, `t0`, `ZOOM`, `ROWH`, `HH`), `after`; `js/keys.js`; `js/calendar.js` (`nextWork`, `add`, `between`).
- **File**: crea `js/gestures.js`; modifica `index.html`, `js/views/attivita.js`, `js/keys.js`, `css/app.css`.
- **Passi**:
  1. Alla fine del disegno del Gantt salva la geometria in `M.Views.attivita.geom = { t0, px, HH, ROWH, rowIds }` (`px` pixel per giorno, `rowIds` gli id delle righe nell'ordine, `null` per le righe di gruppo).
  2. Ogni barra ha gli attributi `data-id` e `data-part`: `act` (parte consuntivata), `rem` (rimanente), `mile`, `sum` (riassuntivo, non trascinabile). Gli ultimi 6 px della parte rimanente sono la zona `edge` (cursore `ew-resize`).
  3. Crea `js/gestures.js` con `M.Gesture.attach(svg)`, chiamata in `after()`. Su `pointerdown` (tasto principale o dito) ricorda punto, barra e parte; il gesto parte solo dopo 4 px di movimento, così il clic resta un clic.
  4. Riconoscimento del gesto al primo movimento utile:
     - dalla zona `edge`: `duration`;
     - dalla parte `act` di un'attività: `progress`;
     - da una barra, con spostamento verticale oltre mezza riga: `link`;
     - da una barra, restando nella riga: `move` (per le attività iniziate, dalla parte `rem`: `resume`, T-50);
     - da una riga vuota: `create`.
  5. Ogni gesto è un oggetto `{ start(st), move(st), end(st), cancel() }`, registrato con `M.Gesture.define(nome, oggetto)`. Durante il gesto si aggiorna solo un gruppo SVG sovrapposto (`<g id="gx">`) e un suggerimento HTML (`.gtip`, sfondo scuro, testo bianco, vicino al puntatore).
  6. Conversioni: `dayAt(x)` e `xOf(giorno)` dalla geometria; aggancio ai giorni lavorativi del calendario dell'attività (`S.pref('gestures.snap')`).
  7. Esc annulla il gesto: aggiungi a `js/keys.js` `M.Keys.capture(funzione)` e `M.Keys.release()`, che durante il gesto ricevono i tasti prima del registro.
  8. Al rilascio il gesto chiama `S.mutate(fn, { origin: 'gesto', label, preview: !!S.ui.trace.on })`: segue la modalità di ricalcolo come ogni altra modifica.
  9. Effetto sulla fine in anteprima di calcolo: per i gesti che cambiano logica o date, `M.Gesture.estimate(fn)` applica `fn` a una copia, chiama `M.CPM.schedule` e restituisce il delta della fine del progetto in giorni lavorativi. Al massimo un calcolo ogni 150 ms; nell'attesa il suggerimento scrive "calcolo...".
  10. Con permesso mancante il gesto non parte e il suggerimento spiega il motivo.
- **Verifica**: nessun gesto è ancora definito: con il registro vuoto un trascinamento non fa nulla e il clic seleziona come prima; nessun errore in console.
- **Commit**: `Aggiunge il motore dei gesti del Gantt`.

## T-47 Gesto: lega

- **Backlog**: GAN-02.
- **Obiettivo**: trascinare una barra su un'altra crea il legame fine-inizio; con Alt si sceglie il tipo.
- **Prima leggi**: `js/gestures.js`; nel mock la sagoma del gesto "lega".
- **File**: modifica `js/gestures.js`, `css/app.css`.
- **Passi**:
  1. Definisci `link`: una linea elastica tratteggiata in `--dd` dal lato della barra di partenza (fine, o inizio se si è partiti dalla metà sinistra) fino al puntatore; la barra sotto il puntatore prende il contorno `--dd`.
  2. Suggerimento: "Lega FS: A1025 → A1035", sotto "fine progetto +3 g" (stima di T-46) e "Alt al rilascio: scegli il tipo".
  3. Al rilascio su una barra valida, secondo `S.pref('gestures.onBar')`: `linkFS` crea FS lag 0; `ask` apre un menu con FS, SS, FF, SF; `sides` usa i lati (fine o inizio della partenza, metà sinistra o destra dell'arrivo). Alt premuto al rilascio vale sempre `ask`.
  4. Rifiuta con un messaggio: legame con sé stessa; legame già esistente tra le due attività (propone di aprirlo); legame che crea un ciclo (la stima di T-46 riporta errori di ciclo).
  5. Registra con `label: 'Legame FS A1025 → A1035'`.
- **Verifica**: trascina A1025 su A1035: nasce il legame e la Cronologia lo mostra con origine "gesto nel Gantt"; un ciclo viene rifiutato.
- **Commit**: `Aggiunge il gesto per legare due attività`.

## T-48 Gesto: sposta

- **Backlog**: GAN-03.
- **Obiettivo**: trascinare una barra non iniziata lungo la sua riga la sposta con un vincolo "Inizio non prima del".
- **Prima leggi**: `js/cpm.js` (`CSTR`, uso di `a.cstr`); `js/gestures.js`.
- **File**: modifica `js/gestures.js`.
- **Passi**:
  1. Definisci `move`: sagoma tratteggiata della barra nella nuova posizione, agganciata ai giorni lavorativi; freccia dal punto di partenza.
  2. Suggerimento: "Sposta: inizio non prima del 30/11/26", sotto "crea un vincolo" e il delta della fine.
  3. Al rilascio, secondo `S.pref('gestures.sameRow')`: `moveConstraint` imposta `a.cstr = { t: 'SNET', d: <data ISO> }`; `moveLag` aggiunge al lag del legame spingente (in `sched.rels[id].driving`) i giorni lavorativi di spostamento (se non c'è un legame spingente usa il vincolo e lo dice); `ask` apre un menu con le due scelte; `off` non fa nulla.
  4. Valido per attività e milestone non iniziate; non per riassuntivi e attività di supporto.
  5. Spostando a sinistra oltre il vincolo esistente, il vincolo si aggiorna alla nuova data; spostando prima della data date il suggerimento avvisa e il rilascio non fa nulla.
- **Verifica**: sposta A1040 di una settimana: nasce il vincolo, la Cronologia lo registra, Ctrl+Z lo toglie.
- **Commit**: `Aggiunge il gesto per spostare un'attività`.

## T-49 Gesti: durata, nuova attività, avanzamento

- **Backlog**: GAN-04.
- **Obiettivo**: bordo destro per la durata, disegno di una nuova attività, percentuale trascinando.
- **Prima leggi**: `js/gestures.js`; in `js/views/attivita.js` l'azione `addAct`; in `js/views/detail.js` `recalcAssign`.
- **File**: modifica `js/gestures.js`, `js/views/detail.js`.
- **Passi**:
  1. `duration`: la fine della barra segue il puntatore, agganciata ai giorni lavorativi. Suggerimento "Durata 40 → 45 g, fine 24/11/26". Al rilascio cambia `od` (o `rd` se l'attività è iniziata) e ricalcola le assegnazioni come fa il pannello (`recalcAssign`, da rendere accessibile come `M.Views.detail.recalcAssign`).
  2. `create` (se `S.pref('gestures.emptyRow')` vale `create`): rettangolo che segue il puntatore sulla riga vuota. Al rilascio crea un'attività con `VH.newActivity` nella WBS della riga (o del gruppo sopra), durata in giorni lavorativi disegnati e vincolo "Inizio non prima del" alla data di partenza; la seleziona e apre il pannello sulla scheda Generale con il campo Nome pronto per scrivere.
  3. `progress` (solo se `S.pref('gestures.actualPart')` vale `pct`, spento di base): trascinando dentro la barra cambia la percentuale fisica in proporzione; serve il permesso `progress`; non vale per le attività con step o con percentuale calcolata.
- **Verifica**: ognuno dei tre gesti modifica i dati, la Cronologia lo registra, Ctrl+Z lo annulla.
- **Commit**: `Aggiunge i gesti per durata, nuove attività e avanzamento`.

## T-50 Sospensione e ripresa; Dividi attività

- **Backlog**: GAN-05.
- **Obiettivo**: un'attività iniziata si può sospendere e far riprendere da una data, restando una sola riga; chi preferisce può dividerla in due attività legate.
- **Prima leggi**: in `js/cpm.js` il passaggio in avanti (righe 100-142: costruzione di `cands`, `r.rs` per le attività `active`); `js/views/detail.js` (scheda Stato); [modello-dati.md](../riferimenti/modello-dati.md) sezione 5 (`susp`, `splitFrom`).
- **File**: modifica `js/cpm.js`, `js/views/attivita.js`, `js/views/detail.js`, `js/gestures.js`, `js/diff.js`, `css/app.css`; crea `tools/test/casi/13-sospensione.js`.
- **Passi**:
  1. **Calcolo**: per le attività iniziate e non finite con `a.susp.to`, aggiungi a `cands`, prima di `cands.sort`, il candidato `{ src: 'Sospensione', label: 'Ripresa ' + U.fd(to), s: Cal.nextWork(cal, U.dnOf(a.susp.to)) }`. Così il rimanente non riparte prima della ripresa e "perché è qui" lo spiega.
  2. **Gantt**: tra la fine del consuntivo (o la data date) e la ripresa disegna l'interruzione: rettangolo tratteggiato in `--g-susp` con l'etichetta "sospesa fino al gg/mm".
  3. **Gesto `resume`**: trascinando la parte rimanente di un'attività iniziata lungo la riga si imposta `susp = { from: <data date ISO>, to: <nuova data> }`; suggerimento "Sospendi: riprende il 15/11/26" con il delta della fine. Trascinando la parte consuntivata non succede nulla e il suggerimento spiega "le date reali si cambiano nel pannello".
  4. **Pannello, scheda Stato**: riga "Sospesa dal ... riprende il ..." con i due campi data e "Togli sospensione".
  5. **Dividi attività** (menu contestuale e scheda Stato, solo per attività iniziate): finestra che spiega cosa succede e lo mostra con i numeri dell'attività:
     - l'attività attuale si chiude alla data date con il consuntivo di oggi;
     - nasce `<codice>-2` "<nome> (ripresa)" nella stessa WBS, con la durata rimanente, le quantità e i costi rimanenti di risorse e righe di costo, `splitFrom` uguale all'id originale, legata FS all'originale (con lag uguale ai giorni di sospensione, se indicati);
     - i successori passano alla nuova attività (casella "Sposta i successori", spuntata);
     - avviso: "La nuova attività non ha baseline: gli scostamenti si leggono sulla WBS".
     Una sola `S.mutate` con `label: 'Dividi A1020'`.
  6. Aggiungi `susp` e `splitFrom` ai campi confrontati da `M.Diff`.
  7. Test: con A1020 iniziata e `susp.to` dieci giorni dopo la data date, `r.rs` non è prima di quella data e `r.driverType` vale `'Sospensione'`; dopo Dividi esistono due attività legate e la somma dei costi a budget è invariata.
- **Verifica**: test superati; il Gantt mostra l'interruzione; F9 sposta la fine del progetto se l'attività è critica.
- **Commit**: `Aggiunge sospensione e ripresa e il comando Dividi attività`.

## T-51 Impostazioni > Gesti del Gantt

- **Backlog**: GAN-06.
- **Obiettivo**: per ogni gesto si sceglie l'azione.
- **Prima leggi**: nel mock la sezione Gesti; [modello-dati.md](../riferimenti/modello-dati.md) (`prefs.gestures`).
- **File**: modifica `js/views/impostazioni.js`.
- **Passi**:
  1. Sezione "Gesti del Gantt" con una riga per gesto, descrizione breve e menu di scelta; accanto al valore predefinito il segno "predefinito":
     - su un'altra barra: Lega fine-inizio (FS) predefinito, Lega e chiedi il tipo, Tipo dai lati di partenza e arrivo, Disattivato;
     - sulla stessa riga: Sposta con vincolo "Inizio non prima del" predefinito, Sposta con lag sul legame spingente, Chiedi ogni volta, Disattivato;
     - attività iniziata, parte rimanente: Sospendi e riprendi predefinito, Disattivato;
     - bordo destro: Cambia la durata predefinito, Disattivato;
     - riga vuota: Crea un'attività predefinito, Disattivato;
     - parte consuntivata: Disattivato predefinito, Imposta la percentuale;
     - Alt durante il gesto: Chiedi cosa fare predefinito, Azione alternativa;
     - aggancio: Giorni lavorativi predefinito, Giorni di calendario.
  2. Nota in alto: "Le modifiche seguono la modalità di ricalcolo: anteprima da confermare oppure Da ricalcolare. Esc annulla sempre il gesto in corso."
- **Verifica**: con "Sposta con lag" il gesto sulla stessa riga cambia il lag invece di creare il vincolo.
- **Commit**: `Aggiunge le impostazioni dei gesti`.

## T-52 Menu contestuali del Gantt e del reticolo

- **Backlog**: GAN-07.
- **Obiettivo**: clic destro su barre, legami, area, scala del tempo, intestazioni, righe di gruppo e nodi apre le voci di [menu-contestuali.md](../riferimenti/menu-contestuali.md) sezioni 2 e 3.
- **Prima leggi**: [menu-contestuali.md](../riferimenti/menu-contestuali.md); `js/ctx.js`; `js/links.js`; `js/views/reticolo.js`.
- **File**: modifica `js/views/attivita.js`, `js/views/reticolo.js`, `js/views/detail.js`, `js/focus.js`, `css/app.css`.
- **Passi**:
  1. Attributi `data-ctx`: barre e righe `act`; legami `rel` (aggiungi a ogni freccia un tracciato trasparente largo 8 px sopra quello visibile, per poterlo cliccare); area vuota del Gantt `gantt-area`; intestazione del tempo `gantt-time`; intestazioni di colonna `col` (con `data-k`); righe di gruppo `grp`; nodi del reticolo `act`; fondo del reticolo `net-area`.
  2. Registra con `M.Ctx.register` ogni tipo con le voci della tabella. Le voci chiamano le funzioni già esistenti (aggiungi attività, Traccia, Leve, duplica, elimina, esporta immagine) o quelle nuove indicate qui.
  3. **Lega a...**: il cursore diventa un mirino; il clic su un'altra barra crea il legame come il gesto (T-47); Esc annulla.
  4. **Clic su un legame** (senza menu): il legame si evidenzia insieme a predecessore e successore e si apre un piccolo riquadro con tipo, lag, margine, spingente e "Elimina"; `Canc` lo elimina.
  5. **Stile di questa barra** e **Stile delle barre**: finestra con colore (solo le variabili di palette e grafici, scelte da campioni), forma (piena, a contorno, sottile) ed etichetta. Lo stile di una barra va in `a.style`; quello per categoria in `focus.gantt.styles` del Focus attivo (come bozza).
  6. **Altezza delle righe** (compatta 22 px, normale 28 px, ampia 34 px), **etichette** (nessuna, codice, nome, date), **griglia** e **giorni non lavorativi**: opzioni del Focus attivo.
  7. **Scala del tempo**: aggiungi il livello "Giorni" a `ZOOM` (32 px per giorno, intestazione con i giorni del mese).
  8. **Stampa quest'area** compare solo dopo T-73.
- **Verifica**: ogni voce delle sezioni 2 e 3 esegue la sua azione; le immagini mostrano i menu dentro la finestra anche vicino ai bordi.
- **Commit**: `Aggiunge i menu contestuali di Gantt e reticolo`.

## T-53 Gantt: doppio clic, scheda, zoom, avvisi, righe sui gruppi

- **Backlog**: GAN-08.
- **Obiettivo**: le interazioni di contorno del Gantt.
- **Prima leggi**: `js/views/attivita.js`; `js/gestures.js`; in `js/views/schedula.js` le azioni degli avvisi del log ("Aggiungi legame").
- **File**: modifica `js/views/attivita.js`, `js/gestures.js`, `css/app.css`.
- **Passi**:
  1. **Doppio clic** su riga o barra: apre il pannello dettagli sulla scheda Stato se l'attività è iniziata, altrimenti Legami.
  2. **Scheda al passaggio del mouse** (dopo 400 ms fermi su una barra): codice e nome, date, durate, scorrimento totale, frase "perché è qui", date di baseline e delta. Sostituisce il `<title>` SVG di oggi.
  3. **Zoom**: `Ctrl+rotella` passa al livello di scala precedente o successivo tenendo ferma sotto il puntatore la data che c'era; `Maiusc+F` (azione `fit`) adatta la scala alla selezione; `d` (azione `gotoDD`) porta la data date al 35% della larghezza.
  4. **Panoramica**: tenendo premuta la barra spaziatrice, o con il tasto centrale del mouse, trascinare sposta il Gantt in orizzontale e in verticale.
  5. **Avvisi sulla riga**: le attività citate negli avvisi dell'ultima schedulazione hanno un piccolo segno di avviso nella cella del codice; il clic apre il testo dell'avviso con la sua azione di correzione (es. "Aggiungi legame").
  6. **Righe sui gruppi**: trascinando una riga della tabella (o più righe selezionate) su un'intestazione di gruppo WBS si cambia la WBS; con il raggruppamento per codice si cambia il valore del codice. Una sola `S.mutate` con `origin: 'gesto'`.
- **Verifica**: ogni punto provato a mano; nessun errore in console.
- **Commit**: `Aggiunge doppio clic, scheda, zoom, avvisi e spostamento sui gruppi`.

## T-54 Tabella: modifica nelle celle

- **Backlog**: TAB-01.
- **Obiettivo**: le celle si modificano come in un foglio di calcolo; la colonna Predecessori si scrive come testo.
- **Prima leggi**: `js/views/common.js` (`F`, `VH.fieldsAll`, `VH.parseRels`); in `js/views/detail.js` `M.C.af` (regole di modifica e controlli).
- **File**: modifica `js/views/common.js`, `js/views/attivita.js`, `js/views/detail.js`, `js/keys.js`, `css/app.css`; crea `tools/test/casi/14-celle.js`.
- **Passi**:
  1. Ai campi modificabili di `VH.fieldsAll()` aggiungi `edit: { type: 'text' | 'number' | 'date' | 'select', options(), apply(w, a, valore) }`: nome, codice, durata originale, durata rimanente (solo iniziate), inizio e fine reali, percentuale, WBS, calendario, vincolo e data del vincolo, valori dei codici, campi personalizzati.
  2. Sposta le regole e i controlli di `M.C.af` in funzioni comuni (`M.Views.detail.applyField(a, chiave, valore, w)`) usate sia dal pannello sia dalle celle.
  3. Cella attiva: `S.ui.cell = { id, col }`, contorno `--focus`; frecce per spostarla (azioni `rowUp`, `rowDown` e le nuove `cellLeft`, `cellRight`).
  4. Modifica: `F2` (azione `editCell`), doppio clic o un carattere digitato (che sostituisce il contenuto). `Invio` conferma e scende, `Maiusc+Invio` conferma e sale, `Tab` e `Maiusc+Tab` a destra e a sinistra, `Esc` annulla la cella.
  5. Conferma con `S.mutate` (`origin: 'manuale'`); i controlli che rifiutano (es. fine reale prima dell'inizio) lasciano la cella aperta in rosso con il motivo.
  6. **Colonna Predecessori** (`preds`): testo come `A1010 FS+2; A1020 SS`; si legge con `VH.parseRels`; alla conferma i legami entranti dell'attività diventano quelli scritti (quelli uguali tengono il loro id); suggerimenti dei codici mentre si scrive.
  7. Test: modificare la durata da cella cambia `od` e lascia un'immissione; scrivere `A1010 FS+2` in Predecessori crea quel legame.
- **Verifica**: test superati; modifica di 10 celle di fila solo con la tastiera.
- **Commit**: `Rende modificabili le celle della tabella`.

## T-55 Tabella: inserimento rapido, selezione multipla, Ctrl+D

- **Backlog**: TAB-02.
- **Obiettivo**: inserire, collegare e modificare in blocco senza finestre.
- **Prima leggi**: `js/views/attivita.js` (`addAct`, `buildRows`); `js/views/common.js` (`VH.newActivity`).
- **File**: modifica `js/views/attivita.js`, `css/app.css`.
- **Passi**:
  1. **Riga rapida**: in fondo a ogni gruppo WBS una riga "+ Nuova attività in <WBS>". Si scrive il nome, `Tab`, la durata, `Invio`: nasce l'attività nella WBS, legata FS all'ultima del gruppo se la casella "lega alla precedente" della riga è spuntata (predefinita, ricordata in `S.pref('quickLink')`); il cursore resta sulla riga rapida per la successiva.
  2. **Selezione multipla**: `Ctrl+clic` aggiunge o toglie, `Maiusc+clic` seleziona l'intervallo, `Ctrl+A` (azione `selectAll`) tutte le righe visibili. Lista in `S.ui.multi`.
  3. **Barra della selezione** (con due o più righe): fluttuante in basso sulla tabella, con Collega in sequenza (`Ctrl+F2`), Scollega (`Ctrl+Maiusc+F2`), Imposta WBS, Imposta calendario, Imposta codice, Imposta vincolo, Esporta selezione (Excel delle colonne visibili), Elimina (`Canc`). Ogni comando è una sola `S.mutate`.
  4. **Collega in sequenza**: FS lag 0 nell'ordine in cui le righe sono state selezionate; salta i legami già esistenti; rifiuta quelli che creano cicli e lo dice.
  5. **Ctrl+D** (azione `fillDown`): copia il valore della cella attiva nelle righe selezionate della stessa colonna.
  6. **Ins** (azione `insert`): nuova attività sotto la selezionata, legata FS (comportamento di `addAct`).
  7. **Ctrl+C**: copia le righe selezionate come testo separato da tabulazioni con le colonne visibili, pronto per Excel.
- **Verifica**: crea 5 attività dalla riga rapida, selezionale, collegale in sequenza: 4 legami, una sola immissione in Cronologia.
- **Commit**: `Aggiunge inserimento rapido, selezione multipla e riempimento`.

## T-56 Tabella: intestazioni attive e divisore

- **Backlog**: TAB-03.
- **Obiettivo**: colonne riordinabili e ridimensionabili dall'intestazione; divisore visibile tra tabella e Gantt.
- **Prima leggi**: `js/focus.js` (`setDraft`); in `css/app.css` `.gl` (oggi con `resize: horizontal`).
- **File**: modifica `js/views/attivita.js`, `js/focus.js`, `css/app.css`.
- **Passi**:
  1. Trascinare un'intestazione la sposta tra le altre (linea di inserimento `--bar`); trascinare il suo bordo destro cambia la larghezza. Entrambe le scelte vanno nella bozza del Focus attivo (`cols`, `widths`).
  2. Il menu dell'intestazione (T-52, tipo `col`) ha anche "Filtra per valore": elenco dei valori presenti con caselle; crea nel Focus una condizione con l'operatore `tra i valori` (aggiungilo al motore di `M.Focus.match` e a [modello-dati.md](../riferimenti/modello-dati.md)).
  3. **Divisore**: tra tabella e Gantt una presa larga 8 px con un segno al centro; trascinando cambia la larghezza della tabella (`S.pref('tableWidth')`); il doppio clic passa tra tre posizioni: solo tabella, metà e metà, solo Gantt. Togli `resize: horizontal` e l'osservatore di T-11, sostituiti dal divisore.
- **Verifica**: riordina due colonne, allargane una, sposta il divisore, riavvia: tutto resta; il Focus mostra il pallino "modificata".
- **Commit**: `Rende attive le intestazioni e aggiunge il divisore della tabella`.

## T-57 Solo le righe visibili

- **Backlog**: VEL-01.
- **Obiettivo**: tabella e Gantt disegnano solo le righe visibili, così anche 3.000 attività scorrono senza scatti.
- **Prima leggi**: `js/views/attivita.js` (`buildRows`, `tableHtml`, `ganttHtml`, `after`, sincronizzazione dello scorrimento).
- **File**: modifica `js/views/attivita.js`, `js/demo.js`, `css/app.css`.
- **Passi**:
  1. Aggiungi `M.Demo.big(n)`: progetto di prova con `n` attività in 20 WBS, legami FS a catena con qualche SS, durate da 5 a 40 giorni, una parte iniziata. Serve solo ai test, non compare nell'interfaccia.
  2. `buildRows` si calcola una volta per disegno e si conserva in `M.Views.attivita.rows`.
  3. Tabella e Gantt hanno un contenitore alto quanto tutte le righe; si disegnano solo le righe nella zona visibile più 20 sopra e 20 sotto, posizionate con uno spazio vuoto in cima.
  4. Allo scorrimento (al massimo una volta per fotogramma, `requestAnimationFrame`) si ridisegnano solo righe e barre, non la pagina.
  5. I legami si disegnano se almeno una delle due attività è nella zona disegnata; per l'altra si calcola la posizione dall'indice della riga.
  6. Selezione, "Apri in...", Vai a e Traccia portano in vista anche le righe non ancora disegnate (si calcola la posizione dall'indice, poi si disegna).
- **Verifica**: con `M.Demo.big(3000)` caricato in un progetto di prova, lo scorrimento resta fluido (scheda Performance senza fotogrammi oltre 50 ms) e la selezione risponde sotto 100 ms.
- **Commit**: `Disegna solo le righe visibili di tabella e Gantt`.

## T-58 Niente conferme per le azioni annullabili nel Programma

- **Backlog**: VEL-02.
- **Obiettivo**: nel Programma le eliminazioni annullabili avvengono subito, con "Annulla" nel messaggio.
- **Prima leggi**: in `js/views/detail.js` `actDel`, `relDel`, `asgDel`, `clDel`, `stepDel`; `UI.toast` con azione (T-34).
- **File**: modifica `js/views/detail.js`, `js/views/attivita.js`.
- **Passi**:
  1. Le eliminazioni di attività, legami, assegnazioni, righe di costo e step non chiedono più conferma: avvengono e mostrano "Eliminata A1020" con il pulsante "Annulla" (che chiama `S.undoLast`).
  2. Restano con conferma solo le azioni che non si annullano: eliminazione di progetti, di nodi WBS con attività, ripristino dati, sovrascrittura in caso di conflitto.
  3. In anteprima l'eliminazione segue l'anteprima come oggi.
- **Verifica**: elimina un'attività con `Canc`, poi "Annulla" nel messaggio: torna con i suoi legami.
- **Commit**: `Toglie le conferme per le eliminazioni annullabili del Programma`.

**Fine della fase 5**: `python3 tools/build.py`, verifiche comuni, test, commit `Fase 5: Gantt e tabella`.

# Revisione dopo la fase 5 (T-104, T-98, T-99, T-105)

Task nati dalla revisione del 20/12/2026, da eseguire in quest'ordine dopo T-58 e prima della fase 6. Modificano codice già scritto dai task da T-30 a T-58: prima di toccare un file si legge nel diario come è stato fatto.

## T-104 Programma compatto

- **Backlog**: FOC-03.
- **Obiettivo**: più spazio al Gantt. Oggi a 1.280 x 720 la tabella comincia a 436 px dal bordo superiore (a 1.440 x 900 a 400 px): intestazione della pagina 64 px, riga dei Focus su quattro righe 159 px, riga della ricerca 53 px, riga dei percorsi critici 47 px. Dopo questo task comincia entro 190 px con le righe chiuse.
- **Prima leggi**: in `js/views/attivita.js` il disegno di `.head`, `.fbar` (`.flist`, `.fright`), `.tool`, `.pathsbar` e della legenda; `js/focus.js`; `js/views/ricerca.js`; in `js/app.js` il percorso `.crumb`; la riga di T-40 nel diario.
- **File**: modifica `js/views/attivita.js`, `js/focus.js`, `js/views/ricerca.js`, `js/app.js`, `css/app.css`, `tools/verifica.js`.
- **Passi**:
  1. **Via l'intestazione grande**: nel Programma (Gantt e Reticolo) la riga `.head` con il codice del progetto, il titolo "Attività e Gantt" e i pulsanti sparisce; il nome del progetto è nella barra superiore, quello della pagina nel percorso e nella barra laterale.
  2. **Barra degli strumenti, una riga sola** (36 px) in cima alla scheda, sulla stessa riga del percorso `.crumb` se la larghezza lo permette: pulsanti piccoli (classe nuova `btn sm`, alti 28 px, icona più testo; sotto i 1.280 px di larghezza solo icona con suggerimento e `aria-label`). A sinistra "+ Attività" e "Incolla da Excel"; al centro, solo se il Focus attivo ha modifiche non salvate, "Salva" e "Ripristina" (oggi nella riga dei Focus); a destra "Traccia", il menu "Visualizza" e un menu con i tre puntini (Esporta la vista, Legenda, Stile delle barre). Se la larghezza non basta, i pulsanti in eccesso passano nel menu con i tre puntini: la barra non va mai a capo.
  3. **Ricerca solo in alto**: togli la riga `.tool` con il campo "Cerca ID o nome". Nel riquadro dei risultati della ricerca della barra superiore (T-37), quando si è nel Programma, aggiungi in fondo "Filtra le righe con questo testo": crea una condizione `contiene` su codice o nome nella bozza del Focus attivo (si toglie con "Ripristina").
  4. **Riga Focus, chiusa** (stato predefinito, 28 px): etichetta "Focus", il pulsante del Focus attivo (pallino del colore, nome, pallino di modifica), il contatore "+N" degli altri e la freccia per espandere. Il clic sul Focus attivo apre un elenco a discesa con tutti i Focus, per cambiare senza espandere. **Aperta**: i pulsanti di oggi su più righe, con "+ Salva focus", menu, trascinamento per riordinare.
  5. **Riga Percorsi critici, chiusa** (stato predefinito, 28 px): "Percorsi critici: N", la scelta attiva (es. "Tutti" o "P1") e la freccia. **Aperta**: i pulsanti di oggi (P1, P2..., Sub-critiche, Criterio) con i loro numeri.
  6. Le due righe sono distinte e indipendenti; lo stato si ricorda per utente in `S.pref('programma.focusOpen')` e `S.pref('programma.critOpen')`, `false` la prima volta. La freccia ha `aria-expanded`; aprire o chiudere ridisegna solo la fascia (T-11) e il Gantt si adatta in altezza. `Alt+1` ... `Alt+9` funzionano anche a riga chiusa.
  7. **Legenda**: la riga sotto il Gantt diventa la voce "Legenda" del menu con i tre puntini (riquadro a comparsa).
  8. **Riga rapida più leggera**: la casella "lega alla precedente" non si ripete in ogni riga rapida: diventa una voce del menu "Visualizza" (stessa preferenza `quickLink`) e nella riga resta solo "+ Nuova attività in <WBS>".
  9. In `tools/verifica.js` aggiungi il controllo: in `programma/gantt` a 1.280 x 720, con le due righe chiuse, la prima riga della tabella comincia entro 190 px dal bordo superiore; con una riga aperta il Gantt resta visibile per almeno 300 px.
- **Non fare**: non cambiare il modello dei Focus né le voci dei menu contestuali.
- **Verifica**: il controllo del passo 9 passa; ripeti le prove di T-40 (salva un Focus, Alt+N, copia di un predefinito, bozza con Salva e Ripristina); apri la riga Focus, riavvia: resta aperta; immagini a 1.280 x 720 e 1.440 x 900 con righe chiuse e aperte, anche con la palette Cantiere.
- **Commit**: `Rende compatto il Programma`.

## T-98 Intervallo di celle: selezione, copia, incolla

- **Backlog**: TAB-04.
- **Obiettivo**: nella tabella del Programma e nelle altre tabelle dell'app si seleziona un intervallo di celle come in un foglio di calcolo, lo si copia verso Excel e ci si incolla sopra; le celle modificabili accettano l'incolla, le altre spiegano perché no.
- **Prima leggi**: le schede T-54 e T-55 e le loro righe nel diario; in `js/ui.js` `UI.table`; in `js/views/common.js` `VH.fieldsAll`; in `js/views/attivita.js` `tableHtml`; `js/keys.js`; in `js/views/scambio.js` e `js/app.js` `M.Paste` (incolla da Excel di oggi).
- **File**: crea `js/cellsel.js`, `tools/test/casi/28-intervallo.js`; modifica `index.html`, `js/ui.js`, `js/views/common.js`, `js/views/attivita.js`, `js/keys.js`, `css/app.css`, [scorciatoie.md](../riferimenti/scorciatoie.md) (già aggiornato: controllare che coincida).
- **Passi**:
  1. **Colonne dichiarate**: ogni campo di `VH.fieldsAll()` ha `type` e uno tra `edit` (T-54) e `ro: '<motivo>'` (es. "calcolato dalla schedulazione", "si cambia dalle righe di costo"): nessun campo resta senza. Una cella in sola lettura ha un fondo appena diverso (`--head`) e, a `F2` o al doppio clic, mostra il motivo in un messaggio invece di restare muta. Controlla una per una le colonne oggi modificabili (nome, codice, durate, date reali, percentuale, WBS, calendario, vincolo, codici, campi personalizzati, Predecessori): ognuna accetta un valore valido e rifiuta con il motivo uno non valido.
  2. **Celle con il valore vero**: ogni cella di una tabella con dati ha `data-k` (chiave della colonna), `data-t` (tipo: `num`, `int`, `giorni`, `eur`, `pct`, `data`, `testo`) e `data-v` (valore non formattato: numero con il punto, data ISO, testo). Nel Programma li scrive `tableHtml` leggendo `type` dai campi di `VH.fieldsAll()` (aggiungi `type` a ogni campo); nelle altre viste li scrive `UI.table` quando la colonna dichiara `type` (aggiungilo alle colonne numeriche e di data di Costi, Risorse, Struttura, Avanzamento, Controllo). La tabella ha `data-grid="<nome>"`.
  3. Crea `js/cellsel.js` con `M.CellSel = { attach(el), get(), values(), clear(), copyText(), paste(testo) }`. Stato in `S.ui.range = { grid, anchor: { id, k }, cells: [ { id, k } ] }` (`cells` nell'ordine in cui sono state selezionate). La selezione si disegna aggiungendo la classe `selc` alle celle, senza ridisegnare la pagina; a ogni cambio emette `'range'` (lo ascolta la barra di stato, T-99).
  4. **Selezionare**: clic = cella attiva (T-54); trascinamento = rettangolo; `Maiusc+clic` e `Maiusc+frecce` estendono dal punto di ancoraggio; `Ctrl+clic` aggiunge o toglie singole celle; `Ctrl+Spazio` tutta la colonna, `Maiusc+Spazio` tutta la riga; `Esc` torna alla sola cella attiva. Nelle tabelle la selezione del testo del browser è spenta (`user-select: none` su `[data-grid]`): copia e incolla passano da qui. Il trascinamento parte solo dopo 4 px, come i gesti (T-46). Con il disegno delle sole righe visibili (T-57) l'intervallo vive nello stato, non nel DOM: le righe che entrano in vista ricevono la classe `selc`, e copia, incolla e calcoli lavorano anche sulle righe non disegnate.
  5. **Convivenza con le righe selezionate** (T-55): `Ctrl+clic` e `Maiusc+clic` sulla cella del codice o sull'intestazione di riga selezionano righe (`S.ui.multi`); sulle altre celle selezionano celle. Selezionare righe svuota `S.ui.range` e viceversa.
  6. **Copia** (`Ctrl+C`, azione `copy`, e voce "Copia" del menu contestuale): con un rettangolo scrive negli appunti testo separato da tabulazioni e a capo; con celle sparse un valore per riga. Si usa l'evento `copy` con `clipboardData.setData('text/plain', ...)`, che funziona anche dalla versione portable. Formato dei valori, uguale in tutta l'app: numeri con la virgola e due decimali senza punto delle migliaia (`1234,50`); conteggi e giorni interi; percentuali come numero (`45,00`); date `gg/mm/aaaa`; testo senza tabulazioni né a capo. Voce di menu "Copia con intestazioni" aggiunge la prima riga con i nomi delle colonne. Anche la copia delle righe selezionate (T-55) passa a questo formato.
  7. **Incolla** (`Ctrl+V`, azione `paste`): il testo degli appunti si divide in righe e colonne e riempie a partire dalla cella attiva; un solo valore incollato su più celle selezionate le riempie tutte. Ogni valore passa da `M.Views.detail.applyField` (T-54): accetta numeri con virgola o punto e con o senza punto delle migliaia, date `gg/mm/aa` e `gg/mm/aaaa`. Una sola `S.mutate` con `origin: 'incolla'` e `label: 'Incolla N celle'`. Le celle in sola lettura e i valori rifiutati non fermano l'incolla: il messaggio finale dice "Incollate 10 celle, 2 saltate" con "Dettagli" (cella e motivo) e "Annulla".
  8. L'incolla di righe nuove resta quello di oggi (`M.Paste`): si usa quando la cella attiva è nella riga rapida (T-55) o dal pulsante "Incolla da Excel".
  9. **Canc** su un intervallo: svuota le celle modificabili che possono restare vuote (date reali, vincolo, codici, campi personalizzati); le altre restano. Una sola `S.mutate`.
  10. Nelle tabelle fuori dal Programma, per ora, selezione e copia valgono ovunque; incolla e Canc solo dove la vista ha già la modifica sul posto (le altre arrivano con T-85).
  11. Test `28-intervallo.js`: selezionando da codice 6 celle di durata, `M.CellSel.copyText()` restituisce 6 righe con i numeri nel formato del passo 6; `paste('10\n12')` su due celle di durata cambia `od` di due attività con una sola immissione; l'incolla su una cella con `ro` la salta e la riporta nei dettagli; ogni campo di `VH.fieldsAll()` ha `type` e uno tra `edit` e `ro`; ogni colonna visibile del Programma produce `data-t` e `data-v` in ogni riga di attività.
- **Non fare**: non usare `document.execCommand`; non aprire finestre di conferma per l'incolla (si annulla).
- **Verifica**: test superati; copia di un rettangolo di 3 colonne e 5 righe incollato in Excel: numeri sommabili e date riconosciute; un intervallo copiato da Excel incollato sulle durate.
- **Commit**: `Aggiunge la selezione di intervalli di celle con copia e incolla`.

## T-99 Barra di stato con i calcoli sulla selezione

- **Backlog**: TAB-05.
- **Obiettivo**: una riga sottile, fissa in fondo allo schermo e presente in ogni schermata, mostra somma, media e altri calcoli delle celle selezionate, permette calcoli liberi tra numeri e tra date e fa copiare il risultato per incollarlo nelle celle o altrove.
- **Prima leggi**: `js/cellsel.js` (T-98); in `js/app.js` `App.render` e la struttura di `#app`; `js/calendar.js` (`between`, `add`, `nextWork`); `js/keys.js`; `js/panels.js` (aggancio in basso, T-26).
- **File**: crea `js/statusbar.js`, `js/calc.js`, `tools/test/casi/29-barra-stato.js`; modifica `index.html`, `js/app.js`, `js/panels.js`, `js/keys.js`, `js/views/impostazioni.js`, `css/app.css`.
- **Passi**:
  1. **Posizione**: `<footer class="sbar" id="sbar">` alto 26 px (24 px in densità compatta), ultimo elemento di `#app`, sempre visibile: l'area di lavoro e i pannelli agganciati in basso finiscono sopra di lei; la barra della selezione di T-55 sta sopra. Si disegna una volta e si aggiorna da sola (regione di T-11), senza ridisegnare la pagina. Non compare nella vista telefono (vedi T-103) né nelle stampe.
  2. **Parte sinistra, stato**: codice del progetto aperto; nelle pagine con tabella "N righe" e, se c'è un filtro, "N di M"; nel Programma il nome del Focus attivo; la modalità di ricalcolo. Testo `--muted`, 12 px.
  3. **Parte destra, calcoli**: ascolta `'range'` (T-98) e il cambio di `S.ui.multi` (T-55: con più righe selezionate usa la colonna della cella attiva). Senza valori selezionati scrive "Seleziona più celle per vedere i calcoli". Con due o più valori mostra una fila di voci "Etichetta valore":
     - **numeri**: Conteggio, Somma, Media, Min, Max;
     - **percentuali**: Conteggio, Media, Min, Max (la somma non ha senso e non si mostra);
     - **date**: Conteggio, Prima, Ultima, Giorni di calendario (dalla prima all'ultima), Giorni lavorativi (stesso intervallo, con il calendario del progetto; il nome del calendario è nel suggerimento);
     - **una data e un numero**: "Data + N g lav." e "Data - N g lav." (con `Cal.add`);
     - **tipi diversi tra loro** (es. euro e giorni): solo Conteggio e la nota "unità diverse";
     - le celle di testo o vuote non contano; il Conteggio dice quante celle hanno un valore.
  4. **Altre operazioni**: il menu della barra (clic destro o il pulsante con i tre puntini) accende o spegne le voci mostrate: oltre a quelle del passo 3, Mediana, Differenza (il primo valore selezionato meno tutti gli altri), Prodotto, Rapporto (primo diviso secondo), Variazione % (dal primo al secondo). "Primo" e "secondo" seguono l'ordine di selezione (`S.ui.range.cells`). La scelta si ricorda in `S.pref('statusBar.items')`.
  5. **Campo di calcolo**: il pulsante "fx" nella barra, o il tasto `=` quando non si sta scrivendo (azione `calc`), apre nella barra un campo. Le celle selezionate ricevono una lettera nell'ordine di selezione (A, B, C... mostrata in un angolo della cella); cliccando un'altra cella mentre il campo è aperto la si aggiunge con la lettera successiva. Si scrive un'espressione e il risultato compare accanto mentre si scrive:
     - operatori `+ - * /` e parentesi; numeri con la virgola; `%` dopo un numero vale diviso cento;
     - date: `B - A` dà i giorni di calendario; `A + 10` e `A - 10` danno una data; una data scritta a mano si scrive `gg/mm/aaaa`;
     - funzioni: `SOMMA()`, `MEDIA()`, `MIN()`, `MAX()`, `CONTA()` (senza argomenti: tutte le celle selezionate), `GIORNI(A;B)`, `GIORNILAV(A;B)`, `DATALAV(A;n)` (data dopo n giorni lavorativi), `ARROTONDA(x;n)`, `ASS(x)`;
     - errori scritti in chiaro accanto al campo ("B non è un numero", "divisione per zero").
     `Invio` copia il risultato, `Esc` chiude il campo. Le ultime 5 espressioni si richiamano con la freccia in su (`S.pref('statusBar.recent')`).
  6. Crea `js/calc.js` con `M.Calc = { stats(valori), parse(testo), run(albero, celle, calendario) }`: un piccolo analizzatore scritto a mano (numeri, lettere, operatori, funzioni). Vietati `eval` e `new Function`.
  7. **Copiare il risultato**: il clic su una voce copia il suo valore negli appunti (`navigator.clipboard.writeText`, con ripiego su un campo nascosto e l'evento `copy`) e mostra "Copiato 1.234,50"; la voce copiata resta evidenziata come "risultato corrente". `Ctrl+Maiusc+C` (azione `copyResult`) copia il risultato corrente (la Somma, se non se n'è scelto un altro; per le date i Giorni lavorativi). Il formato copiato è quello di T-98, passo 6, così `Ctrl+V` su una cella modificabile lo accetta e in Excel resta un numero o una data. A schermo i valori usano `U.num` e `U.fd`.
  8. **Incollare nelle celle**: dopo una copia dalla barra, `Ctrl+V` sulla cella attiva segue le regole di T-98 (controlli, una immissione, Annulla). Nessun altro comando.
  9. Impostazioni › Interfaccia: "Barra di stato" con le caselle delle voci del passo 4 e "Mostra il campo di calcolo". La barra non si può nascondere.
  10. Accessibilità: la zona dei calcoli ha `role="status"` e `aria-live="polite"`, aggiornata al massimo una volta ogni 300 ms; ogni voce è un pulsante raggiungibile con Tab, con etichetta "Somma 1.234,50, premi per copiare".
  11. Test `29-barra-stato.js`: `M.Calc.stats([10, 20, 30])` dà somma 60,00, media 20,00, min 10,00, max 30,00; `parse('A-B*2')` con A = 10 e B = 3 dà 4,00; con A = 01/12/2026 e B = 15/12/2026, `B - A` dà 14 e `GIORNILAV(A;B)` il numero calcolato da `Cal.between` con il calendario del progetto dimostrativo; `A + 10` restituisce una data; `1/0` restituisce l'errore; selezionando 3 celle di durata la barra mostra Somma e Media corrette; il clic sulla Somma mette negli appunti il valore nel formato di T-98.
- **Non fare**: non mettere nella barra pulsanti di comando dell'app (salva, schedula...): è solo stato e calcoli.
- **Verifica**: test superati; immagini di tutte le pagine con la barra presente e nessun contenuto coperto, anche con il pannello dettagli agganciato in basso e a 1.280 x 720; somma di cinque costi copiata e incollata in una cella e in Excel.
- **Commit**: `Aggiunge la barra di stato con i calcoli sulla selezione`.

## T-105 Protezione dei dati nel browser

- **Backlog**: BAS-11.
- **Obiettivo**: il browser non cancella i dati di meridian per fare spazio, e chi non fa un backup da tempo viene avvisato.
- **Prima leggi**: `js/storage.js` (T-05); in `js/views/admin.js` Dati e backup; in `js/app.js` la campanella (T-31).
- **File**: modifica `js/storage.js`, `js/app.js`, `js/views/admin.js`, `js/views/impostazioni.js`; crea `tools/test/casi/32-protezione.js`.
- **Passi**:
  1. All'avvio, dopo il primo salvataggio riuscito, `M.Storage.protect()` chiede l'archiviazione persistente (`navigator.storage.persist()`, se esiste) e ricorda l'esito; non chiede di nuovo se è già concessa. Nessun messaggio se viene concessa.
  2. Amministrazione › Dati e backup mostra: "Archiviazione protetta: sì o no" (con "Richiedi di nuovo" se no e una riga che spiega che installare l'app aiuta), spazio usato e disponibile (`navigator.storage.estimate()`, in MB con due decimali), data dell'ultimo backup esportato (`db.meta.lastBackupAt`, scritta a ogni export del backup).
  3. **Promemoria**: se l'ultimo backup ha più di 14 giorni (o non c'è) e nel frattempo ci sono state immissioni, la campanella mostra "Backup consigliato" con il pulsante "Esporta ora". L'intervallo si sceglie in Impostazioni › Interfaccia (7, 14, 30 giorni, mai).
  4. Sopra l'80% dello spazio disponibile, avviso nella campanella con il collegamento a Dati e backup.
  5. Test: senza backup e con un'immissione, `App.pending` contiene il promemoria; dopo l'export sparisce; con `navigator.storage.persist` assente non ci sono errori.
- **Verifica**: test superati; la pagina Dati e backup mostra i tre valori.
- **Commit**: `Protegge i dati nel browser e ricorda il backup`.

**Fine della revisione**: `python3 tools/build.py`, verifiche comuni, test, commit `Revisione dopo la fase 5`.
