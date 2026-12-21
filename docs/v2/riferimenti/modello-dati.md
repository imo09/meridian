# Riferimento - modello dei dati della 2.0

Campi nuovi o cambiati rispetto allo schema 1 (`db.meta.schema = 1`). La migrazione (task T-04) porta ogni database allo schema 2 aggiungendo i valori predefiniti qui indicati; non cancella mai dati esistenti.

## 1. Database (`S.db`)

| Campo | Tipo | Predefinito | Note |
|---|---|---|---|
| `meta.schema` | numero | `2` | |
| `meta.app` | testo | `'meridian'` | minuscolo |
| `prefs` | oggetto per id utente | `{}` | vedi sezione 3 |
| `focusGlobal` | lista di Focus | `[]` | Focus con ambito globale |
| `printPackages` | lista | i pacchetti predefiniti | vedi [stampe.md](stampe.md) |
| `assistPrompts` | lista di prompt | `[]` | prompt dell'Assistente IA condivisi con tutti (T-101) |
| `pageTemplates` | lista | i modelli predefiniti | vedi [stampe.md](stampe.md) |
| `settings.guideMode`, `settings.expert` | | | spostati nelle preferenze dell'utente (`prefs[u].guide.level`, `prefs[u].expert`); la migrazione copia i valori e poi li toglie |

Le immagini (loghi delle stampe, foto da campo) non stanno nel database: stanno nell'archivio `assets` di IndexedDB (task T-05) e il database ne conserva solo l'id.

## 2. Progetto (`project`)

| Campo | Tipo | Predefinito | Note |
|---|---|---|---|
| `lexicon` | `{ base: 'pm' \| 'cos', custom: { chiave: testo } }` | `{ base: 'pm', custom: {} }` | |
| `focus` | lista di Focus | `[]` | Focus con ambito di progetto |
| `log` | lista di immissioni | `[]` | vedi sezione 4 |
| `priceList` | lista di voci `{ id, code, desc, um, price }` | `[]` | elenco prezzi contrattuale |
| `kind` | `'normale' \| 'studio'` | `'normale'` | `studio` per i progetti what-if |
| `assumptions` | lista `{ id, text, source }` | `[]` | solo per i progetti di studio |
| `layouts` | | | sostituiti dai Focus: la migrazione converte ogni layout in un Focus di progetto e svuota il campo |

## 3. Preferenze (`db.prefs[idUtente]`)

```js
{
  palette: 'meridiana',            // meridiana | terracotta | petrolio | cantiere | indaco
  density: 'comoda',               // comoda | compatta
  splash: true,
  expert: true,
  sidebar: { width: 232, collapsed: false, order: { progetto: ['programma','avanzamento','controllo','costi','risorse'] }, favorites: [], open: { programma: true } },
  panels: { detail: { dock: 'right', pinned: true, size: 320, collapsed: false, tab: 'stato' }, guide: { dock: 'right', pinned: false, size: 420 }, history: { dock: 'right', pinned: false, size: 380 }, schedule: { dock: 'right', pinned: false, size: 380 } },
  tableWidth: 560,
  shortcuts: {},                   // solo le combinazioni cambiate: { codiceAzione: 'Ctrl+k' }
  gestures: { onBar: 'linkFS', sameRow: 'moveConstraint', startedRem: 'resume', rightEdge: 'duration', emptyRow: 'create', actualPart: 'off', alt: 'ask', snap: 'workdays' },
  guide: { level: 'completa', deepen: 'panel', acronymHover: true, f1: true },
  focusPersonal: [],
  focusOrder: [],                  // ordine dei Focus nella barra
  learn: { offered: false, done: [], current: null },   // percorsi guidati (T-82 ... T-84): voci nella tabella sotto
  quickLink: true,                // riga rapida: lega alla precedente
  programma: { focusOpen: false, critOpen: false },   // righe Focus e Percorsi critici: chiuse la prima volta (T-40)
  statusBar: { items: ['conteggio','somma','media','min','max'], calc: true, recent: [] },   // barra di stato (T-99)
  assist: { noCosts: false, noNames: false, prompts: [] },   // Assistente IA (T-101)
  recent: { projects: [], searches: [], lastChoices: {} }
}
```

Voci di `prefs.learn` (percorsi guidati, `js/learn.js` e `js/learn-paths.js`); le ultime tre nascono solo quando servono:

| Voce | Tipo | Significato |
|---|---|---|
| `learn.offered` | booleano | la finestra di benvenuto è già stata mostrata e chiusa: al primo avvio vale falso e la finestra si apre |
| `learn.done` | array di id | percorsi finiti fino all'ultimo passo (es. `['primo-piano']`): in Impostazioni › Guida risultano "Finito" |
| `learn.current` | oggetto o `null` | percorso in corso: `{ path: id del percorso, step: indice del passo da 0, expert: modalità Esperto prima dell'avvio, rimessa alla chiusura }`; `null` se nessun percorso è aperto. Dopo un riavvio il percorso riprende da qui |
| `learn.paused` | oggetto | percorsi lasciati a metà con Esci o sostituiti dall'avvio di un altro: `{ id del percorso: indice del passo }`; Riprendi riparte da quel passo, la fine o un nuovo avvio tolgono la voce |
| `learn.plan` | oggetto | percorso "Il tuo primo piano": `{ before: [id dei progetti esistenti all'avvio], id: id del progetto creato al primo passo, null fino ad allora }`; serve a riconoscere il piano nuovo e a lavorare su quello |
| `learn.month` | oggetto | percorso "Aggiornamento mensile": `{ mode: 'aperto' o 'copia', src: id del programma di partenza, id: id del programma su cui si lavora, before: [id dei progetti prima dell'avvio], dd: data date all'avvio, v: versione all'avvio, acts: { id attività: 'inizio reale|fine reale|percentuale' all'avvio }, hist: ['idPeriodo@storedAt' dei periodi già storicizzati nel programma], per: [id dei periodi già storicizzati nel database], read: [indici letti con l'info rapida], pdf: nome del report scaricato, tidy: vero quando i periodi segnati dalla copia di esercizio sono già stati rimessi a posto }` |

## 4. Immissione della cronologia (`project.log[]`)

```js
{ id, at: '2026-12-13T16:42:00.000Z', by: 'nome utente', version: 12,   // versione su cui è stata fatta
  label: 'Durata rimanente A1020 15 → 12 g',
  origin: 'manuale',               // manuale | incolla | import | campo | traccia | gesto | sostituisci | apprendimento | assistente | annulla | ripeti
  changes: [ { type: 'act', id: 'A1020-id', code: 'A1020', field: 'rd', before: 15, after: 12 } ] }
```

Un'immissione può avere più cambiamenti (es. un incolla di 6 righe). I tipi di oggetto sono quelli del registro `M.Links` ([menu-contestuali.md](menu-contestuali.md)). Il registro si limita alle ultime 5.000 immissioni per progetto; le più vecchie si esportano in Excel prima di essere tolte.

## 5. Attività (`activity`)

| Campo | Tipo | Note |
|---|---|---|
| `susp` | `{ from: 'aaaa-mm-gg', to: 'aaaa-mm-gg' }` o assente | sospensione: il rimanente non riparte prima di `to` |
| `rev` | lista `{ id, itemId, qty, qtyDone }` | righe di ricavo collegate a `priceList` |
| `splitFrom` | id o assente | per le attività nate con Dividi attività |
| `style` | `{ color, shape, label }` o assente | stile della singola barra |

## 6. Issue e rischi

```js
issue: { id, title, prio, status: 'Aperto' | 'Chiuso', owner, source: 'manuale' | 'soglia', thresholdId, created, closedAt,
         actId, wbsId, note, on: false, impact: { days: 0, cost: 0, actId } }
risk:  { id, title, type: 'minaccia' | 'opportunità', p, i, response, owner, note, acts: [], status: 'Aperto' | 'Chiuso', closedAt,
         on: false, prob: 40,          // probabilità in percentuale, per il valore atteso
         impact: { days: 0, cost: 0, actId } }   // per le opportunità giorni e costo sono risparmi
```

Valore atteso economico = `impact.cost × prob / 100` (i rischi) e `impact.cost` (gli issue, certi). La migrazione imposta `status: 'Aperto'`, `on: false`, `prob` ricavata da `p` (1 = 10, 2 = 30, 3 = 50, 4 = 70, 5 = 90) e `impact` a zero.

## 7. Focus

