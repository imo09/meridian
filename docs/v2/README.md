# meridian 2.0 - documenti per lo sviluppo

Tutto quello che serve per costruire la versione 2.0 di meridian by **nautargo**: cosa fare (backlog), come farlo (istruzioni passo passo), con quali valori (riferimenti).

Aggiornato al 21/12/2026.

## Come sono organizzati

1. **[backlog.md](backlog.md)**: decisioni prese, voci della 2.0 per area con priorità e task collegati, voci rinviate.
2. **[istruzioni/](istruzioni/)**: i task, numerati da T-01 a T-138, divisi in fasi e raggruppati in 33 blocchi ([blocchi.md](blocchi.md)), uno per sessione. Ogni task è una scheda autonoma: si esegue da solo, in una sessione, e si chiude con un commit.
3. **[riferimenti/](riferimenti/)**: tabelle da usare durante lo sviluppo (palette, lessico, scorciatoie, menu contestuali, modello dei dati, stampe, progetti di collaudo).
4. **Materiale visivo**: [mock-prossima-versione.html](../mock-prossima-versione.html) per l'aspetto, [identita/](../identita/) per i file del logo, [mock-revisione.html](mock-revisione.html) per la revisione (fase 10).
5. **[revisione.md](revisione.md)**: esame completo dell'app dopo il collaudo, con riscontri, cause e soluzioni; [disposizione.md](disposizione.md) è la misura automatica dei difetti di disposizione (`node tools/disposizione.js`).

## Ordine di lavoro

| Fase | File | Task | Contenuto |
|---|---|---|---|
| 0 | [00-come-lavorare.md](istruzioni/00-come-lavorare.md) | - | Regole, contesto del codice, verifiche, modello di richiesta |
| 0 | [01-preparazione.md](istruzioni/01-preparazione.md) | T-01 ... T-03 | Strumenti di verifica e di test |
| 1 | [02-basi.md](istruzioni/02-basi.md) | T-04 ... T-13 | Migrazione dei dati, archivio, preferenze, colori in variabili, scorciatoie, indirizzi, ridisegno parziale, registro delle immissioni |
| 2 | [03-identita.md](istruzioni/03-identita.md) | T-14 ... T-21 | Nomi, riferimenti ad altri software, logo, palette, carattere, splash |
| 3 | [04-disposizione.md](istruzioni/04-disposizione.md) | T-22 ... T-32 | Barra laterale, Preferiti, pannelli, finestra separata, barra superiore, Impostazioni |
| 4 | [05-lavoro-quotidiano.md](istruzioni/05-lavoro-quotidiano.md) | T-33 ... T-45 | Indietro e Annulla, Cronologia, versioni, ricerca, Focus, menu contestuali, collegamenti, lessico |
| 5 | [06-gantt-tabella.md](istruzioni/06-gantt-tabella.md) | T-46 ... T-58, poi la revisione T-104, T-98, T-99, T-105 | Gesti, sospensione, menu del Gantt e del reticolo, tabella come foglio, velocità; revisione: Programma compatto, intervalli di celle, barra di stato con i calcoli, protezione dei dati |
| 6 | [07-ricavi-rischi.md](istruzioni/07-ricavi-rischi.md) | T-91 ... T-93, poi T-59 ... T-67 | Curve previsionali, elenco prezzi, ricavi e produzione, issue e rischi, what-if, risultato di commessa |
| 7 | [08-stampe.md](istruzioni/08-stampe.md) | T-68 ... T-76, T-100 ... T-102 | Libreria PDF, modelli di pagina, centro stampe, pacchetti, PDF reimportabili; Assistente IA (estratto, prompt, reimportazione) |
| 8 | [09-guida-apprendimento.md](istruzioni/09-guida-apprendimento.md) | T-77 ... T-84, T-106, T-107 | Nuova guida, glossario, info rapida, apprendimento guidato, correzioni emerse scrivendo la guida |
| 9 | [10-qualita-rilascio.md](istruzioni/10-qualita-rilascio.md) | T-85 ... T-88, T-103, T-108, T-94 ... T-97, T-90, T-89 | Immediatezza, prestazioni, accessibilità, test, telefono e tablet, scambio con il telefono, collaudo obbligatorio, rilascio 2.0 |
| 10 | [11-revisione.md](istruzioni/11-revisione.md) | T-109 ... T-128 | Revisione: stato di modifica e permessi, Programma, misure comuni, pagine, esempi, eliminazione, tablet, controlli nel collaudo |
| 11 | [12-correzioni.md](istruzioni/12-correzioni.md) | T-129 ... T-135 | Correzioni dopo le prove al computer |
| 12 | [13-correzioni-windows.md](istruzioni/13-correzioni-windows.md) | T-136 ... T-138 | Correzioni dopo le prove su Windows |

Le fasi vanno in ordine: ogni fase usa quello che costruiscono le precedenti. Dentro una fase i task vanno in ordine di numero, salvo cinque eccezioni: dopo la fase 5 viene la revisione T-104, T-98, T-99, T-105; nella fase 6 T-91, T-92 e T-93 vengono prima di T-59; nella fase 7 T-100, T-101 e T-102 vengono dopo T-76; nella fase 8 T-106 viene dopo T-83 e T-107 dopo T-84; nella fase 9 l'ordine è T-85, T-86, T-87, T-88, T-103, T-108, T-94, T-95, T-96, T-97; poi viene tutta la fase 10 (T-109 ... T-126) e solo alla fine, nel blocco B30, T-127, T-128, T-90 e T-89. Lo stato di avanzamento si legge in `docs/v2/diario.md` (creato da T-01).

Per ripartire in una nuova sessione: [handoff.md](handoff.md).

## Testo da dare a chi esegue un task

> Lavora sul repository meridian. Esegui solo il task T-xx descritto in `docs/v2/istruzioni/<file>.md`. Prima leggi `docs/v2/istruzioni/00-come-lavorare.md` e poi i file elencati nella voce "Prima leggi" della scheda. Modifica solo i file elencati nella scheda. Alla fine esegui le verifiche della scheda e quelle comuni, scrivi l'esito in `docs/v2/diario.md` e fai un commit con il messaggio indicato. Se un passo non è chiaro o una verifica fallisce dopo due tentativi, fermati e descrivi il problema nel diario.

## Documenti precedenti

[proposte-interfaccia-e-uso.md](../proposte-interfaccia-e-uso.md), [identita-visiva.html](../identita-visiva.html) e [prossima-versione.md](../prossima-versione.md) restano come storia delle decisioni: dove non coincidono con questi documenti, valgono questi.
