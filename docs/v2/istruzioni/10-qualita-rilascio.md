# 10 - Fase 9, qualità e rilascio (T-85 ... T-90)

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

## T-89 Rilascio della 2.0

- **Backlog**: QUA-03.
- **Obiettivo**: numero di versione visibile, registro delle modifiche, documentazione aggiornata, pacchetto portable e pubblicazione.
- **Prima leggi**: `README.md`, `LEGGIMI-portable.txt`, `tools/build.py`, [backlog.md](../backlog.md). Questo task si esegue per ultimo, dopo T-90 e dopo le eventuali correzioni nate da T-90.
- **File**: modifica `js/app.js`, `js/views/impostazioni.js`, `index.html` (splash), `README.md`, `LEGGIMI-portable.txt`, `docs/backlog.md`; crea `docs/changelog.md`; rigenera `sw.js` e `download/meridian-portable.zip`.
- **Passi**:
  1. Costante `M.VERSION = '2.0'` in `js/app.js`, usata nella barra laterale, nella splash, nei metadati dei PDF e nei file esportati.
  2. Impostazioni › Informazioni (sezione nuova, in fondo): versione, data, collegamento al registro delle modifiche, licenze dei componenti inclusi (pdf-lib e fontkit con licenza MIT, caratteri con licenza OFL), "I dati restano nel browser di questo dispositivo".
  3. `docs/changelog.md`: una sezione "2.0" con le novità per area (identità, navigazione, pannelli, Focus, Gantt, tabella, ricavi, rischi, stampe, guida), scritte per chi usa l'app.
  4. `README.md` riscritto per la 2.0: meridian minuscolo, by **nautargo** in grassetto, cosa fa per area, architettura, pubblicazione, versione portable; nessun riferimento ad altri software.
  5. `docs/backlog.md` (quello della 1.0): in testa una nota che rimanda a `docs/v2/backlog.md`; le voci chiuse dalla 2.0 segnate "fatto in 2.0".
  6. Esegui `python3 tools/build.py`, tutte le verifiche comuni, `node tools/palette.js`, `node tools/contrasti.js`, `node tools/prestazioni.js`.
  7. Pubblicazione: come per la 1.0, unione del ramo di sviluppo in `main` con una richiesta di unione; GitHub Pages pubblica `meridian.nautargo.com`.
- **Verifica**: lo zip portable estratto in una cartella si apre senza connessione e mostra la versione 2.0; un backup JSON della 1.0 ripristinato nella 2.0 si apre migrato.
- **Commit**: `meridian 2.0`.

## T-90 Verifiche su dispositivi e programmi reali

- **Backlog**: QUA-04.
- **Obiettivo**: prove a mano dove i controlli automatici non arrivano, con esito scritto.
- **Prima leggi**: [backlog.md](../backlog.md) sezione 2.
- **File**: crea `docs/v2/verifiche-reali.md`.
- **Passi**:
  1. Prova e annota esito, data, dispositivo e note per:
     - browser Chrome ed Edge su Windows, Safari su Mac, Firefox: avvio, palette, pannelli, finestra separata, stampe;
     - Safari su iPad: tocco prolungato per i menu, gesti con il dito, modulo da campo, app installata;
     - telefono: sola lettura, splash, logo;
     - Excel su computer: apertura di tutte le esportazioni, numeri sommabili, date riconosciute, elenco prezzi reimportato;
     - file XER, PMXML e MSPDI esportati e aperti nei programmi che usano quei formati; file degli stessi formati importati in meridian;
     - PDF: Report mensile stampato in A4 e Gantt in A3 su carta; PDF con i dati reimportato su un altro computer;
     - uso senza connessione dell'app installata, compresi PDF e caratteri;
     - un database reale della 1.0 (backup JSON) ripristinato e migrato, con controllo di fine progetto, indici e costi uguali a prima;
     - due persone sullo stesso computer con utenti diversi: preferenze separate.
  2. Ogni problema trovato diventa una voce nuova in [backlog.md](../backlog.md) (codice dell'area, priorità) e, se blocca il rilascio, un task correttivo prima di T-89.
- **Verifica**: documento completo; nessun problema bloccante aperto.
- **Commit**: `Registra le verifiche su dispositivi e programmi reali`.
