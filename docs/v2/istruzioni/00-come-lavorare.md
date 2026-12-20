# 00 - Come lavorare

Da leggere prima di ogni task. Le schede sono scritte per essere eseguite un passo alla volta, anche senza conoscere il codice: seguire i passi nell'ordine, senza aggiungere miglioramenti non richiesti.

## 1. Regole fisse

1. **Un task alla volta**: si modifica solo quello che la scheda elenca in "File". Niente riordini, rinomine o pulizie fuori dalla scheda.
2. **Un task, un commit**: il messaggio è quello indicato nella scheda, in italiano. Prima del commit si eseguono le verifiche (sezione 4).
3. **Lingua**: interfaccia, commenti nel codice e messaggi in italiano.
4. **Testi**:
   - mai la lineetta lunga (carattere U+2014) e il punto in mezzo (carattere U+00B7): usare " - ";
   - numeri con `U.num` (virgola decimale, punto delle migliaia, due decimali salvo conteggi e giorni), date con `U.fd` (gg/mm/aa);
   - "meridian" sempre minuscolo, anche a inizio frase; "**nautargo**" sempre minuscolo e in grassetto (in HTML `<b>nautargo</b>`), "by" normale;
   - nessun nome di altri programmi di pianificazione nell'interfaccia e nella guida; in Scambio dati solo i nomi tecnici dei formati: XER, PMXML, MSPDI.
5. **Termini**: dopo il task T-44 ogni termine che compare in [lessico.md](../riferimenti/lessico.md) si scrive con `L('chiave')`, mai a mano.
6. **Colori**: dopo i task T-07 e T-08 nessun codice colore nel codice nuovo: solo `var(--nome)` da [palette.md](../riferimenti/palette.md).
7. **Scorciatoie**: dopo il task T-09 nessun `keydown` scritto a mano: ogni tasto si registra in `M.Keys`.
8. **Modifiche ai dati**: sempre con `S.mutate(fn, opzioni)`, con `label` e `origin` dopo il task T-12. Mai modificare `S.db` direttamente da una vista.
9. **Dipendenze**: nessuna libreria esterna, tranne `pdf-lib` e `@pdf-lib/fontkit` aggiunte dal task T-68 in `js/vendor/`.
10. **Assistente IA** (D-31): è una funzione dell'app e si nomina così, in modo generico, senza nomi di prodotti o fornitori; l'app non fa chiamate di rete verso servizi esterni. Resta fermo che commit, richieste di unione e documenti non parlano di come il codice viene scritto.
11. **Valori copiati**: tutto ciò che l'app mette negli appunti da tabelle e barra di stato usa il formato di T-98 (numeri con la virgola e due decimali senza punto delle migliaia, date `gg/mm/aaaa`).
12. **Dati di prova**: se una verifica richiede dati puliti, in console `M.Store.reset()` ricrea il progetto dimostrativo.

## 2. Come è fatta l'app (stato della 1.0)

1. **Web app statica**: `index.html` carica gli script in ordine, senza build. Ogni file è una funzione che si chiama da sola e aggiunge oggetti a `window.M`.
2. **Moduli**:
   - `M.U` (`js/util.js`): formattazione, date in giorni (`dn`), DOM (`U.$`, `U.$$`), `U.download`, `U.uid`, `U.clone`;
   - `M.Cal` (`js/calendar.js`): calendari, giorni lavorativi;
   - `M.CPM` (`js/cpm.js`): `schedule(p, db, opt)`, `trace`, `quality`, tipi e vincoli;
   - `M.Costs` (`js/costs.js`): costi, EV, curve, aggregazioni;
   - `M.Demo` (`js/demo.js`): dati dimostrativi, `snapOf`;
   - `M.Info` (`js/info.js`): catalogo delle icone i (`I`) e degli indici (`EVI`), ogni voce con l'ancora della guida;
   - `M.Store` (`js/store.js`, nelle viste chiamato `S`): database, preferenze dell'interfaccia, anteprima, versioni, permessi;
   - `M.Zip` (`js/zip.js`): zip, lettura e scrittura Excel;
   - `M.Exchange` (`js/exchange.js`): formati di scambio;
   - `M.UI` (`js/ui.js`): icone `UI.ic`, icona info `UI.i`, `UI.modal`, `UI.confirm`, `UI.prompt`, `UI.toast`, `UI.popover`, `UI.table`, `UI.card`, grafici;
   - `M.VH` (`js/views/common.js`): contesto di calcolo `VH.ctx()`, campi delle colonne `VH.fieldsAll()`, date delle attività;
   - `M.App` (`js/app.js`): navigazione, barra superiore, barra laterale, eventi globali;
   - `M.Views.<nome>` (`js/views/*.js`): una vista per modulo, con `render()` che restituisce HTML e `after()` per gli eventi dopo il disegno.
