# 04 - Fase 3, disposizione (T-22 ... T-32)

Barra laterale nuova, pannelli agganciabili, barra superiore, pagina Impostazioni. Riferimento visivo: [mock-prossima-versione.html](../../mock-prossima-versione.html), sezioni Interfaccia e Impostazioni.

## T-22 Barra laterale a riquadri

- **Backlog**: NAV-01.
- **Obiettivo**: la barra laterale ha tre riquadri (Lavori, Progetto aperto, Configurazione) con le voci nuove.
- **Prima leggi**: in `js/app.js` `NAV` e `App.rail`; `js/router.js`; nel mock gli stili `.m-side`, `.m-box`, `.m-boxh`, `.m-it`.
- **File**: crea `js/nav.js`; modifica `index.html`, `js/app.js`, `js/router.js`, `css/app.css`, `tools/pagine.json`.
- **Passi**:
  1. Crea `js/nav.js` (dopo `js/router.js`) con `M.Nav.BOXES`:
     - `lavori`, "Lavori": `portafoglio` (icona `grid`);
     - `progetto`, "Progetto aperto": `programma` (`bars`), `avanzamento` (`refresh`), `controllo` (`gauge`), `costi` "Costi e ricavi" (`euro`), `risorse` (`users`), `stampe` (`print`, nuova icona in `UI.ic`);
     - `config`, "Configurazione": `struttura` (`tree`), `scambio` "Scambio dati" (`exchange`), `amministrazione` (`cog`).
  2. In `js/router.js` aggiungi a ogni modulo e sottopagina l'etichetta (`label`) e il campo `ready`: `false` per le sottopagine che non hanno ancora una vista (`controllo/risultato`, `costi/ricavi`, `struttura/prezzi`, modulo `stampe`); i task che le creano mettono `ready: true`. Le voci con `ready: false` non compaiono.
  3. `App.rail` disegna i riquadri come nel mock: bordo, raggio 10 px, titolo maiuscolo piccolo con una freccia che comprime il riquadro (stato in `S.pref('sidebar.boxClosed')`, oggetto per id).
  4. Il contatore degli inserimenti da campo resta sulla voce Avanzamento, con colori `--accent` e `--accent-fg`.
  5. In fondo alla barra restano per ora "Modalità guida", "Esperto" e "Vista telefono" (li sposta T-32) e la scritta `meridian 2.0 - dati nel browser`.
  6. Il collegamento "Guida" resta in fondo, sopra la scritta.
  7. Aggiorna `tools/pagine.json` con i nuovi indirizzi.
- **Non fare**: non aggiungere ancora sottopagine (T-23) né trascinamento (T-24).
- **Verifica**: le immagini mostrano i tre riquadri; ogni voce apre la sua pagina; un riquadro compresso resta compresso dopo un riavvio.
- **Commit**: `Riorganizza la barra laterale in riquadri`.

## T-23 Sottopagine a fisarmonica

