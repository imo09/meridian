# 02 - Fase 1, basi tecniche (T-04 ... T-13)

Fondamenta che servono a tutte le fasi successive. Nessun cambiamento visibile per l'utente, salvo la larghezza della tabella del Gantt che non si perde più (T-11).

## T-04 Migrazione dei dati allo schema 2

- **Backlog**: BAS-02.
- **Obiettivo**: ogni database (nuovo, salvato nel browser o ripristinato da backup) viene portato allo schema 2 con i campi nuovi e i valori predefiniti, senza perdere dati.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md); `js/demo.js` (funzioni `build`, `project`); `js/store.js` (funzioni `init`, `reset`); in `js/views/admin.js` la funzione che ripristina un backup (cerca `JSON.parse`).
- **File**: crea `js/migrate.js`; modifica `index.html`, `js/store.js`, `js/views/admin.js`; crea `tools/test/casi/02-migrazione.js`.
- **Passi**:
  1. Crea `js/migrate.js` con `M.Migrate = { run, defaultPrefs }`.
  2. `defaultPrefs(settings)` restituisce l'oggetto della sezione 3 di [modello-dati.md](../riferimenti/modello-dati.md), con `guide.level` uguale a `'completa'` se `settings.guideMode` è vero, altrimenti `'essenziale'`, e `expert` uguale a `settings.expert`.
  3. `run(db)`: se `db.meta.schema >= 2` restituisce `false` senza toccare nulla. Altrimenti:
     - `db.meta.app = 'meridian'`;
     - `db.prefs = db.prefs || {}` e, per ogni utente di `db.users` senza preferenze, `db.prefs[u.id] = defaultPrefs(db.settings)`;
     - `db.focusGlobal`, `db.printPackages`, `db.pageTemplates`: lista vuota se mancano (i task T-39, T-69, T-74 le riempiono);
     - per ogni progetto: `lexicon = { base: 'pm', custom: {} }`, `focus = []`, `log = []`, `priceList = []`, `kind = 'normale'`, `assumptions = []`, solo se mancano;
     - per ogni issue: `status` (se manca `'Aperto'`), `on: false`, `impact: { days: 0, cost: 0, actId: issue.actId || '' }`;
     - per ogni rischio: `status: 'Aperto'`, `on: false`, `prob` dalla tabella 1 = 10, 2 = 30, 3 = 50, 4 = 70, 5 = 90 applicata a `p`, `impact: { days: 0, cost: 0, actId: (r.acts || [])[0] || '' }`;
     - `db.meta.schema = 2`; restituisce `true`.
  4. Non togliere `settings.guideMode` e `settings.expert`: li usa ancora `js/app.js`; li toglieranno T-32 e T-80.
  5. In `index.html` carica `js/migrate.js` subito dopo `js/demo.js`.
  6. In `js/store.js`: in `init()`, dopo aver letto o creato `this.db`, chiama `if (M.Migrate.run(this.db)) this.save();`; in `reset()`, dopo `M.Demo.build()`, chiama `M.Migrate.run(this.db)` prima di `save()`.
  7. In `js/views/admin.js`, dopo il ripristino di un backup e prima di salvarlo, chiama `M.Migrate.run(db)`.
  8. Crea il test:
     ```js
     T.test('migrazione dallo schema 1', () => {
       const db = M.Demo.build(); db.meta.schema = 1; delete db.prefs; db.projects.forEach((p) => { delete p.log; delete p.lexicon; });
       const n = db.projects[0].activities.length;
       T.eq(M.Migrate.run(db), true); T.eq(db.meta.schema, 2);
       T.ok(db.prefs[db.users[0].id], 'preferenze'); T.eq(db.projects[0].lexicon.base, 'pm'); T.eq(db.projects[0].activities.length, n, 'attività intatte');
       T.eq(M.Migrate.run(db), false, 'seconda esecuzione');
     });
     T.test('probabilità dei rischi', () => {
       const db = M.Demo.build(); db.meta.schema = 1; const p = db.projects.find((x) => (x.risks || []).length);
       p.risks.forEach((r) => { delete r.prob; }); M.Migrate.run(db);
       T.eq(p.risks[0].prob, 70);
     });
     ```
- **Non fare**: non cambiare `js/demo.js` per scrivere direttamente lo schema 2: i dati dimostrativi passano dalla migrazione come tutti gli altri.
- **Verifica**: test superati (4 in tutto); in console `M.Store.db.meta.schema` vale 2.
- **Commit**: `Aggiunge la migrazione dei dati allo schema 2`.

