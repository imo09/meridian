# meridian 2.0 - passaggio a una nuova sessione

Tutto quello che serve per costruire la 2.0 è nel repository: questo foglio dice da dove ripartire.

Aggiornato al 23/12/2026.

## 1. Stato

1. **Documentazione**: completa. Backlog, 138 task in 13 fasi raggruppati in 33 blocchi, riferimenti, progetti di collaudo, mock e file del logo.
2. **Codice dell'app**: fatte le fasi da 0 a 8 (blocchi da B01 a B21), i blocchi B22, B23 e B24 della fase 9 e tutta la fase 10, cioè la **revisione di funzionamento e interfaccia** (blocchi da B25 a B29; riscontri e soluzioni in [revisione.md](revisione.md)). Il collaudo automatico ha dieci comandi, compresi la disposizione di ogni pagina e il clic su ogni comando (esito in [collaudo.md](collaudo.md)). Del blocco B30 sono fatti T-127, gli ultimi testi tagliati, e T-128, il lessico Costruzioni corretto in tutta l'app (22/12/2026). Il blocco B31 (fase 11, [istruzioni/12-correzioni.md](istruzioni/12-correzioni.md)) ha corretto i problemi trovati dalle 65 prove al computer (23/12/2026). Resta il blocco B32: T-90, le 46 prove a mano su dispositivi e programmi reali ([prove/meridian-prove-da-fare.md](prove/meridian-prove-da-fare.md)), e T-89, il rilascio della 2.0.
3. **Avanzamento**: si legge in `docs/v2/diario.md`, che nasce con T-01 e si aggiorna a ogni task.
4. **Decisioni aperte**: le otto scelte della revisione (D-35 ... D-42 nel backlog, sezione 5.1) sono confermate dal 22/12/2026 e sono decisioni prese. Resta la verifica dei marchi (P-03 del backlog), che non blocca lo sviluppo. Le ipotesi su telefono e tablet sono confermate (D-34, 21/12/2026) e hanno aggiunto il task T-108 e il blocco B24.
5. **Revisione del 20/12/2026**: aggiunte le decisioni D-30 ... D-34 (barra di stato con i calcoli, Assistente IA, celle come un foglio, Programma compatto, telefono e tablet), otto task nuovi (T-98 ... T-105). Le schede dei task già eseguiti non cambiano: le correzioni al Programma e alla tabella sono nei task T-104 e T-98.

## 2. Dove si trova

1. **Repository**: `imo09/meridian`, ramo di sviluppo `v2` (tutti i blocchi fatti), ramo pubblicato `main` (riceve `v2` alla fine di ogni fase).
2. **Indicazioni automatiche**: il file `CLAUDE.md` nella radice viene letto all'avvio di ogni sessione e dice da dove partire; non serve copiare istruzioni.
3. **File da leggere per primi**: [README.md](README.md) (indice e ordine), [istruzioni/00-come-lavorare.md](istruzioni/00-come-lavorare.md) (regole, contesto del codice, verifiche), [backlog.md](backlog.md) (decisioni). Per la fase 10 anche le "Regole in più" in testa a [istruzioni/11-revisione.md](istruzioni/11-revisione.md) e la tavola del mock citata dalla scheda.
4. **Materiale visivo**: [../mock-prossima-versione.html](../mock-prossima-versione.html) e [../identita/](../identita/).

## 3. Come procedere

1. **Una sessione per blocco**: il lavoro è diviso in 33 blocchi in [blocchi.md](blocchi.md), dimensionati per stare in una sessione senza riassunti automatici del contesto.
2. **Ogni task finisce** con le verifiche, la riga nel diario, un commit e il push: se la sessione si interrompe, non si perde nulla.
3. **A fine fase**: `python3 tools/build.py` e commit di fase, dentro il blocco che chiude la fase. È il momento consigliato per dare un'occhiata all'app.
4. **Ripresa**: la sessione successiva legge il diario e continua dal primo task non fatto.
5. **Problemi**: se una scheda non è chiara o una verifica fallisce dopo due tentativi, ci si ferma e si scrive il problema nel diario; la decisione si prende con chi segue il progetto, poi si aggiorna la scheda.

## 4. Cosa scrivere nella nuova sessione

Basta una frase, perché il resto lo dice `CLAUDE.md`: **"Fai il prossimo blocco"**. Per il blocco B32 aggiungi il resoconto delle prove a mano: **"Fai il blocco B32"**, con il file scaricato dalla pagina delle prove.

## 5. Prossimo passo: il blocco B32

