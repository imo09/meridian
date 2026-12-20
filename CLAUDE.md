# meridian - indicazioni per ogni sessione di lavoro

meridian by **nautargo** è una web app statica (HTML, CSS, JavaScript senza dipendenze né build) per pianificare e controllare progetti. È in corso la costruzione della versione 2.0.

## All'inizio di ogni sessione

1. Leggi `docs/v2/handoff.md`, `docs/v2/README.md`, `docs/v2/blocchi.md` e `docs/v2/istruzioni/00-come-lavorare.md`.
2. Leggi `docs/v2/diario.md` per sapere quali blocchi e task sono già fatti (se non esiste, non ne è stato fatto nessuno: si parte dal blocco B01, task T-01).
3. Individua il prossimo blocco in `docs/v2/blocchi.md` e, dentro il blocco, il primo task non fatto.

## Come interpretare le richieste

1. **"Fai il prossimo blocco", "prosegui", "continua"**: esegui tutti i task del prossimo blocco (o quelli rimasti, se era stato interrotto), senza fermarti tra un task e l'altro. È la richiesta normale: una sessione per blocco.
2. **"Fai il blocco Bnn"** o **"Fai i prossimi due blocchi"**: come sopra, per quei blocchi.
3. **Un task preciso (es. "fai T-27")**: solo quello, dopo aver controllato nel diario che i task da cui dipende siano fatti.
4. Ci si ferma prima della fine del blocco solo se un task è bloccato (vedi sotto) o se la scheda chiede una conferma prima di cominciare (T-103).

## Regole

1. Ogni task segue la sua scheda in `docs/v2/istruzioni/` passo per passo: leggi i file della voce "Prima leggi", modifica solo i file elencati, esegui le verifiche della scheda e quelle comuni, aggiorna `docs/v2/diario.md`, fai un commit con il messaggio della scheda e il push.
2. Non aggiungere miglioramenti fuori dalla scheda e non riaprire le decisioni del backlog (`docs/v2/backlog.md`, sezione 1).
3. Se un passo non è chiaro o una verifica fallisce dopo due tentativi: fermati, descrivi il problema nel diario e chiedi.
4. Testi: italiano; mai lineetta lunga né punto in mezzo (usa " - "); numeri con la virgola e due decimali; "meridian" sempre minuscolo; "**nautargo**" sempre minuscolo e in grassetto; nessun nome di altri programmi di pianificazione nell'app e nella guida.
5. Nessun riferimento all'uso di strumenti di intelligenza artificiale in commit, richieste di unione, documenti e file dell'app. Fa eccezione la funzione "Assistente IA" dell'app (decisione D-31), che si nomina in modo generico, senza nomi di prodotti.
6. Alla fine del blocco scrivi nel diario "Blocco Bnn completato" e riepiloga: task fatti, esito delle verifiche, prossimo blocco; ricorda di aprire una sessione nuova per il blocco successivo.