## T-05 Archivio in IndexedDB

- **Backlog**: BAS-03.
- **Obiettivo**: il database passa da `localStorage` (circa 5 MB) a IndexedDB; immagini e foto nuove stanno in un archivio a parte; le schede aperte si avvisano a vicenda dei salvataggi.
- **Prima leggi**: `js/store.js` (`init`, `save`, ascoltatore `storage`, `confirmPreview`); `js/app.js` (avvio in fondo al file).
- **File**: crea `js/storage.js`; modifica `index.html`, `js/store.js`, `js/app.js`, `tools/verifica.js`, `tools/test/run.js`; crea `tools/test/casi/03-archivio.js`.
- **Passi**:
  1. Crea `js/storage.js` con `M.Storage`, che apre il database IndexedDB `meridian` versione 1 con due archivi: `db` (una sola voce, chiave `'main'`) e `assets` (chiave = id).
  2. Funzioni, tutte con Promise: `open()`; `loadDb()` restituisce l'oggetto salvato o `null`; `saveDb(db)` salva una copia (`structuredClone`); `putAsset(blob, meta)` restituisce un id `U.uid('as')`; `getAsset(id)`; `delAsset(id)`; `available()` vero se IndexedDB funziona.
  3. Canale tra schede: `M.Storage.channel = new BroadcastChannel('meridian')`. Dopo ogni `saveDb` invia `{ type: 'db-saved', at, versions: { idProgetto: { version, by, at } } }` con la versione di ogni progetto.
  4. In `js/store.js` `init()` diventa `async`:
     - prova `await M.Storage.loadDb()`;
     - se è `null` e in `localStorage` c'è `meridian.db.v1`, usa quello, lo salva in IndexedDB e copia il testo in `meridian.db.v1.backup`;
     - se non c'è nulla, crea i dati dimostrativi;
     - se IndexedDB non è disponibile, continua con `localStorage` come oggi e mostra un avviso una sola volta.
  5. `save()` resta sincrona per chi la chiama: aggiorna `meta.savedAt`, poi pianifica `M.Storage.saveDb(this.db)` con 300 ms di attesa (una sola scrittura per raffica di modifiche). Aggiungi `flush()` che scrive subito, da chiamare in `beforeunload`.
  6. Sostituisci l'ascoltatore `storage` con l'ascolto del canale: al messaggio `db-saved` ricarica con `loadDb()`, calcola il conflitto come oggi (confrontando `versions[idProgetto].version` con `preview.baseVersion`), assegna `this.db` ed emetti `'remote'`. Conserva in `this.remoteVersions` l'ultimo elenco ricevuto.
  7. In `confirmPreview` non leggere più `localStorage`: usa `this.remoteVersions` per il controllo del conflitto e `this.db` come dati aggiornati.
  8. In `js/app.js` l'avvio diventa `await S.init()` (funzione `async` nell'ascoltatore `DOMContentLoaded`).
  9. Foto da campo: quelle nuove si salvano con `putAsset` e nel database resta solo `photoId`; quelle già salvate come immagine dentro i dati restano dove sono e si mostrano come prima.
  10. In `tools/verifica.js` e `tools/test/run.js`, dove si svuota `localStorage`, aggiungi `await new Promise((r) => { const q = indexedDB.deleteDatabase('meridian'); q.onsuccess = q.onerror = q.onblocked = () => r(); });` dentro lo stesso `page.evaluate` (rendi la funzione `async`).
  11. In `tools/test/assert.js` `reset()` resta sincrona: `M.Store.reset()` aggiorna i dati in memoria subito.
  12. Test: salva, ricarica con `loadDb()`, confronta il numero di attività; `putAsset` e `getAsset` di un piccolo `Blob` restituiscono lo stesso testo.
- **Non fare**: non salvare a ogni battuta di tasto senza attesa; non togliere `meridian.db.v1` da `localStorage` (resta la copia di sicurezza fino alla 2.1).
- **Verifica**: aprendo due schede, una conferma di versione nella prima mostra l'avviso nella seconda; il riavvio conserva i dati; test superati.
- **Commit**: `Sposta l'archivio dei dati in IndexedDB`.

## T-06 Preferenze per utente

