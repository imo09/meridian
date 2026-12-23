# 13 - Correzioni dopo le prove su Windows (fase 12)

Ordine: T-136, T-137, T-138. Poi, nel blocco B32, il resto di T-90 e T-89.

Correzioni nate dalle prove del 23/12/2026 su Windows 10 con Chrome, Excel e P6 Professional 20.12, citate come "prova n". Scelte confermate lo stesso giorno: D-46, D-47 (backlog, sezione 5.3). Valgono le regole in più di [12-correzioni.md](12-correzioni.md).

## T-136 Scambio con altri programmi

- **Backlog**: COR-27, COR-28, COR-29, COR-30.
- **File**: `js/exchange.js`, `tools/test/casi/37-scambio-programmi.js`, `guida/index.html`.
- **Passi**:
  1. **XER** (prova 91): nella tabella PROJECT i nove campi senza cui il progetto non compare; ritmo delle risorse uguale a unità diviso durata, così la rimanente non cambia; mezze giornate con le ore giuste; nome del progetto conservato all'importazione.
  2. **PMXML** (prova 92): ore e giorni non lavorativi del calendario, date, percentuali da 0 a 1, vincoli e tipi con i nomi fissi del formato e non con quelli del lessico, soli calendari usati.
  3. **MSPDI** (prova 93): attività 0 del progetto, campi IsSubproject ed ExternalTask in ogni attività (senza, le attività non vengono lette), giorni non lavorativi anche come WeekDay di tipo 0, ID attività come campo esteso Testo1.
  4. **Import MSPDI** (prova 94): data di stato al mattino uguale al giorno prima, giorni non lavorativi di tipo 0, elenco di risorse, costi, riferimento, codici e tipi che non entrano.
- **Verifica**: test 37; prove 91, 92, 93 e 94 ripetute nel programma reale.
- **Limite noto**: con Windows in italiano P6 legge 0.7 come 7 e mostra le percentuali del PMXML dieci volte più grandi. Succede anche con i file scritti da P6: con le percentuali conviene l'XER.
- **Commit**: `Scambio con altri programmi: XER, PMXML e MSPDI completi`.

## T-137 Prezzi in Excel, pannello Dettagli, sospensione

- **Backlog**: COR-31, COR-32, COR-33.
- **File**: `js/views/scambio.js`, `js/views/costi.js`, `js/panels.js`, `js/app.js`, `js/views/attivita.js`.
- **Passi**: formato a due decimali anche per i valori interi (prova 88); punto di scorrimento dei pannelli conservato, dall'alto solo se cambia l'attività o la scheda (osservazione 13); barra interrotta dalla data di sospensione alla ripresa (prova 40).
- **Verifica**: scenario 11; prove 40 e 88 ripetute.
- **Commit**: `Prezzi con due decimali, pannello Dettagli fermo e barra della sospensione`.

## T-138 Lessico, reticolo, anteprima

- **Backlog**: COR-34, COR-35, COR-36.
- **File**: `js/lexicon.js`, `js/info.js`, `js/nav.js`, `js/commands.js`, `js/printables.js`, `js/views/` (controllo, portafoglio, ricerca, reticolo, stampe).
- **Passi**: etichette della prova 15; etichetta di ogni legame accanto all'attività di arrivo (prova 39); messaggio al posto del riquadro vuoto se il browser non mostra i PDF (prova 59); legenda del Gantt e voci a zero nella cascata del risultato.
- **Verifica**: scenario 11; prove 15 e 39 ripetute.
- **Commit**: `Lessico Costruzioni nelle etichette, reticolo e anteprima delle stampe`.
