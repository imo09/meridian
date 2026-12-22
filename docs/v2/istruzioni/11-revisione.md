# 11 - Revisione di funzionamento e interfaccia (fase 10)

Ordine: T-109 (fatto), T-110, T-111, T-112, T-113, T-114, T-115, T-116, T-117, T-118, T-119, T-120, T-121, T-122, T-123, T-124, T-125, T-126. Poi, nel blocco B30, T-127 (fatto), T-128 (fatto), T-90 e T-89 (gli ultimi due nel file [10-qualita-rilascio.md](10-qualita-rilascio.md)).

Correzioni nate dalla revisione dell'app. Cosa è stato trovato e perché: [revisione.md](../revisione.md). Come deve apparire: [mock-revisione.html](../mock-revisione.html), otto tavole (si apre con `python3 -m http.server 8765` e poi http://localhost:8765/docs/v2/mock-revisione.html).

## Regole in più per questa fase

1. **I mock valgono per disposizione e misure** (altezze, distanze, ordine dei comandi, parole sui pulsanti), non per i dati di esempio che contengono.
2. **Misure**: da T-116 in poi ogni altezza di comando, distanza e raggio si scrive con le variabili `--ctl`, `--ctl-s`, `--ctl-t`, `--s1 ... --s6`, `--r1 ... --r4`. Nessun numero in px per queste misure nel codice nuovo.
3. **Strumento di misura**: prima di ogni commit `node tools/disposizione.js` (tre minuti). I totali scritti in `docs/v2/disposizione.md` non devono salire rispetto al task precedente; il numero che la scheda dice di portare a zero deve essere zero. Per provare una pagina sola: `node tools/disposizione.js --pagina=controllo/soglie --formato=computer`.
4. **Impronta dei file**: dopo ogni task che tocca `css/` o `js/` si esegue `python3 tools/build.py` prima del commit (vedi diario, "Correzione della splash").
5. **Immagini**: guardare sempre le immagini delle pagine toccate in `tools/out/`, a computer e tablet.
6. **Scelte D-35 ... D-42**: confermate il 22/12/2026 (riga "Scelte della revisione" nel diario): sono decisioni prese, come le altre del backlog, e non si riaprono.
7. **Niente altro**: non si ridisegna ciò che la scheda non nomina. Se una pagina mostra un difetto non elencato, si scrive nel diario e si prosegue.

## T-109 Strumento di misura della disposizione

- **Backlog**: REV-16.
- **Stato**: fatto il 21/12/2026 con la revisione. `tools/disposizione.js` misura in ogni pagina di `tools/pagine.json`, a tre formati (computer 1.366 x 768 e grande 1.920 x 1.080 con le barre di scorrimento classiche, tocco 1.024 x 768 con schermo a tocco), nove controlli: `altezze`, `campi`, `distanze`, `attaccati`, `tagliati`, `larghe`, `barra`, `scorrimento`, `markup`. Scrive `docs/v2/disposizione.md`. Con `--obbligatorio` esce con errore se resta un difetto (lo accende T-126).
- **Valori ammessi oggi nello strumento**: comandi e campi alti 28 o 36 px (40 o 44 al tocco); distanze tra pulsanti vicini 4, 8, 12 o 16 px; almeno 8 px tra un comando e l'elemento sopra; menu a tendina di almeno 56 px; tabelle più larghe della scheda solo dentro un elemento con l'attributo `data-scroll`; barra superiore alta al massimo 60 px.

## T-110 Stato di modifica e permessi

- **Backlog**: REV-01, REV-02.
- **Obiettivo**: quando una modifica non passa l'app dice il motivo vero e il rimedio; lo stato si legge sempre nella barra superiore; i permessi sui dati comuni non dipendono dal progetto aperto; resta sempre almeno un amministratore.
- **Prima leggi**: [revisione.md](../revisione.md) sezione 2.2; mock tavola 6; `js/store.js` (`ROLES`, `can`, `mutate`); `js/app.js` (`top`, `userMenu`, `switchUser`, `phoneCan`, `phoneDo`); `js/views/admin.js` (utenti, `userF`, `userDel`); `js/views/struttura.js` (righe 1-20 e da `const sv` in giù).
- **File**: modifica `js/store.js`, `js/app.js`, `js/views/admin.js`, `js/views/portafoglio.js`, `js/views/struttura.js`, `js/views/controllo.js`, `js/views/curve-editor.js`, `js/views/attivita.js`, `js/views/scambio.js`, `js/views/assistente.js`, `js/gestures.js`, `js/assist.js`, `js/info.js`, `css/app.css`; crea `tools/test/casi/35-permessi.js`.
- **Passi**:
  1. In `js/store.js` sostituisci il metodo `can` con questi cinque (stessa posizione):
     ```js
     /* motivo per cui una modifica non passa: null se passa, altrimenti 'phone', 'remote', 'role', 'baseline' */
     lock(cap, p, o) {
       if (this.phone) return 'phone';
       if (this.remotePreview) return 'remote';
       if (!this.role().caps.includes(cap)) return 'role';
       if (o && o.global) return null;
       p = p || this.confirmed();
       if (p && p.status === 'BASE' && cap !== 'baseline' && cap !== 'admin') return 'baseline';
       return null;
     },
     can(cap, p) { return !this.lock(cap, p); },
     /* dati comuni (EPS, nuovo progetto, calendari, risorse, codici, curve, periodi): non dipendono dal progetto aperto */
     canGlobal(cap) { return !this.lock(cap, null, { global: true }); },
     lockText(why, p) {
       p = p || this.confirmed();
       if (why === 'phone') return 'La vista telefono non modifica il programma: allarga la finestra oltre 700 px, oppure usa Avanzamento.';
       if (why === 'remote') return 'C\'è un\'anteprima aperta nella finestra principale: conferma o annulla lì.';
       if (why === 'baseline') return p.code + ' è in sola lettura (' + M.Lex.low(M.L('baseline')) + '): apri il programma corrente per modificare.';
       return 'Il ruolo ' + this.role().name + ' non permette questa modifica. Cambia utente dal menu in alto a destra.';
     },
     /* vero se la modifica non passa: mostra il messaggio con il motivo */
     deny(cap, p, o) { const w = this.lock(cap, p, o); if (!w) return false; if (M.UI) M.UI.toast(this.lockText(w, p), 'warn'); return true; },
     ```
  2. In `mutate` la riga con `'Il tuo ruolo non permette questa modifica.'` diventa `if (this.deny(cap, c)) return false;`.
  3. Cerca in `js/` la frase `non permette` (`grep -rn "non permette" js/`). Ogni punto che controlla `S.can(...)` e poi mostra un messaggio fisso sul ruolo passa a `S.deny(...)` con lo stesso permesso: `if (S.deny('schedule')) return;`. Dove i permessi sono due in alternativa (`!S.can('a') && !S.can('b')`) resta il controllo e il messaggio diventa `UI.toast(S.lockText(S.lock('a')), 'warn')`. In `js/gestures.js` il testo del suggerimento usa `S.lockText(S.lock(cap))`. In `js/assist.js` il motivo scritto nel risultato usa `S.lockText(S.lock(CAP[k]))`. Restano come sono i messaggi che parlano dei Focus (`js/focus.js`, `js/views/attivita.js`) e quello del modulo da campo in `js/views/avanzamento.js`.
  4. Dati comuni: in `js/views/portafoglio.js` i due controlli di `newEps` e del nuovo progetto diventano `if (S.deny('structure', null, { global: true })) return;`. In `js/views/controllo.js` la creazione del progetto di studio usa `S.canGlobal`. In `js/views/curve-editor.js` la libreria delle curve usa `S.canGlobal`.
  5. In `js/views/struttura.js`: accanto a `const can = () => S.can('structure');` aggiungi `const canG = () => S.canGlobal('structure');`. Nelle funzioni `tabEps`, `tabCal`, `tabRes`, `tabCodes`, `tabCurves`, `tabFp` ogni `can()` diventa `canG()`. La funzione `guard` prende un argomento: `const guard = (g) => { if (S.deny('structure', null, g ? { global: true } : null)) return false; snap = M.Diff.snapDb(S.db); return true; };`. Ogni comando che modifica EPS, OBS, calendari, risorse, ruoli, codici, campi personalizzati, curve, conti, periodi chiama `guard(true)`; quelli di progetto, WBS e tavole restano `guard()`.
  6. In `js/views/admin.js`: funzione `adminsLeft(senza)` che conta gli utenti con ruolo `admin` escluso l'indice `senza`. In `userF`, se il campo è `role`, l'utente era `admin`, il valore nuovo non è `admin` e `adminsLeft(i) === 0`: non cambiare, `UI.toast('Serve almeno un amministratore: prima dai il ruolo a un altro utente.', 'warn')` e `M.App.render(true)`. In `userDel` lo stesso controllo. Nella tabella il menu del ruolo dell'unico amministratore è `disabled`, con sotto la tabella la frase del mock. La riga "Telefono - sola lettura" della tabella dei permessi diventa "Vista telefono (sotto 700 px)".
  7. Pillola di stato in `App.top()` (`js/app.js`), subito dopo il selettore del progetto, al posto del chip "Baseline: sola lettura":
     - calcolo: `const lk = S.phone ? 'phone' : S.remotePreview ? 'remote' : c.status === 'BASE' ? 'baseline' : !S.role().caps.length ? 'role' : null;`
     - bloccato: `<button type="button" class="est ro" data-a="lockInfo">` con icona `lock` e testo "Sola lettura: baseline", "Sola lettura: ruolo", "Sola lettura: vista telefono", "Sola lettura: anteprima altrove";
     - non bloccato e ruolo con `schedule`: `<span class="est ed">` con icona `edit` e "Modifica attiva";
     - non bloccato e ruolo senza `schedule`: `<button class="est ro" data-a="lockInfo">` con "Modifica parziale".
     - i chip "Anteprima non confermata", "Da ricalcolare" e "Ricalcolo in anteprima" restano dopo la pillola.
  8. Azione `lockInfo` in `M.A` (`js/app.js`): `UI.popover` con titolo, spiegazione e rimedio come nel mock. Baseline: pulsante "Apri <codice del programma corrente dello stesso lavoro>" che chiama `S.setActive`. Ruolo e Modifica parziale: elenco dei permessi del ruolo (le etichette di `CAPS` in `js/views/admin.js`: esportale come `M.Views.admin.CAPS`) e pulsante "Cambia utente" che apre `userMenu`. Vista telefono: testo del mock.
  9. `css/app.css`: classi `.est`, `.est.ed`, `.est.ro` copiate dal mock (sezione "barra superiore"); in `.est` usa 28 px di altezza finché T-116 non porta le variabili.
  10. Nel menu dell'utente (`userMenu`) la prima riga diventa "Utente attivo: <nome> - <ruolo>".
  11. `js/info.js`: correggi i testi delle voci `roles` e `phone` secondo le nuove regole (la vista telefono dipende dalla larghezza, i comandi al tocco dal dito).
  12. Test `tools/test/casi/35-permessi.js`: (a) con un progetto BASE attivo `S.lock('schedule') === 'baseline'`, `S.canGlobal('structure') === true`, e `S.mutate` restituisce `false`; (b) con l'utente `u4` (Sola lettura) `S.lock('schedule') === 'role'`; (c) con `S.phone = true` `S.lock('schedule') === 'phone'` (poi rimetti `false`); (d) `M.C.userF` sul ruolo dell'unico amministratore non lo cambia; (e) `S.lockText('baseline')` contiene il codice del progetto.
