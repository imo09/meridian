# Riferimento - progetti di collaudo

Cinque progetti usati dai controlli finali obbligatori (T-94 ... T-97) e dalle prove a mano (T-90), più il progetto da 3.000 attività per le prestazioni (T-86). Si caricano uno alla volta dalla galleria "Progetti di esempio" (Portafoglio › Esempi, finestra di benvenuto, Amministrazione › Dati e backup), nel ramo EPS "Esempi"; `riferimento` e `grande` compaiono solo con il livello Esperto. Nei test si caricano con `T.carica('<id>')`.

| Id | Nome | Lessico | Dimensione | Come nasce | Serve a |
|---|---|---|---|---|---|
| `riferimento` | Progetto di riferimento | project management | 7 attività | scritto a mano nel test (T-94) | numeri esatti calcolati a mano |
| `villetta` | Villetta bifamiliare | costruzioni | circa 25 attività | creato dall'interfaccia, come farebbe una persona (T-96); nella galleria generato da script (T-123) | creazione, gesti, percorso guidato; primo esempio da leggere |
| `polo` | Polo scolastico | costruzioni | circa 800 attività | generato da script (T-95) | tutte le funzioni su un progetto grande |
| `software` | Piattaforma gestionale web | project management | circa 150 attività | generato da script (T-95) | progetto non di cantiere, risorse per ruolo, lessico PM |
| `convegno` | Convegno nazionale di due giorni | project management | circa 60 attività | generato da script (T-95) | date fisse, calendari diversi, acconti e saldi |
| `grande` | Progetto da 3.000 attività | project management | 3.000 attività | `M.Demo.big(3000)` (T-57) | prestazioni |

I generatori usano un generatore pseudocasuale con seme fisso (2027): a ogni esecuzione il progetto è identico.

## 1. Progetto di riferimento (valori calcolati a mano)

Calendario di 7 giorni lavorativi su 7 (`M.CPM.CAL24`); inizio 01/01/27; data date 20/01/27 (chiude la giornata: sono trascorsi 20 giorni); baseline uguale al programma iniziale; curve costanti; stima a finire con il metodo del CPI.

| Attività | Durata | Legami | Budget | Ricavo (voce V1 a 100,00 €) | Stato alla data date |
|---|---|---|---|---|---|
| A | 10 g | - | 10.000,00 € | 120 unità | finita, consuntivo 11.000,00 €, 120 eseguite |
| B | 20 g | A FS | 40.000,00 € | 480 unità | 50,00% fisico, rimanente 10 g, consuntivo 18.000,00 €, 240 eseguite |
| C | 15 g | B FS | 30.000,00 € | 360 unità | non iniziata |
| D | 5 g | C FS, E FS, F FS | 10.000,00 € | 120 unità | non iniziata |
| E | 13 g | A FS | 13.000,00 € | 150 unità | non iniziata |
| F | 8 g | A SS lag 5 | 8.000,00 € | 90 unità | finita, consuntivo 8.000,00 €, 90 eseguite |
| M | milestone | D FS | - | - | - |

Valori attesi:

| Grandezza | Valore |
|---|---|
| Fine del progetto | 19/02/27 (giorno 50), scostamento sulla baseline 0 g |
| Scorrimento totale di E | 12 g (finisce il giorno 33, D parte il giorno 46) |
| Scorrimento totale di B, C, D | 0 g (A è finita: nessuno scorrimento, nella colonna compare "-") |
| BAC | 111.000,00 € |
| PV alla data date | 48.000,00 € (A 10.000,00 + B 20.000,00 + F 8.000,00 + E 10.000,00) |
| EV | 38.000,00 € |
| AC | 37.000,00 € |
| SPI | 0,79 |
| CPI | 1,03 |
| EAC (BAC / CPI) | 108.078,95 € |
| Ricavi totali | 132.000,00 € |
| Produzione alla data | 45.000,00 € |
| Risultato | 23.921,05 € |
| Rischio R1 (minaccia, acceso, 10.000,00 € al 50,00%, +5 g su C) | valore atteso 5.000,00 € |
| Opportunità O1 (accesa, 4.000,00 € al 50,00%) | valore atteso -2.000,00 € |
| Issue I1 (acceso, 1.000,00 €) | 1.000,00 € |
| Risultato con opportunità e rischi | 19.921,05 € |
| Fine con rischi accesi (what-if) | 24/02/27 (giorno 55) |