- **Backlog**: BAS-04.
- **Obiettivo**: un modo unico per leggere e scrivere le preferenze dell'utente attivo.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) sezione 3; `js/migrate.js`.
- **File**: modifica `js/store.js`; crea `tools/test/casi/04-preferenze.js`.
- **Passi**:
  1. Aggiungi `S.prefs()`: restituisce `db.prefs[idUtente]`, creandolo con `M.Migrate.defaultPrefs(db.settings)` se manca, e completando le chiavi mancanti con i valori predefiniti (unione profonda, senza sovrascrivere quelle presenti).
  2. Aggiungi `S.pref(percorso)`: lettura con percorso a punti, es. `S.pref('panels.detail.dock')`.
  3. Aggiungi `S.setPref(percorso, valore, o)`: scrive il valore, chiama `save()` ed emette `'prefs'`. Con `o.render === false` non emette nulla (per le larghezze trascinate, salvate a fine gesto).
  4. Le preferenze non passano da `mutate`: qualsiasi ruolo, anche "Sola lettura", può cambiarle; non entrano in Annulla né nella Cronologia.
  5. In `js/app.js` aggiungi all'ascoltatore di `S.on` il caso `'prefs'`, che ridisegna come `'change'`.
  6. Test: `setPref('panels.detail.dock', 'bottom')` e poi `pref(...)` restituisce `'bottom'`; cambiando utente (`S.db.currentUser`) le preferenze sono distinte.
- **Non fare**: non spostare ancora i dati da `S.ui`: lo fanno i task che usano ciascuna preferenza.
- **Verifica**: test superati.
- **Commit**: `Aggiunge le preferenze per utente`.

## T-07 Colori in variabili CSS

- **Backlog**: BAS-05.
- **Obiettivo**: in `css/app.css` nessun codice colore fuori dalle definizioni delle variabili.
- **Prima leggi**: [palette.md](../riferimenti/palette.md); `css/app.css` righe 1-10.
- **File**: modifica `css/app.css`, [palette.md](../riferimenti/palette.md) (solo se aggiungi variabili).
- **Passi**:
  1. Sostituisci il blocco `:root` con tutte le variabili di [palette.md](../riferimenti/palette.md) (sezioni 1 e 3) con i valori della palette Meridiana. Comprende anche `--trace-back-bg`, `--trace-fwd-bg` e le serie dei grafici `--c-1` ... `--c-6`.
  2. Tieni le vecchie variabili come alias per non rompere nulla: `--navy: var(--top)`, `--navy2: var(--top-2)`, `--navyb: var(--top-line)`, `--gold: var(--accent)`, `--pri: var(--primary)`, `--pri2: var(--primary-hover)`, `--line2: var(--line-2)`, `--okb: var(--ok-bg)`, `--warnb: var(--warn-bg)`, `--badb: var(--bad-bg)`, `--infob: var(--on-bg)`, `--info: var(--on-fg)`.
  3. Elenca i colori da sostituire: `grep -n "#[0-9a-fA-F]\{3,6\}" css/app.css` (escluse le righe del blocco `:root`).
  4. Sostituisci ognuno secondo il suo ruolo, con questa tabella:

     | Valori di oggi | Ruolo | Variabile |
     |---|---|---|
     | #fff, #ffffff | fondo di riquadri, campi | `--surface` (testo su fondo scuro: `--top-fg` o `--primary-fg`) |
     | #0f2a40, #163754, #2f4d68, #4d6c88 | barra superiore | `--top`, `--top-2`, `--top-line` |
     | #a9bdd0, #c9d7e4, #dfe8f1 | testi nella barra superiore | `--top-muted`, `--top-fg` |
     | #1c5a8a, #164a72, #123e60 | primario e suo hover | `--primary`, `--primary-hover` |
     | #e4edf6, #dfeaf6 | voce attiva, chip informativi | `--on-bg` (testo `--on-fg`) |
     | #e0ad00, #f4c430 | contatori, contorno di selezione | `--accent` (testo `--accent-fg`), `--focus` |
     | #18212c, #2a3340 | testo | `--fg` |
     | #3d4856, #566170, #5d6877, #8a97a8, #a7b2bf | testo secondario, icone | `--muted` |
     | #c5ced9, #d6dce4, #9fb2c5, #8fa3b8 | bordi | `--line` |
     | #e8ecf1, #e2e6eb, #e9edf2, #edf0f4 | bordi leggeri | `--line-2` |
     | #eef1f5 | sfondo della pagina | `--bg` |
     | #f3f5f8, #f6f8fb, #f5f6f8, #f7f8fa, #fbfcfd, #f0f4f8, #f1f5f9, #f2f5f9, #eceff3, #f6f9fc | intestazioni, righe di gruppo, hover | `--head` |
     | #cf3a3a, #d23c3c, #b42828, #a12626 | rosso | barre `--g-crit-1`; testi `--bad` o `--neg` |
     | #fbe3e3, #e9a7a7 | fondo rosso | `--bad-bg` |
     | #2f9455, #1d6b3a | verde | barre `--g-remaining`; testi `--ok` |
     | #e3f3e8, #dff0e5 | fondo verde | `--ok-bg` |
     | #9a6300, #7a4f00, #8a6a00 | ambra | `--warn` |
     | #fdf0d8, #fff4cc, #ecc77a | fondo ambra | `--warn-bg` |
     | #ffd84d, #c79a00, #3d2c00 | banda dell'anteprima | `--band`, `--band-line`, `--band-fg` |
     | #7a3fc4, #5a2a96, #efe6fa, #dccbf3, #f7f1fd | Traccia indietro | `--g-trace-back`, `--trace-back-bg` |
     | #0b5f64, #def3f3 | Traccia avanti | `--g-trace-fwd`, `--trace-fwd-bg` |
     | #a9d3b6 | attività di supporto | `--g-loe` |
     | #9fc3e6 | logo di oggi | lascialo: sparisce con T-16 |

  5. Un valore non in tabella: scegli la variabile con lo stesso ruolo; se nessuna va bene, aggiungine una a `:root` e a [palette.md](../riferimenti/palette.md) nello stesso commit.
  6. Togli gli alias del passo 2 solo quando nessuna regola li usa più (`grep -n "var(--navy" css/app.css` vuoto); altrimenti lasciali.
