# 10 - Fase 9, qualità, collaudo e rilascio (T-85 ... T-97, T-103)

Ordine: T-85, T-86, T-87, T-88, T-103, T-94, T-95, T-96, T-97, T-90, T-89. Il collaudo di T-97 è obbligatorio: senza esito tutto positivo non si fa il rilascio.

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
- **Stato**: **ipotesi da confermare**. Prima di cominciare questo task ci si ferma e si chiede conferma dei punti del passo 1 a chi segue il progetto (regola di `CLAUDE.md`); la scheda si aggiorna con le risposte e solo dopo si esegue.
- **Obiettivo**: l'app si usa bene sul telefono per consultare, aggiornare l'avanzamento e approvare; sul tablet con tutte le funzioni e bersagli adatti al dito.
- **Prima leggi**: `js/views/mobile.js`; in `css/app.css` le regole `@media`; in `js/views/avanzamento.js` il modulo da campo; `js/ctx.js`, `js/gestures.js`, `js/cellsel.js`, `js/statusbar.js`, `js/views/assistente.js`.
- **File**: modifica `js/views/mobile.js`, `js/app.js`, `css/app.css`, `tools/verifica.js`; altri file solo se confermati.
- **Passi**:
  1. **Ipotesi da confermare** (una risposta per riga):
     - a. Telefono (larghezza sotto 700 px): resta un'interfaccia dedicata, non l'app intera rimpicciolita. Quattro schede in basso: Sintesi, Programma, Avanzamento, Altro.
     - b. Programma su telefono: elenco di attività come oggi, più la scelta del Focus (elenco a discesa, gli stessi Focus del computer) e la ricerca; ruotando il telefono in orizzontale compare un Gantt semplificato in sola lettura (barre, data date, percorso critico), con scorrimento e zoom a due dita.
     - c. Avanzamento su telefono: il modulo da campo diventa utilizzabile anche qui (inizio, fine, percentuale, nota, foto), con invio in approvazione; funziona senza connessione e invia al ritorno, come sul tablet.
     - d. Approvazioni su telefono: chi ha il permesso approva o respinge dalla campanella.
     - e. Su telefono restano fuori: modifica di struttura, legami, costi, stampe composte, gesti del Gantt, selezione di intervalli e barra di stato (la barra di stato compare da 700 px in su).
     - f. Altro su telefono: Controllo in sola lettura, Assistente IA limitato a "Copia prompt e dati" e "Condividi" (il foglio di condivisione del telefono), stampa rapida del report mensile in PDF.
     - g. Tablet (da 700 a 1.180 px): app completa; barra laterale a icone; pannello dettagli come foglio che sale dal basso; bersagli di almeno 40 px; tocco prolungato per i menu contestuali (T-41); la barra degli strumenti del Programma usa solo icone; le due righe Focus e Percorsi critici restano chiuse.
     - h. Tablet, tabella: tocco = cella attiva, doppio tocco = modifica, trascinamento dalla maniglia della cella attiva = intervallo (lo scorrimento resta al dito); barra di stato presente con i calcoli.
     - i. Gesti con il dito sul Gantt del tablet: partono solo dopo un tocco prolungato sulla barra (300 ms), per non confondersi con lo scorrimento.
  2. Realizza i punti confermati, uno per commit.
  3. In `tools/verifica.js` aggiungi le immagini a 390 x 844 (telefono), 844 x 390 (telefono in orizzontale) e 820 x 1.180 (tablet) per ogni pagina disponibile su quel formato, con il controllo "nessun elemento esce in larghezza dalla finestra" e "nessun pulsante più piccolo di 40 x 40 px sotto i 1.180 px".
- **Non fare**: non cominciare senza le conferme del passo 1.
- **Verifica**: controlli del passo 3 senza errori; immagini guardate una per una; giro "aggiorna un'attività dal telefono e approvala dal computer".
- **Commit**: `Rivede l'uso su telefono e tablet` (più quelli per punto).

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
     - telefono e tablet: i punti confermati di T-103, splash, logo;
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
