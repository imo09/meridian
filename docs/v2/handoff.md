# meridian 2.0 - passaggio a una nuova sessione

Tutto quello che serve per costruire la 2.0 è nel repository: questo foglio dice da dove ripartire.

Aggiornato al 13/12/2026.

## 1. Stato

1. **Documentazione**: completa e decisa. Backlog, 93 task in 10 fasi, riferimenti, mock e file del logo.
2. **Codice dell'app**: ancora la 1.0. Nessun task è stato eseguito.
3. **Avanzamento**: si legge in `docs/v2/diario.md`, che nasce con T-01 e si aggiorna a ogni task.
4. **Decisioni aperte**: solo la verifica dei marchi (P-03 del backlog), che non blocca lo sviluppo.

## 2. Dove si trova

1. **Repository**: `imo09/meridian`.
2. **Ramo con i documenti**: `ccr-b9834ef7-jloonj`. Finché non è unito in `main`, una sessione nuova deve partire da questo ramo (o unirlo al proprio).
3. **File da leggere per primi**: [README.md](README.md) (indice e ordine), [istruzioni/00-come-lavorare.md](istruzioni/00-come-lavorare.md) (regole, contesto del codice, verifiche), [backlog.md](backlog.md) (decisioni D-01 ... D-27).
4. **Materiale visivo**: [../mock-prossima-versione.html](../mock-prossima-versione.html) e [../identita/](../identita/).

## 3. Come procedere

1. **Un task, o pochi task della stessa fase, per sessione**, nell'ordine del README (eccezioni: nella fase 6 T-91 ... T-93 prima di T-59; nella fase 9 T-90 prima di T-89).
2. **Ogni task finisce** con le verifiche, la riga nel diario, un commit e il push sul ramo di lavoro.
3. **A fine fase**: `python3 tools/build.py` e commit di fase.
4. **Sessione successiva**: legge il diario, trova l'ultimo task fatto e continua dal successivo.
5. **Problemi**: se una scheda non è chiara o una verifica fallisce dopo due tentativi, ci si ferma e si scrive il problema nel diario; la decisione si prende con chi segue il progetto, poi si aggiorna la scheda.

## 4. Testo da incollare all'inizio della nuova sessione

> Lavoriamo sul repository `imo09/meridian` per costruire meridian 2.0. Tutta la documentazione è in `docs/v2/` sul ramo `ccr-b9834ef7-jloonj`: se nel ramo attuale non c'è `docs/v2/`, recupera quel ramo e partine da lì.
>
> 1. Leggi `docs/v2/handoff.md`, `docs/v2/README.md` e `docs/v2/istruzioni/00-come-lavorare.md`.
> 2. Leggi `docs/v2/diario.md` (se non esiste, nessun task è ancora stato fatto) e individua il prossimo task nell'ordine del README.
> 3. Esegui solo i task che ti indico (oppure: il prossimo task), seguendo la scheda passo per passo: leggi i file della voce "Prima leggi", modifica solo i file elencati, esegui le verifiche della scheda e quelle comuni, aggiorna il diario, fai un commit per task con il messaggio della scheda e il push.
> 4. Non aggiungere miglioramenti fuori dalla scheda e non riaprire decisioni già prese nel backlog. Se un passo non è chiaro o una verifica fallisce dopo due tentativi, fermati e dimmelo.
> 5. Alla fine dimmi quali task sono fatti, l'esito delle verifiche e qual è il prossimo.
