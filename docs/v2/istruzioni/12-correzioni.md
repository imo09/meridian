# 12 - Correzioni dopo le prove al computer (fase 11)

Ordine: T-129, T-130, T-131, T-132, T-133, T-134, T-135. Poi, nel blocco B32, il resto di T-90 e T-89 (file [10-qualita-rilascio.md](10-qualita-rilascio.md)).

Correzioni nate dalle 65 prove al computer del 22/12/2026. Che cosa è stato trovato: [resoconto](../prove/meridian-prove-2026-12-22.md), citato qui come "prova n" e "oss. n". Scelte confermate il 23/12/2026: D-43, D-44, D-45 (backlog, sezione 5.3).

## Regole in più per questa fase

1. **Valgono le regole della fase 10** ([11-revisione.md](11-revisione.md)): misure con le variabili, `python3 tools/build.py` dopo ogni modifica a `css/` o `js/`, `node tools/disposizione.js` senza difetti nuovi.
2. **Ogni correzione si riprova come nella prova**: clic e tastiera veri nel browser, guardando l'immagine. Il controllo automatico si aggiunge dove il difetto può tornare.
3. **Niente altro**: i difetti minori del resoconto non citati qui restano nel resoconto e si valutano dopo il rilascio.

## T-129 Date e campi scritti con la tastiera

- **Backlog**: COR-01, COR-02, COR-03.
- **Obiettivo**: una data scritta cifra per cifra si salva intera o non si salva; dopo ogni modifica il cursore resta dove l'utente lo ha messo.
- **File**: crea `js/fields.js`, `tools/scenari/06-tastiera.js`; modifica `index.html`, `js/app.js`, `js/keys.js`, `js/panels.js`, `js/util.js`, `js/views/detail.js`, `js/views/attivita.js`.
- **Passi**:
  1. **Date**: una data scritta con i tasti si applica con Invio, con un tasto funzione o all'uscita dal campo; scelta dal calendario si applica subito. Anno a due cifre: 20xx. Anno fuori da 1950-2100 o data incompleta: torna il valore di prima, con un messaggio.
  2. **Cursore**: se la modifica nasce uscendo dal campo con Tab o con un clic, si applica dopo che il cursore è arrivato al campo nuovo; dopo il disegno il cursore torna sullo stesso campo, con il testo selezionato. Un clic su un pulsante subito dopo aver scritto in un campo non si perde.
  3. **Riparo**: se il campo non esiste più, i caratteri scritti non finiscono nella cella attiva della tabella.
  4. **Scelte da tastiera**: una voce di un menu a tendina scelta scrivendo si applica quando ci si ferma, non alla prima lettera.
  5. **Tabella del Programma**: con una cella selezionata Tab e Maiusc+Tab vanno alla cella accanto; dall'ultima e dalla prima colonna si esce.
  6. **Sospensione**: "Sospesa dal" senza ripresa resta scritta e un avviso chiede la data di ripresa; il calcolo cambia solo quando c'è la ripresa.
- **Verifica**: `node tools/scenari.js` con lo scenario nuovo; prove 26, 40, 44 e 48 ripetute.
- **Commit**: `Salva intere le date scritte con la tastiera e conserva il cursore`.

## T-130 Programma: barra in vista, menu, comandi

- **Backlog**: COR-04, COR-05, COR-06, COR-07, COR-08, COR-09, COR-10.
- **File**: `js/views/attivita.js`, `js/views/reticolo.js`, `js/gestures.js`, `js/ui.js`, `js/app.js`, `css/app.css`.
- **Passi**:
  1. **Barra in vista**: dalla ricerca, dai controlli e dai collegamenti il Gantt scorre anche in orizzontale fino alla barra; tornando nel Gantt la scala resta dove era.
  2. **Menu**: il menu del clic destro non supera mai l'altezza della finestra, scorre al suo interno e la rotella non lo chiude.
  3. **Visualizza**: aprendo Colonne il riquadro si chiude.
  4. **Riga rapida**: la prima attività di un progetto nuovo non si lega dopo una milestone di fine; le attività nuove stanno in fondo al gruppo anche prima di F9.
  5. **ID e Nome fermi** scorrendo la tabella di lato.
  6. **Avanti** visibile anche nel Gantt.
  7. **Legame nascosto**: se i legami sono spenti, creando un legame un avviso lo dice e offre di mostrarli.
- **Verifica**: prove 5, 7, 19, 29, 32, 33, 34 ripetute, anche a 1.280 x 585.
- **Commit**: `Programma: barra in vista, menu nello schermo e comandi a posto`.

## T-131 Pagine, avvisi e pannelli

