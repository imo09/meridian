# Riferimento - stampe, modelli di pagina e pacchetti

## 1. Elementi stampabili (registro `M.Printables`, task T-70)

| Codice | Nome | Contenuto | Formato consigliato |
|---|---|---|---|
| `sintesi` | Sintesi del progetto | KPI principali, fine prevista e scostamento, percorsi critici, issue e rischi accesi | A4 verticale |
| `gantt` | Gantt | Tabella e barre del Focus scelto (o di quello attivo), con legenda | A3 orizzontale |
| `lookahead` | Look-ahead di cantiere | Gantt delle prossime 2 o 4 settimane a scala giornaliera | A3 orizzontale |
| `critico` | Percorso critico | Catene dei percorsi critici con durate e scorrimenti | A4 orizzontale |
| `reticolo` | Reticolo | Vista del reticolo come a schermo | A3 orizzontale |
| `ev` | Earned Value | Indici con formula e lettura, curve cumulate, andamento per periodo | A4 orizzontale |
| `scostamenti` | Scostamenti sulla fine | Attività con delta rispetto alla baseline | A4 verticale |
| `costi` | Costi e ricavi | Aggregazione per WBS, impresa, materiale, conto o natura | A4 orizzontale |
| `cashflow` | Cash flow e SIL | Entrate e uscite per periodo, produzione e SAL | A4 orizzontale |
| `risultato` | Risultato di commessa | Prospetto di T-67, tempi e grafico delle curve dell'Earned Value | A4 verticale |
| `issue` | Issue log | Registro degli issue con stato, impatto e responsabile | A4 orizzontale |
| `rischi` | Registro dei rischi | Registro con probabilità, impatto, valore atteso, risposta | A4 orizzontale |
| `tavole` | Registro tavole | Codice, titolo, revisione, data, attività collegate | A4 verticale |
| `avanzamento` | Avanzamento del periodo | Attività aggiornate nel periodo con valori inseriti e approvazioni | A4 orizzontale |
| `qualita` | Controlli di qualità | I 14 controlli sul programma con esito | A4 verticale |
| `schermata` | Schermata corrente | Quello che c'è a schermo, con filtri e Traccia attivi | dal modello |

Ogni elemento ha opzioni proprie (es. Gantt: Focus, scala del tempo, adatta a N pagine in larghezza, interruzione di pagina per WBS, legenda sì o no; issue: solo aperti o tutti).

## 2. Formati carta

A4, A3, A2, A1, A0, Letter; verticale o orizzontale; margini in millimetri; "adatta a N pagine in larghezza" per Gantt e reticolo. Di base l'uscita è PDF; gli elementi con tabelle (`gantt`, `costi`, `issue`, `rischi`, `tavole`, `avanzamento`, `scostamenti`) offrono anche "Esporta in Excel".

## 3. Modelli di pagina (`db.pageTemplates`)

```js
{ id, name, builtIn: true | false, paper: 'A4', orient: 'portrait' | 'landscape', margins: { t: 12, r: 10, b: 12, l: 10 },
  header: { height: 18, left: Zona, center: Zona, right: Zona, line: true },
  footer: { height: 12, left: Zona, center: Zona, right: Zona, line: true } }
Zona = { parts: [ { kind: 'text', text: 'Programma lavori - {progetto}', b: true, i: false, size: 10, color: '#141B2D' },
                  { kind: 'image', assetId: 'img-123', h: 12 } ], align: 'left' | 'center' | 'right' }
```

Campi automatici nel testo: `{progetto}`, `{codice}`, `{commessa}`, `{datadate}`, `{versione}`, `{baseline}`, `{data}`, `{ora}`, `{utente}`, `{pagina}`, `{pagine}`, `{titolo}` (titolo dell'elemento), `{pacchetto}`.

Modelli predefiniti (modificabili, duplicabili, con "Ripristina originale"):

| Nome | Carta | Intestazione | Piè di pagina |
|---|---|---|---|
| Standard verticale | A4 verticale | sinistra logo meridian e `{progetto}`; destra `{titolo}` | sinistra `Data date {datadate} - versione {versione}`; centro `{data} {ora}`; destra `Pagina {pagina} di {pagine}` |
| Standard orizzontale | A4 orizzontale | come sopra | come sopra |
| Gantt grande formato | A3 orizzontale | sinistra logo; centro `{progetto}` in grassetto; destra `{titolo}` | come sopra, più `{baseline}` |
| Per il committente | A4 verticale | sinistra logo del cliente (immagine da caricare); destra logo dell'impresa | come sopra, senza ora |

Il logo meridian nelle stampe usa `--accent-light` per la barra (vedi [palette.md](palette.md)).

## 4. Pacchetti (`db.printPackages`)

```js
{ id, name, builtIn: true | false, pageTemplateId, output: 'unico' | 'separati', toc: true, embedData: false,
  items: [ { printable: 'gantt', title: 'Programma lavori', paper: 'A3', orient: 'landscape', opts: { focusId: 'f-critico', fitPages: 2 } } ] }
```

Pacchetti predefiniti (modificabili, duplicabili, con "Ripristina originale"):

| Nome | Elementi, nell'ordine | Uscita |
|---|---|---|
| Report mensile di avanzamento | sintesi, gantt (Programma completo con baseline), critico, scostamenti, ev, cashflow, issue, rischi, risultato | unico, con indice |
| Look-ahead di cantiere | lookahead (4 settimane), avanzamento | unico |
| Programma per il committente | gantt (riassuntivi WBS e baseline), critico, sintesi | unico, modello "Per il committente" |
| Registri | issue, rischi, tavole | separati |
| Risultato di commessa | risultato, costi (per WBS), cashflow, rischi | unico |
| Controllo del programma | qualita, critico, scostamenti | unico |

## 5. Dati incorporati (task T-75)

La scelta è visibile a ogni stampa e si ricorda nel pacchetto. Con `embedData: true` il PDF contiene l'allegato `meridian-progetto.json`: il formato di esportazione del singolo progetto (task T-13) con, in più, `{ format: 'meridian-progetto', schema: 2, app: 'meridian 2.0', createdAt, checksum }`. In Scambio dati, "Importa" accetta anche i file `.pdf`: se trova l'allegato importa il progetto come copia nel nodo BKG; se non lo trova spiega che quel PDF non contiene dati reimportabili.