- **Backlog**: NAV-02.
- **Obiettivo**: le schede interne dei moduli diventano sottovoci della barra laterale e parti dell'indirizzo.
- **Prima leggi**: tabella delle sottopagine in [02-basi.md](02-basi.md) (T-10); in ogni vista la variabile della scheda: `S.ui.struttTab` (Struttura), `S.ui.costTab` (Costi), la scheda di Avanzamento, di Scambio dati e di Amministrazione; in `js/views/controllo.js` e `js/views/risorse.js` l'elenco dei riquadri (`UI.card`).
- **File**: modifica `js/app.js`, `js/views/struttura.js`, `js/views/costi.js`, `js/views/avanzamento.js`, `js/views/scambio.js`, `js/views/admin.js`, `js/views/controllo.js`, `js/views/risorse.js`, `css/app.css`, `tools/pagine.json`.
- **Passi**:
  1. Nella barra laterale ogni modulo con sottopagine ha una freccia: il clic sul nome apre la prima sottopagina e la sezione; il clic sulla freccia apre o chiude la sezione. Con `S.pref('sidebar.accordion')` vero (predefinito) resta aperta una sola sezione. Stato in `S.pref('sidebar.open')`.
  2. Le sottovoci sono rientrate, con una linea verticale a sinistra; quella attiva ha fondo `--on-bg`, testo `--on-fg` e la barretta `--bar` (stili `.m-sub` del mock).
  3. In ogni vista la scheda si legge da `M.App.route().sub` e non più da `S.ui`; la barra delle schede dentro la pagina sparisce. Corrispondenze: Struttura `eps`, `wbs`, `cal` → `calendari`, `res` → `risorse`, `codes` → `codici`, `curves` → `curve`, `fp` → `periodi`, `draw` → `tavole`; Costi `sintesi`, `curve`, `mat` → `materiali`, `cash` → `cashflow`, `contr` → `contratto`; Avanzamento `ciclo` (stepper e passo corrente), `inserimento`, `campo`; Scambio `export`, `import`; Amministrazione `utenti`, `impostazioni` → `calcolo` (titolo "Calcolo e regole"), `dati`.
  4. Controllo si divide in: `ev` (Earned Value, curve cumulate, Dove siamo, andamento di SPI e CPI, confronti), `baseline` (baseline assegnate, scostamenti sulla fine, Salva nuova baseline), `issue-rischi` (issue e rischi di oggi), `soglie` (soglie, Monitora soglie). `risultato` resta `ready: false`.
  5. Risorse si divide in: `profilo` (profilo di utilizzo e sovrallocazioni, Come risolvere), `assegnazioni`, `anagrafica` (RBS).
  6. Il titolo della pagina mostra il modulo e, piccolo sopra, il percorso (es. `Configurazione › Struttura`).
  7. Aggiorna `tools/pagine.json` con tutte le sottopagine pronte.
- **Non fare**: non cambiare il contenuto delle schede, solo dove si scelgono.
- **Verifica**: ogni sottopagina si apre dalla barra laterale e dall'indirizzo; Indietro del browser torna alla sottopagina precedente; verifica a 0 errori su tutte le pagine.
- **Commit**: `Porta le schede dei moduli nella barra laterale a fisarmonica`.

## T-24 Riordino delle voci e Preferiti

- **Backlog**: NAV-03.
- **Obiettivo**: le voci si riordinano trascinandole dentro il loro riquadro; un riquadro Preferiti in cima raccoglie pagine e sottopagine scelte.
- **Prima leggi**: `js/nav.js`; [scorciatoie.md](../riferimenti/scorciatoie.md) (`moveUp`, `moveDown`).
- **File**: modifica `js/nav.js`, `js/app.js`, `css/app.css`.
- **Passi**:
  1. Al passaggio del mouse su una voce compare a sinistra una presa (icona `grip`). Trascinando (eventi `pointerdown`, `pointermove`, `pointerup`, soglia 4 px prima di considerarlo trascinamento) la voce si solleva (ombra) e una linea `--bar` mostra dove cadrà, solo dentro lo stesso riquadro.
  2. Al rilascio salva il nuovo ordine in `S.pref('sidebar.order')[idRiquadro]`. Le voci non presenti nell'ordine salvato (nuove) vanno in fondo.
  3. Tastiera: con il focus su una voce, `Alt+Maiusc+↑` e `Alt+Maiusc+↓` la spostano (azioni `moveUp`, `moveDown` registrate in `M.Keys`, attive solo con il focus nella barra laterale).
  4. Preferiti: al passaggio del mouse su una voce o sottovoce compare una stella; il clic la aggiunge o la toglie da `S.pref('sidebar.favorites')` (lista di indirizzi `mod/sub`). Si può anche trascinare una voce sul riquadro Preferiti.
  5. Il riquadro Preferiti sta in cima, compare solo se non è vuoto, e si riordina come gli altri. Ogni preferito mostra l'etichetta della sottopagina con il modulo piccolo a destra.
- **Non fare**: non permettere di spostare voci tra Lavori, Progetto aperto e Configurazione.
- **Verifica**: riordina Costi sopra Controllo, aggiungi `Struttura › Calendari` ai Preferiti, riavvia: tutto resta com'era.
- **Commit**: `Aggiunge il riordino delle voci e i Preferiti`.

## T-25 Barra laterale ridimensionabile e a tendina

