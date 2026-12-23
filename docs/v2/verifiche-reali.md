# meridian 2.0 - verifiche su dispositivi e programmi reali (T-90)

Prove a mano dove i controlli automatici non arrivano. Prima di cominciare: Portafoglio › **Esempi** e **Carica** su Villetta bifamiliare, Polo scolastico, Piattaforma gestionale web e Convegno nazionale, che si usano per le prove. Per ogni riga: esito (superata, superata con note, non superata), data, dispositivo o programma con la versione, note.

Ogni problema trovato diventa una voce nuova in [backlog.md](backlog.md) (codice dell'area e priorità) e, se blocca il rilascio, un task correttivo prima di T-89.

Stato: **76 prove su 100 eseguite** al 23/12/2026 (69 funzionano, 7 da correggere: 15, 40, 88, 91, 92, 93 e 94), con il resoconto in [prove/meridian-prove-2026-12-23.md](prove/meridian-prove-2026-12-23.md); le 7 sono corrette nel codice con T-136, T-137 e T-138 e vanno ripetute sul sito dopo la pubblicazione. Restano da fare 32, 61, dalla 68 alla 83 e dalla 95 alla 100. Gli esiti validi sono quelli del resoconto: le tabelle qui sotto si compilano al rilascio. Le prove si fanno con la pagina [verifiche-reali.html](verifiche-reali.html) (sul sito: meridian.nautargo.com/docs/v2/verifiche-reali.html): 100 prove numerate, 36 essenziali, che comprendono queste e le funzioni di ogni pagina dell'app. Per ognuna si legge dove andare, che cosa fare e che cosa aspettarsi; si spunta, si scrivono le note e alla fine si copia o si scarica il resoconto. Il resoconto riporta per intero le prove da correggere: da lì nascono le voci del backlog e gli esiti di queste tabelle. Preparato il 21/12/2026, dopo il collaudo automatico di T-97.

## 1. Browser sui computer

| Prova | Dispositivo e browser | Esito | Data | Note |
|---|---|---|---|---|
| Avvio, splash e logo | Windows, Chrome | da fare | | |
| Cinque palette | Windows, Chrome | da fare | | |
| Pannelli agganciati, sganciati e finestra separata | Windows, Chrome | da fare | | |
| Stampe: Report mensile in PDF | Windows, Chrome | da fare | | |
| Programma con una sola barra verticale: scorrono insieme tabella e Gantt, la pagina resta ferma | Windows con il mouse, Chrome o Edge | da fare | | |
| Finestra da 1.000 px con il mouse: si modifica come a tutto schermo | Windows con il mouse, Chrome o Edge | da fare | | |
| Galleria degli esempi ed eliminazione di un progetto con il codice | computer a scelta | da fare | | |
| Avvio, palette, pannelli, finestra separata, stampe | Windows, Edge | da fare | | |
| Avvio, palette, pannelli, finestra separata, stampe | Mac, Safari | da fare | | |
| Avvio, palette, pannelli, finestra separata, stampe | Firefox | da fare | | |

## 2. Tablet e telefono

| Prova | Dispositivo | Esito | Data | Note |
|---|---|---|---|---|
| Tocco prolungato per i menu contestuali | Tablet Android, Chrome | da fare | | |
| Gesti con il dito nel Gantt (tieni premuto e muovi, bordo della barra) | Tablet Android, Chrome | da fare | | |
| Modulo da campo con foto | Tablet Android, Chrome | da fare | | |
| App installata (Aggiungi a schermata Home) | Tablet Android, Chrome | da fare | | |
| Quattro schede, Programma con ricerca e Focus, Gantt in orizzontale | telefono | da fare | | |
| Aggiornamento da campo senza rete e coda | telefono | da fare | | |
| Approvazione dalla campanella | telefono | da fare | | |
| Scambio con il computer: Prepara per il telefono, Ricevi progetto, Invia avanzamento, Importa sul computer, Approva | telefono e computer | da fare | | |
| Splash e logo | telefono e tablet | da fare | | |

## 3. Assistente IA

| Prova | Assistente usato | Esito | Data | Note |
|---|---|---|---|---|
| Prompt `agg-appunti`: la risposta si reimporta senza correzioni a mano, i dubbi sono sensati | | da fare | | |
| Prompt `crea-programma` | | da fare | | |
| Prompt `relazione`: i numeri della relazione coincidono con quelli dell'app | | da fare | | |

## 4. Excel e formati di scambio

| Prova | Programma | Esito | Data | Note |
|---|---|---|---|---|
| Apertura di tutte le esportazioni Excel: numeri sommabili, date riconosciute | Excel | da fare | | |
| Elenco prezzi esportato e reimportato | Excel | da fare | | |
| Intervalli di celle e risultati della barra di stato copiati in Excel | Excel | da fare | | |
| Celle copiate da Excel e incollate nella tabella | Excel | da fare | | |
| File XER esportato e aperto nel programma che usa il formato | | da fare | | |
| File PMXML esportato e aperto nel programma che usa il formato | | da fare | | |
| File MSPDI esportato e aperto nel programma che usa il formato | | da fare | | |
| File XER e MSPDI di un altro programma importati in meridian | | da fare | | |

## 5. PDF, uso senza connessione, dati

| Prova | Dispositivo | Esito | Data | Note |
|---|---|---|---|---|
| Report mensile stampato su carta in A4 | stampante | da fare | | |
| Gantt stampato su carta in A3 | stampante | da fare | | |
| PDF con i dati reimportato su un altro computer | due computer | da fare | | |
| Uso senza connessione dell'app installata, compresi PDF e caratteri | computer | da fare | | |
| Database reale della 1.0 (backup JSON) ripristinato e migrato: fine del progetto, indici e costi uguali a prima | computer | da fare | | |
| Due persone sullo stesso computer con utenti diversi: preferenze separate | computer | da fare | | |

## 6. Già controllato in automatico (riferimento)

Il collaudo unico (`node tools/collaudo.js`, esito in [collaudo.md](collaudo.md)) controlla in Chromium: pagine e sottopagine dei cinque progetti di collaudo senza errori, viste a 390 x 844, 844 x 390 e 820 x 1.180, scambio con il telefono in due contesti separati, XER e MSPDI reimportati in meridian con la stessa fine e le stesse durate, PDF con i dati reimportati, backup della 1.0 di prova migrato con fine, SPI, CPI e BAC attesi, nessuna richiesta di rete verso indirizzi esterni durante gli scenari, altezze, distanze e larghezze dei comandi in ogni pagina, un clic su ogni comando senza errori. Le prove di questa pagina restano necessarie perché riguardano dispositivi, browser e programmi diversi.