- **Non fare**: non cambiare dimensioni, spaziature o caratteri; non toccare i file JS (li fa T-08).
- **Verifica**: `grep -n "#[0-9a-fA-F]\{3,6\}" css/app.css` mostra solo righe del blocco `:root`; le immagini di `tools/out/` sono uguali a prima, salvo piccole differenze di tono (la palette Meridiana sostituisce il blu notte).
- **Commit**: `Porta i colori del foglio di stile in variabili`.

## T-08 Colori in variabili nei file JS

- **Backlog**: BAS-05.
- **Obiettivo**: Gantt, reticolo, grafici, telefono e legende usano le variabili; le immagini esportate restano colorate.
- **Prima leggi**: [palette.md](../riferimenti/palette.md); in `js/views/common.js` `VH.pathColor` e `VH.SUBCOLOR`; in `js/views/attivita.js` la funzione `ganttHtml`; in `js/views/reticolo.js` la funzione `svgToPng`.
- **File**: crea `js/theme.js`; modifica `index.html` e tutti i file di `js/` e `js/views/` che contengono codici colore; modifica `tools/regole.json`.
- **Passi**:
  1. Elenca i punti: `grep -n "#[0-9a-fA-F]\{6\}\|#[0-9a-fA-F]\{3\}\b" js/*.js js/views/*.js`.
  2. `VH.pathColor(n)` restituisce `'var(--g-crit-' + (((n - 1) % 6) + 1) + ')'`; `VH.SUBCOLOR = 'var(--g-sub)'`.
  3. Nei disegni SVG scrivi il colore come stile: `style="fill:var(--g-actual)"` oppure `style="stroke:var(--muted)"`, non come attributo `fill="..."`.
  4. Colori di Gantt e reticolo: consuntivo `--g-actual`, rimanente `--g-remaining`, LOE `--g-loe`, WBS riassuntivo `--summary`, data date `--dd`, Traccia `--g-trace-back` e `--g-trace-fwd`, baseline `--g-baseline`.
  5. `S.S().traceColors` non si usa più: al suo posto le due variabili della Traccia. Il campo resta nei dati.
  6. Grafici (`UI.lineChart`, `UI.barChart` e chi li chiama in `controllo.js`, `costi.js`, `risorse.js`, `mobile.js`): serie con `--c-1` ... `--c-6`, mantenendo lo stesso abbinamento di oggi (blu `--c-1`, verde `--c-2`, rosso `--c-3`, ambra `--c-4`).
  7. Crea `js/theme.js`, caricato prima di `js/ui.js`, con `M.Theme.value(nome)` (legge `getComputedStyle(document.documentElement).getPropertyValue('--' + nome).trim()`) e `M.Theme.resolve(testoSvg)`, che sostituisce ogni `var(--nome)` con il valore attuale. Serve perché un SVG trasformato in immagine non vede le variabili della pagina.
  8. In `M.Views.svgToPng` e in ogni altra esportazione di immagini, passa il testo SVG da `M.Theme.resolve` prima di disegnarlo.
  9. In `tools/regole.json` accendi `"colori": true`. Le sole eccezioni ammesse sono `js/palettes.js` (T-18) e `js/vendor/`.
