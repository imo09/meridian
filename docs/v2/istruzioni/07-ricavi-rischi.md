# 07 - Fase 6, curve, ricavi, issue e rischi (T-91 ... T-93, T-59 ... T-67)

Curve previsionali modificabili, ricavi voce per voce e produzione (SIL), issue e rischi quantificati, anteprima what-if dei tempi, risultato di commessa. Ordine: prima T-91, T-92, T-93, poi da T-59 a T-67.

## T-91 Libreria delle curve di distribuzione

Si esegue all'inizio della fase 6, prima di T-59 (vale anche per T-92 e T-93).

- **Backlog**: CUR-01.
- **Obiettivo**: un modulo unico descrive ogni curva come forma normalizzata e la distribuisce sui giorni lavorativi; comprende i preset e legge le curve di oggi.
- **Prima leggi**: in `js/costs.js` `CURVES`, `DIST`, `curveW`, `spread` e chi li chiama; in `js/views/struttura.js` la scheda Curve e conti; [modello-dati.md](../riferimenti/modello-dati.md) sezione 9.
- **File**: crea `js/curves.js`; modifica `index.html`, `js/costs.js`; crea `tools/test/casi/25-curve.js`.
- **Passi**:
  1. Crea `js/curves.js` (prima di `js/costs.js`) con `M.Curves = { PRESETS, sample, resolve, shares, portion, cumulative }`.
  2. Forma di una curva: `{ start, end, points }`. `start` ed `end` sono le percentuali concentrate nel primo e nell'ultimo giorno lavorativo; `points` è la cumulata, da 0 a 100, della parte restante (100 - start - end) su tratti di durata uguali: `n + 1` valori, con `n` da 2 a 40.
  3. `PRESETS` (id, nome, descrizione, funzione cumulata `F(t)` su `t` da 0 a 1, quote), campionati con `sample(F, 20)`:

     | Id | Nome | F(t) | Quote |
     |---|---|---|---|
     | `costante` | Costante (predefinita) | t | - |
     | `crescente` | Lineare crescente | t² | - |
     | `decrescente` | Lineare decrescente | 2t - t² | - |
     | `campana` | Parabolica (a campana) | 3t² - 2t³ | - |
     | `iper-anticipata` | Iperbolica anticipata | ln(1 + 9t) / ln(10) | - |
     | `iper-posticipata` | Iperbolica posticipata | 1 - ln(1 + 9(1 - t)) / ln(10) | - |
     | `s` | A S | (σ(10(t - 0,5)) - σ(-5)) / (σ(5) - σ(-5)), con σ(x) = 1 / (1 + e^(-x)) | - |
     | `anticipata` | Anticipata (picco al 25%) | cumulata numerica della densità t(1 - t)³ | - |
     | `posticipata` | Posticipata (picco al 75%) | cumulata numerica della densità t³(1 - t) | - |
     | `triangolare` | Triangolare | 2t² se t ≤ 0,5, altrimenti 1 - 2(1 - t)² | - |
     | `trapezio-20` | Trapezoidale 20-60-20 (squadre che entrano ed escono) | trapezio con r = 0,2 (sotto) | - |
     | `trapezio-10` | Trapezoidale 10-80-10 (manodopera continua) | trapezio con r = 0,1 | - |
     | `cantiere` | Cantiere tipico (avvio lento, picco al 33%, coda lunga) | cumulata numerica della densità t(1 - t)² | - |
     | `acconto` | Acconto 30% e costante (forniture) | t | start 30 |
     | `saldo` | Costante con saldo 10% alla fine | t | end 10 |
     | `inizio` | Tutto all'inizio | t | start 100 |
     | `fine` | Tutto alla fine (a consegna) | t | end 100 |

     Trapezio con rampa `r` e altezza `h = 1 / (1 - r)`: `F(t) = h t² / (2r)` per t ≤ r; `h (r/2 + t - r)` per r < t ≤ 1 - r; `1 - h (1 - t)² / (2r)` oltre. Cumulata numerica: integra la densità con la regola dei trapezi su 2.000 passi e dividi per il totale. Tutte le formule sono già state verificate: valgono 0 in 0, 1 in 1 e non decrescono; a metà durata valgono 50,00% (costante, campana, a S, triangolare, trapezi), 25,00% (crescente), 75,00% (decrescente), 74,04% (iperbolica anticipata), 25,96% (iperbolica posticipata), 81,25% (anticipata), 18,75% (posticipata), 68,75% (cantiere).
  4. `sample(F, n)`: `points[i] = F(i / n) × 100`, arrotondato a due decimali; primo e ultimo valore esattamente 0 e 100.
  5. `cumulative(curva, t)`: interpolazione lineare dei `points` (densità costante dentro ogni tratto: semplice e sempre non decrescente).
  6. `resolve(rif, db)`: accetta un oggetto curva, un id di preset, un id della libreria (`db.curves`) o i valori di oggi: `uniform` → `costante`, `bell` → `campana`, `front` → `anticipata`, `back` → `posticipata`; per le righe di costo `linear` → `costante`, `start` → `inizio`, `end` → `fine`. Le curve della libreria con i 10 pesi di oggi (`w`) diventano cumulate a 10 tratti.
  7. `shares(curva, n)`: quote dei giorni lavorativi 0 ... n-1, con somma 1: `start / 100` in più al primo giorno, `end / 100` in più all'ultimo, e a ogni giorno `i` la quota `(cumulative((i + 1) / n) - cumulative(i / n)) / 100 × (100 - start - end) / 100`.
  8. `portion(curva, a, b)`: la parte di curva tra le frazioni di durata `a` e `b`, rinormalizzata a 100 (serve per ricavare la curva sul residuo da una curva sul totale); la quota `start` resta solo se `a = 0`, la quota `end` resta.
  9. In `js/costs.js` `spread` usa `M.Curves.shares` al posto dei 10 pesi; `curveW` resta come involucro che restituisce `resolve`. `CURVES` e `DIST` restano solo per leggere i dati di oggi.
  10. Test: per ogni preset la somma delle quote su 37 giorni vale 1 (tolleranza 1e-9) e nessuna quota è negativa; costante su 10 giorni dà 0,1 al giorno; crescente dà il 25,00% nella prima metà; `inizio` mette tutto il primo giorno; `portion(costante, 0.5, 1)` è ancora costante; la curva dimostrativa `cv_cls` su 20 giorni dà gli stessi importi giornalieri della `spread` di oggi.