```js
{ id, name, color: '#F26A1B', scope: 'personale' | 'progetto' | 'globale', builtIn: false,
  filter: { logic: 'E' | 'O', conds: [ { field: 'tf', op: '<=', value: 0 } ] },
  group: 'wbs', sort: { col: null, dir: 1 }, cols: ['code','name','od','start','finish','tf'], widths: { name: 220 },
  zoom: 'month', gantt: { baseline: true, links: false, progLine: false, nonWork: true, labels: 'code', rowH: 'normale', styles: {} } }
```

Operatori delle condizioni: `=`, `≠`, `<`, `<=`, `>`, `>=`, `contiene`, `vuoto`, `non vuoto`, `tra` (date), `tra i valori` (elenco di valori come si leggono nella colonna, da "Filtra per valore"), `entro giorni dalla data date`.

## 8. Interfaccia (`S.ui`)

Restano in `S.ui` solo gli stati di sessione (selezione, cella attiva `cell`, righe selezionate `multi`, intervallo di celle `range = { grid, anchor, cells }`, scorrimento, gruppi compressi, Traccia). Le scelte durature passano nelle preferenze: `layout`, `cols`, `ganttZoom`, `showBL`, `showLinks`, `showProgLine`, `filter`, `group` diventano parte del Focus attivo (`S.ui.focusId` più eventuali modifiche non salvate in `S.ui.focusDraft`).

## 9. Curve di distribuzione

```js
curva: { kind: 'preset' | 'libreria' | 'mano', id: 'costante', mode: 'totale' | 'residua',
        start: 0, end: 0,               // percentuali concentrate nel primo e nell'ultimo giorno
        points: [0, 5, 10, ..., 100],   // cumulata della parte restante su tratti uguali (da 3 a 41 valori)
        dataDate: '2026-10-31' }        // solo per mode 'residua': data date su cui è stata disegnata
```

| Dove | Campo | Note |
|---|---|---|
| Attività | `curve` | curva dell'attività; assente = costante |
| Assegnazione di risorsa | `curve` | oggetto curva, oppure `'attivita'` (come l'attività, predefinito) o i vecchi id (`uniform`, `bell`, `front`, `back`, id di libreria) |
| Riga di costo | `curve` | come sopra; il vecchio campo `dist` si legge ancora (`linear`, `start`, `end`, `bell`, `front`, `back`) |
| Riga di ricavo | `curve` | come sopra |
| Libreria (`db.curves`) | `{ id, name, start, end, points }` | le curve di oggi con 10 pesi (`w`) si leggono convertite |

## 10. Assistente IA

Estratto (`meridian-estratto`, schema 1, T-100): testo o JSON con le sezioni `programma`, `wbs`, `avanzamento`, `costi`, `risorse`, `indici`, `rischi`, `log`; date ISO e numeri con il punto.

Risposta reimportabile (`meridian-aggiornamento`, schema 1, T-102):

```js
{ format: 'meridian-aggiornamento', schema: 1, project: 'ED-A_2026-10-31', dataDate: '2026-11-30',
  ops: [ { op: 'avanzamento', code, as, af, pct, rd, note },
         { op: 'modifica', code, field, value },          // solo i campi modificabili nelle celle (T-54)
         { op: 'attivita', code, name, wbs, od, preds },
         { op: 'legame', pred, succ, type, lag },
         { op: 'rischio', title, type, prob, days, cost, code },
         { op: 'issue', title, code },
         { op: 'prezzo', code, desc, um, price },
         { op: 'nota', code, text } ],
  dubbi: [ 'testo' ] }
```

Nessuna operazione elimina dati. Prompt: `{ id, name, descr, sections, scope, reply: 'dati' | 'testo', attach, text }`, predefiniti in `js/assist-prompts.js`, personali in `prefs[u].assist.prompts`, condivisi in `db.assistPrompts`.

## 11. Celle delle tabelle

Ogni cella con un dato ha `data-k` (colonna), `data-t` (`num`, `int`, `giorni`, `eur`, `pct`, `data`, `testo`) e `data-v` (valore non formattato). Ogni campo di `VH.fieldsAll()` ha `type` e uno tra `edit` (modificabile) e `ro` (motivo della sola lettura). Formato dei valori copiati: numeri con la virgola e due decimali senza punto delle migliaia, interi per conteggi e giorni, date `gg/mm/aaaa`.