- **Backlog**: COR-11, COR-12, COR-13, COR-14, COR-15.
- **File**: `js/app.js`, `js/ui.js`, `js/panels.js`, `js/views/detail.js`, `css/app.css`, viste delle tabelle citate.
- **Passi**:
  1. **Cambio di pagina**: si parte dall'alto; Indietro e Avanti riprendono il punto.
  2. **Avvisi**: al massimo tre; quello uguale non si ripete; i pulsanti Annulla e Ripeti superati spariscono; con una finestra aperta gli avvisi non coprono i suoi pulsanti.
  3. **Pannello Dettagli** (D-43): chiuso finché non si apre; aperto resta aperto. Larghezza predefinita 380 px; campi su più righe e tabelle interne leggibili.
  4. **Notifiche e menu utente** dentro lo schermo, senza barra orizzontale.
  5. **Tabelle** di Registro rischi, Portafoglio, Inserimento, Assegnazioni, Risorse e ruoli: scorrono il meno possibile a 1.280, 1.366 e 1.536 px.
- **Verifica**: oss. 2, 4, 5, 10, 11 riguardate nei tre formati; `node tools/disposizione.js`.
- **Commit**: `Pagine dall'alto, avvisi limitati e pannello Dettagli a richiesta`.

## T-132 Elenco prezzi incollato e ricavi da ripartire

- **Backlog**: COR-16, COR-17.
- **File**: `js/views/scambio.js`, `js/exchange.js`, `js/revenue.js`, `js/views/costi.js`, `js/views/controllo.js`, `js/printables.js`, `js/views/detail.js`, `tools/test/casi/15-prezzi.js`, `tools/test/casi/16-ricavi.js`, `guida/index.html`.
- **Passi**:
  1. **Incolla**: una voce con una cella errata si crea senza quella cella ed è nel resoconto; i doppioni nel testo incollato e i codici già presenti si leggono prima di applicare; niente nomi interni dei campi.
  2. **Ricavi** (D-44): se le righe di ricavo sono meno del contratto, la differenza resta nei ricavi come "Da ripartire" ed è stimata come quando non ci sono righe; se le righe superano il contratto valgono le righe. Le varianti approvate si aggiungono come oggi.
- **Verifica**: prove 26, 53, 54, 55 ripetute; test 15 e 16.
- **Commit**: `Incolla prezzi senza perdere righe e ricavi da ripartire`.

## T-133 Grafici e Report mensile

- **Backlog**: COR-18, COR-19, COR-20, COR-21.
- **File**: `js/ui.js`, `js/printables.js`, `js/print-layout.js`, `js/pdf.js`, `js/views/controllo.js`, `js/views/costi.js`, `js/views/curve-editor.js`, `css/app.css`.
- **Passi**:
  1. **PDF**: nessuna etichetta tagliata o doppia; linea della data date e valori di AC ed EV; mesi e asse del Cash flow leggibili; tabelle divise tra pagine con l'intestazione ripetuta e non per poche righe.
  2. **Schermo**: testi dei grafici di almeno 10 px reali in Curve cumulate e nella finestra delle curve.
  3. **Costi per mese**: l'etichetta del budget non copre linea e barre.
  4. **Elementi applicati**: la tabella mostra le righe.
- **Verifica**: prove 25, 47, 52, 56, 59 ripetute, guardando ogni pagina del PDF.
- **Commit**: `Grafici leggibili a schermo e nel Report mensile`.

## T-134 Testi, segni e percorso guidato

- **Backlog**: COR-22, COR-23, COR-24, COR-25, COR-26.
- **File**: `js/` dove compaiono i testi, `js/learn.js`, `js/learn-paths.js`, `js/views/esempi.js`, `guida/index.html`.
- **Passi**:
  1. **Lessico Costruzioni**: frase del Cash flow corretta e termini tradotti (prova 15).
  2. **Testi**: singolari, nomi italiani di tipi e campi, niente codici interni negli avvisi.
  3. **Segni** (D-45): dove si legge uno scostamento della fine, accanto al numero c'è la parola (ritardo, anticipo, più tardi, prima).
  4. **Guida**: paragrafi 4.5 e 5.2 sul doppio clic; paragrafi toccati dagli altri task di questa fase.
  5. **Percorso "Il tuo primo piano"**: i passi 5 e 7 si chiudono se il lavoro è già fatto.
  6. **Esempi**: eliminati i progetti si tolgono anche i calendari e il nodo Esempi rimasti vuoti.
- **Verifica**: `node tools/regole.js`; prove 9, 15, 18, 36, 66 ripetute.
- **Commit**: `Testi corretti, ritardi scritti a parole e percorso guidato`.

## T-135 Chiusura della fase

- **Passi**: `python3 tools/build.py`; collaudo completo; prove 5, 7, 15, 26, 40, 44, 56, 59 ripetute con clic e tastiera; testi di `verifiche-reali.html` aggiornati se un comando è cambiato; nel diario "Blocco B31 completato"; richiesta di unione da `v2` a `main` con il titolo `Fase 11: correzioni dopo le prove`.
- **Commit**: `Fase 11: correzioni dopo le prove`.