- **Non fare**: non cambiare i risultati delle curve di oggi oltre gli arrotondamenti.
- **Verifica**: test superati; curve economiche e cash flow dei dati dimostrativi uguali a prima (immagini a confronto).
- **Commit**: `Aggiunge la libreria delle curve di distribuzione`.

## T-92 Editor della curva con cursori

- **Backlog**: CUR-02.
- **Obiettivo**: una finestra per scegliere e modellare a mano la curva previsionale, trascinando cursori sulla curva e vedendo in tempo reale i valori per periodo nelle celle, che si possono anche scrivere.
- **Prima leggi**: `js/curves.js`; `db.periods` (financial periods) e `js/calendar.js`; `js/gestures.js` (uso degli eventi pointer); `UI.modal`.
- **File**: crea `js/views/curve-editor.js`; modifica `index.html`, `css/app.css`.
- **Passi**:
  1. `M.CurveEditor.open({ title, curve, amount, days (giorni lavorativi in ordine), mode: 'totale' | 'residua', actual (consuntivo, solo per la residua), onApply(curva) })`.
  2. Finestra larga. In alto: preset in un elenco con una piccola miniatura della forma e le curve della libreria; sotto, la frase "Distribuisce il totale di 12.000,00 € dal 21/09/26 al 17/11/26" oppure "Distribuisce il residuo di 4.200,00 € dal 01/11/26 al 17/11/26 (consuntivo 7.800,00 €)".
  3. Grafico SVG alto 260 px: barre per periodo con l'importo del periodo (`--c-1`); linea cumulata (`--primary`) con un cursore (cerchio di 7 px, `--bar`) su ogni punto; scala 0-100% a destra; quote iniziale e finale come barre ai bordi con un cursore proprio; in modo residua, a sinistra la parte consuntivata in grigio, non modificabile.
  4. Trascinamento verticale dei cursori con gli eventi pointer: la cumulata resta non decrescente (il cursore sta tra il precedente e il successivo); primo (0%) e ultimo (100%) fissi. Durante il trascinamento si aggiornano solo il disegno e le celle, al massimo una volta per fotogramma, senza ridisegnare la finestra.
  5. Tastiera: ogni cursore riceve il focus con Tab; ↑ e ↓ lo spostano di 1 punto, Maiusc+↑ e Maiusc+↓ di 5.
  6. "Dettaglio": 10 tratti (predefinito per la modifica) o 20; il passaggio ricampiona la curva.
  7. Tabella dei periodi (financial periods; se l'intervallo copre meno di due periodi, settimane): Periodo, Giorni lavorativi, % del periodo, Importo del periodo, % cumulata, Importo cumulato, riga dei totali. Le celle che cambiano durante il trascinamento si evidenziano per un istante (`--sel`).
  8. Celle modificabili: % o importo di un periodo; alla conferma la cumulata a fine periodo diventa quella scritta e i punti successivi si riscalano in proporzione per chiudere al 100%; un valore impossibile (oltre il residuo) lascia la cella rossa con il motivo.
  9. Pulsanti: "Ripristina il preset", "Salva in libreria..." (chiede il nome), "Applica", "Annulla"; Esc annulla.
  10. Numeri con `U.num` e due decimali, date con `U.fd`, termini dal lessico.
- **Verifica**: trascinando un cursore le celle cambiano senza ritardi visibili e il totale resta uguale all'importo; scrivendo 50,00% nel primo periodo la curva si adegua e chiude al 100%.
- **Commit**: `Aggiunge l'editor della curva con cursori`.

## T-93 Curve previsionali su attività, risorse e costi

- **Backlog**: CUR-03.
- **Obiettivo**: l'attività, ogni assegnazione di risorsa e ogni riga di costo hanno la loro curva previsionale: sul totale finché l'attività non è iniziata, sul residuo quando è in corso. Le righe di ricavo la ricevono con T-60.
- **Prima leggi**: in `js/views/detail.js` la scheda Costi e ricavi (menu Curva delle assegnazioni, Distribuzione delle righe di costo); in `js/costs.js` dove si usano curve e distribuzioni (PV, ETC nel tempo, cash flow, profilo delle risorse); in `js/views/struttura.js` la scheda Curve e conti; [modello-dati.md](../riferimenti/modello-dati.md) sezione 9.
- **File**: modifica `js/views/detail.js`, `js/costs.js`, `js/views/struttura.js`, `js/views/risorse.js`, `js/views/common.js`; aggiungi casi a `tools/test/casi/25-curve.js`.
- **Passi**:
  1. In testa alla scheda Costi e ricavi: "Curva dell'attività" (Costante predefinita, preset, libreria, Personalizzata) con il pulsante "Modifica". Vale per le righe impostate su "Come l'attività", che è la scelta predefinita delle righe nuove.
  2. Per ogni assegnazione e riga di costo: menu Curva (Come l'attività, preset, libreria, Personalizzata) e icona "Modifica curva", che apre l'editor con l'importo della riga.
  3. **Sul totale**: attività non iniziata, la curva distribuisce il budget tra inizio e fine previsti.
  4. **Sul residuo**: attività iniziata, il consuntivo resta dov'è (periodi storicizzati e consuntivo alla data date) e la curva distribuisce il rimanente dal giorno dopo la data date (o dalla ripresa, T-50) alla fine prevista. Se la riga ha una curva sul totale, la parte residua si ricava con `M.Curves.portion` dalla frazione di durata già trascorsa in poi. Se la si modifica a mano in questo stato, si salva una curva con `mode: 'residua'`, valida fino al cambio di data date; dopo, l'editor propone di riadattarla.
  5. Salvataggio con `S.mutate` (`cap: 'cost'`, `affects: false`), etichetta "Curva <riga> <codice>: <nome curva>".
  6. Calcoli: il PV usa la curva sul totale con le date della baseline; ETC nel tempo, cash flow, curve economiche e profilo delle risorse usano la curva della riga (sul residuo per le attività in corso). La curva non cambia mai i totali: solo la distribuzione nel tempo.
  7. Struttura > Curve e conti: la libreria mostra i preset (sola lettura, "Duplica") e le curve personalizzate, modificabili con lo stesso editor su un importo di esempio di 100.000,00 € in 12 mesi; Rinomina; Elimina solo se nessuna riga la usa (altrimenti elenca le righe). Sostituisce l'inserimento dei 10 pesi di oggi.
  8. Nuova colonna per i Focus: "Curva" (nome della curva dell'attività, oppure "Mista" se le righe ne hanno di diverse).
  9. Test: una riga da 10.000,00 € con curva "Tutto alla fine" mette tutto nel periodo dell'ultimo giorno; su un'attività iniziata a metà con curva costante il residuo si distribuisce solo dopo la data date; cambiare curva non cambia il totale dell'attività.
- **Verifica**: test superati; su A1020 cambiare la curva delle righe aggiorna subito cash flow e curve economiche.
- **Commit**: `Aggiunge le curve previsionali su attività, risorse e costi`.

## T-59 Elenco prezzi contrattuale

- **Backlog**: RIV-01.
- **Obiettivo**: ogni progetto ha l'elenco delle voci di contratto (codice, descrizione, unità di misura, prezzo unitario), modificabile e importabile da Excel.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) (`priceList`); `js/views/struttura.js` (come sono fatte le schede, es. Registro tavole); la finestra "Incolla da Excel" (`M.Paste`, cerca dove è definita) e i suoi tipi (`activities`, `costs`).
- **File**: modifica `js/views/struttura.js`, il file di `M.Paste`, `js/views/scambio.js`, `js/router.js` (`struttura/prezzi` con `ready: true`); crea `tools/test/casi/15-prezzi.js`.
- **Passi**:
  1. Sottopagina `struttura/prezzi`, "Elenco prezzi": tabella con Codice, Descrizione, UM, Prezzo unitario, poi in sola lettura Quantità contrattuale (somma delle righe di ricavo che usano la voce, T-60), Importo, Quantità eseguita, Prodotto.
  2. Modifica nelle celle come nella tabella del Gantt; "+ Voce"; elimina annullabile; codici unici (il doppione resta in rosso con il motivo). Permesso `cost`.
  3. "Incolla da Excel" con il nuovo tipo `prices` (colonne Codice, Descrizione, UM, Prezzo); i prezzi si leggono con `U.parseNum` (virgola o punto). Le voci con codice già presente si aggiornano, le nuove si aggiungono; report finale.
  4. In Scambio dati, Import: riconoscimento di un file Excel con quelle intestazioni come elenco prezzi; Export: "Elenco prezzi (Excel)" e il modello vuoto da compilare.
  5. Ogni modifica passa da `S.mutate` con `cap: 'cost'`, `affects: false`.
  6. Test: incollare tre righe crea tre voci; reincollarne una con prezzo diverso la aggiorna.
- **Verifica**: test superati; elenco di 200 voci incollato in meno di un secondo.
- **Commit**: `Aggiunge l'elenco prezzi contrattuale`.

## T-60 Righe di ricavo per attività

- **Backlog**: RIV-02.
- **Obiettivo**: ogni attività ha righe di ricavo legate alle voci dell'elenco prezzi, con quantità contrattuale ed eseguita.
- **Prima leggi**: `js/views/detail.js` (scheda Costi e ricavi di T-27, righe di costo `tabCosti`); [modello-dati.md](../riferimenti/modello-dati.md) (`activity.rev`).
- **File**: modifica `js/views/detail.js`, `js/views/avanzamento.js`, `js/views/common.js`.
- **Passi**:
  1. Nella scheda Costi e ricavi, sotto risorse e costi, la sezione "Ricavi": Voce (campo con suggerimenti dall'elenco prezzi, per codice o descrizione), Descrizione e UM (dalla voce), Quantità contrattuale, Prezzo (dalla voce, sola lettura), Importo, Quantità eseguita, Prodotto; "+ Riga di ricavo", "Incolla righe da Excel", elimina annullabile.
  2. Quantità contrattuale e voce con permesso `cost`; quantità eseguita con permesso `progress` (anche il capocantiere).
  3. Regola della produzione di una riga: con quantità eseguita indicata, `qtyDone × prezzo`; senza, `importo × % fisica dell'attività / 100` e la cella mostra "da % fisica".
  4. In Avanzamento › Inserimento, per le attività con righe di ricavo, il collegamento "Quantità eseguite" apre il pannello sulla scheda Costi e ricavi.
  5. Ogni riga di ricavo ha il menu Curva e l'icona "Modifica curva" come le righe di costo (T-93): la curva distribuisce la produzione programmata.
  6. Nuove colonne disponibili nei Focus: Ricavi, Produzione, Margine dell'attività (in `VH.fieldsAll`, calcolate con T-61).
- **Verifica**: su A1020 aggiungi due righe di ricavo; inserendo la quantità eseguita il prodotto cambia; senza, segue la % fisica.
- **Commit**: `Aggiunge le righe di ricavo per attività`.

## T-61 Calcolo di ricavi, produzione e margine

- **Backlog**: RIV-03.
- **Obiettivo**: un modulo di calcolo per ricavi totali, produzione alla data e per periodo, produzione programmata, margine.
- **Prima leggi**: `js/costs.js` (`ev`, `spread`, `pvDaily`, `aggregate`); dati del contratto in Costi › Contratto e varianti (`p.changes`, valore contrattuale del progetto); come "Storicizza periodo" salva i valori del periodo (`periodHistory`).
- **File**: crea `js/revenue.js`; modifica `index.html`, la funzione di Storicizza periodo; crea `tools/test/casi/16-ricavi.js`.
- **Passi**:
  1. Crea `js/revenue.js` (dopo `js/costs.js`) con `M.Revenue`:
     - `line(l, p)`: `{ amount, prod, fromPct }` secondo la regola di T-60;
     - `activity(a, p)`: somme dell'attività;
     - `project(p, ctx)`: `{ fromLines, contract, variants, total, prod, prodPlan, margin, marginPct, estimated }`.
  2. Regole del totale: `variants` è la somma degli importi delle varianti con stato "Approvata". Se il progetto ha righe di ricavo, `total = somma delle righe + variants`; se non ne ha, `total = valore contrattuale + variants` e la produzione è stimata come `total × EV / BAC` con `estimated: true` (l'interfaccia scrive "stimata").
  3. Se ci sono righe di ricavo e un valore contrattuale, e la somma delle righe differisce dal valore contrattuale di oltre lo 0,50%, `project` restituisce anche `warning` con la differenza (l'interfaccia la mostra).
  4. Produzione programmata: l'importo di ogni riga distribuito sulle date di baseline dell'attività (sulle date correnti se manca la baseline) con la curva della riga (T-93, `M.Curves.shares`); `prodPlan` è il cumulato alla data date; `curve(p, ctx)` restituisce le serie per periodo (programmata, prodotta).
  5. Margine: `margin = total - EAC`, `marginPct = margin / total × 100`; margine alla data `prod - AC`.
  6. Aggregazioni per WBS e per voce: `aggregate(p, ctx, 'wbs' | 'voce')`.
  7. "Storicizza periodo" salva anche la produzione cumulata del periodo, così il SIL per periodo resta fisso anche se poi cambiano le quantità.
  8. Test: una riga da 100 unità a 10,00 € con 40 eseguite produce 400,00 €; senza righe, con valore contrattuale 1.000,00 €, EV 500 e BAC 1.000 la produzione stimata è 500,00 €.
- **Verifica**: test superati.
- **Commit**: `Aggiunge il calcolo di ricavi, produzione e margine`.

## T-62 Modulo Costi e ricavi

- **Backlog**: RIV-04.
- **Obiettivo**: il modulo Costi diventa "Costi e ricavi", con sintesi, ricavi e SIL, cash flow in entrata e in uscita.
- **Prima leggi**: `js/views/costi.js`; `js/revenue.js`; [lessico.md](../riferimenti/lessico.md) sezione 2.
- **File**: modifica `js/views/costi.js`, `js/nav.js`, `js/router.js` (`costi/ricavi` con `ready: true`), `js/views/struttura.js` (campo giorni di pagamento).
- **Passi**:
  1. **Sintesi**: KPI Ricavi totali, Produzione alla data, Consuntivo costi, Costo a vita intera, Margine previsto (euro e percentuale), con eventuale avviso della differenza tra computo e contratto. La tabella di aggregazione aggiunge le colonne Ricavi, Produzione, Margine.
  2. **Ricavi e SIL** (`costi/ricavi`): tabella per voce (codice, descrizione, UM, quantità contrattuale ed eseguita, percentuale, importo, prodotto), raggruppabile per WBS; sotto, la produzione per periodo (periodo, del periodo, cumulata, programmata, scostamento), con i periodi storicizzati segnati.
  3. **Cash flow**: uscite (costi) ed entrate (produzione spostata dei "giorni di pagamento", nuovo campo del progetto `payDays`, predefinito 60, in Struttura › Progetto e WBS), saldo per periodo e cumulato, grafico a barre con il saldo come linea.
  4. **Curve**: alle curve dei costi si aggiungono produzione programmata e prodotta.
  5. Tutte le etichette con `M.L`, tutti i numeri cliccabili come in T-43.
- **Verifica**: con il lessico Costruzioni la sintesi mostra "Produzione (SIL)", "Consuntivo costi", "Costo a vita intera"; con il lessico project management le forme corrispondenti.
- **Commit**: `Trasforma Costi in Costi e ricavi`.

## T-63 Issue e rischi: elimina, chiudi, riapri

- **Backlog**: RIS-01.
- **Obiettivo**: issue e rischi, anche quelli dei dati dimostrativi, si modificano, chiudono, riaprono ed eliminano; le soglie non ricreano gli issue chiusi.
- **Prima leggi**: `js/views/controllo.js` (lista degli issue, matrice dei rischi, `issAdd`, `riskAdd`, funzione `monitor`).
- **File**: modifica `js/views/controllo.js`; crea `tools/test/casi/17-issue.js`.
- **Passi**:
  1. Oggi manca del tutto il comando per eliminare: aggiungi per ogni issue e rischio Modifica (finestra con tutti i campi), Chiudi (`status: 'Chiuso'`, `closedAt`), Riapri, Elimina (subito, con "Annulla" nel messaggio). Permesso `baseline` o `cost`, come per l'aggiunta.
  2. Gli issue chiusi si vedono solo con il filtro "Chiusi" o "Tutti".
  3. In `monitor()`: ogni issue generato da una soglia ha `thresholdId`. Se esiste già un issue con quel `thresholdId` aperto, non se ne crea un altro; se è chiuso, non si ricrea finché la data date del progetto non cambia (salva `closedDataDate` alla chiusura).
  4. Per gli issue dei dati dimostrativi e di progetti esistenti generati da soglia senza `thresholdId`, abbinali alla soglia con lo stesso parametro e la stessa WBS letti dal titolo.
  5. Test: eliminare I-014 lo toglie e Ctrl+Z lo rimette; chiuso I-015 e rilanciato `monitor()` con la stessa data date, I-015 non si ricrea.
- **Verifica**: test superati.
- **Commit**: `Permette di eliminare, chiudere e riaprire issue e rischi`.

## T-64 Issue e rischi quantificati

- **Backlog**: RIS-02.
- **Obiettivo**: issue e rischi hanno impatto in giorni e in euro, probabilità e un interruttore; quelli accesi formano la riserva nel costo a finire.
- **Prima leggi**: [modello-dati.md](../riferimenti/modello-dati.md) sezione 6; `js/costs.js` (`indices`, EAC).
- **File**: crea `js/risk.js`; modifica `index.html`, `js/views/controllo.js`, `js/views/costi.js`; crea `tools/test/casi/18-rischi.js`.
- **Passi**:
  1. Nella finestra di modifica: Acceso (interruttore), Impatto sui tempi (giorni lavorativi e attività interessata), Impatto economico (euro), Probabilità in percentuale (solo rischi), Tipo minaccia o opportunità (solo rischi). Per le opportunità giorni ed euro sono risparmi.
  2. Crea `js/risk.js` con `M.Risk`: `expected(x)` = impatto economico × probabilità / 100 per i rischi, impatto economico per gli issue (certi), con segno negativo per le opportunità; `reserve(p)` = somma dei valori attesi degli elementi accesi e aperti; `eacWithRisk(p, ctx)` = EAC + riserva; `quantified(x)` vero se ha almeno un impatto.
  3. Gli elementi senza impatti mostrano l'etichetta "Solo formalizzato".
  4. In Costi e ricavi › Sintesi e in Controllo › Earned Value: riga "Riserva per rischi" e "Costo a vita intera con rischi" separate. Gli indici (SPI, CPI) non cambiano.
  5. Test: rischio con impatto 30.000,00 € e probabilità 40,00%, acceso, dà riserva 12.000,00 €; spento, 0; un'opportunità accesa da 10.000,00 € al 50,00% riduce la riserva di 5.000,00 €.
- **Verifica**: test superati.
- **Commit**: `Quantifica issue e rischi e calcola la riserva`.

## T-65 Anteprima what-if dei tempi e progetto di studio

- **Backlog**: RIS-03.
- **Obiettivo**: gli impatti sui tempi degli elementi accesi si valutano in un'anteprima a parte, che non tocca il programma corrente e può diventare un progetto di studio con le assunzioni scritte.
- **Prima leggi**: `js/risk.js`; `js/store.js` (`copyProject`, `previewDiff` come esempio di confronto); [modello-dati.md](../riferimenti/modello-dati.md) (`kind`, `assumptions`).
- **File**: modifica `js/risk.js`, `js/views/controllo.js`, `js/views/portafoglio.js`, `js/app.js`.
- **Passi**:
  1. `M.Risk.whatIf(p)`: copia del progetto confermato; per ogni elemento acceso e aperto con giorni e attività: se l'attività non è iniziata `od += giorni`, se è iniziata `rd += giorni` (per le opportunità si tolgono, senza scendere sotto 1); `M.CPM.schedule` sulla copia; restituisce `{ finishBase, finishRisk, delta, critChanged, moved, items: [{ id, delta }] }`. Il delta di ogni elemento si calcola applicandolo da solo (al massimo 20 elementi; oltre, solo il totale).
  2. Nel registro (e in Controllo › Risultato, T-67) il pulsante "Anteprima tempi con rischi accesi" apre una finestra: fine di oggi, fine con rischi, delta, cambio del percorso critico, elenco degli elementi con il loro effetto, attività spostate. Non è l'anteprima di modifica (banda gialla): il programma corrente non cambia.
  3. "Crea progetto di studio": copia nel nodo BKG con `kind: 'studio'`, nome `<codice> - studio <gg/mm/aa>`, gli impatti già applicati e `assumptions` con una riga per elemento (es. "R-03 Ritardo fornitura acciaio: +15 g su A1015, probabilità 70,00%") più un campo libero "Altre assunzioni".
  4. Un progetto di studio aperto mostra sotto la barra superiore una fascia "Progetto di studio (what-if): non è il programma corrente" con l'elenco delle assunzioni apribile; nel Portafoglio ha l'etichetta "Studio".
  5. Il confronto tra studio e corrente (fine, attività spostate) si esporta in Excel, utile per claim e richieste di proroga.
- **Verifica**: accendi R-03 con 15 giorni su A1015: l'anteprima mostra la nuova fine; il programma corrente resta uguale; il progetto di studio nasce con le assunzioni.
- **Commit**: `Aggiunge l'anteprima what-if dei tempi e i progetti di studio`.

## T-66 Registro di issue e rischi

- **Backlog**: RIS-04.
- **Obiettivo**: la sottopagina `controllo/issue-rischi` diventa il registro completo.
- **Prima leggi**: `js/views/controllo.js`; `js/risk.js`.
- **File**: modifica `js/views/controllo.js`, `css/app.css`.
- **Passi**:
  1. Filtri: Aperti, Chiusi, Tutti; Solo accesi; Tipo (issue, minacce, opportunità); ricerca nel testo.
  2. Tabella: ID, Tipo, Titolo, Responsabile, Stato, Acceso (interruttore cliccabile), Probabilità, Giorni, Euro, Valore atteso, Attività (collegamento "Apri in..."), Risposta o azione, Creato. Riga dei totali con la riserva.
  3. Menu contestuale di ogni riga (Modifica, Accendi o spegni, Chiudi o Riapri, Elimina, Apri in...).
  4. Accanto: matrice probabilità per impatto di oggi, cliccabile (filtra la tabella).
  5. Pulsanti Nuovo issue, Nuovo rischio, Anteprima tempi con rischi accesi, Esporta in Excel.
- **Verifica**: tutte le operazioni dalla tabella; l'interruttore cambia subito la riserva.
- **Commit**: `Aggiunge il registro completo di issue e rischi`.

## T-67 Rapporto risultato di commessa

- **Backlog**: RIS-05.
- **Obiettivo**: un prospetto unico con ricavi, costi, risultato, opportunità, rischi e risultato con opportunità e rischi, più i tempi.
- **Prima leggi**: `js/revenue.js`, `js/risk.js`, `js/costs.js`; [lessico.md](../riferimenti/lessico.md) (`result`, `revTotal`).
- **File**: modifica `js/views/controllo.js`, `js/router.js` (`controllo/risultato` con `ready: true`), `css/app.css`.
- **Passi**:
  1. Sottopagina "Risultato di commessa" (titolo dal lessico, `result`).
  2. Prospetto con colonne Budget iniziale, Previsione attuale, Variazione e righe:
     - Ricavi totali (iniziale: valore contrattuale; attuale: `M.Revenue.project().total`);
     - Costi totali (iniziale: BAC della baseline; attuale: EAC);
     - **Risultato** (euro e percentuale sui ricavi);
     - Opportunità accese (valore atteso, con segno +);
     - Rischi accesi (valore atteso, con segno -);
     - Issue accesi (impatto, con segno -);
     - **Risultato con opportunità e rischi** (euro e percentuale).
  3. Tempi: fine contrattuale (`mustFinish`), fine prevista, fine con rischi accesi (da `M.Risk.whatIf`, con il pulsante "Calcola" e l'ora dell'ultimo calcolo), scostamenti in giorni lavorativi.
  4. Grafico a cascata: ricavi, meno costi, risultato, più opportunità, meno rischi e issue, risultato finale (colori `--c-2` per i positivi, `--c-3` per i negativi, `--summary` per i totali).
  5. Grafico delle curve dell'Earned Value cumulate per periodo, come in Controllo › Earned Value: PV, EV, AC e la previsione a finire fino al costo a vita intera, più la stessa previsione con la riserva per rischi tratteggiata; linea verticale alla data date; valori finali scritti accanto alle curve; ricavi programmati e prodotti attivabili con una casella.
  6. I cinque elementi con il valore atteso più alto, con "Apri in...".
  7. Ogni numero porta all'elenco che lo genera (ricavi a Ricavi e SIL, costi alla Sintesi, rischi al registro filtrato sugli accesi).
  8. "Esporta in Excel"; la stampa arriva con l'elemento `risultato` di T-70.
- **Verifica**: con i dati dimostrativi e R-03 acceso a 30.000,00 € e 70,00%, il risultato con rischi è inferiore di 21.000,00 € al risultato; i totali tornano con quelli di Costi e ricavi.
- **Commit**: `Aggiunge il rapporto risultato di commessa`.

**Fine della fase 6**: `python3 tools/build.py`, verifiche comuni, test, commit `Fase 6: curve, ricavi, issue e rischi`.
