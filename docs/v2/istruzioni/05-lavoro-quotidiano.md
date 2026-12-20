# 05 - Fase 4, lavoro quotidiano (T-33 ... T-45)

Navigazione, annullamento, cronologia, ricerca, Focus, menu contestuali, collegamenti tra schermate, lessico.

## T-33 Indietro e Avanti

- **Backlog**: CRO-01.
- **Obiettivo**: Indietro e Avanti riportano alla schermata precedente con attività selezionata, Focus e scorrimento, senza toccare i dati.
- **Prima leggi**: `js/router.js`, `js/app.js` (`go`, ascoltatore `hashchange`, `saveScroll`, `restoreScroll`).
- **File**: modifica `js/app.js`, `css/app.css`.
- **Passi**:
  1. Prima di ogni cambio di indirizzo fatto da `App.go`, salva lo stato della schermata che si lascia con `history.replaceState({ idx, sel: S.ui.sel, focusId: S.ui.focusId, scroll: App.saveScroll(), title }, '', location.hash)`; poi cambia l'indirizzo (nuova voce della cronologia del browser) con `idx + 1`.
  2. Su `popstate` e `hashchange` leggi `history.state`: se c'è, ripristina selezione, Focus e scorrimento dopo il disegno.
  3. Tieni in `sessionStorage` (`meridian.nav`) l'elenco `{ idx, title }` delle voci, per sapere se esiste un Avanti e per i suggerimenti.
  4. Azioni `back` (`Alt+←`) e `forward` (`Alt+→`): `history.back()` e `history.forward()`. I tasti laterali del mouse e i pulsanti del browser funzionano già da soli.
  5. In cima a ogni pagina, prima del titolo, due frecce dritte (icone `left` e `right`) con suggerimento "Indietro: <titolo> (Alt+←)" e "Avanti: <titolo> (Alt+→)"; la freccia senza destinazione è grigia. Accanto, il percorso cliccabile (es. `Progetto aperto › Programma › Gantt`): ogni livello porta alla sua pagina.
  6. Le frecce di navigazione non stanno mai vicino ai pulsanti Annulla e Ripeti.
- **Verifica**: Gantt con A1030 selezionata → Costi → Indietro: torna al Gantt con A1030 selezionata e lo stesso scorrimento; il pulsante del browser fa lo stesso.
- **Commit**: `Aggiunge Indietro e Avanti con il percorso della pagina`.

## T-34 Annulla e Ripeti a più livelli

- **Backlog**: CRO-02.
- **Obiettivo**: Annulla e Ripeti funzionano anche in anteprima, a più livelli, e dicono quale immissione annullano.
- **Prima leggi**: `js/store.js` (`mutate`, `undoLast`, `f9`, `confirmPreview`); il registro di T-12.
- **File**: modifica `js/store.js`, `js/app.js`; crea `tools/test/casi/10-annulla.js`.
- **Passi**:
  1. Ogni voce delle pile `S.undo` e `S.redo` diventa `{ label, logId, snap }`, dove `snap` è il testo JSON del progetto prima della modifica, `label` e `logId` quelli dell'immissione registrata da T-12. Massimo 40 voci.
  2. In anteprima le pile lavorano sulla copia in anteprima (`preview.work`), non annullano più tutta l'anteprima: un solo passo indietro. Annullare tutta l'anteprima resta il pulsante "Annulla anteprima" della banda.
  3. Estendi `UI.toast(msg, tipo, o)` in `js/ui.js`: con `o.action = { label, run }` il messaggio ha un pulsante che esegue `run` e resta visibile 6 secondi.
  4. `S.undoLast()` ripristina `snap`, sposta la voce in `redo`, aggiunge al registro un'immissione con `origin: 'annulla'` e i cambiamenti invertiti, mostra il messaggio "Annullato: <label>" con il pulsante "Ripeti". `S.redoLast()` fa l'inverso con `origin: 'ripeti'`.
  5. Una nuova modifica svuota `redo`. `f9` e `confirmPreview` svuotano entrambe le pile: si annulla solo fino all'ultima versione confermata (oltre si usa Ripristina versione, T-36).
  6. Barra superiore: gruppo con le frecce curve `undo` e `redo`; suggerimento "Annulla: <label> (Ctrl+Z)" e "Ripeti: <label> (Ctrl+Y)"; pulsante grigio se la pila è vuota.
  7. Registra l'azione `redo` (`Ctrl+y` e `Ctrl+Maiusc+z`).
  8. Aggiungi `annulla` e `ripeti` all'elenco delle origini in [modello-dati.md](../riferimenti/modello-dati.md).
  9. Test: tre modifiche, tre Annulla, il progetto torna uguale all'inizio; un Ripeti rifà l'ultima annullata; dopo `S.f9()` la pila è vuota.