- **Non fare**: non cambiare la forma dei disegni; non introdurre nuovi colori.
- **Verifica**: `node tools/regole.js` dà 0 violazioni anche con `colori` acceso; l'immagine esportata dal reticolo ("Immagine") è colorata come a schermo.
- **Commit**: `Porta in variabili i colori dei disegni e dei grafici`.

## T-09 Gestore delle scorciatoie

- **Backlog**: BAS-06.
- **Obiettivo**: tutte le scorciatoie passano da un registro unico, personalizzabile.
- **Prima leggi**: [scorciatoie.md](../riferimenti/scorciatoie.md); in `js/app.js` l'ascoltatore `keydown`; in `js/views/attivita.js` la funzione `key`; in `js/ui.js` la funzione `UI.prompt`.
- **File**: crea `js/keys.js`; modifica `index.html`, `js/app.js`, `js/views/attivita.js`, `js/ui.js`, `tools/regole.json`, [scorciatoie.md](../riferimenti/scorciatoie.md); crea `tools/test/casi/05-tasti.js`.
- **Passi**:
  1. Crea `js/keys.js` (caricato dopo `js/ui.js`, prima di `js/app.js`) con `M.Keys`:
     - `register({ id, group, label, keys: ['Ctrl+f'], run(ev), when() , inField: false, inModal: false })`;
     - `combo(ev)`: costruisce la stringa con l'ordine `Ctrl+Alt+Maiusc+Tasto`; `Ctrl` vale anche per il tasto Cmd; i caratteri singoli non lettere (`?`, `,`) non aggiungono `Maiusc`; le lettere sono minuscole;
     - `bindings()`: unisce le combinazioni predefinite con `S.pref('shortcuts')`;
     - `find(combo)`: l'azione con quella combinazione, se la sua `when()` è vera;
     - `label(id)`: testo da mostrare (`Ctrl+F`, `Maiusc+F10`, `Alt+←`, `Canc`, `Ins`, `Invio`, `Esc`);
     - `setBinding(id, combo)`: rifiuta le combinazioni riservate (elenco in `RESERVED`, da [scorciatoie.md](../riferimenti/scorciatoie.md)); se la combinazione è di un'altra azione restituisce `{ conflict: idAltra }` senza salvare; `setBinding(id, combo, { force: true })` toglie la combinazione all'altra azione e salva;
     - `reset()`: torna alle predefinite.
  2. Un solo ascoltatore `keydown` sul documento, in `js/keys.js`: ignora gli eventi già gestiti (`ev.defaultPrevented`); se il focus è in un campo di testo esegue solo le azioni con `inField: true`; se c'è una finestra aperta solo quelle con `inModal: true`; quando trova un'azione chiama `ev.preventDefault()` e `run(ev)`.
  3. Sposta qui da `js/app.js`: `schedule` (F9), `close` (Esc: chiude prima il riquadro, poi la finestra; `inField` e `inModal` veri), `undo` (Ctrl+Z). Togli l'ascoltatore da `js/app.js`.
  4. Le frecce su e giù della tabella diventano le azioni `rowUp` e `rowDown` (gruppo Tabella, `ArrowUp` e `ArrowDown`, attive solo nella pagina del Gantt); aggiungile a [scorciatoie.md](../riferimenti/scorciatoie.md). Togli `key()` da `js/views/attivita.js`.
  5. In `UI.prompt` sostituisci l'ascolto del tasto Invio con un `<form>` e l'evento `submit`.
  6. Registra ora anche le azioni di [scorciatoie.md](../riferimenti/scorciatoie.md) che hanno già una funzione nell'app (es. `print` può chiamare l'esportazione di oggi); le altre le registra il task che le crea.
  7. Accendi `"tasti": true` in `tools/regole.json`.
  8. Test: `M.Keys.combo(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }))` vale `'Ctrl+z'`; `M.Keys.find('Ctrl+z').id` vale `'undo'`; `setBinding('undo', 'Ctrl+t')` viene rifiutata; `setBinding('schedule', 'Ctrl+z')` restituisce un conflitto.
