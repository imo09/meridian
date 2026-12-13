# meridian 2.0 - passaggio a una nuova sessione

Tutto quello che serve per costruire la 2.0 è nel repository: questo foglio dice da dove ripartire.

Aggiornato al 13/12/2026.

## 1. Stato

1. **Documentazione**: completa e decisa. Backlog, 93 task in 10 fasi, riferimenti, mock e file del logo.
2. **Codice dell'app**: ancora la 1.0. Nessun task è stato eseguito.
3. **Avanzamento**: si legge in `docs/v2/diario.md`, che nasce con T-01 e si aggiorna a ogni task.
4. **Decisioni aperte**: solo la verifica dei marchi (P-03 del backlog), che non blocca lo sviluppo.

## 2. Dove si trova

1. **Repository**: `imo09/meridian`, ramo principale `main` (i documenti ci arrivano con la richiesta di unione del ramo `ccr-b9834ef7-jloonj`).
2. **Indicazioni automatiche**: il file `CLAUDE.md` nella radice viene letto all'avvio di ogni sessione e dice da dove partire; non serve copiare istruzioni.
3. **File da leggere per primi**: [README.md](README.md) (indice e ordine), [istruzioni/00-come-lavorare.md](istruzioni/00-come-lavorare.md) (regole, contesto del codice, verifiche), [backlog.md](backlog.md) (decisioni D-01 ... D-27).
4. **Materiale visivo**: [../mock-prossima-versione.html](../mock-prossima-versione.html) e [../identita/](../identita/).

## 3. Come procedere

1. **Ritmo a scelta**: un task, una fase o tutta la 2.0 in una volta. Con "tutta la 2.0" si procede fase per fase senza fermarsi, salvo blocchi.
2. **Ogni task finisce** con le verifiche, la riga nel diario, un commit e il push: se la sessione si interrompe, non si perde nulla.
3. **A fine fase**: `python3 tools/build.py` e commit di fase. È il momento consigliato per dare un'occhiata all'app, anche quando si fa tutto insieme.
4. **Ripresa**: la sessione successiva legge il diario e continua dal primo task non fatto.
5. **Problemi**: se una scheda non è chiara o una verifica fallisce dopo due tentativi, ci si ferma e si scrive il problema nel diario; la decisione si prende con chi segue il progetto, poi si aggiorna la scheda.

## 4. Cosa scrivere nella nuova sessione

Basta una frase, perché il resto lo dice `CLAUDE.md`:

1. "Prosegui con meridian 2.0" (il prossimo task);
2. "Fai la fase 1" (una fase);
3. "Fai tutta la 2.0" (tutto, fermandosi solo se bloccato).