1. **Prove da ripetere sul sito dopo la pubblicazione**: 15, 40, 88, 91, 92, 93 e 94, corrette nel codice dal blocco B33 (fase 12, [istruzioni/13-correzioni-windows.md](istruzioni/13-correzioni-windows.md)). Poi le 24 ancora da fare: 32, 61, dalla 68 alla 83 e dalla 95 alla 100. Stato in [prove/meridian-prove-2026-12-23.md](prove/meridian-prove-2026-12-23.md), passi in [prove/meridian-prove-da-fare.md](prove/meridian-prove-da-fare.md).
2. **Con gli esiti in mano**: ogni problema nuovo diventa una voce del backlog con un task correttivo, prima di T-89. Gli esiti si riportano in [verifiche-reali.md](verifiche-reali.md).
3. **Rilascio**: T-89, scheda in [istruzioni/10-qualita-rilascio.md](istruzioni/10-qualita-rilascio.md), solo con il collaudo tutto positivo e le prove essenziali superate.
4. **Difetti minori aperti**: in Stampe il titolo appena scritto e la miniatura del modello restano vecchi finché la pagina non si riapre (prova 60); la riga Nuova attività sposta le righe della tabella (osservazione 14); "Totale (1 voci)"; "Codice Area" doppio in Colonne con il Polo scolastico; "Tutti" spuntato con un filtro parziale; avviso "Calcolo in corso" che resta dopo F9.
5. **Rimandato a dopo il rilascio**: annullare con Ctrl+Z le modifiche ai calendari, e gli altri difetti minori scritti nel resoconto del 22/12/2026.

## 6. Come si sono fatte le prove di T-90 al computer

Deciso il 22/12/2026 con chi segue il progetto. La fase 10 e i task T-127 e T-128 sono già in `main` e pubblicati.

1. **Divisione delle prove**: le 100 prove di [verifiche-reali.html](verifiche-reali.html) si dividono in due. Le 65 al computer (dalla 1 alla 67, tranne la 12 e la 27; 25 sono essenziali) si eseguono nella sessione di lavoro, in Chromium. Le altre 35 (12, 27 e dalla 68 alla 100) chiedono dispositivi o programmi reali e restano a chi segue il progetto.
2. **Come si eseguono**: app servita in locale dal repository (`python3 -m http.server`), profilo del browser pulito, finestra da 1.366 x 768. Si seguono i passi scritti nella prova con clic e tastiera veri, senza chiamare le funzioni interne dell'app, e si confronta il risultato con la voce Atteso, guardando anche l'immagine della pagina. Ogni gruppo parte dai dati dimostrativi appena ripristinati, così i gruppi si possono eseguire in parallelo in profili separati.
3. **Vicino a Windows**: barre di scorrimento visibili (in Playwright `ignoreDefaultArgs: ['--hide-scrollbars']`). Le pagine aperte dalle prove si riguardano anche con lo spazio di uno schermo 1.920 x 1.080 al 125% (circa 1.536 x 730) e al 150% (circa 1.280 x 585).
4. **Durante le prove non si corregge**: il codice dell'app resta fermo fino alla fine. Se una prova non torna si controlla prima se è sbagliata la prova, perché i risultati attesi vengono dalla guida e non sono mai stati provati; in quel caso si scrive nelle note e si corregge il testo della prova.
5. **Esiti**: si inseriscono nella pagina delle prove e si scarica il resoconto da lì, così chi segue il progetto lo riapre con "Riprendi da un resoconto" e continua con le sue 35. Il file va in `docs/v2/prove/` e si consegna. Una prova eseguita solo in parte non è "Funziona": si scrive nelle note che cosa manca. Le prove che possono dare un esito diverso su Windows (stampa, copia e incolla, scorrimento, trascinamento) si segnano nelle note "da ripetere su Windows".
6. **Alla fine**: elenco numerato dei problemi con gravità e correzione proposta, poi ci si ferma per la conferma. Dopo la conferma ogni problema diventa una voce del backlog con un task correttivo (vedi sezione 1, punto 2). T-89 resta dopo il resoconto delle 35 prove.
7. **Da sapere**: con il lessico Costruzioni le pagine Baseline, Soglie e Sintesi dei costi hanno avuto solo i controlli automatici, quindi vanno guardate a occhio. Le immagini della guida mostrano ancora le etichette precedenti del grafico Earned Value. Il tablet delle prove dalla 71 alla 75 è Android: i testi sono scritti per Chrome.
8. **Esito del 22/12/2026**: le 65 prove sono eseguite (57 funzionano, 8 da correggere), con il controllo a 1.536 x 730 e 1.280 x 585. Il resoconto è in [prove/meridian-prove-2026-12-22.md](prove/meridian-prove-2026-12-22.md). Elenco dei problemi confermato il 23/12/2026: blocco B31 ([12-correzioni.md](istruzioni/12-correzioni.md)). Prove ancora da fare: [prove/meridian-prove-da-fare.md](prove/meridian-prove-da-fare.md). Il più grave: le date scritte con la tastiera in Inserimento e approvazioni e nel pannello Dettagli si salvano sbagliate (prove 40 e 44).