- **Non fare**: non intercettare combinazioni riservate dal browser; non mettere ascoltatori di tasti nelle viste.
- **Verifica**: F9, Esc, Ctrl+Z e le frecce nella tabella funzionano come prima; test superati; regole a 0.
- **Commit**: `Aggiunge il gestore unico delle scorciatoie`.

## T-10 Indirizzi profondi

- **Backlog**: BAS-07.
- **Obiettivo**: l'indirizzo dice modulo, sottopagina e oggetto (es. `#/programma/gantt?att=A1020`); i vecchi indirizzi continuano a funzionare.
- **Prima leggi**: `js/app.js` (`App.route`, `App.go`, ascoltatore `hashchange`, azione `selAct`).
- **File**: crea `js/router.js`; modifica `index.html`, `js/app.js`, `tools/pagine.json`; crea `tools/test/casi/06-indirizzi.js`.
- **Passi**:
  1. Crea `js/router.js` (prima di `js/app.js`) con `M.Router = { ROUTES, parse, build, alias }`.
  2. `ROUTES`: per ogni modulo la vista che lo disegna e le sottopagine (la prima è la predefinita):

     | Modulo | Vista | Sottopagine |
     |---|---|---|
     | `portafoglio` | portafoglio | - |
     | `programma` | attivita (Gantt e Reticolo), schedula | `gantt`, `reticolo`, `schedulazione` |
     | `avanzamento` | avanzamento | `ciclo`, `inserimento`, `campo` |
     | `controllo` | controllo | `ev`, `baseline`, `risultato`, `issue-rischi`, `soglie` |
     | `costi` | costi | `sintesi`, `ricavi`, `curve`, `materiali`, `cashflow`, `contratto` |
     | `risorse` | risorse | `profilo`, `assegnazioni`, `anagrafica` |
     | `stampe` | stampe (T-73) | - |
     | `struttura` | struttura | `eps`, `wbs`, `calendari`, `risorse`, `codici`, `curve`, `periodi`, `tavole`, `prezzi` |
     | `scambio` | scambio | `export`, `import` (T-101 aggiunge `assistente`) |
     | `amministrazione` | admin | `utenti`, `calcolo`, `dati`, `catalogo` |
     | `impostazioni` | impostazioni (T-32) | `aspetto`, `interfaccia`, `scorciatoie`, `gesti`, `guida`, `lessico` |
     | `finestra` | solo un pannello (T-28) | id del pannello |

  3. `alias`: `attivita` → `programma/gantt`, `schedula` → `programma/schedulazione`, `admin` → `amministrazione/utenti`, `catalogo` → `amministrazione/catalogo`.
  4. `parse('#/programma/gantt?att=A1020&focus=f1')` restituisce `{ mod: 'programma', sub: 'gantt', params: { att: 'A1020', focus: 'f1' } }`; un modulo sconosciuto diventa `portafoglio`; una sottopagina sconosciuta diventa la prima del modulo. `build(oggetto)` fa l'inverso.
  5. In `js/app.js`: `App.route()` restituisce `parse(location.hash)`; `App.go(mod, sub, params)` scrive l'indirizzo; il nome della vista da disegnare viene da `ROUTES[mod]`, e per `programma` la sottopagina sceglie tra Gantt, Reticolo e Schedulazione (al posto di `S.ui.view`).
  6. Il parametro `att` (codice attività) seleziona l'attività: imposta `S.ui.sel` all'id e chiede di portarla in vista (`M.Views.attivita._scrollToSel = true`).
  7. Le moduli con schede interne (Struttura, Costi, Avanzamento, Scambio, Amministrazione) per ora continuano a usare le loro schede: le collega all'indirizzo il task T-23.
  8. La barra laterale di oggi punta ai nuovi indirizzi (`#/programma/gantt` invece di `#/attivita`).
  9. Aggiorna `tools/pagine.json` con: `portafoglio`, `programma/gantt`, `programma/reticolo`, `programma/schedulazione`, `avanzamento`, `controllo`, `costi`, `risorse`, `struttura`, `scambio`, `amministrazione`, `amministrazione/catalogo`.
  10. Test: `parse` e `build` dei casi del passo 4; `parse('#/attivita')` restituisce `programma/gantt`.