3. **Eventi**: in `js/app.js` un solo ascoltatore per tipo. Un elemento con `data-a="nome"` chiama `M.A.nome(el, ev)` al clic; `data-c="nome"` chiama `M.C.nome(el, ev)` al cambio; `data-i="nome"` chiama `M.I.nome(el, ev)` mentre si scrive (con 220 ms di attesa).
4. **Disegno**: `App.render(keepScroll)` ricostruisce tutto `#app` (barra superiore, banda dell'anteprima, barra laterale, vista). Ogni modifica emette `'change'` e porta a un nuovo disegno completo. Il task T-11 aggiunge il disegno di una sola regione.
5. **Dati**:
   - `S.db` è tutto il database, salvato in `localStorage` alla chiave `meridian.db.v1` (fino al task T-05);
   - `S.ui` contiene lo stato dell'interfaccia, in `meridian.ui.v1`;
   - `S.P()` è il progetto su cui si lavora (la copia in anteprima se è aperta), `S.confirmed()` il progetto confermato;
   - `S.mutate(fn, { cap, affects, preview })` applica una modifica: in modalità manuale salva e segna "Da ricalcolare", in anteprima ricalcola subito sulla copia;
   - `S.f9()` schedula e crea una versione;
   - `S.undo` contiene fino a 40 copie del progetto per Ctrl+Z.
6. **Guida**: `guida/index.html`, pagina statica con ancore `s1-1`, `s2-3`...; le icone i ci portano con l'ancora del catalogo.
7. **Pubblicazione**: `python3 tools/build.py` aggiorna `sw.js` (elenco dei file per l'uso offline) e lo zip portable. Va lanciato alla fine di ogni fase e ogni volta che si aggiunge o si toglie un file in `css/`, `js/`, `img/`, `fonts/`, `guida/`.

## 3. Ambiente

1. **Server locale**: dalla radice del repository `python3 -m http.server 8765`, poi http://localhost:8765/.
2. **Browser automatico**: Playwright con Chromium (`require('playwright')`). Gli script di verifica stanno in `tools/` (task T-01, T-02).
3. **Diario**: ogni task aggiunge in `docs/v2/diario.md` una riga: data, blocco, task, esito delle verifiche, note. I blocchi sono in [blocchi.md](../blocchi.md).

## 4. Verifiche comuni (prima di ogni commit)

1. `node tools/verifica.js`: apre ogni pagina dell'app, riporta gli errori della console e salva le immagini in `tools/out/`. Atteso: "0 errori".
2. `node tools/test/run.js`: esegue i test. Atteso: tutti superati.
3. `node tools/regole.js`: controlla le regole di testo e di codice. Atteso: "0 violazioni".
4. Guardare le immagini delle pagine toccate in `tools/out/`: niente sovrapposizioni, testi tagliati o pagine vuote.
5. Le verifiche specifiche della scheda.

Se una verifica fallisce: correggere, ripetere al massimo due volte, poi fermarsi e descrivere il problema nel diario senza fare il commit.

## 5. Formato delle schede

Ogni task ha: **Backlog** (voci che realizza), **Obiettivo**, **Prima leggi**, **File**, **Passi**, **Non fare**, **Verifica**, **Commit**. I nomi di funzioni e campi indicati nei passi vanno usati esattamente così, perché i task successivi li richiamano.

## 6. Fatto quando

Un task è fatto quando: tutti i passi sono eseguiti, le verifiche comuni e quelle della scheda passano, il diario è aggiornato, il commit è fatto con il messaggio indicato. Una fase è fatta quando tutti i suoi task sono fatti e `python3 tools/build.py` è stato eseguito e committato.
