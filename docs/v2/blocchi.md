# meridian 2.0 - lavoro a blocchi

Il lavoro della 2.0 è diviso in 44 blocchi: **una sessione (chat) per blocco**, poi si apre una sessione nuova. I blocchi seguono l'ordine dei task (con le eccezioni del [README](README.md)) e sono dimensionati per stare dentro una sessione senza riassunti automatici del contesto.

Aggiornato al 13/12/2026.

## 1. Come si usa

1. **In ogni nuova sessione** si scrive: "Fai il prossimo blocco". `CLAUDE.md` fa leggere i documenti, il diario dice quale blocco tocca.
2. **Fine del blocco**: tutti i suoi task fatti, ognuno con verifiche, commit e push; nel diario la riga "Blocco Bnn completato"; riepilogo finale con il prossimo blocco. Poi si apre una sessione nuova.
3. **Blocco interrotto** (task bloccato, sessione chiusa): la sessione successiva riparte dal primo task non fatto dello stesso blocco.
4. **Blocchi che chiudono una fase**: contengono anche il passo "Fine della fase" (build e commit di fase). È il momento consigliato per una tua occhiata all'app.

## 2. Come è fatta la stima

1. **Unità**: migliaia di token di contesto consumati dalla sessione (lettura dei documenti, dei file da modificare, scrittura del codice, esiti delle verifiche, immagini).
2. **Avvio della sessione**: circa 15 mila (`CLAUDE.md`, handoff, README, regole, diario).
3. **Un task**: da 15 mila (codice già scritto nella scheda) a 110 mila (task che toccano molte viste, come il lessico applicato o gli elementi stampabili).
4. **Limite di un blocco**: circa 150 mila, prudente per una finestra di contesto di circa 200 mila. Con una finestra più grande si può scrivere "Fai i prossimi due blocchi".
5. **Margine**: le stime sono indicative; se un blocco si rivela più pesante, il riassunto automatico avviene al massimo una volta e non fa perdere nulla, perché ogni task è già salvato con il suo commit.

## 3. Elenco dei blocchi