- **Non fare**: non rinominare ancora le viste in `M.Views`.
- **Verifica**: un indirizzo con `?att=A1030` apre il Gantt con A1030 selezionata e visibile; i pulsanti Indietro e Avanti del browser cambiano pagina; verifica e test a zero errori.
- **Commit**: `Aggiunge gli indirizzi profondi`.

## T-11 Ridisegno di una regione e larghezze che restano

- **Backlog**: BAS-08.
- **Obiettivo**: selezionare un'attività non ridisegna più tutta la pagina; la larghezza della tabella del Gantt si ricorda.
- **Prima leggi**: `js/app.js` (`render`); `js/views/attivita.js` (azione `selRow`, `after`, `ganttHtml`); `js/views/detail.js` (`render`).
- **File**: modifica `js/app.js`, `js/views/attivita.js`, `js/views/detail.js`, `css/app.css`.
- **Passi**:
  1. Ogni zona ridisegnabile ha un attributo `data-region`: `top`, `band`, `rail`, `main`, `detail`.
  2. Aggiungi `App.renderRegion(nome)`: chiede alla vista corrente `v.regions[nome]()` (o, per `top`, `band`, `rail`, alle funzioni di `App`), sostituisce il contenuto dell'elemento `[data-region=nome]` e chiama `v.afterRegion(nome)` se esiste. Se la vista non ha quella regione, chiama `App.render(true)`.
  3. In `js/views/attivita.js` aggiungi `regions: { detail: () => M.Views.detail.render(VH.ctx()) }`.
  4. Nuova funzione `M.Views.attivita.select(id)`: imposta `S.ui.sel`, salva `S.ui`, toglie e mette la classe `sel` sulle righe della tabella (`tr[data-id]`), sposta il rettangolo di selezione del Gantt (dagli `id="gsel"` e cambia solo il suo attributo `y`), poi `App.renderRegion('detail')`. L'azione `selRow` chiama `select` invece di `App.render(true)`. Se è attiva la Traccia (`S.ui.trace.on`) resta il ridisegno completo, perché cambia tutta la vista.
  5. Larghezza della tabella: in `after()` osserva `#gl` con `ResizeObserver`; quando la larghezza cambia, con 300 ms di attesa, `S.setPref('tableWidth', larghezza, { render: false })`. Nel disegno applica `style="width:<S.pref('tableWidth')>px"` a `#gl`.
- **Non fare**: non riscrivere il disegno del Gantt; non usare librerie di disegno.
- **Verifica**: allarga la tabella, clicca 5 attività diverse: la larghezza resta e il pannello dettagli cambia; dopo un riavvio la larghezza è quella scelta; i tempi di risposta al clic (strumenti di sviluppo, scheda Performance) scendono rispetto a prima.
- **Commit**: `Aggiunge il ridisegno di una regione e ricorda la larghezza della tabella`.

## T-12 Registro delle immissioni

