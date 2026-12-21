# Riferimento - scorciatoie predefinite

Registro dell'app (`M.Keys`, task T-09). Ogni azione ha un codice, un gruppo, un'etichetta e una combinazione predefinita. Nell'interfaccia non si cita mai da quale programma viene una combinazione: la colonna "Tipo" serve solo a chi sviluppa ("abituale" = già diffusa in altri programmi, "propria" = scelta per meridian).

Scrittura delle combinazioni nel codice: modificatori in ordine `Ctrl+Alt+Maiusc+Tasto`, tasto con il nome di `KeyboardEvent.key` in inglese per i tasti speciali (`F9`, `ArrowLeft`, `Delete`, `Insert`, `Enter`, `Tab`, `Escape`) e in minuscolo per le lettere (`Ctrl+f`). Nell'interfaccia si mostrano in italiano: Maiusc, Canc, Ins, Invio, Esc, frecce come simboli.

| Codice | Gruppo | Etichetta | Predefinita | Tipo |
|---|---|---|---|---|
| `schedule` | Generale | Schedula o conferma l'anteprima | `F9` | abituale |
| `search` | Generale | Cerca attività, Focus, pagine e comandi | `Ctrl+f` | abituale |
| `replace` | Generale | Trova e sostituisci | `Ctrl+h` | abituale |
| `help` | Generale | Guida: info rapida dell'elemento attivo o paragrafo della pagina | `F1` | abituale |
| `settings` | Generale | Impostazioni | `Ctrl+,` | abituale |
| `print` | Generale | Centro stampe con la vista corrente | `Ctrl+p` | abituale |
| `shortcuts` | Generale | Elenco delle scorciatoie | `?` | abituale |
| `close` | Generale | Chiudi menu, riquadro o finestra | `Escape` | abituale |
| `back` | Navigazione | Indietro | `Alt+ArrowLeft` | abituale |
| `forward` | Navigazione | Avanti | `Alt+ArrowRight` | abituale |
| `goto` | Navigazione | Vai a un'attività | `Ctrl+g` | abituale |
| `toggleSidebar` | Navigazione | Barra laterale | `Ctrl+b` | abituale |
| `toggleDetail` | Navigazione | Pannello dettagli | `Ctrl+j` | abituale |
| `focus1` ... `focus9` | Navigazione | Focus 1 ... 9 | `Alt+1` ... `Alt+9` | propria |
| `gotoDD` | Navigazione | Vai alla data date | `d` | propria |
| `undo` | Modifica | Annulla | `Ctrl+z` | abituale |
| `redo` | Modifica | Ripeti | `Ctrl+y` e `Ctrl+Maiusc+z` | abituale |
| `history` | Modifica | Cronologia delle immissioni | `Ctrl+Maiusc+h` | propria |
| `rowUp`, `rowDown` | Tabella | Riga precedente, riga successiva (pagina del Gantt) | `ArrowUp`, `ArrowDown` | abituale |
| `cellLeft`, `cellRight` | Tabella | Cella a sinistra, a destra (con una cella attiva) | `ArrowLeft`, `ArrowRight` | abituale |
| `editCell` | Tabella | Modifica la cella | `F2` | abituale |
| `cellOk`, `cellOkUp`, `cellNext`, `cellPrev`, `cellEsc` | Tabella | Nella cella in modifica: conferma e scendi, conferma e sali, conferma e vai a destra o a sinistra, annulla | `Enter`, `Maiusc+Enter`, `Tab`, `Maiusc+Tab`, `Escape` | abituale |
| `fillDown` | Tabella | Riempi verso il basso | `Ctrl+d` | abituale |
| `selectAll` | Tabella | Seleziona tutto | `Ctrl+a` | abituale |
| `copy` | Tabella | Copia le celle o le righe | `Ctrl+c` | abituale |
| (browser) | Tabella | Taglia, incolla: gestiti dal browser con gli eventi taglia e incolla, non registrati in `M.Keys` e non modificabili | `Ctrl+x`, `Ctrl+v` | abituale |
| `selCol`, `selRow` | Tabella | Seleziona la colonna, la riga | `Ctrl+Spazio`, `Maiusc+Spazio` | abituale |
| `extend` | Tabella | Estendi la selezione di celle | `Maiusc+frecce` | abituale |
| `calc` | Tabella | Campo di calcolo nella barra di stato | `=` | propria |
| `copyResult` | Tabella | Copia il risultato della barra di stato | `Ctrl+Maiusc+c` | propria |
| `contextMenu` | Tabella | Menu contestuale | `Maiusc+F10` | abituale |
| `rangeClear` | Tabella | Svuota le celle selezionate | `Delete` | propria |
| `delete` | Tabella | Elimina (annullabile) | `Delete` | abituale |
| `insert` | Programma | Nuova attività sotto la selezione | `Insert` | abituale |
| `link` | Programma | Collega le selezionate fine-inizio | `Ctrl+F2` | abituale |
| `unlink` | Programma | Scollega le selezionate | `Ctrl+Maiusc+F2` | abituale |
| `info` | Programma | Informazioni attività (pannello dettagli) | `Maiusc+F2` | abituale |
| `wbsIndent` | Programma | Rientro del nodo WBS (non ancora presente nell'app) | `Alt+Maiusc+ArrowRight` | abituale |
| `wbsOutdent` | Programma | Riduci rientro del nodo WBS (non ancora presente nell'app) | `Alt+Maiusc+ArrowLeft` | abituale |
| `moveUp`, `moveDown` | Programma | Sposta voce o nodo su, giù | `Alt+Maiusc+ArrowUp`, `Alt+Maiusc+ArrowDown` | propria |
| `trace` | Programma | Traccia dall'attività | `t` | propria |
| (gesto) | Programma | Scala del tempo più fine, più ampia: gesto del Gantt con la rotella, non registrato in `M.Keys` e non modificabile | `Ctrl+rotella` | abituale |
| `pan` | Programma | Spostamento orizzontale | `Spazio+trascina` | abituale |
| `relDelete` | Programma | Elimina il legame scelto (riquadro del legame aperto) | `Delete` | abituale |
| `fit` | Programma | Adatta alla selezione | `Maiusc+f` | propria |

## Regole

1. **Riservate dal browser**: `Ctrl+n`, `Ctrl+t`, `Ctrl+w`, `Ctrl+Tab`, `Ctrl+Maiusc+n`, `Ctrl+Maiusc+t`, `Ctrl+Maiusc+w`, `Ctrl+1` ... `Ctrl+9`, `Alt+F4`, `F5`, `F11`, `F12`: non si possono assegnare.
2. **Tasti singoli** (`d`, `t`, `?`, `=`): funzionano solo quando il cursore non è in un campo di testo.
3. **Nei campi di testo** restano attive solo le combinazioni con Ctrl o Alt e i tasti funzione, tranne `Ctrl+z`, `Ctrl+y`, `Ctrl+a`, `Ctrl+c`, `Ctrl+x`, `Ctrl+v`, che lì lavorano sul testo.
4. **Conflitti**: assegnare una combinazione già usata chiede se sostituirla; quella vecchia resta senza combinazione.
