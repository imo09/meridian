# 09 - Fase 8, guida e apprendimento (T-77 ... T-84, T-106, T-107)

La guida diventa il manuale d'uso di meridian, con i concetti nel glossario; le icone i aprono un'info rapida che porta al paragrafo giusto; l'apprendimento guidato insegna usando l'interfaccia vera.

## T-77 Nuova struttura della guida

- **Backlog**: GUI-01.
- **Obiettivo**: `guida/index.html` ha la struttura del manuale, ancore nuove e stabili, una tabella di passaggio dalle ancore vecchie e il modo "incorporato" per il pannello.
- **Prima leggi**: `guida/index.html` (indice, stili, script in fondo); `js/info.js` (campo `guida` di ogni voce); `js/lexicon.js`.
- **File**: modifica `guida/index.html`, `js/lexicon.js`, `js/info.js`; crea `tools/ancore.json`.
- **Passi**:
  1. Tieni la veste della pagina (stili, indice laterale, numerazione), togli tutto il contenuto e scrivi lo scheletro con questi capitoli e ancore (`id`), ciascuno con una riga "Contenuto in arrivo" che T-78 sostituirà:
     1. `g-primi-passi` Primi passi (aprire e installare, dati nel browser e backup, palette e lessico, percorso guidato);
     2. `g-portafoglio` Portafoglio e progetti (EPS, nodi BASE, CURR, BKG, copie, progetti di studio);
     3. `g-struttura` Struttura (progetto e WBS, calendari, risorse e ruoli, codici e campi personalizzati, curve e conti, periodi, tavole, elenco prezzi);
     4. `g-programma` Programma (Gantt, Focus, tabella, intervalli di celle con copia e incolla, barra di stato e calcoli sulla selezione, gesti, menu contestuali, reticolo, Traccia e Leve, schedulazione, anteprima, controlli di qualità);
     5. `g-avanzamento` Avanzamento (ciclo mensile, inserimento, modulo da campo, approvazioni);
     6. `g-controllo` Controllo (indici, baseline, scostamenti, soglie, issue e rischi, anteprima what-if, risultato di commessa);
     7. `g-costi` Costi e ricavi (righe di costo, ricavi e produzione, cash flow, contratto e varianti);
     8. `g-risorse` Risorse (profilo, assegnazioni, sovrallocazioni);
     9. `g-stampe` Stampe ed esportazioni (Centro stampe, modelli, pacchetti, PDF con i dati, Excel);
     10. `g-scambio` Scambio dati (formati XER, PMXML, MSPDI, Excel, CSV, progetto meridian; Assistente IA con l'ancora `g-scambio-assistente`: estratto, prompt, aggiornamento reimportato con anteprima);
     11. `g-impostazioni` Impostazioni e amministrazione (preferenze, scorciatoie, gesti, lessico, utenti e permessi, calcolo e regole, dati e backup);
     12. `g-navigazione` Navigazione (Indietro, Annulla, Cronologia, ricerca, menu contestuali, elenco delle scorciatoie);
     13. `g-glossario` Glossario (una voce per concetto, ancora `g-gl-<chiave>`).
     I paragrafi interni hanno ancore `g-<capitolo>-<argomento>` (es. `g-programma-focus`); una volta pubblicate non si cambiano.
  2. In testa alla pagina: titolo "Guida di meridian", "by <b>nautargo</b>", versione 2.0; nessun riferimento a corsi, appunti o altri programmi.
  3. Modo incorporato: con `?embed=1` nell'indirizzo la pagina nasconde l'indice laterale e l'intestazione e usa margini stretti (per il pannello Guida, T-80).
  4. Termini del lessico: nella guida un termine si scrive `<span data-term="spi"></span>`. In `js/lexicon.js` aggiungi `M.Lex.label(chiave, base, forma)`, che non dipende da `M.Store`. La guida carica `../js/lexicon.js` e riempie gli `span` con la base indicata da `?lessico=pm|cos` (predefinita `pm`).
  5. Crea `tools/ancore.json` con la corrispondenza tra le ancore vecchie (`s1-1`, `s14-2`...) e quelle nuove; per ogni ancora vecchia scegli il paragrafo del manuale o la voce del glossario che tratta lo stesso argomento.
  6. In `js/info.js` sostituisci ogni campo `guida` con l'ancora nuova presa da `tools/ancore.json`; le voci senza ancora (`es`, `guideMode`, `expert`) ricevono il paragrafo del manuale che le descrive.
- **Non fare**: non riscrivere ancora i testi dei capitoli.
- **Verifica**: la guida si apre con i 13 capitoli; `guida/index.html?embed=1&lessico=cos#g-glossario` mostra la versione stretta.
- **Commit**: `Imposta la nuova struttura della guida`.

## T-78 Capitoli della guida

- **Backlog**: GUI-02.
- **Obiettivo**: i capitoli da 1 a 12 descrivono meridian com'è, per compiti.
- **Prima leggi**: la struttura di T-77; l'app stessa, aperta su ogni pagina di cui si scrive; [lessico.md](../riferimenti/lessico.md).
- **File**: modifica `guida/index.html`; eventuali immagini in `guida/img/`; alla fine `tools/regole.js`.
- **Passi**:
  1. Un capitolo per sessione e per commit, nell'ordine; per ogni capitolo apri l'app e prova quello che descrivi.
  2. Ogni procedura ha: titolo con un verbo ("Aggiornare il programma a fine mese"), "Prima di cominciare" (una riga), "Passi" numerati con i nomi esatti di pulsanti e voci, "Cosa succede" (cosa cambia nei dati e nelle date), eventuale "Attenzione".
  3. I concetti non si spiegano nei capitoli: si collegano alla voce del glossario (`<a href="#g-gl-tf">`).
  4. Termini del lessico sempre con `<span data-term>`; numeri e date nel formato italiano; frasi brevi; nessun riferimento ad altri programmi o a corsi.
  5. Al massimo un'immagine per paragrafo, presa da `tools/out/` e salvata in `guida/img/` con un nome che dice cosa mostra.
  6. Dopo il capitolo 12, in `tools/regole.js` togli `'guida/'` da `SALTA` (aggiunto in T-15) e porta a 0 le violazioni.
- **Non fare**: non copiare testi della guida vecchia senza riscriverli per meridian.
- **Verifica**: per ogni capitolo, una persona che non conosce l'app esegue una procedura seguendo solo la guida; `node tools/regole.js` a 0.
- **Commit**: uno per capitolo, `Guida: capitolo <n> <titolo>`.

## T-79 Glossario dei concetti

- **Backlog**: GUI-03.
- **Obiettivo**: il capitolo 13 spiega ogni concetto una volta sola, nei due lessici.
- **Prima leggi**: [lessico.md](../riferimenti/lessico.md); `js/info.js` (voci `I` ed `EVI`, che hanno già definizioni, formule e frasi di lettura).
- **File**: modifica `guida/index.html`.
- **Passi**:
  1. Una voce per ogni chiave di [lessico.md](../riferimenti/lessico.md), più: metodo del percorso critico, legami e lag, vincoli, sub-critiche, driver e "perché è qui", margine sul secondo vincolo, Traccia, Leve, controlli di qualità, curve di distribuzione, Earned Schedule, riserva e valore atteso, what-if, Focus.
  2. Ogni voce, con ancora `g-gl-<chiave>`: titolo nelle due forme (es. "SPI - Indice di avanzamento"), definizione in due o tre righe, formula se c'è, esempio con i numeri del progetto dimostrativo (es. SPI 0,80 = 960,00 / 1.200,00), "Dove si vede in meridian" con il collegamento al paragrafo del manuale.
  3. Voci in ordine alfabetico del lessico project management, con un indice a lettere in cima.
  4. Il glossario si cerca anche dalla ricerca dell'app (T-37): aggiungi alla ricerca il gruppo "Glossario", che apre il pannello Guida sulla voce.
- **Verifica**: ogni chiave del lessico ha la sua voce (lo controlla T-81).
- **Commit**: `Guida: glossario dei concetti`.

## T-80 Info rapida, livelli della guida e pannello Guida

- **Backlog**: GUI-04, PAN-04.
- **Obiettivo**: le icone i e gli acronimi aprono un riquadro rapido con definizione, formula, lettura del valore e Approfondisci; la modalità guida ha tre livelli nelle impostazioni; la guida si apre in un pannello.
- **Prima leggi**: `js/ui.js` (`UI.i`, `popInfo`); `js/info.js`; `js/panels.js`; nel mock il riquadro `.gpop` e la sezione Guida delle impostazioni.
- **File**: modifica `js/ui.js`, `js/info.js`, `js/app.js`, `js/keys.js`, `js/views/impostazioni.js`, `css/app.css`.
- **Passi**:
  1. Livelli in `S.pref('guide.level')`: `disattivata` (nessuna icona i), `essenziale` (solo le voci con `ess`), `completa` (tutte, più gli acronimi sottolineati a puntini e cliccabili).
  2. `UI.term(chiave, testo)` disegna un termine o acronimo: nel livello `completa` sottolineato a puntini e cliccabile; negli altri livelli, se `S.pref('guide.acronymHover')` è vero, mostra il nome esteso al passaggio del mouse. Usalo per ogni acronimo visibile (SPI, CPI, EAC, TF e gli altri della tabella del lessico).
  3. Riquadro rapido (al posto del riquadro di oggi): titolo nella forma estesa del lessico; definizione (`cosa`); formula con i termini del lessico; per gli indici la lettura del valore corrente (`say` di `EVI`) in un riquadro colorato secondo il semaforo; cosa fare (`quando` o `act`); pulsanti "Approfondisci" e "Chiudi"; in piccolo il riferimento al paragrafo.
  4. Registra il pannello `guide`, titolo "Guida", disponibile ovunque, predefinito a destra, non fissato, 420 px: contiene un `<iframe>` con `guida/index.html?embed=1&lessico=<base del progetto>#<ancora>`.
  5. "Approfondisci" apre il pannello Guida sull'ancora della voce, o una nuova scheda se `S.pref('guide.deepen')` vale `tab`.
  6. Il pulsante "?" della barra superiore apre il pannello Guida sul paragrafo della pagina corrente (tabella modulo e sottopagina → ancora in `js/info.js`).
  7. `F1` (azione `help`): apre il riquadro rapido dell'elemento con il focus (attributi `data-info` o `data-term`); se non c'è, il pannello Guida sul paragrafo della pagina.
  8. **Impostazioni > Guida**: livello (tre scelte); Approfondisci in un pannello o in una nuova scheda; acronimi con il nome esteso al passaggio del mouse; F1 sull'elemento attivo; "Avvia un percorso guidato" (T-82); anteprima del riquadro rapido.
  9. Togli la scelta della modalità guida dal menu utente (dove l'aveva messa T-32).
- **Verifica**: livello Completa: clic su "SPI" nella barra degli indici mostra 0,80 con la lettura e Approfondisci apre il glossario nel pannello; livello Disattivata: nessuna icona i.
- **Commit**: `Aggiunge info rapida, livelli della guida e pannello Guida`.

## T-81 Verifica automatica delle ancore

- **Backlog**: GUI-05.
- **Obiettivo**: un test segnala ogni collegamento alla guida che non porta a un'ancora esistente.
- **Prima leggi**: `tools/test/run.js`; `js/info.js`; `js/lexicon.js`.
- **File**: crea `tools/test/casi/23-ancore.js`.
- **Passi**:
  1. Il test legge `guida/index.html` con `fetch('guida/index.html')` dentro la pagina, raccoglie tutti gli `id`.
  2. Controlla che: ogni voce di `M.Info.I` ed `M.Info.EVI` abbia un campo `guida` presente tra gli `id`; ogni chiave di `M.Lex.TERMS` abbia `g-gl-<chiave>`; ogni modulo e sottopagina di `M.Router.ROUTES` abbia un paragrafo collegato (per il pulsante "?").
  3. Il messaggio d'errore elenca tutte le ancore mancanti, non solo la prima.
- **Verifica**: il test passa; togliendo un `id` dalla guida il test fallisce e lo nomina.
- **Commit**: `Controlla automaticamente le ancore della guida`.

## T-82 Motore dei percorsi guidati

- **Backlog**: APP-01.
- **Obiettivo**: un percorso guidato evidenzia un elemento dell'interfaccia vera, spiega il concetto, dice cosa fare e prosegue quando l'utente l'ha fatto.
- **Prima leggi**: `js/app.js` (eventi del registro `S.on`); `js/store.js` (`mutate`, origine); [modello-dati.md](../riferimenti/modello-dati.md) (`prefs.learn`).
- **File**: crea `js/learn.js`; modifica `index.html`, `js/store.js`, `js/app.js`, `css/app.css`.
- **Passi**:
  1. Crea `js/learn.js` con `M.Learn = { define, start, next, back, skip, exit, active }`.
  2. `define({ id, title, steps })`; ogni passo: `{ id, title, concept (testo con eventuali termini del lessico), route (dove portare l'utente), target (selettore CSS o funzione che restituisce l'elemento), action (cosa fare), check() (vero quando è fatto), hint }`.
  3. Durante un passo: fondo scurito con un foro attorno all'elemento (quattro riquadri attorno o un'ombra larga), scheda accanto all'elemento con "Passo 3 di 8", titolo, concetto, azione, collegamento "Approfondisci" al glossario e pulsanti Indietro, Salta, Esci. L'elemento evidenziato resta utilizzabile.
  4. Dopo ogni evento `'change'`, `'prefs'` o cambio di pagina si chiama `check()`: se vero, la scheda mostra "Fatto" e dopo un secondo passa al passo successivo.
  5. Avanzamento salvato in `S.pref('learn.current')` (percorso e passo); i percorsi finiti in `learn.done`. Si riprende dopo un riavvio.
  6. Mentre un percorso è attivo, `S.mutate` usa `origin: 'apprendimento'` se non è indicata un'altra origine, e l'interfaccia è in modalità Base (ripristinata all'uscita).
  7. Se l'elemento da evidenziare non c'è (es. pannello chiuso) il motore esegue prima `route` e aspetta fino a 2 secondi; poi mostra il suggerimento `hint` al centro.
- **Verifica**: un percorso di prova di due passi definito in console si avvia, prosegue facendo le azioni e si riprende dopo un riavvio.
- **Commit**: `Aggiunge il motore dei percorsi guidati`.

## T-83 Percorso "Il tuo primo piano" e benvenuto

- **Backlog**: APP-02.
- **Obiettivo**: al primo avvio si sceglie come cominciare; il percorso guidato crea un piano vero da zero, semplice, imparando.
- **Prima leggi**: `js/learn.js`; le azioni di creazione di progetto (Portafoglio), WBS (Struttura), attività (riga rapida di T-55), legami (gesto di T-47), baseline (Controllo).
- **File**: crea `js/learn-paths.js`; modifica `index.html`, `js/app.js`.
- **Passi**:
  1. Primo avvio (`S.pref('learn.offered')` falso): finestra "Benvenuto in meridian" con tre scelte grandi: "Crea il tuo primo piano" (guidato, circa 15 minuti), "Esplora il progetto di esempio", "Inizia libero"; sotto, la scelta del lessico (Project management o Costruzioni) e della palette. Alla chiusura `learn.offered` diventa vero.
  2. Percorso `primo-piano` in `js/learn-paths.js`, otto passi:
     1. Crea il progetto (Portafoglio, Nuovo progetto: nome e data di inizio). Fatto quando il nuovo progetto è quello aperto.
     2. Scegli il calendario (Struttura › Progetto: "5x8 Italia" con le festività già pronte). Fatto quando `calId` è impostato.
     3. Scrivi da 3 a 5 voci di WBS (Struttura › Progetto e WBS). Fatto con almeno 3 nodi.
     4. Scrivi le attività con la riga rapida del Gantt (o incollale da Excel). Fatto con almeno 5 attività.
     5. Dai a ogni attività una durata (celle della colonna Durata). Fatto quando tutte hanno durata maggiore di zero.
     6. Lega le attività trascinando una barra sull'altra. Fatto con almeno 4 legami.
     7. Schedula con F9 e guarda il percorso critico. Fatto quando la schedulazione riesce.
     8. Salva la baseline (Controllo › Baseline, "Salva nuova baseline"). Fatto quando il progetto ha la baseline di progetto.
     Ogni passo ha il concetto in due o tre righe (es. al passo 6: cos'è un legame fine-inizio) con Approfondisci.
  3. Finale: riepilogo di cosa si è costruito e proposta del percorso "Aggiornamento mensile".
- **Verifica**: cancellati i dati del browser, il benvenuto compare; il percorso completo crea un progetto schedulato con baseline.
- **Commit**: `Aggiunge il benvenuto e il percorso Il tuo primo piano`.

## T-106 Correzioni emerse scrivendo la guida

- **Backlog**: nessuna voce nuova; correzioni di testi e difetti trovati provando l'app per i capitoli della guida (diario, righe di T-78 e T-79).
- **Obiettivo**: l'app dice quello che fa, le etichette concordano con i due lessici e la guida cita le etichette corrette.
- **Prima leggi**: in `docs/v2/diario.md` le note di T-78 capitoli 1-6 e 7-12; [lessico.md](../riferimenti/lessico.md); i file elencati qui sotto, nei punti indicati.
- **File**: modifica `js/views/stampe.js`, `js/views/portafoglio.js`, `js/views/struttura.js`, `js/router.js`, `js/views/controllo.js`, `js/commands.js`, `js/views/risorse.js`, `js/views/admin.js`, `js/views/scambio.js`, `js/storage.js`, `js/app.js`, `guida/index.html`, `docs/v2/riferimenti/scorciatoie.md`, `docs/v2/riferimenti/menu-contestuali.md`; altri file solo se una delle etichette qui sotto si trova altrove (cercala con grep).
- **Passi**:
  1. Portafoglio, riquadro del ciclo di aggiornamento: "Copia datata nel nodo CURR" diventa "Copia datata in BKG", come in Avanzamento.
  2. Struttura: la sottopagina dei periodi si chiama come il riquadro, con `L('fperiods')` ("Periodi contabili") sia nel router sia nella pagina; il pulsante "Batch create" diventa "Crea in serie".
  3. Struttura › Calendari: togli la frase che dice che festività e chiusure del calendario globale sono ereditate da tutti i progetti (il calcolo non le eredita), oppure riscrivila con quello che succede davvero.
  4. Etichette che non concordano con il lessico costruzioni: "Salva nuova " + baseline (finestra e comando) diventa "Salva " + `L('baseline')` senza aggettivo; "Nuovo " + issue diventa "Aggiungi: " + `L('issue')`; il KPI "{issue} aperti" diventa "{issue} da chiudere"; dove compare "ruolo " seguito dal nome della baseline (es. "ruolo secondaria") il nome va tra virgolette con la forma del lessico ("ruolo "Secondaria""). Controlla il risultato con le due basi.
  5. Risorse › Assegnazioni: le intestazioni in inglese (Units/Time, Budgeted, Actual, Remaining, At completion) usano `L('upd')`, `L('budgeted')`, `L('actual')`, `L('remaining')`, `L('atCompletion')`.
  6. Amministrazione › Dati e backup: "meridian 1.0" diventa "meridian 2.0"; il file di backup si chiama `meridian_backup_<data>.json` (minuscolo).
  7. Scambio dati, import del file di progetto: in `importFile` di `js/views/scambio.js` aggiungi `await` davanti alle chiamate `transferImport(dati)`, così un file modificato o danneggiato mostra il messaggio d'errore invece di finire solo in console.
  8. Import da Excel: nell'anteprima della mappatura le colonne di date mostrano la data in formato `gg/mm/aaaa` e non il numero seriale di Excel (es. 46174).
  9. Campanella: "Approva" applica gli stessi controlli del pulsante della pagina Avanzamento › Inserimento e approvazioni; se l'inserimento ha errori il pulsante è spento con il motivo nel suggerimento.
  10. Riferimenti allineati all'app: in `scorciatoie.md` segna Ctrl+X e Ctrl+V come gestiti dal browser (non registrati in `M.Keys`), aggiungi Canc "Svuota le celle selezionate", segna Ctrl+rotella come gesto del Gantt; lascia F1 (arriva con T-80) e indica Alt+Maiusc+frecce come non ancora presente. In `menu-contestuali.md` allinea il menu del reticolo (Mostra con il solo percorso critico tra le scelte, "Campi nel nodo" come sottomenu).
  11. Stampe: dopo "Salva pacchetto" su un pacchetto predefinito la pagina si ridisegna subito e mostra il segno "modificato" e "Ripristina originale" (oggi `pkgSave` in `js/views/stampe.js` non ridisegna); il messaggio dopo lo scarico di un PDF dice "1 pagina" al singolare.
  12. Scambio dati › Esporta, "PDF della vista": apre il Centro stampe con l'elemento della vista corrente al posto della stampa del browser.
  13. Backup e ripristino (Amministrazione › Dati e backup): il file di backup comprende anche le immagini caricate nei modelli di pagina (loghi), e il ripristino le rimette al loro posto; un backup senza immagini (fatto prima di questo task) si ripristina come oggi.
  14. Guida: cerca in `guida/index.html` le etichette cambiate ai passi 1-6, 9, 11, 12 e 13 (es. "Batch create", "Periodi finanziari", "Salva nuova", "Units/Time") e aggiorna il testo e i riquadri "Attenzione" che descrivevano i difetti corretti (capitoli 1, 2, 3, 5, 8, 9, 10, 11).
- **Non fare**: non aggiungere l'eliminazione dei progetti dall'interfaccia né cambiare il comportamento delle proposte dal campo di tipo Legame, Nuova attività e Altro: sono decisioni da prendere a parte.
- **Verifica**: `node tools/regole.js` a 0; ogni punto provato nell'app con il lessico project management e con quello costruzioni; un file `.meridian.json` modificato a mano mostra il messaggio d'errore; un `.xlsx` con date mostra le date in anteprima.
- **Commit**: `Corregge testi e difetti emersi scrivendo la guida`.

## T-84 Percorso "Aggiornamento mensile"

- **Backlog**: APP-03.
- **Obiettivo**: un percorso insegna il ciclo di aggiornamento di fine mese sul progetto aperto o su una copia per esercitarsi.
- **Prima leggi**: `js/views/avanzamento.js` (i sei passi del ciclo); `js/learn-paths.js`.
- **File**: modifica `js/learn-paths.js`, `js/views/impostazioni.js`.
- **Passi**:
  1. All'avvio del percorso: "Lavora sul progetto aperto" oppure "Esercitati su una copia" (crea una copia nel nodo BKG e la apre).
  2. Passi: copia datata nel nodo BKG; nuova data date; dati dal cantiere su almeno due attività (date reali e percentuali); schedula (F9 o conferma dell'anteprima); storicizza il periodo; leggi SPI e CPI in Controllo con l'info rapida; stampa il pacchetto "Report mensile di avanzamento".
  3. Ogni passo con il concetto, l'azione e il controllo come in T-83.
  4. In Impostazioni > Guida l'elenco dei percorsi con stato (da fare, in corso, finito) e "Avvia" o "Riprendi".
- **Verifica**: il percorso su una copia arriva fino al PDF del report senza toccare il progetto corrente.
- **Commit**: `Aggiunge il percorso Aggiornamento mensile`.

## T-107 Acronimi cliccabili, etichette di Risorse e dati dei percorsi

- **Backlog**: GUI-04 (completamento di T-80, passo 2); correzioni emerse alla chiusura della fase 8 (diario, righe di B20 e della fase 8).
- **Obiettivo**: ogni acronimo visibile si comporta come chiede T-80; in Risorse non restano etichette in inglese; il modello dei dati documenta le preferenze dei percorsi guidati.
- **Prima leggi**: `js/ui.js` (`UI.term`, `UI.i`); `js/lexicon.js`; [lessico.md](../riferimenti/lessico.md); `js/views/risorse.js`; `js/learn.js`, `js/learn-paths.js`; [modello-dati.md](../riferimenti/modello-dati.md) (`prefs.learn`).
- **File**: modifica le viste in `js/views/` che mostrano acronimi del lessico (SPI, CPI, EAC, ETC, BAC, PV, EV, AC, SV, CV, VAC, TCPI, ES, TF, FF, WBS, EPS, OBS, CBS e gli altri con forma breve in sigla), `js/views/risorse.js`, `docs/v2/riferimenti/modello-dati.md`.
- **Passi**:
  1. Cerca nelle viste gli acronimi visibili come testo (intestazioni di colonna, KPI, etichette, schede) e disegnali con `UI.term(chiave, testo)`, come già fatto in Controllo › Earned Value. Dove il testo è dentro un attributo (`title`, `aria-label`) o in un campo modificabile lascialo com'è. Le celle della tabella del Gantt restano veloci: intestazioni sì, valori no.
  2. Risorse: "Default Units/Time" e "Max Units/Time" in Anagrafica (RBS) usano il lessico ("Unità al giorno" con `L('upd')`, predefinite e massime); l'intestazione TF in Assegnazioni usa `UI.term('tf', L('tf'))`.
  3. In `modello-dati.md`, alla voce `prefs.learn`, documenta `learn.current`, `learn.done`, `learn.offered`, `learn.plan`, `learn.month`, `learn.paused` con tipo e significato, leggendo come li usano `js/learn.js` e `js/learn-paths.js`.
- **Non fare**: non cambiare i testi della guida né il comportamento del riquadro rapido.
- **Verifica**: livello Completa: gli acronimi di Programma, Avanzamento, Costi e ricavi, Risorse e Portafoglio sono sottolineati a puntini e aprono il riquadro; livello Essenziale con `guide.acronymHover`: nome esteso al passaggio del mouse; con il lessico costruzioni le etichette mostrano le forme del lessico; verifiche comuni a posto.
- **Commit**: `Rende cliccabili gli acronimi in tutte le viste e completa le etichette di Risorse`.

**Fine della fase 8**: `python3 tools/build.py`, verifiche comuni, test, commit `Fase 8: guida e apprendimento`.