- **Non fare**: non cambiare i ruoli né i loro permessi (`ROLES`); non toccare `phoneCan` e `phoneDo`.
- **Verifica**: `grep -rn "Il tuo ruolo non permette" js/` trova solo le righe dei Focus e del modulo da campo; nel browser, con ED-A_BL01 aperto: la pillola dice "Sola lettura: baseline", il clic propone "Apri ED-A_2026-10-31", "Nuovo progetto" nel Portafoglio funziona, un doppio clic su una cella del Gantt mostra il messaggio della baseline; a 690 px di larghezza la pillola non c'è (vista telefono) e i messaggi parlano della vista telefono.
- **Commit**: `Mostra il motivo vero della sola lettura e protegge l'amministratore`.

## T-111 Comandi al tocco solo con il dito

- **Backlog**: REV-03.
- **Obiettivo**: con mouse o trackpad l'app resta quella da computer anche in una finestra stretta; i comandi da tablet (bersagli grandi, foglio Dettagli, righe alte) si accendono solo quando il puntatore principale è il dito; il foglio Dettagli si apre a richiesta.
- **Prima leggi**: [revisione.md](../revisione.md) sezione 2.2; `js/app.js` (`PHONE_MQ`, `isPhone`, `isTablet`, `render`, ascoltatore di `resize`); `js/panels.js` (`sheet`, `render`, `open`, `sheetHtml`); `js/views/attivita.js` (cerca `isTablet`, `tapEdit`, `panelTab`, il `dblclick`); `css/app.css` (cerca `body.tablet` e i due `@media (max-width`); `tools/verifica.js`; `tools/scenari.js` (opzione `touch`) e `tools/scenari/03-mese.js`.
- **File**: modifica `js/app.js`, `js/panels.js`, `js/views/attivita.js`, `js/views/impostazioni.js`, `js/store.js` (preferenze predefinite, se servono), `css/app.css`, `tools/verifica.js`, `tools/scenari/03-mese.js`, `tools/test/casi/30-trasversali.js` solo se fallisce.
- **Passi**:
  1. Preferenza nuova `interface.touch` con valori `'auto'` (predefinito), `'on'`, `'off'`, letta con `S.pref('interface.touch')`.
  2. In `js/app.js` aggiungi `isTouch() { const t = S.pref('interface.touch') || 'auto'; return t === 'on' || (t === 'auto' && !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)); }` e cambia `isTablet()` in `return !App.isPhone() && App.isTouch();`. Il nome resta `isTablet` perché molti punti lo chiamano: ora significa "comandi al tocco su schermo non da telefono".
  3. `isPhone()` non cambia (sotto 700 px la vista da computer non ci sta), ma in `js/views/mobile.js` la nota "Vista da telefono aperta dal computer" compare anche quando `!App.isTouch()`: "Finestra stretta: vista telefono, in sola lettura. Allarga la finestra oltre 700 px per lavorare."
  4. In `css/app.css` il blocco `@media (max-width: 1180px)` resta legato alla larghezza (barra laterale a icone); tutte le regole `body.tablet` restano legate alla classe, che ora segue il tocco. Togli da `@media (max-width: 820px)` le regole di `.gw`, `.gl`, `.gsplit`, `.gr` (tabella sopra e Gantt sotto): la disposizione affiancata vale sempre; in quel blocco aggiungi `.gl { width: min(var(--glw, 300px), 46%); }`.
  5. Foglio Dettagli a richiesta: in `js/panels.js` il foglio si mostra solo se il pannello è stato aperto con un comando (`Panels.open('detail')`, doppio tocco su una barra, voce "Dettagli" del menu del tocco prolungato, scorciatoia). Selezionare una riga non lo apre: se oggi la selezione chiama `open` o segna il pannello come visibile, in modalità tocco tieni uno stato `sheetOpen` che parte spento, si accende con i comandi detti e si spegne con la X, con Esc e con il cambio di pagina. Altezza del foglio 46vh invece di 60vh.
  6. In `js/views/attivita.js` aggiungi alla barra degli strumenti del Programma, solo in modalità tocco, il pulsante con icona `dockB` e `aria-label="Dettagli dell'attività selezionata"` che apre il foglio (spento se non c'è selezione).
  7. In Impostazioni › Interfaccia aggiungi la riga "Comandi al tocco" con i tre segmenti "Automatico", "Sempre", "Mai" e la frase "Automatico li accende quando si usa il dito (tablet); con il mouse restano spenti".
  8. `tools/verifica.js`: i formati `telefono`, `telefono-orizz` e `tablet` si aprono in un contesto con `hasTouch: true` (`browser.newContext({ viewport, hasTouch: true })`), quello da computer no. Aggiungi un formato `stretta` (1.024 x 768 senza tocco) con le sole pagine `programma/gantt`, `controllo/ev`, `struttura/wbs`: nessun elemento esce in larghezza. In `tools/scenari/03-mese.js` il passo del modulo da campo sul tablet usa un contesto con `touch: true`.
- **Non fare**: non cambiare le soglie di larghezza (700 e 1.180 px) né la vista telefono.
- **Verifica**: nel browser a 1.100 x 760 senza tocco: nessuna classe `tablet` sul `body`, clic su una riga non apre nulla sopra la tabella, doppio clic sul nome apre la cella; con l'emulazione del tocco del browser accesa: righe alte 40 px, il tocco su una riga la seleziona senza aprire il foglio, il pulsante Dettagli lo apre al 46% dell'altezza; `node tools/verifica.js` 0 errori; `node tools/scenari.js` tutti superati.
- **Commit**: `Accende i comandi al tocco solo con il dito e apre il foglio dei dettagli a richiesta`.

## T-112 Errori trovati dalla revisione

- **Backlog**: REV-04.
- **Obiettivo**: chiudere gli errori E-01, E-02, E-10, E-11, E-14 di [revisione.md](../revisione.md), sezione 3.
- **Prima leggi**: `js/views/reticolo.js` (funzione `layout`); `js/store.js` (`swapStack`, `reset`, `setActive`); `js/ui.js` (`UI.table`); `js/views/costi.js` (ricavi per voce, grafici di Materiali e Curve economiche); `js/lexicon.js` (`M.Lex.low`, generi e articoli se ci sono); `js/ui.js` (funzioni dei grafici a linee).
- **File**: modifica `js/store.js`, `js/views/reticolo.js`, `js/ui.js`, `js/views/costi.js`, `js/views/risorse.js`, `js/views/struttura.js`, `js/lexicon.js` (solo se serve l'articolo); aggiungi i test in `tools/test/casi/10-annulla.js` e `tools/test/casi/16-ricavi.js`.
- **Passi**:
  1. **E-01, selezione orfana**. In `js/store.js` aggiungi `fixSel() { const p = this.P(); const has = (id) => !!(p && p.activities.some((a) => a.id === id)); if (this.ui.sel && !has(this.ui.sel)) this.ui.sel = null; if (this.ui.cell && !has(this.ui.cell.id)) this.ui.cell = null; if (Array.isArray(this.ui.multi)) this.ui.multi = this.ui.multi.filter(has); }` (controlla il nome vero del campo della selezione multipla e adattalo). Chiamala alla fine di `swapStack`, in `reset`, dopo il ripristino di un backup e dopo la conferma o l'annullamento di un'anteprima, prima di `emit`.
  2. In `js/views/reticolo.js`, funzione `layout`: prima di ordinare, scarta gli id che non hanno attività: `[...ids].map((id) => ctx.byId.get(id)).filter(Boolean)` (nei due rami, con e senza gruppi) e dovunque l'insieme `ids` venga usato per disegnare.
  3. **E-02, testo della tabella vuota**. In `UI.table` (`js/ui.js`) aggiungi l'opzione `emptyHtml`: se presente si scrive così com'è, altrimenti resta `esc(o.empty)`. In `js/views/costi.js` la tabella "Ricavi per voce" passa `emptyHtml` al posto di `empty`. Riscrivi la frase senza articolo davanti al termine: "Nessuna riga di ricavo: valore stimato dal contratto (EV / BAC). Le righe si aggiungono nel pannello dettagli, scheda Costi e ricavi.", con `UI.term('ev')` e `UI.term('bac')` per le due sigle.
  4. **E-10, etichetta tagliata in Materiali**. Nel grafico della cumulata l'etichetta a destra della curva deve stare dentro il disegno: riserva a destra uno spazio pari alla larghezza del testo (stima 7 px per carattere, corpo 13) oppure, se la curva finisce oltre il 70% della larghezza, scrivi l'etichetta sopra l'ultimo punto, allineata a destra (`text-anchor: end`).
  5. **E-11, etichette sopra le linee in Curve economiche**. Le tre etichette alla data date (AC, PV, EV) si mettono in colonna a sinistra della linea della data date, distanti almeno 16 px in verticale l'una dall'altra, ordinate per valore, ognuna con un trattino sottile fino al suo punto.
  6. **E-14, parole in inglese**. In Risorse e in Struttura › Risorse i tipi si mostrano "Manodopera", "Mezzi", "Materiali" (il valore salvato `Labor`, `Nonlabor`, `Material` non cambia): una funzione `resTypeLabel(t)` in `js/views/common.js` usata in titoli di gruppo, menu e Anagrafica. In Struttura › Calendari e Codici "global" e "project" diventano "comune" e "di progetto".
  7. Test: in `10-annulla.js` "Annulla dopo una nuova attività toglie la selezione": crea un'attività, selezionala, `S.undoLast({ quiet: true })`, attesi `S.ui.sel === null` e `M.Views.reticolo.render()` senza eccezioni. In `16-ricavi.js` "la tabella vuota dei ricavi non mostra codice": su un progetto senza righe di ricavo l'HTML della vista non contiene `&lt;button`.
- **Verifica**: nel Reticolo "+ Attività" e poi Ctrl+Z: il reticolo resta; Costi e ricavi › Ricavi e SIL senza codice a schermo e senza scorrimento orizzontale; `node tools/disposizione.js`: `markup` 0 in tutti i formati; immagini di Materiali e Curve economiche guardate.
- **Commit**: `Corregge gli errori trovati dalla revisione`.

## T-113 Programma: una sola barra verticale e altezza piena

- **Backlog**: REV-05.
- **Obiettivo**: nel Programma si vede una sola barra di scorrimento verticale, a destra del Gantt; la pagina non scorre; tabella e Gantt restano allineati fino all'ultima riga.
- **Prima leggi**: [revisione.md](../revisione.md) sezione 2.3; mock tavola 3; `css/app.css` (regole `.gw`, `.gl`, `.gr`, `.gsplit`, `.netw`, `.main`, `.dock-b`, `.sbar`); `js/views/attivita.js` (dove nasce `<div class="gw" id="gw"`, i due ascoltatori `scroll` di `gl` e `gr`, il divisore `gsplit`, `vUpdate`); `js/views/reticolo.js` (contenitore `.netw`).
- **File**: modifica `css/app.css`, `js/views/attivita.js`, `js/views/reticolo.js`, `js/app.js`, `tools/verifica.js`.
- **Passi**:
  1. In `css/app.css`, dopo le regole esistenti di `.gl` e `.gr`:
     ```css
     /* una sola barra verticale: quella della tabella finisce sotto il divisore e il Gantt */
     #gl { overflow: scroll; margin-right: calc(-1 * var(--sbw, 0px)); scrollbar-gutter: auto; }
     #gr { overflow: scroll; }
     .gsplit, #gr { position: relative; z-index: 2; }
     ```
     Le due parti hanno così sempre la barra orizzontale (stessa altezza utile) e la barra verticale di `#gl` resta coperta.
  2. In `js/views/attivita.js`, nella funzione che gira dopo il disegno (dove si registrano gli ascoltatori di `gl` e `gr`), misura la barra: `const sbw = gl.offsetWidth - gl.clientWidth; gl.parentNode.style.setProperty('--sbw', sbw + 'px');`. La larghezza visibile della tabella deve restare quella scelta: dove `--glw` si applica alla larghezza di `.gl`, somma `--sbw` (`width: min(calc(var(--glw, 560px) + var(--sbw, 0px)), calc(100% - 10px))`).
  3. Altezza: togli `height: calc(100vh - 230px)` da `.gw` e `height: calc(100vh - 330px)` da `.netw`. In `js/app.js` aggiungi `App.fit()`:
     ```js
     /* il Programma riempie la finestra: altezza del Gantt o del Reticolo fino alla barra di stato */
     fit() {
       const el = document.getElementById('gw') || document.querySelector('.netw'); if (!el || App.isPhone()) return;
       const sb = document.querySelector('.sbar'), db = document.querySelector('.dock-b');
       const sotto = (sb ? sb.offsetHeight : 0) + (db ? db.offsetHeight : 0) + 8;
       el.style.height = Math.max(300, window.innerHeight - el.getBoundingClientRect().top - window.scrollY - sotto) + 'px';
     },
     ```
     Chiamala alla fine di `App.render`, dopo `renderRegion`, nell'ascoltatore di `resize` e dopo l'apertura o la chiusura delle righe Focus e Percorsi critici e dei pannelli in basso. Per le pagine del Programma riduci a 8 px il margine sotto di `.main` (regola `.main:has(> .ptool)`).
  4. Stampa: nel blocco `@media print` aggiungi `#gl { margin-right: 0; }`.
  5. `tools/verifica.js`: il controllo del Programma compatto misura ancora inizio tabella e altezza del Gantt; aggiungi che a 1.366 x 768 e a 1.280 x 720 `document.documentElement.scrollHeight <= window.innerHeight`.
- **Non fare**: non cambiare la sincronizzazione dello scorrimento né il disegno delle righe visibili (`vUpdate`); non toccare lo scorrimento del telefono.
- **Verifica**: `node tools/disposizione.js --pagina=programma/gantt`: `scorrimento` 0 nei tre formati; nel browser con le barre classiche (`chromium` con `--disable-features=OverlayScrollbar`) una sola barra verticale, la rotella sopra la tabella muove anche il Gantt, l'ultima riga di tabella e Gantt è alla stessa quota anche scorrendo fino in fondo; trascinare il divisore funziona e la larghezza resta dopo il ricaricamento; `node tools/prestazioni.js` senza misure oltre soglia.
- **Commit**: `Lascia al Programma una sola barra verticale e riempie la finestra`.

## T-114 Programma: comandi su una riga

- **Backlog**: REV-06.
- **Obiettivo**: sopra la tabella resta una sola riga di comandi (mock tavola 3): Focus e percorsi critici diventano due selettori, la scala del tempo è in vista, la riga di inserimento rapido compare solo dove serve.
- **Prima leggi**: mock tavola 3; scheda T-104 in [06-gantt-tabella.md](06-gantt-tabella.md); `js/views/attivita.js` (barra `.ptool`, righe `.fbar` e `.pathsbar`, `quickRows`, `quickHtml`, menu Visualizza); `css/app.css` (regole `.ptool`, `.fbar`, `.pathsbar`, `.qrow`).
- **File**: modifica `js/views/attivita.js`, `js/views/reticolo.js`, `css/app.css`, `tools/verifica.js`, `guida/index.html` (paragrafo del Programma).
- **Passi**:
  1. La barra `.ptool` contiene, nell'ordine: indietro; nome della sottopagina; "Attività" (icona più); "Incolla da Excel"; linea verticale; selettore "Focus <nome>"; selettore "Critici <numero>"; spazio elastico; segmento della scala (meno, livello, più); "Traccia"; "Visualizza"; "Altro" (tre punti). Altezza dei comandi 28 px, della barra 44 px.
  2. I selettori sono pulsanti a pillola (`.pick` nel mock). Al clic aprono un `UI.popover` largo 420 px che contiene esattamente il contenuto che oggi sta nella riga aperta (elenco dei Focus con Salva, Modifica, Duplica, Elimina, riordino; elenco dei percorsi con i loro interruttori). Le righe `.fbar` e `.pathsbar` non si disegnano più; le preferenze `programma.focusOpen` e `programma.critOpen` non si usano più (non toglierle dai dati salvati).
  3. Il segmento della scala usa le funzioni di zoom esistenti (le stesse della rotella con Ctrl e del menu Visualizza); l'etichetta centrale è il livello corrente (Giorni, Settimane, Mesi, Trimestri) e apre il menu dei livelli.
  4. Sotto i 1.280 px "Incolla da Excel", "Traccia" e "Visualizza" mostrano solo l'icona (con `aria-label` e `title`); sotto i 900 px anche "Attività", e il segmento della scala entra nel menu "Altro".
  5. Riga di inserimento rapido: `quickRows` la aggiunge solo nel gruppo che contiene l'attività selezionata e, sempre, in fondo all'ultimo gruppo. Sull'intestazione di ogni gruppo compare al passaggio del mouse un pulsante con icona più (`aria-label="Nuova attività in <gruppo>"`) che apre la riga rapida in quel gruppo.
  6. Reticolo: la riga "Percorsi critici" diventa lo stesso selettore nella barra; la riga con "Mostra", "Raggruppa per WBS", zoom e "Immagine" resta, con i comandi a 28 px e 8 px tra loro.
  7. `tools/verifica.js`: il controllo "la tabella comincia entro 190 px" diventa "entro 140 px" a 1.280 x 720; togli il controllo sulla riga Focus aperta.
  8. Guida, residui di B25: al par. 2.1 l'etichetta "Baseline: sola lettura" diventa la pillola di stato ("Modifica attiva", "Sola lettura: baseline" ... con il comando per aprire il programma corrente); nel paragrafo del tablet si spiega che il foglio Dettagli si apre con il suo pulsante o con un doppio tocco su una barra, e che "Comandi al tocco" si sceglie in Impostazioni › Interfaccia.
- **Non fare**: non cambiare cosa fanno Focus e percorsi critici, né le scorciatoie Alt+1...9.
- **Verifica**: a 1.366 x 768 si contano almeno 20 righe di attività visibili nel dimostrativo; i due selettori aprono e chiudono con Esc; Alt+2 cambia Focus e il selettore mostra il nome nuovo; `node tools/test/run.js` tutti superati (correggi i test che cercano `.fbar`); `node tools/scenari.js` tutti superati.
- **Commit**: `Porta i comandi del Programma su una riga`.

## T-115 Date scritte nelle colonne Inizio e Fine

- **Backlog**: REV-07.
- **Obiettivo**: scrivere una data nelle colonne Inizio e Fine fa qualcosa di utile e annullabile, invece di rispondere solo "calcolato".
- **Prima leggi**: `js/views/common.js` (oggetti `EDIT` e `RO`, funzione `ED`); `js/views/detail.js` (`fieldError`, `applyField`, `applyRaw`); `js/gestures.js` (`setCstr`, gesto `move`); `js/calendar.js` (`Cal.workDaysIn`, `Cal.nextWork`).
- **File**: modifica `js/views/common.js`, `js/views/attivita.js` (solo il testo dei messaggi), `guida/index.html`; aggiungi test in `tools/test/casi/14-celle.js`.
- **Passi**:
  1. In `EDIT` (`js/views/common.js`) aggiungi `start` e `finish`, di tipo `'date'`, e togli `start` e `finish` da `RO`.
  2. `start`: `when: (a) => a.type !== 'wbs' && a.type !== 'loe' && !a.af`. `value`: la data mostrata nella colonna. `apply(w, a, v)`: se `a.as` (attività iniziata) applica il campo `as` con `DT().applyField(a, 'as', v, w)`; altrimenti `a.cstr = { t: 'SNET', d: v }` (v in formato ISO `aaaa-mm-gg`). `check`: data non valida restituisce "Data non valida".
  3. `finish`: `when: (a) => a.type !== 'wbs' && a.type !== 'loe' && !CPM.isMile(a) && !a.af`. `apply`: attività non iniziata: nuova durata originale `a.od = M.Cal.workDaysIn(calendario dell'attività, giorno di inizio calcolato, giorno scritto)`; attività in corso: `a.rd` = giorni lavorativi dal primo giorno lavorativo dopo la data date al giorno scritto. `check`: una fine prima dell'inizio (o prima della data date per le attività in corso) restituisce "La fine deve essere dopo l'inizio".
  4. Dopo l'applicazione un messaggio dice cosa è successo, con Annulla: "A1025: vincolo Inizio non prima del 24/11/26" oppure "A1025: durata 18 g (fine 14/12/26 dopo F9)". Usa `UI.toast(testo, 'info', { action: { label: 'Annulla', run: () => S.undoLast() } })`.
  5. Guida: nel paragrafo della tabella del Programma aggiungi tre righe su cosa succede scrivendo una data in Inizio e in Fine.
  6. Test in `14-celle.js`: data scritta in Inizio su un'attività non iniziata crea `cstr.t === 'SNET'` con quella data; data scritta in Fine su un'attività non iniziata di 15 giorni, cinque giorni lavorativi più avanti, porta `od` a 20; su un'attività finita la cella resta in sola lettura.
- **Non fare**: non cambiare il gesto di spostamento delle barre né le regole dei vincoli.
- **Verifica**: nel browser doppio clic su Inizio di A1025, data di una settimana dopo, Invio: compare il messaggio, l'attività mostra il segnale di vincolo dopo F9, Ctrl+Z toglie il vincolo; lo stesso su Fine cambia la durata.
- **Commit**: `Rende scrivibili le colonne Inizio e Fine del Programma`.

## T-116 Misure comuni nel foglio di stile

- **Backlog**: REV-08.
- **Obiettivo**: tre altezze, sei distanze e quattro raggi in variabili, usati da pulsanti, campi, menu a tendina, segmenti, schede e pillole di tutta l'app.
- **Prima leggi**: mock tavola 1 e, nel sorgente di [mock-revisione.html](../mock-revisione.html), il blocco di stile tra `INIZIO MISURE` e `FINE MISURE`; `css/app.css` (regole `.btn`, `.btn-p`, `.btn-d`, `.sm`, `.ibx`, `.inp` e varianti, `select`, `.seg` scritta due volte, `.acts`, `.card`, `.card-h`, `.chip`, `.tib`, `.sbtn`, `.tav`, `.psw`, `.ptool`, il blocco "tablet e telefono: bersagli di almeno 40 x 40 px"); [palette.md](../riferimenti/palette.md) (i colori non cambiano).
- **File**: modifica `css/app.css`; crea `docs/v2/riferimenti/misure.md`.
- **Passi**:
  1. In `:root` aggiungi le variabili del blocco MISURE: `--ctl: 36px; --ctl-s: 28px; --ctl-t: 44px; --s1 ... --s6; --r1 ... --r4; --t1 ... --t7`.
  2. Pulsanti: `.btn, .btn-p, .btn-d` prendono `height: var(--ctl)` al posto di `min-height: 40px`, `padding: 0 var(--s3)`, `border-radius: var(--r2)`, `gap: var(--s2)`, corpo `var(--t3)`. Aggiungi `.btn-g` (discreto) e `.ib` (sola icona) come nel mock. La variante `.sm` vale per tutti: `height: var(--ctl-s); padding: 0 var(--s2); font-size: var(--t2)`. Togli le eccezioni che cambiano l'altezza dei pulsanti in un contesto (`.ptool .btn.sm` e simili): l'altezza viene solo da `.sm`.
  3. `.ibx` diventa uguale a `.ib.sm.g` (28 x 28 px, senza bordo): le pagine non cambiano classe.
  4. Campi: `.inp` e `select` con `height: var(--ctl)` al posto di `min-height`; `.inp.sm`, `.inp.md`, `.inp.xs`, `.inp.xxs` tutte con `height: var(--ctl-s)` (le larghezze restano). `textarea.inp` tiene `height: auto` e `min-height: 72px`.
  5. `.seg`: una sola regola (togli la seconda, verso la riga 812, dopo aver portato nella prima ciò che serve): contenitore alto `var(--ctl)`, `.seg.sm` alto `var(--ctl-s)`, raggio `var(--r2)`.
  6. Barra superiore: `.tib`, `.tav`, `.sbtn`, `.psw` alti `var(--ctl)`.
  7. Righe di comandi: `.acts { gap: var(--s2); }` e, per staccarle da ciò che sta sopra, `:is(.tw, table, ul, ol, dl, textarea, p, .drop, .tags) + :is(.acts, .btn, .btn-p, .btn-d) { margin-top: var(--s3); }`. Dove un pulsante sta da solo sotto una tabella senza `.acts` (elenco `attaccati` di `docs/v2/disposizione.md`), nella vista avvolgilo in `<div class="acts">`.
  8. Schede e finestre: `.card` raggio `var(--r3)`, `.card-h` con `min-height: var(--ctl-s)` e `margin-bottom: var(--s3)`; `.pop`, `.modal` raggio `var(--r4)`. I raggi 7 e 10 px spariscono: comandi 6, schede 8, finestre 12. Restano 2 e 3 px per barre e segni piccoli e 999 per le pillole.
  9. Tocco: il blocco "bersagli di almeno 40 x 40 px" diventa `:is(body.tablet, body.phone) { --ctl: var(--ctl-t); --ctl-s: 40px; }`; restano le regole che allargano con `::after` l'area di tocco dei comandi dentro il testo.
  10. `docs/v2/riferimenti/misure.md`: la tabella delle misure, i quattro tipi di pulsante, le regole "una riga, una altezza", "8 tra pulsanti, 16 tra gruppi, 12 sotto le tabelle", "azione principale ultima a destra", "verbo e oggetto sui pulsanti", copiate dal mock tavola 1.
- **Non fare**: non cambiare colori, caratteri e larghezze delle colonne; non toccare le celle della tabella del Programma (`#gl`) né la barra di stato.
- **Verifica**: `node tools/disposizione.js`: nel formato computer `altezze` sotto 80 e `campi` sotto 40 (erano 536 e 326); scrivi nel diario i numeri nuovi dei nove controlli; `node tools/verifica.js` 0 errori (i bersagli del tablet restano almeno 40 x 40); guarda le immagini di `portafoglio`, `programma_gantt`, `avanzamento_inserimento`, `controllo_soglie`, `costi_contratto`, `struttura_wbs`, `struttura_risorse`, `scambio_export`, `stampe`, `amministrazione_utenti`, `impostazioni_interfaccia` e le stesse con il prefisso `tablet_`: nessun testo tagliato, nessun comando sovrapposto.
- **Commit**: `Porta altezze, distanze e raggi in variabili comuni`.

## T-117 Barra superiore su una riga

- **Backlog**: REV-09.
- **Obiettivo**: barra superiore alta 56 px, su una riga a ogni larghezza da 700 px, con i comandi sempre nello stesso posto (mock tavola 2).
- **Prima leggi**: mock tavola 2; `js/app.js` (`top`, `topTools`, `topUndo`, `topBell`, `topCog`, `projMenu`, azione `schedPanel`); `js/views/ricerca.js` (`field`, apertura con Ctrl+F); `css/app.css` (regole `.top` e figli, `.hide-sm`).
- **File**: modifica `js/app.js`, `js/views/ricerca.js`, `css/app.css`, `guida/index.html` (se descrive la barra).
- **Passi**:
  1. `.top`: `flex-wrap: nowrap; height: 56px; min-height: 56px; padding: 0 var(--s4); gap: var(--s3);`.
  2. Ordine, da sinistra: marchio; progetto; pillola di stato (T-110); chip "Da ricalcolare" o "Anteprima non confermata"; spazio elastico; ricerca; gruppo Annulla, Ripeti, Cronologia; Schedula con la freccia; campanella; guida; impostazioni; utente.
  3. La Cronologia si disegna sempre, dentro lo stesso gruppo di Annulla e Ripeti; in Portafoglio e Impostazioni è `disabled` con suggerimento "Cronologia: apri un progetto".
  4. Togli dalla barra `UI.i('dataDate')` e `UI.i('f9')`. In fondo al menu del progetto aggiungi la voce "Cos'è la data date" e nel riquadro della freccia di Schedula la voce "Cosa fa F9", che aprono le stesse informazioni.
  5. Utente: da 1.280 px il pulsante mostra iniziale, nome e ruolo (`.tav-u` nel mock); sotto, solo l'iniziale. `aria-label` invariato.
  6. `@media (max-width: 1279px)`: la ricerca diventa un pulsante con la lente; al clic o con Ctrl+F la barra prende la classe `searching`, che nasconde gli altri comandi e mostra il campo a tutta larghezza; Esc o la perdita del fuoco la toglie. Il tasto F9 sparisce dall'etichetta di Schedula. Guida e impostazioni entrano nel menu di un pulsante con i tre punti (`data-a="topMore"`).
  7. `@media (max-width: 899px)`: il marchio mostra solo il segno; nel selettore del progetto sparisce la seconda riga.
  8. Residuo di B25: la pillola di stato e il chip dell'anteprima insieme non mandano la barra su due righe; si tolgono le regole provvisorie di T-110 (`@media (min-width: 1181px)` su `.psw` e `.gsrch`) se non servono più.
  9. Residuo di B26: con il pannello Dettagli in basso a 1.366 x 768 la pagina del Gantt scorre di 60 px. Il minimo di altezza del Gantt scende da 300 a 240 px (`App.fit` in `js/app.js`, `.gw` e `.netw` in `css/app.css`) e la pagina non scorre più.
- **Non fare**: non cambiare cosa fanno i comandi né le scorciatoie.
- **Verifica**: `node tools/disposizione.js`: `barra` 0 nei tre formati; nel browser a 700, 820, 1.024, 1.180, 1.280, 1.366 e 1.920 px la barra è alta 56 px e `top.scrollWidth <= top.clientWidth`, anche con un'anteprima aperta; passando da Portafoglio a Programma la ricerca non si sposta; Ctrl+F apre la ricerca a 1.024 px; `node tools/test/run.js` e `node tools/scenari.js` tutti superati.
- **Commit**: `Tiene la barra superiore su una riga con posizioni fisse`.

## T-118 Intestazione di pagina e nomi dei comandi

- **Backlog**: REV-10.
- **Obiettivo**: tutte le pagine hanno la stessa intestazione (mock tavola 4): titolo della sottopagina, azioni sulla stessa riga, sottotitolo proprio; i pulsanti hanno nomi uniformi.
- **Prima leggi**: mock tavole 1 e 4; in ogni vista di `js/views/` la riga che scrive `<div class="head">`; `js/router.js` (`M.Router.label`); `css/app.css` (`.head`, `h1`, `.ey`, `.sub`); `js/learn-paths.js`, `tools/scenari/`, `tools/test/casi/`, `guida/index.html` (cercano i pulsanti per nome).
- **File**: modifica `js/ui.js`, `css/app.css`, tutte le viste con `<div class="head">` (`admin`, `assistente`, `avanzamento`, `controllo`, `costi`, `impostazioni`, `portafoglio`, `risorse`, `scambio`, `schedula`, `stampe`, `struttura`), `js/learn-paths.js`, i file di `tools/scenari/` e `tools/test/casi/` e `guida/index.html` che citano i nomi cambiati.
- **Passi**:
  1. In `js/ui.js`: `UI.head = (o) => ...` che scrive `<div class="head"><div>` + riga in maiuscoletto `o.ey` + `<h1>` con `o.title` e l'icona i `o.info` + `<p class="sub">` `o.sub` + `</div><div class="acts">` `o.acts` `</div></div>`. Tutte le viste passano da qui.
  2. `css/app.css`: `.head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s4); min-height: 52px; }`, `h1` a `var(--t7)`, `.head .acts` senza andare a capo sopra i 1.180 px.
  3. Titolo: nelle pagine con sottopagine il titolo è `M.Router.label(mod, sub)`; la riga sopra è "<nome del modulo> - <codice del progetto>" (solo il nome del modulo nelle pagine di Configurazione). Impostazioni: il titolo è il nome della sezione e sparisce il secondo titolo interno.
  4. Sottotitoli (una riga per sottopagina): Ciclo del mese "Gli stessi passi a ogni cut-off, nello stesso ordine."; Inserimento e approvazioni "Avanzamento del periodo, inserimenti dal campo e proposte da approvare."; Modulo da campo "L'inserimento come lo vede chi lavora sul campo."; Earned Value: resta quello di oggi; Baseline "Quale riferimento usa ogni confronto e di quanto si è spostata la fine."; Risultato del progetto "Ricavi, costi e margine: budget iniziale e previsione."; Issue e rischi "Registro unico di problemi, minacce e opportunità, con il valore atteso."; Soglie "Limiti che, superati, aprono un issue."; Sintesi "Costi e ricavi del progetto in un colpo d'occhio."; Ricavi e SIL "Ricavi per voce e valore prodotto per periodo."; Curve economiche "Costi e ricavi cumulati nel tempo."; Materiali "Quantità per materiale e per mese."; Cash flow "Entrate, uscite e saldo per mese."; Contratto e varianti "Valore contrattuale, varianti ed extra."; Profilo di utilizzo "Impegno della risorsa scelta, mese per mese."; Assegnazioni "Dove lavora la risorsa scelta."; Anagrafica "Dati della risorsa scelta."; per Struttura, Scambio dati e Amministrazione una riga dello stesso tipo, scritta leggendo la pagina. I termini del lessico passano da `L('chiave')`.
  5. Titolo doppio: quando la pagina ha una scheda principale con lo stesso nome del titolo (Earned Value, Soglie, Periodi contabili, Registro tavole, Elenco prezzi, Import guidato), la scheda perde il titolo e l'icona i passa accanto al titolo di pagina.
  6. Azioni di pagina: al massimo tre pulsanti, il primario per ultimo; le altre in un menu "Altro" (pulsante `.ib` con i tre punti). Issue e rischi: "Nuovo issue", "Nuovo rischio" (primario), e in "Altro" "Anteprima tempi con rischi accesi" ed "Esporta in Excel".
  7. Nomi: "+ Soglia" diventa "Aggiungi soglia" con `UI.ic('plus', 16)` davanti; allo stesso modo "Aggiungi tavola", "Aggiungi conto", "Aggiungi campo" (era "+ UDF"), "Aggiungi utente", "Aggiungi nodo", "Aggiungi risorsa", "Aggiungi tipo di codice", "Aggiungi variante o extra", "Aggiungi voce"; "Aggiungi: Issue" diventa "Nuovo issue". Cerca i nomi vecchi in `js/learn-paths.js`, `tools/` e `guida/` e aggiornali.
- **Non fare**: non cambiare i nomi delle voci di menu della barra laterale né gli indirizzi delle pagine.
- **Verifica**: in ogni pagina di `tools/pagine.json` c'è un solo `h1` e il suo testo è l'ultima voce del percorso (controllo da aggiungere a `tools/verifica.js`); `grep -rn '>+ ' js/views/` non trova pulsanti con il più scritto; test, scenari e `23-ancore.js` superati.
- **Commit**: `Uniforma l'intestazione delle pagine e i nomi dei comandi`.

## T-119 Tabelle, moduli, numeri e file

- **Backlog**: REV-11.
- **Obiettivo**: nessun campo tagliato, tabelle larghe con scorrimento dichiarato, moduli in griglia, numeri con la virgola anche nei campi, scelta dei file con un pulsante dell'app.
- **Prima leggi**: mock tavola 4; `js/ui.js` (`UI.table`, `UI.sel`, `UI.card`); `css/app.css` (`.tw`, `.tb`, `.kv`, `.kv.wide`, `.inp`); `js/util.js` (`U.num`, `U.int` e la funzione che legge i numeri scritti con la virgola); le viste citate nei passi; elenchi `tagliati` e `larghe` di `docs/v2/disposizione.md`.
- **File**: modifica `js/ui.js`, `js/util.js`, `css/app.css`, `js/views/struttura.js`, `js/views/risorse.js`, `js/views/controllo.js`, `js/views/costi.js`, `js/views/admin.js`, `js/views/avanzamento.js`, `js/views/scambio.js`, `js/views/mobile.js`, `js/views/portafoglio.js`, `js/demo.js`.
- **Passi**:
  1. Larghezze minime: `.tb td .inp { width: 100%; min-width: 96px; }`, `.tb td select { min-width: 120px; }`, `.tb td .inp.xs, .tb td .inp.xxs { min-width: 64px; }`.
  2. Scorrimento dichiarato: `UI.table` accetta `scroll: true`, che scrive `<div class="tw" data-scroll="1">`. CSS: prima colonna ferma (`position: sticky; left: 0; background: var(--surface)`), ombra sul bordo destro quando c'è altro da vedere. Si usa solo per: Programmi correnti, Attività da aggiornare, Inserimenti da campo, Registro di issue e rischi, Assegnazioni, WBS, Risorse (Struttura), Permessi per ruolo. Tutte le altre tabelle devono stare nella scheda a 1.366 px.
  3. Colonna delle azioni: ultima cella con classe `ra` (`text-align: right; width: 1%; white-space: nowrap`), pulsanti `.btn.sm` e `.ibx`, con 4 px tra loro.
  4. Moduli: `dl.kv.wide` diventa una griglia `180px minmax(0, 1fr)` con `gap: var(--s3) var(--s4)` e righe allineate al centro; ogni `dd` è una riga flessibile con `gap: var(--s2)` che non va a capo, così l'unità di misura resta accanto al campo. Tre larghezze di campo: `.w1` 96 px, `.w2` 200 px, `.w3` piena fino a 420 px. Applica a Struttura › Progetto, Risorse › Anagrafica, Amministrazione › Calcolo e regole.
  5. Numeri nei campi: `UI.numIn(valore, attributi, decimali)` scrive `<input class="inp n" inputmode="decimal">` con il valore formattato da `U.num` (o `U.int` con 0 decimali); alla modifica il valore si legge con la funzione di `js/util.js` che accetta la virgola. Sostituisci i campi `type="number"` di: valore della soglia, prezzo unitario e unità al giorno delle risorse, importo di varianti ed extra, valore contrattuale, soglie DCMA con decimali. I giorni restano interi.
  6. File: `UI.file(id, { accept, label, multiple, capture })` scrive `<label class="btn">` con icona `up`, testo "Scegli un file" (o `label`) e dentro `<input type="file" hidden>`; accanto uno `<span class="fname">` con "Nessun file scelto", aggiornato da un solo ascoltatore `change` in `js/app.js`. Sostituisci i tre campi in vista: foto del modulo da campo (`js/views/avanzamento.js`), riquadro dell'import guidato (`js/views/scambio.js`), foto sul telefono (`js/views/mobile.js`).
  7. Residui di B25: in `js/views/risorse.js` i campi dell'Anagrafica usano `S.canGlobal('structure')` al posto di `S.can('structure')` (dati comuni: si modificano anche con una baseline aperta, come in Struttura › Risorse); in `js/demo.js` la nota "Calendario Global: ereditato da tutti i progetti" diventa "Calendario comune: vale per tutti i progetti" e in Struttura › Calendari la nota va a capo dentro la scheda Conversioni.
  8. Residuo di B26: nella tabella del Programma una cella data in modifica (Inizio, Fine, Inizio e Fine effettivi) allarga la colonna da 86 a 119 px e la tabella scorre di lato. Il campo resta largo quanto la colonna oppure le si sovrappone, senza spostare le altre (`#gl td.cedit .cin` in `css/app.css`).
- **Non fare**: non cambiare i dati salvati (i numeri restano numeri); non aggiungere colonne.
- **Verifica**: `node tools/disposizione.js`: `tagliati` 0 e `larghe` 0 nei tre formati; in Controllo › Soglie il valore mostra "0,90" e scrivendo "0,85" il dato salvato è 0.85; nessun `input[type="file"]` visibile nelle tre pagine; con ED-A_BL01 aperto i campi di Risorse › Anagrafica si modificano; in Struttura › Risorse il menu Tipo mostra per intero "Manodopera", "Mezzi", "Materiali"; in Struttura › Calendari a 1.366 px la nota resta nella scheda; test superati.
- **Commit**: `Sistema tabelle, moduli, numeri e scelta dei file`.

## T-120 Avanzamento e Controllo

- **Backlog**: REV-12.
- **Obiettivo**: le pagine di Avanzamento e Controllo seguono le misure comuni e i mock (tavola 5).
- **Prima leggi**: mock tavola 5; `js/views/avanzamento.js`, `js/views/controllo.js`; righe di queste pagine in `docs/v2/disposizione.md`.
- **File**: modifica `js/views/avanzamento.js`, `js/views/controllo.js`, `css/app.css`.
- **Passi**:
  1. **Ciclo del mese**: le quattro schede in fila hanno la stessa altezza (`align-items: stretch`); nell'elenco "Controlli prima di F9" icone tutte da 16 px e testo allineato; "Storicizza", "Cambia nelle opzioni" e "Aggiungi" stanno in una riga `.acts`.
  2. **Inserimento e approvazioni**: "Inserimenti da campo" con le colonne Note e Controlli che vanno a capo (al massimo due righe), Stato e azioni sempre in vista a 1.366 px; "Approva in blocco i coerenti" in `.acts`.
  3. **Modulo da campo** senza tocco: le schede usano i campi da 36 px e due colonne (Iniziata con la sua data accanto a Finita con la sua data; % fisica accanto a Giorni rimanenti; sotto Nota e Foto). Con il tocco resta com'è.
  4. **Earned Value**: i dodici riquadri in una griglia `repeat(6, 1fr)` (3 colonne fino a 1.180 px, 2 sul telefono) con `gap: var(--s3)`; ogni riquadro ha tre fasce: etichetta (due righe al massimo), valore su una riga, una riga breve con sigla e formula; la frase lunga resta nell'icona i; niente pallino davanti al valore; nessuna fascia vuota sotto la griglia.
  5. **Baseline**: "Apri nel Gantt" in `.acts`. **Risultato**: "Calcola" accanto al valore con 8 px; le due schede della prima riga alte uguali.
  6. **Issue e rischi**: i filtri (segmento, "Solo accesi", tipo, ricerca) passano nell'intestazione della scheda Registro; la casella "Acceso" è centrata nella riga.
  7. **Soglie**: segno e valore della condizione sulla stessa riga; un solo "Monitora ora", nell'intestazione.
- **Verifica**: `node tools/disposizione.js --pagina=<ognuna delle otto pagine>`: tutti i controlli a 0 nei tre formati; immagini guardate a computer e tablet.
- **Commit**: `Riordina Avanzamento e Controllo secondo le misure comuni`.

## T-121 Costi e ricavi, Risorse, Stampe

- **Backlog**: REV-12.
- **Obiettivo**: come T-120, per Costi e ricavi, Risorse e Stampe.
- **Prima leggi**: mock tavole 4 e 5; `js/views/costi.js`, `js/views/risorse.js`, `js/views/stampe.js`; righe di queste pagine in `docs/v2/disposizione.md`.
- **File**: modifica `js/views/costi.js`, `js/views/risorse.js`, `js/views/stampe.js`, `js/print-templates.js` e `guida/index.html` (passo 4), `css/app.css`.
- **Passi**:
  1. **Costi e ricavi**: i riquadri in alto usano la stessa struttura a tre fasce di T-120 e sono alti uguali in ogni sottopagina; i segmenti (WBS, Impresa, Materiale...) alti 36 px; in Contratto e varianti importi a destra con la virgola, cestino nella colonna `ra`.
  2. **Risorse**: righe dell'elenco RBS alte 36 px con la pillola "Sovrallocata" allineata a destra; Anagrafica in griglia (mock tavola 4); "Tutte le risorse in Struttura" come pulsante discreto nell'intestazione della scheda.
  3. **Stampe**: tre colonne `300px minmax(0, 1fr) 340px`; "Modifica modello", "Nuovo modello" e "Tutti i modelli" in una sola riga `.acts`; "Salva pacchetto" e "Salva come nuovo" in `.acts` sotto l'elenco; le righe degli elementi stampabili alte 32 px con casella e testo allineati.
  4. Residuo di B27: nell'editor dei modelli di stampa (`js/print-templates.js`) i comandi "+ Testo", "+ Immagine" e "+ Logo meridian" diventano "Aggiungi testo", "Aggiungi immagine" e "Aggiungi logo meridian" con l'icona `plus`, e la prima voce del menu "+ campo" diventa "Aggiungi campo", come nel resto dell'app dopo T-118. Aggiorna gli stessi nomi in `guida/index.html`, nei paragrafi sui modelli di pagina.
- **Verifica**: `node tools/disposizione.js` per le dieci pagine: tutti i controlli a 0; un PDF del Report mensile si genera ancora (`21-pacchetti.js` superato).
- **Commit**: `Riordina Costi e ricavi, Risorse e Stampe secondo le misure comuni`.

## T-122 Struttura, Scambio dati, Amministrazione, Impostazioni

- **Backlog**: REV-12.
- **Obiettivo**: come T-120, per le pagine di Configurazione e per Impostazioni.
- **Prima leggi**: mock tavole 4 e 6; `js/views/struttura.js`, `js/views/scambio.js`, `js/views/assistente.js`, `js/views/admin.js`, `js/views/impostazioni.js`; righe di queste pagine in `docs/v2/disposizione.md`.
- **File**: modifica le cinque viste e `css/app.css`.
- **Passi**:
  1. **Struttura**: i comandi della WBS (aggiungi, rientra, sporgi, su, giù, elimina) sono pulsanti `.ib.sm` nell'intestazione della scheda; nelle righe il rientro è un margine della prima cella e il campo del nome riempie la colonna; EPS e OBS usano `.ibx` per aggiungi ed elimina, tutti alla stessa quota; Risorse: "Tipo" largo almeno 130 px e "Calendario" 150 px; Registro tavole come nel mock tavola 4; ogni "Aggiungi ..." in `.acts`.
  2. **Scambio dati › Esporta**: ogni riga è un elemento di elenco alto almeno 52 px con titolo e descrizione a sinistra e i pulsanti a destra, larghi almeno 104 px, con l'icona `down` (mock tavola 4); due pulsanti stanno affiancati. "Apri" diventa "Apri il Reticolo". **Importa**: "Incolla da Excel" in `.acts` sotto il riquadro. **Assistente IA**: 16 px tra le caselle "Togli gli importi" e "Togli i nomi delle persone"; "Duplica e modifica", "Esporta i prompt", "Importa i prompt" in una riga `.acts` staccata dalla griglia.
  3. **Amministrazione**: Utenti come nel mock tavola 6; Dati e backup con le righe di azione nello stesso schema dell'elenco di Esporta; Calcolo e regole in griglia; le soglie DCMA in una griglia a sette colonne uguali con l'etichetta sopra il campo.
  4. **Impostazioni**: i comandi a destra di ogni riga (segmenti, pulsanti, caselle) sono allineati sullo stesso bordo destro e alti 36 px.
- **Verifica**: `node tools/disposizione.js` per le pagine toccate: tutti i controlli a 0; `node tools/disposizione.js` completo: nel formato computer la somma di `altezze`, `campi`, `distanze` e `attaccati` è sotto 20, con l'elenco dei rimasti nel diario.
- **Commit**: `Riordina Struttura, Scambio dati, Amministrazione e Impostazioni`.

## T-123 Progetti di esempio in vista

- **Backlog**: REV-13.
- **Obiettivo**: i progetti di esempio si caricano da una galleria aperta dal Portafoglio e dalla finestra di benvenuto, uno alla volta (mock tavola 7); c'è anche la Villetta bifamiliare.
- **Prima leggi**: [revisione.md](../revisione.md) sezione 2.1; mock tavola 7; `js/collaudo.js` (`IDS`, `NAMES`, `EPS`, `BUILD`, `build`, `install`, `remove`); `tools/scenari/01-villetta.js` (le attività, le durate e i legami della Villetta); `js/views/admin.js` (`testLoad`, `testRemove`); `js/learn-paths.js` (`welcomeBody` e le scelte del benvenuto); [progetti-collaudo.md](../riferimenti/progetti-collaudo.md).
- **File**: modifica `js/collaudo.js`, `js/views/admin.js`, `js/views/portafoglio.js`, `js/learn-paths.js`, `index.html`, `css/app.css`, `guida/index.html`, `docs/v2/riferimenti/progetti-collaudo.md`, `tools/test/casi/27-collaudo.js`; crea `js/views/esempi.js`.
- **Passi**:
  1. In `js/collaudo.js` aggiungi a `BUILD` il generatore `villetta`: stesso progetto che lo scenario crea a mano (WBS, circa 25 attività, legami, calendario a 5 giorni, lessico costruzioni), con baseline, data date a un terzo della durata e avanzamento coerente fino a quella data. Aggiungi il nome a `NAMES`. Non aggiungerla a `IDS`, che resta l'elenco usato dal collaudo.
  2. Esporta `M.Collaudo.ESEMPI = ['villetta', 'polo', 'software', 'convegno']`, `M.Collaudo.ESPERTO = ['riferimento', 'grande']` e `M.Collaudo.INFO` con, per ogni id, nome, numero di attività, lessico e una riga di descrizione (testi del mock).
  3. Ogni progetto creato porta `esempio: '<id>'` oltre a `collaudo: true`. `remove(db, ids)` accetta un elenco di id e toglie solo quelli; senza elenco li toglie tutti, come oggi. Il ramo EPS si chiama "Esempi" (il codice resta `COLL`).
  4. `js/views/esempi.js`: `M.Views.esempi.open()` apre una finestra larga con una scheda per esempio: disegno fisso di tre barre, nome, riga di descrizione, pillola "caricato" se presente, pulsanti "Carica" (primario), oppure "Apri" e "Togli". Con il livello Esperto compaiono anche i due progetti di `ESPERTO`. "Carica" mostra il messaggio "Creazione in corso..." e chiama `install([id])` dopo 30 ms, come fa oggi `testLoad`; serve `S.canGlobal('structure')`. "Apri" chiama `S.setActive` e va al Gantt.
  5. Punti di ingresso: nel Portafoglio il pulsante "Esempi" prima di "Nuovo nodo EPS"; nel benvenuto la scelta "Esplora un progetto di esempio" apre la galleria; in Amministrazione › Dati e backup la riga "Progetti di esempio" con il pulsante "Apri la galleria", visibile a ogni livello (via i due pulsanti di oggi).
  6. Aggiungi lo script a `index.html` ed esegui `python3 tools/build.py`. Aggiorna la guida (Primi passi e Portafoglio) e il documento dei progetti di collaudo.
  7. Test in `27-collaudo.js`: `M.Collaudo.install(['villetta'])` crea un progetto con almeno 20 attività che si schedula senza errori; `M.Collaudo.remove(S.db, ['villetta'])` toglie solo quello.
- **Verifica**: con il browser pulito, dal benvenuto si apre la galleria, "Carica" sulla Villetta la aggiunge al ramo Esempi, "Apri" mostra il Gantt, "Togli" la rimuove e gli altri progetti restano; `node tools/collaudo.js` tutto positivo.
- **Commit**: `Mette in vista i progetti di esempio`.

## T-124 Elimina progetto

- **Backlog**: REV-14.
- **Obiettivo**: un progetto si può eliminare dall'interfaccia, con una conferma che non si sbaglia (mock tavola 7).
- **Prima leggi**: mock tavola 7; `js/store.js` (`deleteProject`, `baseline`, `setActive`, `projects`); `js/views/portafoglio.js` (albero EPS, "Programmi correnti", "Copie e scenari"); `js/transfer.js` (esportazione del singolo progetto, T-13); [menu-contestuali.md](../riferimenti/menu-contestuali.md); `js/views/struttura.js` (registro dei dati comuni: `logShared`).
- **File**: modifica `js/store.js`, `js/views/portafoglio.js`, `js/views/struttura.js` (solo l'albero di EPS e OBS), `guida/index.html`, `docs/v2/riferimenti/menu-contestuali.md`; crea `tools/test/casi/36-elimina.js`.
- **Passi**:
  1. `S.deleteProject(id, o)` restituisce `false` senza fare nulla se il progetto è l'unico rimasto o ha un'anteprima aperta. Con `o.children` (elenco di id) elimina anche quei progetti. Dopo: toglie i riferimenti alle baseline eliminate (già fatto), sceglie un altro progetto attivo se serve, svuota Annulla e Ripeti, chiama `fixSel` (T-112), scrive nel registro dei dati comuni "Elimina progetto <codice>", salva ed emette `'project'`.
  2. `S.projectChildren(id)`: per un programma corrente restituisce le baseline che solo lui usa, le copie BKG dello stesso lavoro e i progetti di studio nati da lui; per una baseline restituisce i progetti che la usano (solo per l'avviso).
  3. Azione `projDelete` in `js/views/portafoglio.js`: finestra con titolo "Eliminare <codice>?", testo del mock, pulsante "Scarica una copia del progetto", elenco con caselle "Elimina anche" per i figli (accese), avviso se è una baseline in uso, campo "Per confermare scrivi il codice del progetto"; in basso "Annulla" e "Elimina" (`.btn-d`, spento finché il codice scritto non è uguale).
  4. Punti di ingresso: menu contestuale delle righe di progetto nell'albero EPS, in "Programmi correnti" e in "Copie e scenari" (voce "Elimina progetto...", ultima, separata); pulsante `.ibx` con i tre punti in fondo a ogni riga delle due tabelle, che apre lo stesso menu (Apri, Esporta, Elimina). Lo stesso menu sulle righe di progetto di Struttura › EPS e OBS.
  5. Permesso: `S.canGlobal('structure')`; altrimenti la voce è spenta con il motivo di `S.lockText`.
  6. Test `36-elimina.js`: eliminare una copia BKG toglie un solo progetto; eliminare un programma corrente con i figli toglie anche baseline e copie e apre un altro programma corrente; eliminare una baseline in uso lascia vuoto il riferimento nel progetto che la usava; l'ultimo progetto non si elimina.
- **Non fare**: nessuna eliminazione senza la finestra di conferma; nessun cestino da cui ripristinare.
- **Verifica**: nel browser si elimina ED-A_scenario+10% scrivendo il codice; gli altri progetti restano; ricaricando la pagina il progetto non torna; test superati.
- **Commit**: `Aggiunge l'eliminazione di un progetto con conferma`.

## T-125 Tablet e finestre strette

- **Backlog**: REV-15.
- **Obiettivo**: da 700 a 1.180 px l'app ha la stessa struttura del computer (mock tavola 8): barra laterale a una colonna di icone, tabella e Gantt affiancati, foglio Dettagli ordinato.
- **Prima leggi**: mock tavola 8; `css/app.css` (blocchi `@media (max-width: 1180px)` e `@media (max-width: 820px)`, regole `.rail`, `.nbox`, `.nboxh`, `.nv`, `.psheet`, `.dpanel`); `js/app.js` (`rail`); `js/panels.js` (`sheetHtml`); `js/views/detail.js` (colonne del pannello); `js/views/mobile.js` (scheda Programma).
- **File**: modifica `css/app.css`, `js/app.js`, `js/panels.js`, `js/views/detail.js`, `js/views/mobile.js`, `js/views/ricerca.js` (passo 6), `tools/verifica.js`, `tools/test/casi/30-trasversali.js` (passo 6).
- **Passi**:
  1. Barra laterale sotto i 1.181 px: una colonna da 56 px; i riquadri perdono bordo e sfondo; le intestazioni dei riquadri (con la freccia) non si disegnano, al loro posto una linea di 1 px; ogni voce è un quadrato da 44 px con icona al centro, `title` con il nome e pallino del conteggio in alto a destra.
  2. Programma fino a 820 px: tabella larga al massimo il 46% con le prime tre colonne del Focus in vista (le altre scorrono), Gantt a destra.
  3. Foglio Dettagli (tocco): in alto titolo dell'attività con la pillola di stato, le schede come segmento, la X; contenuto in colonne da almeno 220 px che vanno a capo; il riquadro "Perché è qui" è l'ultima colonna e non copre i campi (errore E-15).
  4. Telefono, scheda Programma: sopra l'elenco la fascia "Sul telefono il programma si consulta. Per aggiornare l'avanzamento vai su Avanzamento.", con Avanzamento come collegamento alla scheda.
  5. `tools/verifica.js`, formato tablet: nel Programma `#gl` e `#gr` hanno lo stesso bordo superiore e `#gl` finisce dove comincia il divisore.
  6. Residuo di B27: nella ricerca (`js/views/ricerca.js`) Invio premuto entro 120 ms dall'ultima lettera non sceglie nulla, perché l'elenco non è ancora aggiornato. Invio aggiorna subito l'elenco con il testo scritto e apre il primo risultato; l'attesa mentre si scrive resta. Aggiungi un test in `30-trasversali.js`: testo scritto e Invio immediato aprono l'attività cercata.
  7. Residuo di B28: nella barra laterale espansa a 1.366 px, con le barre di scorrimento classiche e una sezione aperta, la voce Avanzamento si legge "Avanzame..." accanto al conteggio. Il nome delle voci dei moduli deve restare intero (per esempio riservando lo spazio della barra di scorrimento o riducendo i margini), senza allargare la barra laterale.
- **Non fare**: non cambiare le quattro schede del telefono né il modulo da campo.
- **Verifica**: `node tools/verifica.js` 0 errori; `node tools/disposizione.js`: nel formato tocco `barra`, `larghe`, `tagliati` e `scorrimento` a 0; immagini `tablet_programma_gantt`, `tablet_struttura_tavole`, `tablet_avanzamento_inserimento`, `telefono_programma` guardate; barra laterale espansa a 1.366 px con le barre classiche: nessun nome di modulo troncato.
- **Commit**: `Allinea tablet e finestre strette alla struttura del computer`.

## T-126 Controlli della revisione e chiusura della fase

- **Backlog**: REV-16.
- **Obiettivo**: i difetti di questa revisione non possono tornare: disposizione e clic su ogni comando entrano nel collaudo obbligatorio; backlog, copertura, guida e prove reali sono aggiornati.
- **Prima leggi**: `tools/disposizione.js`, `tools/clic.js`, `tools/collaudo.js`, `tools/copertura.js`; [backlog.md](../backlog.md) sezione 5; [copertura.md](../copertura.md); [verifiche-reali.md](../verifiche-reali.md) e `verifiche-reali.html`.
- **File**: modifica `tools/collaudo.js`, `tools/disposizione.js` e `tools/clic.js` (solo se serve un'eccezione), `docs/v2/backlog.md`, `docs/v2/copertura.md`, `docs/v2/verifiche-reali.md`, `docs/v2/verifiche-reali.html`, `docs/v2/riferimenti/misure.md`, `guida/index.html` e `guida/img/`, le viste con gli ultimi difetti (per i residui di B28: `js/views/controllo.js`, `js/views/avanzamento.js`, `js/views/risorse.js`, `js/views/struttura.js`, `js/views/admin.js`, `css/app.css`).
- **Passi**:
  1. Porta a zero `node tools/disposizione.js`. Un elemento che deve restare fuori misura per una ragione scritta prende l'attributo `data-misura="libera"` e lo strumento lo salta (aggiungi il controllo in `misura`): al massimo dieci in tutta l'app, elencati in `misure.md`.
     Residui di B28, che lo strumento non misura (da fare prima delle immagini del passo 6):
     - Controllo › Earned Value, Confronti (`js/views/controllo.js`): il pulsante Excel sta sulla riga degli altri comandi e i riquadri hanno 12 px dalla tabella;
     - Controllo › Risultato (`js/views/controllo.js`, `result`): le etichette in fondo alle curve ripetono la sigla ("PV PV 4.800"), perché `UI.lineChart` mette già il nome della serie davanti a `endFmt`, e quella della previsione con riserva è tagliata: ogni etichetta una volta sola e intera;
     - Avanzamento › Inserimento (`js/views/avanzamento.js`): la colonna Verifica si legge per intero a 1.366 px;
     - Risorse › Assegnazioni (`js/views/risorse.js`) e Struttura › Risorse e ruoli (`js/views/struttura.js`): a 1.366 px la tabella sta nella scheda senza scorrere, se possibile senza scendere sotto le larghezze minime di T-119 e T-122; altrimenti lo scorrimento resta e si scrive nel diario;
     - Amministrazione › Catalogo info (`js/views/admin.js`): il testo del collegamento alla Guida è il nome intero del paragrafo (oggi `replace('s', '')` toglie la prima s: "g.programma-chedulazione").
  2. Porta a zero `node tools/clic.js` (clic su ogni comando di ogni pagina: nessun "Errore nella vista", nessun errore in console, nessun "undefined", "NaN" o "[object Object]" nel testo).
  3. In `tools/collaudo.js` aggiungi a `COMANDI`, dopo `scenari`: `['disposizione', 'node tools/disposizione.js --obbligatorio', 'altezze, distanze e larghezze dei comandi in ogni pagina']` e `['clic', 'node tools/clic.js --obbligatorio', 'ogni comando di ogni pagina senza errori']`.
  4. Backlog: sposta le voci REV della sezione 5 nella sezione 2 come area "REV - Revisione" e, per ognuna, aggiungi in `copertura.md` la riga con i controlli che la coprono (`tools/disposizione.js#<nome del controllo>`, `tools/clic.js#...`, i test 35 e 36, i test aggiunti in 10, 14, 16, 27). `node tools/copertura.js` senza problemi.
  5. Prove reali: in `verifiche-reali.md` e nella pagina `verifiche-reali.html` aggiorna i testi che citano comandi cambiati e aggiungi tre prove: Programma con una sola barra verticale su Windows con il mouse; finestra da 1.000 px con il mouse (si modifica come a tutto schermo); galleria degli esempi e eliminazione di un progetto.
  6. Guida: aggiorna i paragrafi e le immagini che mostrano barra superiore, Programma e intestazioni (come sono state fatte: riga di T-78 nel diario); `23-ancore.js` superato. Residuo di B27: vanno rifatte tutte le immagini di `guida/img/` in cui si vede la barra superiore, che è ancora quella di prima di T-117.
  7. `python3 tools/build.py`, `node tools/collaudo.js` tutto positivo, commit di fase, richiesta di unione da `v2` a `main` con il titolo `Fase 10: revisione di funzionamento e interfaccia`.
- **Verifica**: `docs/v2/collaudo.md` tutto positivo con i dieci comandi; `docs/v2/disposizione.md` con "Difetti: 0"; le pagine dei residui di B28 guardate a 1.366 px.
- **Commit**: `Rende obbligatori i controlli della revisione` e poi `Fase 10: revisione di funzionamento e interfaccia`.

## T-127 Ultimi testi tagliati prima del rilascio

- **Backlog**: REV-17.
- **Obiettivo**: nessun testo tagliato o coperto nelle pagine, e un controllo che impedisce di tornare indietro. `tools/disposizione.js` dà 0 difetti, ma non guarda i testi tagliati: un conteggio a parte del 22/12/2026, a 1.280, 1.366, 1.920 px e tablet da 1.024 px, ne ha trovati 22 più una sovrapposizione. Si fa nel blocco B30, prima di T-90.
- **Prima leggi**: `tools/disposizione.js`, `css/app.css`, [misure.md](../riferimenti/misure.md); righe di T-123 e T-126 nel diario.
- **File**: modifica `tools/disposizione.js`, `docs/v2/disposizione.md`, `css/app.css`, `js/views/ricerca.js` (o il file che scrive il campo della ricerca), `js/views/impostazioni.js`, `js/views/admin.js`, `js/views/costi.js`, `js/views/struttura.js`, `js/views/avanzamento.js`, `js/views/controllo.js`, `js/views/cronologia.js`, `js/lexicon.js` solo se serve per il passo 4, `docs/v2/copertura.md`.
- **Passi**:
  1. In `tools/disposizione.js` aggiungi il controllo `testi`: segnaposto, valori dei campi, voci scelte nei menu e scritte più larghi (o più alti) dello spazio visibile; aggiungi il formato `stretto`, 1.280 x 800. Le aree di tocco allargate del tablet (`::after` con `inset` negativo) non sono testo e non si contano: si misura il testo, non `scrollWidth` dell'elemento. Annota il totale di partenza.
  2. Porta a zero `testi`. Casi già trovati:
     - segnaposto (4): campo della ricerca nella barra superiore a 1.280, 1.366 e 1.920 px ("Cerca attività, Focus, pagine e comandi"); in Impostazioni, Lessico, tre termini lunghi;
     - campi e menu (11): Amministrazione, Utenti (un nome e il ruolo "Capocantiere (campo)"); Contratto e varianti, Descrizione; Struttura, Curve e conti (sei nomi); Struttura, Progetto e WBS (due nomi);
     - intestazioni del Programma (2): "Succ. spinti" e "Tipo di driver";
     - Earned Value a 1.280 px (3): i nomi dei tre indici di performance; barra superiore sul tablet (1): la riga con data date e baseline; Inserimento (1): la nota lunga sotto l'attività.
     Un testo scritto dall'utente può essere più lungo di qualsiasi campo: in quel caso basta che si legga intero nel suggerimento (`title`) e il controllo lo accetta.
  3. Cronologia: i pulsanti Vai e Annulla fino a qui non coprono il testo dell'immissione.
  4. Con il lessico Costruzioni, in Earned Value: le frasi "rispetto alla programma di riferimento" e "più la accantonamento rischi" diventano corrette con entrambi i lessici, scrivendole senza articolo legato al termine; le sigle con la formula sotto i riquadri si leggono intere a 1.366 px.
  5. In `copertura.md` la riga REV-17 cita il controllo nuovo.
- **Verifica**: `node tools/disposizione.js` con 0 difetti nei quattro formati, compreso `testi`; pagine elencate guardate nelle immagini, con i due lessici per Earned Value; `node tools/collaudo.js` tutto positivo.
- **Commit**: `Corregge gli ultimi testi tagliati`.

## T-128 Lessico Costruzioni corretto in tutta l'app

- **Backlog**: REV-18.
- **Obiettivo**: con il lessico Costruzioni nessuna frase sgrammaticata e nessun testo tagliato, come già con il lessico Project management; il collaudo prova tutti e due i lessici. Scelta di chi segue il progetto del 22/12/2026: si fa nel blocco B30, dopo T-127 e prima di T-90.
- **Prima leggi**: riga di T-127 nel diario; `tools/disposizione.js`; `tools/regole.js` e `tools/regole.json`; `js/lexicon.js` (`L`, `low`, `fill`); in `js/ui.js` `UI.lineChart`; in `js/app.js` il selettore del progetto della barra superiore (`<small title=`).
- **File**: modifica `tools/disposizione.js`, `tools/regole.js`, `tools/regole.json`, `js/app.js`, `js/ui.js`, `js/info.js`, `js/links.js`, `js/printables.js`, `js/views/avanzamento.js`, `js/views/controllo.js`, `js/views/costi.js`, `js/views/mobile.js`, `js/views/portafoglio.js`, `js/views/schedula.js`, `css/app.css`, `docs/v2/disposizione.md`, `docs/v2/copertura.md`; `guida/index.html` solo se cita una frase cambiata.
- **Misura di partenza (22/12/2026, lessico Costruzioni)**: 133 testi tagliati (stretto 44, computer 44, grande 0, tocco 45), di cui 132 sono la stessa riga della barra superiore; una pagina che scorre di lato; 34 frasi con l'articolo o l'aggettivo legato a un termine che cambia genere.
- **Passi**:
  1. **Regola `articoli`** in `tools/regole.js`, accesa in `tools/regole.json`: nei file `js/` segnala un articolo, una preposizione articolata o un aggettivo con genere subito prima di un termine che cambia genere tra i due lessici, cioè `baseline`, `contingency`, `issue`, `prod`, `prodPlan`, `project`. Si parte da questa ricerca, che oggi trova le 34 frasi (una riga può contenerne più di una, quindi si contano tutte le corrispondenze):
     ```
     A="(il|lo|la|un|uno|una|del|dello|della|al|allo|alla|dal|dallo|dalla|nel|nello|nella|sul|sullo|sulla|col|nuova|nuovo|nessun|nessuna|questa|questo|quella|quello)"
     K="(baseline|contingency|issue|prod|prodPlan|project)"
     grep -rnoiP "\b$A ( ?'\s*\+\s*(esc\()?(low|L|M\.L|M\.Lex\.low)\((M\.L\()?'$K'|\{~?$K[|}])" js --include=*.js
     ```
     `cutoff` non è nell'elenco perché nei testi si usa la forma estesa, femminile in tutti e due i lessici.
  2. **Riscrivi le 34 frasi** senza parole con genere legate al termine, come in T-127: `js/info.js` 10, `js/views/controllo.js` 9, `js/printables.js` 4, `js/views/costi.js` 3, `js/views/mobile.js` 3, `js/views/portafoglio.js` 2, `js/links.js` 1, `js/views/avanzamento.js` 1, `js/views/schedula.js` 1. Modi ammessi: il termine dopo i due punti ("Confronto con: baseline"), dopo "rispetto a", "di", "con" senza articolo, oppure al plurale senza articolo. Non si aggiunge una tabella dei generi: i termini personalizzati dall'utente non hanno un genere noto. Nella stessa frase controlla anche aggettivi e participi più lontani, che la regola non vede ("Nessun issue aperto", "una baseline aperta"). In `js/views/controllo.js` la funzione `issueF`, che indovina il genere dalla fine della parola, resta com'è.
  3. **Barra superiore**: se `L('dataDate')` e `L('baseline')` insieme superano 20 caratteri, la riga sotto il codice del progetto diventa `Agg. 31/10/26 - Rif. ED-A_BL01`; il testo intero resta nel suggerimento (`title`). Con il lessico Project management non cambia nulla.
  4. **Grafici**: in Earned Value, Curve cumulate, con il lessico Costruzioni le etichette a fine curva ("Stima a finire Costo a vita intera 5.520", "Lavoro programmato a budget 4.800") sono tagliate dal bordo e quelle alla data di aggiornamento si coprono tra loro. Le etichette tagliate escono dal grafico e a 1.366 px fanno scorrere di lato tutta la pagina di 14 px: sistemate le etichette deve sparire anche lo scorrimento. Le etichette lunghe vanno su due righe, oppure il margine destro del grafico cresce con l'etichetta più lunga; quelle vicine si distanziano in verticale. Controlla anche le altre pagine con `UI.lineChart` (Risultato di commessa, Costi e ricavi).
  5. **Soglie** sul tablet: il menu con "Indice di efficienza dei costi" chiede 168 px e ne ha 145.
  6. **`tools/disposizione.js`**: prova ogni formato con i due lessici (`pm` e `cos`, scritto in `lexicon.base` di ogni progetto dopo il caricamento); quattro browser alla volta, non otto, per non falsare le misure; opzione `--lessico=pm|cos` per una prova sola. Due controlli in più: `pagina`, la pagina scorre in orizzontale; `grafici`, i testi dentro un `svg` che escono dal suo riquadro. In `disposizione.md` si legge anche il lessico del difetto.
  7. In `copertura.md` la riga REV-18 cita la regola `articoli` e il controllo con i due lessici, al posto del rimando a questa scheda.
- **Non fare**: cambiare i termini del lessico; correggere altri testi dell'app.
- **Verifica**: `node tools/regole.js` con 0 violazioni, compresa `articoli`; `node tools/disposizione.js` con 0 difetti nei quattro formati e nei due lessici; immagini guardate con il lessico Costruzioni di Earned Value, Baseline, Risultato, Issue e rischi, Soglie, Sintesi dei costi, SIL e Portafoglio, più il telefono; `node tools/collaudo.js` tutto positivo.
- **Commit**: `Corregge il lessico Costruzioni in tutta l'app`.