Se il motore restituisce un valore diverso, prima si rifà il calcolo a mano (convenzioni sui giorni comprese), poi si corregge il motore o la tabella, mai il test per farlo passare.

## 2. Villetta bifamiliare

1. **Struttura**: WBS Scavi e fondazioni, Strutture, Copertura, Impianti, Finiture; calendario 5x8 Italia; lessico costruzioni.
2. **Contenuto**: circa 25 attività legate soprattutto FS, due SS con lag; elenco prezzi di 15 voci; righe di costo a corpo; una milestone di fine lavori.
3. **Vita**: baseline; un aggiornamento mensile con due attività iniziate e una finita.
4. **Nella galleria** (`M.Collaudo.build('villetta')`): stesse WBS, attività e durate dello scenario; legami in sequenza, con impianto idrico-sanitario e massetti che partono sfalsati (SS con lag e FF); un costo a corpo per attività; 15 voci di elenco prezzi usate come ricavi; baseline e due aggiornamenti mensili, con la data date al 30/04/27, circa un terzo della durata. Non fa parte di `M.Collaudo.IDS`, l'elenco dei controlli di collaudo.

## 3. Polo scolastico

1. **Struttura**: WBS su 4 livelli (3 edifici, corpi di fabbrica, piani, lavorazioni); codici attività Impresa e Area; 30 tavole con revisioni.
2. **Calendari**: 5x8 Italia, 6x8 per i getti, 7 giorni su 7 per le maturazioni.
3. **Risorse e costi**: 20 risorse (squadre, mezzi, materiali) con tariffe; righe di costo e di ricavo su ogni lavorazione; elenco prezzi di 200 voci; curve personalizzate su 10 righe (trapezoidali, acconto, a fine).
4. **Rischi**: 12 tra issue, minacce e opportunità, alcuni accesi e altri spenti; 2 varianti (una approvata).
5. **Vita**: baseline; 3 aggiornamenti mensili storicizzati; una sospensione con ripresa; un'attività divisa; un progetto di studio con le assunzioni; 3 Focus di progetto.

## 4. Piattaforma gestionale web

1. **Struttura**: WBS Avvio, Analisi dei requisiti, Architettura, Sviluppo (4 moduli, 3 sprint di due settimane ciascuno), Test di sistema, Collaudo con il cliente, Rilascio, Formazione, Gestione del progetto (attività di supporto).
2. **Calendario**: 5x8 con chiusura ad agosto e festività.
3. **Risorse per ruolo** con costo orario: capo progetto, analista, architetto, 4 sviluppatori, 2 tester, esperto di interfacce; curva trapezoidale 10-80-10 per lo sviluppo.
4. **Ricavi**: contratto a corpo per consegne (elenco prezzi: Documento dei requisiti, un modulo per voce, Collaudo, Avviamento).
5. **Vincoli e rischi**: milestone di rilascio con vincolo "Finire entro"; rischi: requisiti instabili, integrazione con un sistema esterno, uscita di uno sviluppatore; opportunità: riuso di componenti.
6. **Vita**: baseline; 2 aggiornamenti.

## 5. Convegno nazionale di due giorni

1. **Struttura**: WBS Programma e relatori, Sede e logistica, Comunicazione, Iscrizioni, Sponsor, Allestimento, Svolgimento (giorno 1 e giorno 2), Chiusura e rendiconto.
2. **Calendari**: 5x8 per l'organizzazione; calendario dell'evento con sabato e domenica lavorativi per allestimento e svolgimento.
3. **Vincoli e legami**: le giornate dell'evento hanno il vincolo obbligatorio sull'inizio; legami SS e FF con lag; scadenze di invio inviti e chiusura iscrizioni come milestone.
4. **Costi e ricavi**: sede con acconto 30% e saldo (curva "Acconto 30% e costante"), catering con curva "Tutto alla fine", stampa dei materiali; ricavi dalle quote di iscrizione (una voce, quantità 300, eseguite = iscritti) e da 3 sponsor.
5. **Rischi**: relatore principale non disponibile; iscrizioni sotto le attese (impatto economico come minori ricavi); opportunità di uno sponsor in più.
6. **Vita**: baseline; un aggiornamento a metà organizzazione con iscrizioni parziali; what-if con le date fisse che mostra lo scorrimento negativo.