- **Backlog**: BAS-09.
- **Obiettivo**: ogni modifica fatta con `S.mutate` lascia nel progetto un'immissione con autore, ora, oggetti, valori prima e dopo, origine.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) sezione 4; `js/store.js` (`mutate`); `js/views/common.js` (`VH.fieldsAll` per i nomi dei campi).
- **File**: crea `js/diff.js`; modifica `index.html`, `js/store.js`; crea `tools/test/casi/07-registro.js`.
- **Passi**:
  1. Crea `js/diff.js` (prima di `js/store.js`) con `M.Diff.project(prima, dopo)`, che restituisce la lista dei cambiamenti:
     - attività per id: aggiunte (`field: '+'`), tolte (`field: '-'`), e per le presenti i campi `code`, `name`, `od`, `rd`, `pct`, `as`, `af`, `wbsId`, `calId`, `type`, `cstr`, `durType`, `pctType`, `obs`, `susp`, `codes`, `udf`, `steps`, `assign`, `costs`, `rev`, `drawings`, `notes` (confronto con `JSON.stringify` per gli oggetti);
     - legami per id: aggiunti, tolti, `type`, `lag`;
     - nodi WBS: aggiunti, tolti, `code`, `name`, `parent`;
     - issue, rischi, voci di `priceList`: aggiunti, tolti, campi cambiati;
     - campi del progetto: `dataDate`, `mustFinish`, `calId`, `lexicon`.
     Ogni cambiamento: `{ type, id, code, field, before, after }`.
  2. `M.Diff.label(changes, progetto)`: testo breve, es. `Durata rimanente A1020 15 → 12 g`; con più cambiamenti `Durata originale A1020 40 → 45 g e altre 3 modifiche`. I nomi dei campi vengono da `VH.fieldsAll()` quando esistono, altrimenti da una piccola tabella in `js/diff.js`.
  3. In `S.mutate(fn, o)`: prima di `fn` prendi la copia del progetto di destinazione (in modalità manuale c'è già, per Annulla; in anteprima aggiungila); dopo `fn` calcola i cambiamenti; se ce ne sono, aggiungi a `progetto.log` `{ id: U.uid('lg'), at: U.nowStamp(), by: nome utente, version: progetto.version || 0, label: o.label || M.Diff.label(...), origin: o.origin || 'manuale', changes }`.
  4. Se `progetto.log` supera 5.000 immissioni, togli le più vecchie.
  5. Le origini da usare d'ora in poi: `manuale`, `incolla` (finestra Incolla da Excel), `import`, `campo` (approvazione di un inserimento da campo), `traccia`, `gesto` (T-46), `sostituisci` (T-38), `apprendimento` (T-82), `assistente` (T-102). Aggiorna ora le chiamate esistenti a `S.mutate` di incolla, import e approvazioni con l'origine giusta.
  6. Le modifiche a dati comuni fuori dal progetto (calendari, risorse, codici in Struttura) aggiungono un'immissione al progetto aperto con `S.logDb(label, changes)`, funzione nuova di `js/store.js`.
  7. Test: cambiando la durata di A1020 l'ultima immissione ha `field: 'od'`, i valori prima e dopo e `origin: 'manuale'`; un'aggiunta di legame produce `type: 'rel'` con `field: '+'`.
- **Non fare**: non registrare i cambiamenti di `sched` (risultati del calcolo) né delle preferenze.
- **Verifica**: test superati; in console `M.Store.P().log` mostra le immissioni dopo qualche modifica.
- **Commit**: `Registra ogni immissione con autore, valori e origine`.

## T-13 Esportare e importare un singolo progetto

- **Backlog**: BAS-10.
- **Obiettivo**: un progetto si esporta in un file `.json` con i dati comuni che usa e si reimporta come copia; è anche il contenuto dei PDF reimportabili (T-75).
- **Prima leggi**: `js/store.js` (`copyProject`, `epsNodeFor`); `js/views/scambio.js` (export e import di oggi); `js/demo.js` per sapere quali dati comuni usa un progetto (calendari, risorse, codici, UDF, curve, conti di costo).
- **File**: crea `js/transfer.js`; modifica `index.html`, `js/views/scambio.js`; crea `tools/test/casi/08-trasferimento.js`.
- **Passi**:
  1. Crea `js/transfer.js` con `M.Transfer = { exportProject, importProject, checksum }`.
  2. `exportProject(p)` (asincrona) restituisce `{ format: 'meridian-progetto', schema: 2, app: 'meridian 2.0', createdAt, project, shared: { calendars, resources, codeTypes, udfTypes, curves, costAccounts }, checksum }`. In `shared` solo gli elementi che il progetto usa. `checksum` è l'hash SHA-256 (con `crypto.subtle.digest`) di `JSON.stringify({ project, shared })`, in esadecimale.
  3. `importProject(dati, { node })` (asincrona): controlla `format` e `schema` (se manca o è diverso, errore con messaggio chiaro); ricalcola e confronta il checksum (se diverso: errore "file modificato o danneggiato"); aggiunge gli elementi comuni che non ci sono già (stesso id), senza sovrascrivere quelli presenti; crea il progetto con `S.copyProject` nel nodo BKG del lavoro, o nel nodo indicato; restituisce `{ project, added, skipped }`.
  4. In Scambio dati: nella sezione Export il formato "Progetto meridian (.json)"; in Import il riconoscimento automatico del formato da `format: 'meridian-progetto'`, con il report di cosa è stato aggiunto e cosa saltato.
  5. Test: esporta il progetto attivo, reimportalo: il nuovo progetto ha lo stesso numero di attività e, dopo `S.schedule`, la stessa fine; modificando un carattere di `project` dopo l'export l'import fallisce con l'errore del checksum.
- **Non fare**: non includere nel file gli utenti né le preferenze.
- **Verifica**: test superati; il file scaricato da Scambio dati si reimporta.
- **Commit**: `Aggiunge esportazione e importazione del singolo progetto`.

**Fine della fase 1**: `python3 tools/build.py`, verifiche comuni, commit `Fase 1: basi tecniche`.