- **Verifica**: test superati; in anteprima Ctrl+Z annulla una modifica alla volta.
- **Commit**: `Rende Annulla e Ripeti a più livelli con il nome dell'azione`.

## T-35 Pannello Cronologia delle immissioni

- **Backlog**: CRO-03.
- **Obiettivo**: un pannello mostra tutte le immissioni del progetto, filtrabili, con Vai, Annulla fino a qui ed export.
- **Prima leggi**: nel mock la funzione `histSec`; [modello-dati.md](../riferimenti/modello-dati.md) sezione 4; `js/panels.js`.
- **File**: crea `js/views/cronologia.js`; modifica `index.html`, `js/app.js`, `css/app.css`.
- **Passi**:
  1. Registra il pannello `history`, titolo "Cronologia", disponibile in tutte le pagine di un progetto; predefinito a destra, non fissato, 380 px. Si apre con l'icona orologio della barra superiore e con `Ctrl+Maiusc+H` (azione `history`).
  2. Filtri in alto: Tutte, Mie, "Versione" (menu con le versioni: mostra le immissioni fatte sulla versione precedente, cioè "cosa ha portato a questa versione"), "Solo l'attività selezionata", campo di ricerca nel testo.
  3. Elenco dal più recente: ora (solo ora se di oggi, altrimenti `U.fts`), iniziali dell'autore, oggetto (codice in carattere a spaziatura fissa e nome), cambiamento (valore prima barrato → valore dopo), etichetta dell'origine. Tra un gruppo e l'altro la riga della versione: "Versione N confermata da <autore> alle <ora> - <nota>".
  4. Al passaggio del mouse su una voce: "Vai" (seleziona l'oggetto con `M.Links.open` se T-42 è fatto, altrimenti `M.Views.attivita.select`) e "Annulla fino a qui": annulla in ordine dalla più recente fino a quella voce inclusa, usando `logId` delle voci della pila di T-34; se la voce non è più nella pila (più vecchia di 40 passi o di una versione confermata) il pulsante è grigio con il motivo.
  5. In fondo: numero di immissioni di oggi ed "Esporta in Excel" (colonne Data, Ora, Utente, Versione, Oggetto, Campo, Prima, Dopo, Origine) con `M.Zip.xlsx`.
- **Verifica**: dopo 5 modifiche diverse il pannello le mostra; "Annulla fino a qui" sulla terza annulla le ultime tre; l'export si apre in Excel.
- **Commit**: `Aggiunge il pannello Cronologia delle immissioni`.

## T-36 Versioni complete e ripristino

- **Backlog**: CRO-04.
- **Obiettivo**: ogni versione conserva il progetto completo; una versione passata si riapre come copia; la nota di versione si può rendere obbligatoria.
- **Prima leggi**: `js/store.js` (`f9`, `confirmPreview`, `copyProject`); in `js/demo.js` `snapOf` e `strip`; in `js/views/schedula.js` lo storico delle versioni.
- **File**: modifica `js/store.js`, `js/views/schedula.js`, `js/views/admin.js`.
- **Passi**:
  1. A ogni nuova versione salva, oltre a `snap`, `full`: copia del progetto senza `sched`, `versions` e `log` (usa `M.Demo.strip` se fa questo, altrimenti una funzione nuova `S.stripForVersion(p)`).
  2. Nello storico delle versioni e nel menu della riga di versione della Cronologia: "Ripristina come copia". Crea con `S.copyProject` un progetto nel nodo BKG chiamato `<codice> - versione N`, e lo apre. Le versioni senza `full` (create prima di questo task) hanno il comando grigio con il motivo.
  3. In Amministrazione > Calcolo e regole: "Nota obbligatoria alla conferma" (sì o no). Se attiva, F9 chiede la nota con `UI.prompt` e la conferma dell'anteprima non procede senza nota.
- **Verifica**: F9 due volte con modifiche diverse, poi "Ripristina come copia" della prima: la copia ha i dati di allora.
- **Commit**: `Salva le versioni complete e permette di ripristinarle come copia`.

## T-37 Ricerca con Ctrl+F

- **Backlog**: RIC-01.
- **Obiettivo**: un campo unico nella barra superiore trova attività, tavole, risorse, Focus, progetti, pagine e comandi.
- **Prima leggi**: `js/keys.js` (azioni ed etichette); `js/router.js` (etichette delle pagine).
- **File**: crea `js/commands.js`, `js/views/ricerca.js`; modifica `index.html`, `js/app.js`, `css/app.css`.
- **Passi**:
  1. Crea `js/commands.js` con `M.Commands`: elenco di comandi `{ id, label, run, keys }` che comprende tutte le azioni di `M.Keys` e i comandi senza scorciatoia (Nuovo progetto, Nuova attività, Salva nuova baseline, Esporta catena, Monitora soglie, Copia datata in BKG, Apri impostazioni di ogni sezione).
  2. Campo nella barra superiore: "Cerca attività, Focus, pagine e comandi" con l'indicazione `Ctrl+F`. `Ctrl+F` (azione `search`) gli dà il focus.
  3. Mentre si scrive (attesa 120 ms) un riquadro sotto il campo mostra i risultati in gruppi, ognuno con al massimo 8 righe: Attività (codice o nome, nel progetto aperto), Progetti, Tavole, Risorse, Focus, Pagine, Comandi. Confronto senza maiuscole e senza accenti; prima chi comincia con il testo, poi chi lo contiene.
  4. Ogni comando mostra a destra la sua scorciatoia (`M.Keys.label`).
  5. Frecce su e giù per scegliere, Invio per eseguire, Esc per chiudere. Attività: apre `programma/gantt?att=<codice>`; progetto: lo apre; pagina: ci va; comando: lo esegue.
  6. Con il campo vuoto il riquadro mostra le ultime 5 ricerche (`S.pref('recent.searches')`).
  7. Nel Programma togli dalla barra degli strumenti il campo "Cerca ID o nome": la ricerca è una sola, in alto. Per restringere le righe a un testo resta il comando "Filtra le righe con questo testo" in fondo al riquadro dei risultati (crea una condizione `contiene` sul nome o sul codice nella bozza del Focus attivo; si toglie con "Ripristina").
- **Verifica**: "a1030" apre il Gantt su A1030; "cash" porta a Costi e ricavi › Cash flow; "baseline" mostra il comando "Salva nuova baseline".
- **Commit**: `Aggiunge la ricerca unica con Ctrl+F`.

## T-38 Vai a e Trova e sostituisci

- **Backlog**: RIC-02.
- **Obiettivo**: `Ctrl+G` porta a un'attività per codice; `Ctrl+H` sostituisce testo in nomi, codici e campi personalizzati, con anteprima.
- **Prima leggi**: `js/views/common.js` (`VH.fieldsAll`); `js/store.js` (`mutate`).
- **File**: modifica `js/views/attivita.js`, `js/commands.js`.
- **Passi**:
  1. **Vai a** (azione `goto`): finestra piccola con un campo "Codice attività" con suggerimenti; Invio seleziona, centra ed evidenzia l'attività nel Gantt.
  2. **Trova e sostituisci** (azione `replace`): campi Trova e Sostituisci con; dove (Nome, Codice attività, valori dei codici, campi personalizzati di testo); ambito (Tutte, Focus attivo, Selezione); Maiuscole e minuscole; Parola intera.
  3. "Anteprima" elenca ogni sostituzione (attività, campo, prima → dopo) con una casella per riga, tutte spuntate.
  4. "Sostituisci" applica le righe spuntate in una sola `S.mutate` con `origin: 'sostituisci'` e `label: "Sostituisci '<trova>' con '<sostituisci>' (N)"`. Rifiuta le sostituzioni che creano codici attività doppi e lo dice nell'anteprima.
- **Verifica**: sostituendo "Impianti" con "Impianti tecnologici" nei nomi, l'anteprima mostra 2 righe e la Cronologia un'immissione sola; Ctrl+Z la annulla tutta.
- **Commit**: `Aggiunge Vai a e Trova e sostituisci`.

## T-39 Focus: modello e Focus predefiniti

- **Backlog**: FOC-01.
- **Obiettivo**: le viste del Gantt diventano Focus (filtro, gruppi, ordinamento, colonne, larghezze, scala del tempo, opzioni del Gantt), con quelli predefiniti.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) sezioni 7 e 8; in `js/views/attivita.js` `layout`, `cols`, `FILTERS`, `buildRows`, le azioni `layoutSel`, `filterSel`, `groupSel`, `zoomSel`, `tgl`; `js/views/common.js` (`VH.fieldsAll`).
- **File**: crea `js/focus.js`; modifica `index.html`, `js/views/attivita.js`, `js/views/mobile.js`; crea `tools/test/casi/11-focus.js`.
- **Passi**:
  1. Crea `js/focus.js` con `M.Focus = { BUILTIN, list, get, active, effective, apply, setDraft, clearDraft, match }`.
  2. `BUILTIN` (sola lettura, si possono duplicare): Programma completo (tutto, gruppi per WBS, colonne di oggi, scala Mesi, baseline sì); Percorso critico (critiche); Look-ahead 2 settimane e Look-ahead 4 settimane (attività non finite che si sovrappongono ai 14 o 28 giorni dopo la data date, scala Settimane); In corso; Prossimi 60 giorni; Con avvisi del log (attività citate negli avvisi dell'ultima schedulazione); Modificate da me (attività con immissioni dell'utente dalla versione confermata); Spostate dall'anteprima (solo in anteprima, attività in `S.previewDiff().moved`); Con tavole revisionate (il filtro `drawchg` di oggi).
  3. `list(p)`: predefiniti, poi globali (`db.focusGlobal`), di progetto (`p.focus`), personali (`S.pref('focusPersonal')`), nell'ordine di `S.pref('focusOrder')`.
  4. `match(focus, ctx, a)` applica le condizioni con gli operatori di [modello-dati.md](../riferimenti/modello-dati.md) sezione 7, leggendo i valori con `VH.fieldsAll()[campo].get(ctx, a)`.
  5. `effective()`: il Focus attivo (`S.ui.focusId`, predefinito "Programma completo") con sopra le modifiche non salvate (`S.ui.focusDraft`).
  6. In `js/views/attivita.js` filtro, raggruppamento, ordinamento, colonne, scala del tempo e opzioni del Gantt si leggono solo da `M.Focus.effective()`. Le scelte rapide di oggi (filtri dei percorsi critici, delle tavole, ordinamento cliccando l'intestazione) scrivono nel Focus attivo con `setDraft`.
  7. Conversione dei layout: all'apertura di un progetto con `layouts` non vuoto, ogni layout diventa un Focus di progetto con le sue colonne, il gruppo e il filtro; `layouts` si svuota; si registra un'immissione con `origin: 'import'`.
  8. Test: il Focus "Percorso critico" sui dati dimostrativi restituisce le attività con `crit`; una condizione `tf <= 0` con logica E e `pct < 100` restituisce le stesse attività calcolate a mano.
- **Verifica**: il Gantt si vede come prima con "Programma completo"; cambiare Focus da console (`M.Focus.apply('lookahead4')`) mostra le 4 settimane a scala Settimane.
- **Commit**: `Introduce i Focus al posto di layout e filtri`.

## T-40 Barra dei Focus e Programma compatto

- **Backlog**: FOC-02, FOC-03.
- **Obiettivo**: i Focus si scelgono, salvano, modificano, duplicano, eliminano e riordinano da una riga sopra il Gantt; tutti i comandi del Programma stanno in una sola riga di pulsanti piccoli; Focus e Percorsi critici sono due righe distinte, chiuse quando si apre la pagina ed espandibili, così il Gantt ha più spazio.
- **Prima leggi**: nel mock la riga `.m-lens` (nel mock si chiama ancora "Lenti": il nome giusto è Focus); `js/focus.js`; in `js/views/attivita.js` il disegno della barra degli strumenti e della riga "Percorsi critici".
- **File**: modifica `js/views/attivita.js`, `js/focus.js`, `css/app.css`, `tools/verifica.js`.
- **Passi**:
  1. **Tre fasce sopra il Gantt**, in quest'ordine, tutte dentro la stessa scheda della tabella: barra degli strumenti (una riga, 36 px), riga Focus (28 px da chiusa), riga Percorsi critici (28 px da chiusa). In tutto al massimo 92 px con le due righe chiuse.
  2. **Barra degli strumenti**, una riga sola di pulsanti piccoli (`btn sm`, 28 px; sotto i 1.280 px di larghezza solo icona con suggerimento): a sinistra "+ Attività", "Incolla da Excel"; al centro, solo se il Focus attivo ha modifiche non salvate, "Salva" e "Ripristina"; a destra "Traccia", il menu "Visualizza" (baseline, legami, linea di avanzamento, scala del tempo, colonne, raggruppa: modificano il Focus attivo come bozza) e il menu con i tre puntini (Esporta la vista, Stampa, Stile delle barre dopo T-52). Se la larghezza non basta, i pulsanti in eccesso finiscono nel menu con i tre puntini: la barra non va mai a capo.
  3. **Riga Focus, chiusa** (stato predefinito): etichetta "Focus", il pulsante del Focus attivo (pallino del suo colore e nome, evidenziato con `--on-bg` e `--on-fg`, più un pallino se ha modifiche non salvate), poi il contatore "+N" degli altri e la freccia per espandere. Il clic sul Focus attivo apre un elenco a discesa con tutti i Focus, per cambiare senza espandere.
  4. **Riga Focus, aperta**: un pulsante per ogni Focus, su più righe se serve, e in fondo "+ Salva focus": finestra con nome, colore (le serie `--c-1` ... `--c-6` e `--accent`), ambito (Personale; Di progetto e Globale solo con il permesso `schedule`).
  5. **Riga Percorsi critici, chiusa** (stato predefinito): etichetta "Percorsi critici: N", la scelta attiva (es. "Tutti" o "P1") e la freccia. **Aperta**: i pulsanti di oggi (P1, P2..., Sub-critiche con la soglia, Criterio) con i loro numeri. Cliccare un percorso continua a scrivere nella bozza del Focus attivo (T-39).
  6. Lo stato aperto o chiuso delle due righe si ricorda per utente in `S.pref('programma.focusOpen')` e `S.pref('programma.critOpen')`, tutti e due `false` la prima volta. La freccia ha `aria-expanded`; aprire o chiudere ridisegna solo la fascia (T-11) e il Gantt si adatta in altezza.
  7. Ogni pulsante di Focus ha un menu (tre puntini e, dopo T-41, clic destro): Modifica, Duplica, Rinomina, Ambito, Elimina (con Annulla nel messaggio). Un Focus predefinito non si modifica: "Modifica" crea una copia personale e la apre.
  8. Editor del Focus (finestra larga): nome, colore; condizioni (campo, operatore, valore; aggiungi o togli; logica E oppure O); raggruppa per; ordina per; colonne (caselle con ordine trascinabile); scala del tempo; opzioni del Gantt (baseline, legami, linea di avanzamento, giorni non lavorativi, etichette, altezza delle righe).
  9. Nella riga aperta i pulsanti si riordinano trascinandoli (`S.pref('focusOrder')`); `Alt+1` ... `Alt+9` (azioni `focus1` ... `focus9`) attivano i primi nove anche a riga chiusa.
  10. Togli dalla barra degli strumenti i comandi Layout, Colonne, Filtro, Raggruppa, la scelta della scala e i pulsanti Baseline, Legami, Linea di avanzamento, e i pulsanti Gantt e Reticolo (ora sono sottopagine). La legenda sotto il Gantt diventa un pulsante "Legenda" nel menu "Visualizza" (riquadro a comparsa), così anche quella riga torna al Gantt.
  11. In `tools/verifica.js` aggiungi il controllo: nella pagina `programma/gantt` a 1.280 x 720, con le due righe chiuse, la prima riga della tabella comincia entro 170 px dal bordo superiore della finestra; con una riga aperta il Gantt resta visibile per almeno 300 px di altezza.
- **Verifica**: il controllo del passo 11 passa; crea un Focus "Cantiere MR" con le critiche in corso, riavvia, attivalo con Alt+N; modifica un predefinito: nasce la copia personale; apri la riga Focus, riavvia: resta aperta; immagini a 1.280 x 720 e a 1.440 x 900 con righe chiuse e aperte.
- **Commit**: `Aggiunge la barra dei Focus e rende compatto il Programma`.

## T-41 Menu contestuale comune

- **Backlog**: MEN-01.
- **Obiettivo**: un solo meccanismo per i menu del clic destro, da tastiera e da tocco prolungato.
- **Prima leggi**: [menu-contestuali.md](../riferimenti/menu-contestuali.md) (introduzione e sezione 4, riga Barra laterale); `js/ui.js` (`popover`).
- **File**: crea `js/ctx.js`; modifica `index.html`, `js/ui.js`, `js/app.js`, `js/nav.js`, `css/app.css`.
- **Passi**:
  1. In `js/ui.js` aggiungi `UI.contextMenu(x, y, voci)`. Ogni voce: `{ label, icon, action (codice di M.Keys, per mostrarne la scorciatoia), run, disabled, reason, sub: [voci], sep: true }`. Il menu resta dentro la finestra, si chiude con Esc, clic fuori o scorrimento; frecce su e giù, Invio, freccia destra apre il sottomenu.
  2. Crea `js/ctx.js` con `M.Ctx.register(tipo, function (el, ev) { return voci; })`.
  3. Un solo ascoltatore `contextmenu` (in `js/ctx.js`): cerca l'elemento più vicino con `data-ctx`; se il tipo è registrato apre il menu e blocca quello del browser; altrimenti lascia quello del browser (es. nei campi di testo).
  4. `Maiusc+F10` (azione `contextMenu`) apre il menu dell'elemento con il focus, sotto l'elemento.
  5. Tocco prolungato: su `pointerdown` con `pointerType === 'touch'` parte un timer di 500 ms, annullato se il dito si muove più di 8 px o si alza prima.
  6. Le voci non permesse dal ruolo sono grigie con il motivo come suggerimento.
  7. Primo uso: voci della barra laterale (Aggiungi ai Preferiti o Togli, Sposta su, Sposta giù, Apri in una nuova finestra).
- **Verifica**: clic destro su una voce della barra laterale apre il menu, Esc lo chiude; in un campo di testo resta il menu del browser.
- **Commit**: `Aggiunge il menu contestuale comune`.

## T-42 "Apri in..." con evidenziazione

- **Backlog**: MEN-02.
- **Obiettivo**: dal menu di un oggetto si apre un'altra schermata, dove l'oggetto è selezionato, centrato ed evidenziato.
- **Prima leggi**: [menu-contestuali.md](../riferimenti/menu-contestuali.md) sezione 1; `js/ctx.js`; `js/router.js`.
- **File**: crea `js/links.js`; modifica `index.html`, `js/app.js`, `css/app.css` e le viste che mostrano gli oggetti della tabella (`attivita.js`, `reticolo.js`, `avanzamento.js`, `costi.js`, `risorse.js`, `struttura.js`, `controllo.js`, `portafoglio.js`, `schedula.js`).
- **Passi**:
  1. Crea `js/links.js` con `M.Links = { register, targets, open, reveal, onReveal }`. `register(tipo, destinazioni)`, ogni destinazione `{ id, label, route(oggetto) → { mod, sub, params }, when(oggetto) }`.
  2. Registra tutte le destinazioni della tabella della sezione 1.
  3. `open(tipo, id, idDestinazione, { newWindow })`: va all'indirizzo (con `App.go`) e, finito il disegno, chiama `reveal(tipo, id)`. Con `newWindow` apre l'indirizzo in una seconda finestra dell'app (`window.open(..., 'meridian-2')`).
  4. `onReveal(modulo, funzione)`: ogni vista registra come trovare l'elemento di un oggetto (es. Gantt: la riga `tr[data-id]` e la barra). `reveal` seleziona l'oggetto (per le attività con `M.Views.attivita.select`), lo porta al centro (`scrollIntoView({ block: 'center' })`) e aggiunge per 2 secondi la classe `flash` (contorno `--bar` e fondo `--sel` che sfuma).
  5. Ogni oggetto delle tabelle ha `data-ctx="<tipo>"` e `data-id`. Il menu di ogni tipo contiene il sottomenu "Apri in..." con le destinazioni valide. Ctrl+clic su una destinazione apre nella seconda finestra.
  6. Le azioni di oggi `selAct` con `data-r` diventano `M.Links.open`.
- **Verifica**: da Costi e ricavi, clic destro su una riga dell'attività A1020 → "Apri in Gantt": il Gantt mostra A1020 al centro, evidenziata; Indietro torna a Costi e ricavi.
- **Commit**: `Aggiunge i collegamenti Apri in con evidenziazione`.

## T-43 Numeri e KPI cliccabili

- **Backlog**: MEN-02.
- **Obiettivo**: ogni KPI e ogni totale apre l'elenco che lo genera.
- **Prima leggi**: `js/views/portafoglio.js`, `js/views/controllo.js`, `js/views/costi.js`, `js/views/risorse.js`; `js/focus.js` (`setDraft`).
- **File**: modifica le quattro viste, `js/links.js`, `css/app.css`.
- **Passi**:
  1. Un "Focus temporaneo" è una bozza con nome "Da <origine>" e un pulsante ✕ nella barra dei Focus che lo toglie.
  2. Collegamenti: scostamento sulla fine del Portafoglio → Gantt del progetto con Focus "Percorso critico"; SPI → Gantt con Focus temporaneo "In ritardo sulla baseline" (fine prevista oltre la fine di baseline); CPI → Costi e ricavi per WBS ordinato per CPI crescente; EAC → Costi e ricavi › Sintesi; riga di aggregazione per WBS, impresa o materiale → Gantt con Focus temporaneo su quel valore; sovrallocazione in Risorse → Gantt con le attività di quella risorsa in quel periodo; contatori di Avanzamento → `avanzamento/inserimento` filtrato.
  3. I numeri cliccabili hanno cursore a mano, sottolineatura al passaggio del mouse e il suggerimento "Mostra l'elenco".
- **Verifica**: ogni collegamento del passo 2 apre la schermata giusta e Indietro torna.
- **Commit**: `Rende cliccabili KPI e totali`.

## T-44 Lessico: registro dei termini

- **Backlog**: LES-01, LES-02.
- **Obiettivo**: ogni termine passa da una funzione che restituisce l'etichetta del lessico del progetto.
- **Prima leggi**: [lessico.md](../riferimenti/lessico.md).
- **File**: crea `js/lexicon.js`; modifica `index.html`; crea `tools/test/casi/12-lessico.js`.
- **Passi**:
  1. Crea `js/lexicon.js` (dopo `js/store.js`) con `M.Lex.TERMS`: per ogni chiave di [lessico.md](../riferimenti/lessico.md) `{ pm: [breve, esteso], cos: [breve, esteso] }`. Se la tabella ha una sola forma, breve ed esteso coincidono.
  2. `M.L(chiave, forma)`: `forma` è `'breve'` (predefinita) o `'esteso'`. Legge `S.P().lexicon`: prima `custom[chiave]` (testo oppure `[breve, esteso]`), poi `TERMS[chiave][base]`. Chiave sconosciuta: restituisce la chiave tra parentesi quadre e scrive un avviso in console.
  3. `M.Lex.set(progetto, base, custom)` cambia il lessico con `S.mutate` (`cap: 'structure'`, `affects: false`).
  4. Test: con `base: 'cos'` `M.L('ac')` vale "Consuntivo costi"; con `custom: { ac: 'Spese' }` vale "Spese"; con `base: 'pm'` `M.L('spi')` vale "SPI" e `M.L('spi', 'esteso')` "Indice di performance della schedulazione".
- **Verifica**: test superati.
- **Commit**: `Aggiunge il registro del lessico`.

## T-45 Lessico applicato e Impostazioni > Lessico

- **Backlog**: LES-02.
- **Obiettivo**: tutte le etichette, le esportazioni e le stampe usano il lessico del progetto; i termini in inglese presi da altri programmi spariscono.
- **Prima leggi**: [lessico.md](../riferimenti/lessico.md); `js/views/common.js` (`F`, etichette dei campi); `js/info.js` (`EVI`); `js/views/detail.js`.
- **File**: `js/views/common.js`, `js/info.js`, `js/views/detail.js`, `js/views/attivita.js`, `js/views/controllo.js`, `js/views/costi.js`, `js/views/avanzamento.js`, `js/views/schedula.js`, `js/views/struttura.js`, `js/views/portafoglio.js`, `js/views/mobile.js`, `js/views/scambio.js` (solo intestazioni Excel e CSV), `js/views/impostazioni.js`.
- **Passi**:
  1. Cerca e sostituisci con `M.L(...)` le etichette che corrispondono a una chiave. Le etichette dei campi in `VH.fieldsAll()` diventano funzioni (`label` e `short` calcolati al momento) o si leggono con un aiuto `VH.label(campo)`.
  2. Elenco dei testi in inglese da eliminare (cercali uno per uno con `grep -n`): Original, Actual, Remaining, At completion, Physical, Started, Finished, Budgeted, Units/Time, i valori di `CPM.CSTR` e `CPM.TYPES` (es. Start On or After diventa "Inizio non prima del", Task Dependent "Legata alle attività"), Retained Logic, Progress Override, Actual Dates, Longest Path, Level of Effort, Task Dependent, Resource Dependent, WBS Summary, Must finish by, Planned start, Fixed Duration and Units/Time, Fixed Duration and Units, Fixed Units/Time, Fixed Units, Price/Unit, Financial periods, Project, Primary, Secondary, Tertiary, Mitigate, Accept, Exploit. Ognuno diventa il termine italiano della tabella o, se non c'è, un italiano semplice aggiunto a [lessico.md](../riferimenti/lessico.md) e a `js/lexicon.js` nello stesso commit (es. ruoli della baseline: Di progetto, Primaria, Secondaria, Terziaria; risposte ai rischi: Mitigare, Accettare, Sfruttare).
  3. Formule nelle icone i degli indici: scritte con le forme brevi del lessico (es. "Indice di avanzamento = Lavoro eseguito a budget / Lavoro programmato a budget").
  4. Intestazioni delle esportazioni Excel e CSV della vista: dal lessico. I formati XER, PMXML e MSPDI restano con i loro campi tecnici.
  5. **Impostazioni > Lessico**: scelta Project management o Costruzioni; tabella di tutti i termini (chiave nascosta, forma breve ed estesa del lessico scelto, campo per personalizzare); "Ripristina" per riga e per tutto; avviso "Vale per il progetto <codice>"; modificabile solo con il permesso `structure`. Pulsante "Usa questo lessico per i nuovi progetti" (salva `db.settings.defaultLexicon`, usato da Nuovo progetto e dalla migrazione dei progetti nuovi).
  6. Le copie di un progetto ereditano il lessico.
- **Non fare**: non tradurre i codici dei formati di scambio né i nomi delle funzioni.
- **Verifica**: con il lessico Costruzioni, Gantt, pannello dettagli, Controllo e un export Excel mostrano i termini da costruzioni; `grep -n "Retained Logic\|Progress Override\|Physical" js -r` non trova testi visibili.
- **Commit**: `Applica il lessico a tutta l'app`.

**Fine della fase 4**: `python3 tools/build.py`, verifiche comuni, commit `Fase 4: lavoro quotidiano`.