- **Backlog**: NAV-04.
- **Obiettivo**: la barra laterale si allarga trascinando il bordo e si chiude a tendina lasciando solo le icone.
- **Prima leggi**: in `css/app.css` `.rail`; nel mock `.m-edge`.
- **File**: modifica `js/app.js`, `css/app.css`.
- **Passi**:
  1. Sul bordo destro della barra una presa larga 8 px (cursore `col-resize`). Trascinando, la larghezza va da 180 a 360 px; a fine gesto `S.setPref('sidebar.width', w, { render: false })`.
  2. Doppio clic sul bordo, il pulsante "Comprimi" in fondo alla barra o `Ctrl+B` (azione `toggleSidebar`) chiudono e riaprono la barra (`S.pref('sidebar.collapsed')`).
  3. Chiusa, la barra è larga 64 px e mostra solo le icone; al passaggio del mouse su un'icona compare l'etichetta; il clic su un modulo con sottopagine apre un piccolo menu con le sottopagine.
  4. Il riquadro Preferiti, a barra chiusa, mostra una stella che apre l'elenco.
- **Non fare**: non nascondere la barra del tutto.
- **Verifica**: larghezza e stato restano dopo un riavvio; con la barra chiusa il Gantt guadagna almeno 150 px.
- **Commit**: `Rende la barra laterale ridimensionabile e comprimibile`.

## T-26 Gestore dei pannelli

- **Backlog**: PAN-01.
- **Obiettivo**: un sistema unico per i pannelli laterali: aggancio a destra, in basso o in finestra nella pagina; puntina per fissarli; chiusura a tendina; dimensioni ricordate.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) sezione 3 (`panels`); nel mock gli stili `.m-det`, `.m-deth`, `.dockb`, `.detedge`; `js/app.js` (`render`).
- **File**: crea `js/panels.js`; modifica `index.html`, `js/app.js`, `css/app.css`; crea `tools/test/casi/09-pannelli.js`.
- **Passi**:
  1. Crea `js/panels.js` (dopo `js/nav.js`) con `M.Panels = { register, open, close, toggle, set, render }`.
  2. `register({ id, title, icon, render(), after(), when(route), canClose })`: `render` restituisce l'HTML del contenuto; `when` dice in quali pagine il pannello è disponibile.
  3. Stato di ogni pannello in `S.pref('panels.' + id)`: `dock` (`right`, `bottom`, `float`, `window`), `pinned`, `size` (px), `collapsed`, `open`, `pos` (`{ x, y, w, h }` per la finestra nella pagina).
  4. In `App.render` la zona principale diventa una griglia: contenuto al centro, colonna di aggancio a destra, riga di aggancio in basso, livello delle finestre sopra. `M.Panels.render(route)` riempie le zone con i pannelli aperti e disponibili.
  5. Più pannelli nella stessa zona: una fila di linguette in alto alla zona, uno visibile alla volta.
  6. Intestazione di ogni pannello: titolo, poi i pulsanti (icone con suggerimento): puntina (fissa o sblocca), aggancia a destra, aggancia in basso, finestra, finestra separata (lo attiva T-28), comprimi a tendina, chiudi (se `canClose`).
  7. **Fissato** (`pinned: true`): occupa spazio e il contenuto si stringe. **Non fissato**: resta chiuso a tendina; il clic sulla linguetta lo apre sopra il contenuto (posizione assoluta, ombra) e si richiude da solo al primo `pointerdown` fuori dal pannello e dalla sua linguetta.
  8. **A tendina** (`collapsed: true`): rimane solo una linguetta verticale sul bordo, con icona e titolo; il clic la riapre.
  9. **Dimensione**: presa sul bordo interno (verticale a destra, orizzontale in basso); trascinando, da 240 px a metà della finestra; doppio clic sulla presa chiude a tendina. Si salva a fine gesto con `{ render: false }`.
  10. **Finestra nella pagina** (`float`): si sposta trascinando l'intestazione, si ridimensiona dall'angolo in basso a destra, resta dentro la zona principale.
  11. Durante trascinamenti e ridimensionamenti non si ridisegna la pagina: si cambiano solo gli stili dell'elemento.
  12. Test: `M.Panels.register` di un pannello di prova, `set('prova', { dock: 'bottom' })` e verifica di `S.pref('panels.prova.dock')`.
- **Non fare**: non spostare ancora il pannello dettagli (T-27).
- **Verifica**: con un pannello di prova registrato solo in console, si provano tutti gli stati; test superati.
- **Commit**: `Aggiunge il gestore dei pannelli agganciabili`.

## T-27 Pannello dettagli nel gestore