| Blocco | Task | Contenuto | Peso stimato (migliaia di token) | Chiude la fase |
|---|---|---|---|---|
| B01 | T-01, T-02, T-03, T-04 | Strumenti di verifica e di test, backup della 1.0, migrazione dei dati | 95 | - |
| B02 | T-05, T-06, T-07 | Archivio IndexedDB, preferenze, colori del foglio di stile | 140 | - |
| B03 | T-08, T-09 | Colori di disegni e grafici, gestore delle scorciatoie | 125 | - |
| B04 | T-10, T-11 | Indirizzi profondi, ridisegno di una regione | 110 | - |
| B05 | T-12, T-13 | Registro delle immissioni, esportazione del singolo progetto | 105 | fase 1 |
| B06 | T-14, T-15, T-16 | Nomi minuscoli, niente altri software, nuovo logo | 145 | - |
| B07 | T-17, T-18, T-19, T-20, T-21 | Icone, palette, palette funzionale, carattere, splash | 150 | fase 2 |
| B08 | T-22, T-23 | Barra laterale a riquadri e sottopagine | 140 | - |
| B09 | T-24, T-25, T-26 | Preferiti, barra laterale a tendina, gestore dei pannelli | 150 | - |
| B10 | T-27, T-28, T-29 | Pannello dettagli, finestra separata, pannello Schedulazione | 150 | - |
| B11 | T-30, T-31, T-32 | Barra superiore, campanella, pagina Impostazioni | 155 | fase 3 |
| B12 | T-33, T-34, T-35 | Indietro e Avanti, Annulla e Ripeti, Cronologia | 150 | - |
| B13 | T-36, T-37, T-38 | Versioni complete, ricerca con Ctrl+F, Vai a e Sostituisci | 135 | - |
| B14 | T-39, T-40 | Focus e barra dei Focus | 145 | - |
| B15 | T-41, T-42 | Menu contestuale, Apri in con evidenziazione | 135 | - |
| B16 | T-43, T-44 | KPI cliccabili, registro del lessico | 75 | - |
| B17 | T-45 | Lessico applicato a tutta l'app | 125 | fase 4 |
| B18 | T-46, T-47, T-48 | Motore dei gesti, lega, sposta | 155 | - |
| B19 | T-49, T-50, T-51 | Altri gesti, sospensione e Dividi, impostazioni dei gesti | 145 | - |
| B20 | T-52, T-53 | Menu contestuali di Gantt e reticolo, zoom e scheda | 145 | - |
| B21 | T-54, T-55 | Tabella: celle modificabili, inserimento rapido, selezione multipla | 135 | - |
| B22 | T-56, T-57, T-58 | Intestazioni e divisore, solo righe visibili, niente conferme | 150 | fase 5 |
| B23 | T-91, T-92 | Libreria delle curve, editor con cursori | 120 | - |
| B24 | T-93, T-59 | Curve su attività, risorse e costi; elenco prezzi | 115 | - |
| B25 | T-60, T-61 | Righe di ricavo, calcolo di ricavi e margine | 110 | - |
| B26 | T-62, T-63 | Modulo Costi e ricavi, elimina e chiudi issue e rischi | 105 | - |
| B27 | T-64, T-65 | Rischi quantificati, what-if e progetto di studio | 115 | - |
| B28 | T-66, T-67 | Registro di issue e rischi, risultato di commessa | 115 | fase 6 |
| B29 | T-68, T-69 | Libreria PDF e caratteri, modelli di pagina | 100 | - |
| B30 | T-70, T-71 | Elementi stampabili, composizione delle pagine | 140 | - |
| B31 | T-72, T-73 | Generazione del PDF, Centro stampe | 140 | - |
| B32 | T-74, T-75, T-76 | Pacchetti, PDF con i dati, Excel con stile | 120 | fase 7 |
| B33 | T-77, T-78 capitoli 1-2 | Struttura della guida, Primi passi, Portafoglio | 145 | - |
| B34 | T-78 capitoli 3-6 | Struttura, Programma, Avanzamento, Controllo | 135 | - |
| B35 | T-78 capitoli 7-10 | Costi e ricavi, Risorse, Stampe, Scambio dati | 135 | - |
| B36 | T-78 capitoli 11-12, T-79 | Impostazioni, Navigazione, Glossario | 145 | - |
| B37 | T-80, T-81 | Info rapida, livelli e pannello Guida, controllo delle ancore | 105 | - |
| B38 | T-82, T-83 | Motore dei percorsi guidati, Il tuo primo piano | 120 | - |
| B39 | T-84, T-85 | Aggiornamento mensile guidato, immediatezza in tutta l'app | 130 | fase 8 (con T-84) |
| B40 | T-86, T-87, T-88 | Prestazioni, accessibilità e contrasti, test del motore | 140 | - |
| B41 | T-94, T-95 | Progetto di riferimento, generatori dei progetti di collaudo | 135 | - |
| B42 | T-96 | Scenari completi automatici | 120 | - |
| B43 | T-97 | Controlli trasversali, copertura, collaudo unico | 115 | - |
| B44 | T-90, T-89 | Prove su dispositivi reali (con te), rilascio della 2.0 | 90 | fase 9 |

## 4. Cosa guardare a fine fase (facoltativo, consigliato)

1. **Fase 1 (B05)**: l'app funziona come la 1.0; la larghezza della tabella del Gantt resta dopo un clic.
2. **Fase 2 (B07)**: logo, nome, splash e le cinque palette.
3. **Fase 3 (B11)**: barra laterale, pannelli agganciabili, pagina Impostazioni.
4. **Fase 4 (B17)**: Indietro e Annulla, Cronologia, ricerca, Focus, menu contestuali, lessico.
5. **Fase 5 (B22)**: gesti nel Gantt e tabella come un foglio di calcolo.
6. **Fase 6 (B28)**: curve con cursori, ricavi, rischi, risultato di commessa.
7. **Fase 7 (B32)**: Centro stampe e un PDF del report mensile.
8. **Fase 8 (B39)**: guida, info rapida, percorsi guidati.
9. **Fase 9 (B44)**: esito del collaudo in `docs/v2/collaudo.md` e prove sui dispositivi.