- **Backlog**: PAN-02.
- **Obiettivo**: il pannello dettagli dell'attività passa nel gestore, con 5 schede e colonne affiancate quando è in basso.
- **Prima leggi**: `js/views/detail.js` (tutte le schede); `js/views/attivita.js` (dove chiama `M.Views.detail.render`); nel mock la funzione `detail()`.
- **File**: modifica `js/views/detail.js`, `js/views/attivita.js`, `css/app.css`.
- **Passi**:
  1. Registra il pannello `detail`, titolo "Dettagli", disponibile in Programma, Avanzamento, Costi e ricavi, Risorse e Controllo quando c'è un'attività selezionata; predefinito a destra, fissato, 320 px.
  2. Intestazione sempre visibile: codice (in `--primary`, carattere a spaziatura fissa) e nome, chip di stato, criticità, "Da ricalcolare" se serve, frase "perché è qui".
  3. Schede da 9 a 5: **Stato** (durate, date reali, percentuale, vincolo e scorrimenti, più gli step in fondo), **Generale** (campi generali, più Codici e campi personalizzati in una sezione apribile), **Legami**, **Costi e ricavi** (assegnazioni di risorse e righe di costo; i ricavi li aggiunge T-60), **Note e tavole**. Scheda scelta in `S.pref('panels.detail.tab')`.
  4. Agganciato in basso: Stato, Legami e Costi e ricavi affiancati in tre colonne; Generale e Note e tavole restano come linguette a destra dell'intestazione.
  5. Togli dalla pagina del Gantt il riquadro dettagli in fondo.
  6. `Ctrl+J` (azione `toggleDetail`) apre e chiude il pannello; `Maiusc+F2` (azione `info`) lo apre sulla scheda Stato.
  7. La regione `detail` di T-11 diventa il contenuto del pannello: la selezione di un'attività ridisegna solo quello.
- **Non fare**: non cambiare i campi e le regole di modifica delle schede.
- **Verifica**: nelle tre posizioni (destra, basso, finestra) il pannello mostra la stessa attività e le modifiche funzionano; immagini controllate.
- **Commit**: `Sposta il pannello dettagli nel gestore con cinque schede`.

## T-28 Finestra separata del browser

- **Backlog**: PAN-03.
- **Obiettivo**: un pannello si apre in una finestra separata (secondo monitor), sincronizzata con la finestra principale.
- **Prima leggi**: `js/storage.js` (canale), `js/panels.js`, `js/router.js` (modulo `finestra`).
- **File**: modifica `js/panels.js`, `js/app.js`, `js/store.js`.
- **Passi**:
  1. Il pulsante "finestra separata" apre `window.open(location.pathname + '#/finestra/' + id, 'meridian-' + id, 'popup=yes,width=460,height=860')` e imposta `dock: 'window'`.
  2. Con l'indirizzo `#/finestra/<id>` l'app disegna solo quel pannello, senza barra superiore né barra laterale, con titolo della scheda `meridian - <titolo del pannello>`.
  3. Sincronizzazione con il canale `M.Storage.channel`: la selezione (`{ type: 'sel', projectId, id }`) va in entrambe le direzioni; i dati passano dal salvataggio (messaggio `db-saved` di T-05).
  4. Nella finestra principale il pannello in finestra separata mostra solo una linguetta "In una finestra separata" con il pulsante "Riporta qui".
  5. Alla chiusura della finestra separata (`beforeunload`) invia `{ type: 'panel-closed', id }`; la finestra principale riaggancia il pannello dov'era prima.
  6. Durante un'anteprima la finestra separata mostra i dati in sola lettura, con l'avviso "Durante l'anteprima si modifica dalla finestra principale" (l'anteprima vive in una sola finestra).
- **Non fare**: non aprire più di una finestra separata per lo stesso pannello.
- **Verifica**: selezionare attività nella finestra principale aggiorna quella separata e viceversa; una modifica fatta nella separata compare nella principale entro un secondo.
- **Commit**: `Permette di aprire i pannelli in una finestra separata`.

## T-29 Pannello Schedulazione

- **Backlog**: PAN-04.
- **Obiettivo**: parametri, ultimo risultato e log della schedulazione in un pannello che si apre dal pulsante Schedula, senza lasciare il Gantt.
- **Prima leggi**: `js/views/schedula.js`.
- **File**: modifica `js/views/schedula.js`, `js/app.js`.
- **Passi**:
  1. Separa in `js/views/schedula.js` tre funzioni riutilizzabili: `paramsHtml()`, `resultHtml()`, `logHtml()`.
  2. Registra il pannello `schedule`, titolo "Schedulazione", disponibile in Programma; predefinito a destra, non fissato, 380 px. Contenuto: risultato in alto, log, parametri in una sezione apribile.
  3. La sottopagina `programma/schedulazione` resta e mostra tutto a pagina intera, con le stesse funzioni.
  4. La freccia accanto al pulsante Schedula (T-30) e il chip "Da ricalcolare" aprono il pannello.
  5. Le righe del log con "Apri" selezionano l'attività con `M.Views.attivita.select(id)` senza chiudere il pannello.
  6. Il pulsante "Torna al Gantt" sparisce.
- **Verifica**: dal Gantt si apre il pannello, si legge il log, si clicca "Apri" su un avviso e il Gantt seleziona l'attività.
- **Commit**: `Aggiunge il pannello Schedulazione`.

## T-30 Barra superiore nuova

- **Backlog**: NAV-05.
- **Obiettivo**: barra superiore come nel mock, con un solo pulsante Schedula in tutta l'app.
- **Prima leggi**: in `js/app.js` la funzione `top`; nel mock la funzione `topbar`; `js/views/attivita.js` (intestazione della pagina).
- **File**: modifica `js/app.js`, `js/views/attivita.js`, `css/app.css`.
- **Passi**:
  1. Da sinistra: logo (T-16); selettore del progetto su due righe (codice in grassetto a spaziatura fissa; sotto, piccolo, `Data date gg/mm/aa - Baseline <codice>`); stato del calcolo (chip "Da ricalcolare" o "Anteprima non confermata"; chip "Ricalcolo in anteprima" se la modalità è quella); spazio; poi gli elementi che aggiungono i task successivi nell'ordine: ricerca (T-37), Annulla e Ripeti (T-34), Cronologia (T-35); pulsante Schedula con freccia (colori `--accent` e `--accent-fg`, scorciatoia `F9`); campanella (T-31); Guida "?"; Impostazioni (ingranaggio, T-32); utente.
  2. Il selettore del progetto mostra in cima gli ultimi tre progetti aperti (`S.pref('recent.projects')`), poi i gruppi di oggi (correnti, copie, baseline).
  3. "?" per ora apre la guida in una nuova scheda (il pannello Guida arriva con T-80).
  4. Nella pagina del Gantt togli il pulsante "Schedula F9" e il chip "Modifiche non ancora schedulate". L'intestazione grande della pagina (riga con codice del progetto, titolo e pulsanti) sparisce: il nome del progetto è già nella barra superiore e quello della pagina nella barra laterale. "Attività", "Incolla da Excel" ed "Esporta la vista" passano nella barra degli strumenti del Programma come pulsanti piccoli (altezza 28 px, classe `btn sm`, icona più testo; solo icona con suggerimento sotto i 1.280 px di larghezza). La barra degli strumenti prende la sua forma finale con T-40.
  5. La pill della baseline separata sparisce (l'informazione è nel selettore del progetto); un clic sulla data date apre `avanzamento/ciclo`.
- **Verifica**: immagini di tutte le pagine; in nessuna pagina ci sono due pulsanti Schedula; nel Programma la tabella comincia più in alto di prima (nella 1.0, a 1.440 x 900, comincia a 295 px dal bordo superiore).
- **Commit**: `Rinnova la barra superiore con un solo Schedula`.

## T-31 Notifiche e approvazioni dalla campanella

- **Backlog**: NAV-06.
- **Obiettivo**: inserimenti da campo e proposte in attesa si approvano o respingono dalla campanella.
- **Prima leggi**: in `js/views/avanzamento.js` le azioni di approvazione e rifiuto e il calcolo del contatore in `App.rail`.
- **File**: modifica `js/app.js`, `js/views/avanzamento.js`.
- **Passi**:
  1. La campanella mostra il numero di elementi in attesa: inserimenti con stato "Inviato", proposte "Inviata", issue nuovi da soglia dall'ultimo accesso.
  2. Il clic apre un riquadro con l'elenco: per ogni elemento attività, autore, valori, pulsanti Approva e Respingi (le stesse funzioni di Avanzamento) e "Apri" (porta alla riga in `avanzamento/inserimento`).
  3. Dopo Approva o Respingi l'elemento sparisce dall'elenco senza chiudere il riquadro; il messaggio di conferma ha "Annulla".
- **Verifica**: con i dati dimostrativi la campanella mostra gli elementi in attesa; approvando uno, il contatore scende anche sulla voce Avanzamento.
- **Commit**: `Aggiunge approvazioni e notifiche nella campanella`.

## T-32 Pagina Impostazioni

- **Backlog**: IMP-01, IMP-02.
- **Obiettivo**: le preferenze personali hanno una pagina sola; le impostazioni di calcolo restano in Amministrazione come "Calcolo e regole".
- **Prima leggi**: nel mock la funzione `setMock`; `js/keys.js`; `js/palettes.js`; in `js/app.js` i commutatori in fondo alla barra laterale e il menu utente.
- **File**: crea `js/views/impostazioni.js`; modifica `index.html`, `js/app.js`, `js/router.js` (`ready: true`), `js/views/admin.js`, `css/app.css`.
- **Passi**:
  1. La pagina `impostazioni/<sezione>` ha a sinistra l'elenco delle sezioni personali e, sotto il titolo "Amministrazione", i collegamenti a Calcolo e regole, Utenti e permessi, Dati e backup (visibili solo a chi ha il permesso). Si apre dall'ingranaggio, dal menu utente e con `Ctrl+,` (azione `settings`).
  2. **Aspetto**: le cinque palette come schede cliccabili con una piccola anteprima (barra superiore, marchio, pulsante, linea della data date), nome e descrizione; densità Comoda o Compatta (classe `compatta` sul `body`: righe di tabella e Gantt da 28 a 24 px, spaziature ridotte); tema Chiaro, con Scuro disattivato e la nota "in arrivo"; animazione di avvio sì o no.
  3. **Interfaccia**: posizione del pannello dettagli (destra, basso, finestra); finestra separata; barra laterale espansa o a icone; sottopagine a fisarmonica sì o no; ordine dei moduli (elenco trascinabile, stesso dato di T-24); Base o Esperto; "Vista telefono"; "Ripristina disposizione predefinita" (riporta `sidebar`, `panels` e `tableWidth` ai valori iniziali, con conferma).
  4. **Scorciatoie**: i gruppi di [scorciatoie.md](../riferimenti/scorciatoie.md), ognuno in un riquadro; per ogni azione etichetta e combinazione (`M.Keys.label`); campo di ricerca per comando o combinazione; clic sulla combinazione per registrarne una nuova (riquadro tratteggiato "Premi la combinazione...", Esc annulla); conflitto mostrato con "Sostituisci" e "Annulla"; combinazioni riservate rifiutate con il motivo; "Ripristina predefinite"; "Stampa elenco" (apre una pagina pulita stampabile). Il tasto `?` apre lo stesso elenco in sola lettura.
  5. Le sezioni Gesti, Guida e Lessico le aggiungono T-51, T-80, T-45.
  6. In fondo alla barra laterale togli "Modalità guida", "Esperto" e "Vista telefono": restano solo la Guida e la scritta della versione. La modalità guida si sceglie dal menu utente finché T-80 non crea la sezione Guida.
  7. Il codice legge `S.pref('expert')` al posto di `S.S().expert` e, per la modalità guida, `S.pref('guide.level')` (`completa` equivale alla guida accesa di oggi). I campi `settings.guideMode` e `settings.expert` restano nei dati ma non si usano più.
  8. In Amministrazione la scheda "Impostazioni" si chiama "Calcolo e regole".
  9. **Base ed Esperto**: in Base si nascondono tipo di durata, tipo di percentuale, curve delle assegnazioni, colonne "Tipo driver" e "Successori spinti", il pulsante Leve e i parametri avanzati della schedulazione.
- **Verifica**: ogni scelta si applica subito e resta dopo un riavvio; cambiando utente si vedono le sue preferenze; immagini della pagina in tutte le sezioni.
- **Commit**: `Aggiunge la pagina Impostazioni`.

**Fine della fase 3**: `python3 tools/build.py`, verifiche comuni, `node tools/palette.js`, commit `Fase 3: disposizione`.
