# 08 - Fase 7, stampe e assistente IA (T-68 ... T-76, T-100 ... T-102)

Centro stampe con selezione multipla, modelli di pagina, pacchetti, PDF diretto e PDF reimportabili. In coda, lo scambio con un assistente di intelligenza artificiale: estrazione dei dati, prompt pronti, reimportazione con anteprima. Riferimento: [stampe.md](../riferimenti/stampe.md).

Due fatti già verificati, da rispettare:
1. La libreria `pdf-lib` 1.17.1 con `@pdf-lib/fontkit` 1.1.1 genera PDF nel browser, incorpora caratteri e allegati, e rilegge gli allegati.
2. `fontkit` resta bloccato con i caratteri `.woff2`: nei PDF si incorporano solo caratteri `.ttf` statici, preparati da T-68.

## T-68 Libreria PDF e caratteri per i PDF

- **Backlog**: STA-01.
- **Obiettivo**: la libreria PDF è inclusa nell'app (anche offline) e si carica solo quando serve.
- **Prima leggi**: [00-come-lavorare.md](00-come-lavorare.md) regola 9; `tools/build.py` (cartelle incluse).
- **File**: crea `js/vendor/pdf-lib.min.js`, `js/vendor/fontkit.umd.min.js`, `js/vendor/LICENZE.md`, `js/pdf.js`, `tools/font-pdf.py`, i file in `fonts/pdf/`; modifica `index.html` (solo `js/pdf.js`).
- **Passi**:
  1. In una cartella temporanea fuori dal repository: `npm pack pdf-lib@1.17.1` e `npm pack @pdf-lib/fontkit@1.1.1`, poi estrai gli archivi (`tar xzf`).
  2. Copia `package/dist/pdf-lib.min.js` in `js/vendor/pdf-lib.min.js` e il `dist/fontkit.umd.min.js` del secondo pacchetto in `js/vendor/fontkit.umd.min.js`. Entrambe le licenze sono MIT: copia i testi in `js/vendor/LICENZE.md` con nome e versione di ciascuna libreria.
  3. Crea `tools/font-pdf.py` (già provato; serve `pip install fonttools`):
     ```python
     #!/usr/bin/env python3
     """meridian - crea i caratteri TTF statici per i PDF in fonts/pdf/.
     Uso: python3 tools/font-pdf.py (dalla radice del repository). Richiede fonttools (pip install fonttools)."""
     import io, os, urllib.request
     from fontTools.ttLib import TTFont
     from fontTools.varLib.instancer import instantiateVariableFont

     ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
     OUT = os.path.join(ROOT, 'fonts', 'pdf')
     BASE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
     VARIABILI = [  # (file sorgente, peso, nome di uscita)
         ('sourcesans3/SourceSans3%5Bwght%5D.ttf', 400, 'SourceSans3-400.ttf'),
         ('sourcesans3/SourceSans3%5Bwght%5D.ttf', 700, 'SourceSans3-700.ttf'),
         ('sourcesans3/SourceSans3-Italic%5Bwght%5D.ttf', 400, 'SourceSans3-400i.ttf'),
         ('spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf', 700, 'SpaceGrotesk-700.ttf'),
     ]
     STATICI = [('ibmplexmono/IBMPlexMono-Regular.ttf', 'IBMPlexMono-400.ttf')]

     def scarica(rel):
         with urllib.request.urlopen(BASE + rel) as r:
             return r.read()

     def main():
         os.makedirs(OUT, exist_ok=True)
         cache = {}
         for rel, peso, nome in VARIABILI:
             if rel not in cache:
                 cache[rel] = scarica(rel)
             f = instantiateVariableFont(TTFont(io.BytesIO(cache[rel])), {'wght': peso})
             f.save(os.path.join(OUT, nome))
             print('creato', nome)
         for rel, nome in STATICI:
             with open(os.path.join(OUT, nome), 'wb') as fh:
                 fh.write(scarica(rel))
             print('copiato', nome)
         for lic, nome in [('sourcesans3/OFL.txt', 'OFL-SourceSans3.txt'), ('spacegrotesk/OFL.txt', 'OFL-SpaceGrotesk.txt'), ('ibmplexmono/OFL.txt', 'OFL-IBMPlexMono.txt')]:
             with open(os.path.join(OUT, nome), 'wb') as fh:
                 fh.write(scarica(lic))

     if __name__ == '__main__':
         main()
     ```
  4. Esegui `python3 tools/font-pdf.py`: crea in `fonts/pdf/` cinque `.ttf` e le tre licenze.
  5. Crea `js/pdf.js` con `M.Pdf.load()`: aggiunge al documento i due script di `js/vendor/` solo la prima volta e restituisce una Promise che si risolve quando `window.PDFLib` e `window.fontkit` esistono. `M.Pdf.fonts(doc)`: registra fontkit (`doc.registerFontkit(fontkit)`), legge con `fetch` i file di `fonts/pdf/` e li incorpora con `{ subset: true }`; restituisce `{ regular, bold, italic, title, mono }`.
  6. In `index.html` carica solo `js/pdf.js`, non le librerie.
  7. `python3 tools/build.py` include già `js/` e `fonts/`, quindi le librerie e i caratteri funzionano anche offline.
- **Non fare**: non caricare le librerie all'avvio dell'app; non usare i `.woff2` nei PDF.
- **Verifica**: in console `await M.Pdf.load(); const d = await PDFLib.PDFDocument.create(); const f = await M.Pdf.fonts(d);` non dà errori; la scheda Network mostra le librerie caricate solo dopo quel comando.
- **Commit**: `Aggiunge la libreria PDF e i caratteri per i PDF`.

## T-69 Modelli di pagina

- **Backlog**: STA-02.
- **Obiettivo**: modelli di pagina con formato, margini, intestazione e piè di pagina formattabili, con campi automatici e immagini.
- **Prima leggi**: [stampe.md](../riferimenti/stampe.md) sezione 3; `js/storage.js` (`putAsset`, `getAsset`).
- **File**: crea `js/print-templates.js`; modifica `index.html`, `js/migrate.js`; crea `tools/test/casi/19-modelli.js`.
- **Passi**:
  1. Crea `js/print-templates.js` con `M.PrintTpl = { BUILTIN, ensure, list, fields }`. `BUILTIN` contiene i quattro modelli della tabella di [stampe.md](../riferimenti/stampe.md). `ensure(db)` aggiunge a `db.pageTemplates` i predefiniti mancanti (stesso id), senza toccare quelli modificati; si chiama dopo `M.Migrate.run`.
  2. `fields(testo, contesto)` sostituisce i campi `{progetto}`, `{codice}`, `{commessa}`, `{datadate}`, `{versione}`, `{baseline}`, `{data}`, `{ora}`, `{utente}`, `{pagina}`, `{pagine}`, `{titolo}`, `{pacchetto}` con i valori, date in formato gg/mm/aa.
  3. Editor del modello (finestra larga, aperta dal Centro stampe di T-73): nome; carta (A4, A3, A2, A1, A0, Letter) e orientamento; margini in millimetri; altezza di intestazione e piè di pagina; per ognuna delle sei zone (intestazione e piè, sinistra, centro, destra) un elenco di parti: testo (con grassetto, corsivo, dimensione, colore scelto dai campioni della palette e dei grafici, inserimento dei campi da un menu) o immagine (caricata con un campo file, salvata con `putAsset`, altezza in millimetri); linea di separazione sì o no.
  4. Anteprima del modello in scala dentro l'editor (HTML, non PDF).
  5. Predefiniti: si modificano direttamente, con "Ripristina originale"; Duplica, Rinomina, Elimina (solo i non predefiniti).
  6. Test: `fields('Pagina {pagina} di {pagine} - {progetto}', { pagina: 2, pagine: 5, progetto: 'ED-A' })` vale `Pagina 2 di 5 - ED-A`; `ensure` su un database vuoto aggiunge quattro modelli e una seconda volta nessuno.
- **Verifica**: test superati; un modello con il logo caricato mostra l'immagine nell'anteprima.
- **Commit**: `Aggiunge i modelli di pagina`.

## T-70 Elementi stampabili

- **Backlog**: STA-03.
- **Obiettivo**: ogni schermata, Focus e report si descrive come sequenza di blocchi stampabili.
- **Prima leggi**: [stampe.md](../riferimenti/stampe.md) sezione 1; le viste citate nella tabella.
- **File**: crea `js/printables.js`; modifica `index.html` e le viste che danno i dati (solo per esporre funzioni già esistenti).
- **Passi**:
  1. Crea `js/printables.js` con `M.Printables.register({ id, label, opts, blocks(opzioni, contesto) })` e `list()`.
  2. Un blocco è uno di: `{ type: 'title', text }`; `{ type: 'text', text, size, bold }`; `{ type: 'kpis', items: [{ label, value, note }] }`; `{ type: 'table', cols: [{ label, w, align }], rows: [[...]], repeatHead: true, groups }`; `{ type: 'svg', svg, w, h, split: 'x' | 'none' }` (per Gantt e reticolo, `split: 'x'` permette di dividerlo su più pagine in larghezza); `{ type: 'pagebreak' }`.
  3. Registra tutti gli elementi della tabella di [stampe.md](../riferimenti/stampe.md) con le loro opzioni. Per prendere dati e disegni riusa le funzioni delle viste (es. `M.Views.attivita.ganttSvg()` con il Focus scelto; le funzioni di `M.Costs`, `M.Revenue`, `M.Risk`). I testi passano dal lessico.
  4. `schermata`: blocchi della vista corrente, con filtri e Traccia attivi.
  5. Ogni elemento con tabelle ha anche `excel(opzioni)`, che restituisce i fogli per `M.Zip.xlsx`.
- **Verifica**: in console `M.Printables.list()` elenca 16 elementi; `blocks()` di ciascuno restituisce almeno un blocco senza errori.
- **Commit**: `Aggiunge gli elementi stampabili`.

## T-71 Composizione delle pagine

- **Backlog**: STA-04.
- **Obiettivo**: dai blocchi alle pagine, con intestazione, piè di pagina, tabelle divise su più pagine, Gantt diviso in larghezza.
- **Prima leggi**: `js/printables.js`, `js/print-templates.js`.
- **File**: crea `js/print-layout.js`; modifica `index.html`; crea `tools/test/casi/20-impaginazione.js`.
- **Passi**:
  1. `M.PrintLayout.paginate(blocchi, modello, opzioni)` restituisce le pagine: ogni pagina è `{ size: [larghezza, altezza] in punti, items: [{ block, x, y, w, h, slice }] }`. Conversioni: 1 mm = 2,8346 punti; A4 = 595,28 × 841,89 punti.
  2. Area utile: pagina meno margini, intestazione e piè di pagina.
  3. Tabelle: righe di 14 punti (testo 8,5 punti); se una tabella non entra, continua nella pagina successiva ripetendo l'intestazione; le righe di gruppo non restano sole in fondo a una pagina.
  4. SVG con `split: 'x'`: se più largo dell'area utile si divide in `fitPages` pagine in larghezza (opzione "adatta a N pagine"); la parte con la tabella delle attività si ripete a sinistra in ogni pagina.
  5. `pagebreak` e l'opzione "interruzione per WBS" del Gantt iniziano una pagina nuova.
  6. Test: 120 righe di tabella su A4 verticale con margini 10 mm danno 3 pagine con l'intestazione ripetuta.
- **Verifica**: test superati.
- **Commit**: `Aggiunge la composizione delle pagine`.

## T-72 Generazione del PDF

- **Backlog**: STA-04.
- **Obiettivo**: dalle pagine composte al file PDF, con caratteri incorporati, disegni nitidi, intestazioni, numeri di pagina e indice.
- **Prima leggi**: `js/pdf.js`, `js/print-layout.js`, `js/theme.js` (`resolve`), in `js/views/reticolo.js` `svgToPng`.
- **File**: modifica `js/pdf.js`.
- **Passi**:
  1. `M.Pdf.render(pagine, modello, contesto)` (asincrona): crea il documento, carica i caratteri (T-68), aggiunge le pagine.
  2. Testi e tabelle si disegnano come testo vero (`drawText`, `drawRectangle`, `drawLine`), così si possono cercare e copiare.
  3. Blocchi SVG: testo passato da `M.Theme.resolve`, disegnato su un `canvas` a 200 punti per pollice (usa la logica di `svgToPng`), incorporato come PNG (`embedPng`) nella posizione e nella porzione indicate (`slice`).
  4. Intestazione e piè di pagina di ogni pagina dal modello, con i campi di `M.PrintTpl.fields` (`{pagina}` e `{pagine}` noti a fine impaginazione) e le immagini lette con `getAsset`.
  5. Con l'opzione `toc` e più elementi, la prima pagina è l'indice: titoli degli elementi e pagina di inizio.
  6. Metadati del PDF: titolo (nome del pacchetto e progetto), autore (utente), produttore `meridian 2.0`, data di creazione.
  7. Restituisce i byte (`Uint8Array`).
- **Verifica**: un PDF con Gantt e issue log si apre in un lettore PDF: testo selezionabile, Gantt nitido stampato in A3.
- **Commit**: `Genera i PDF direttamente nell'app`.

## T-73 Centro stampe

- **Backlog**: STA-05.
- **Obiettivo**: una pagina per scegliere cosa stampare, in che ordine e come, con anteprima e uscita in un unico PDF o in file separati.
- **Prima leggi**: `js/printables.js`, `js/print-templates.js`, `js/pdf.js`; `js/zip.js` (`zip`).
- **File**: crea `js/views/stampe.js`; modifica `index.html`, `js/router.js` (`stampe` con `ready: true`), `js/nav.js`, `js/keys.js` (azione `print`), `css/app.css`.
- **Passi**:
  1. Pagina "Stampe" divisa in tre colonne: a sinistra i pacchetti (T-74) e l'elenco degli elementi stampabili con caselle (selezione multipla); al centro gli elementi scelti, riordinabili trascinandoli, ognuno con titolo modificabile, formato carta, orientamento e opzioni proprie (es. Focus, adatta a N pagine); a destra il modello di pagina (menu, "Modifica modello", "Nuovo modello"), l'uscita (Unico PDF con indice sì o no; File separati) e i pulsanti.
  2. "Anteprima": genera il PDF e lo mostra in un riquadro (`<iframe>` con indirizzo `blob:`), con il numero di pagine.
  3. "Scarica": unico PDF `<codice progetto>_<nome pacchetto>_<aaaa-mm-gg>.pdf`; file separati in uno zip con un PDF per elemento.
  4. "Esporta in Excel" per gli elementi che lo prevedono (unico file con un foglio per elemento).
  5. `Ctrl+P` (azione `print`) apre il Centro stampe con l'elemento `schermata` già scelto; nel Gantt e nel reticolo "Stampa quest'area" (T-52) fa lo stesso con l'elemento `gantt` o `reticolo` e il Focus attivo.
  6. Durante la generazione: barra di avanzamento e "Annulla".
- **Verifica**: tre elementi in un unico PDF con indice e numeri di pagina corretti; gli stessi come file separati in uno zip.
- **Commit**: `Aggiunge il Centro stampe`.

## T-74 Pacchetti di stampa

- **Backlog**: STA-06.
- **Obiettivo**: le selezioni del Centro stampe si salvano come pacchetti; ci sono pacchetti predefiniti modificabili, duplicabili e ripristinabili.
- **Prima leggi**: [stampe.md](../riferimenti/stampe.md) sezione 4.
- **File**: crea `js/print-packages.js`; modifica `index.html`, `js/views/stampe.js`, `js/migrate.js`; crea `tools/test/casi/21-pacchetti.js`.
- **Passi**:
  1. `M.PrintPkg = { BUILTIN, ensure, list, save, duplicate, remove, restore }` con i sei pacchetti predefiniti di [stampe.md](../riferimenti/stampe.md); `ensure(db)` come per i modelli.
  2. Nel Centro stampe: scegliere un pacchetto carica i suoi elementi, opzioni, modello e uscita; "Salva pacchetto" (nome), "Salva come nuovo", "Duplica", "Rinomina", "Elimina" (solo non predefiniti, annullabile), "Ripristina originale" (solo predefiniti modificati).
  3. Pacchetti salvati in `db.printPackages`, comuni a tutti i progetti; i Focus citati per id, se mancano nel progetto si usa "Programma completo" con un avviso.
  4. Test: `ensure` aggiunge sei pacchetti; `duplicate` crea una copia non predefinita; `restore` riporta un predefinito modificato ai valori originali.
- **Verifica**: test superati; il pacchetto "Report mensile di avanzamento" genera un PDF unico con nove elementi.
- **Commit**: `Aggiunge i pacchetti di stampa`.

## T-75 PDF con i dati del progetto e reimportazione

- **Backlog**: STA-07.
- **Obiettivo**: un PDF può contenere i dati del progetto come allegato; meridian lo reimporta come un file di dati.
- **Prima leggi**: [stampe.md](../riferimenti/stampe.md) sezione 5; `js/transfer.js` (T-13); decisione D-22 del [backlog](../backlog.md).
- **File**: modifica `js/pdf.js`, `js/views/stampe.js`, `js/views/scambio.js`; crea `tools/test/casi/22-pdf-dati.js`.
- **Passi**:
  1. Nel riquadro Uscita del Centro stampe la casella "Includi i dati del progetto per reimportarlo" è sempre visibile, a ogni stampa, con l'avviso "Chi riceve il PDF riceve anche tutti i dati del progetto, costi compresi". La scelta si ricorda nel pacchetto (`embedData`); la prima volta è spenta.
  2. Se attiva, dopo le pagine: `await doc.attach(new TextEncoder().encode(JSON.stringify(dati)), 'meridian-progetto.json', { mimeType: 'application/json', description: 'Dati del progetto meridian', creationDate: new Date() })`, dove `dati` è il risultato di `M.Transfer.exportProject(p)`.
  3. Lettura (funzione `M.Pdf.readProject(byte)`, già provata):
     ```js
     const doc = await PDFLib.PDFDocument.load(byte);
     const names = doc.catalog.lookup(PDFLib.PDFName.of('Names'), PDFLib.PDFDict);
     const ef = names && names.lookup(PDFLib.PDFName.of('EmbeddedFiles'), PDFLib.PDFDict);
     const arr = ef && ef.lookup(PDFLib.PDFName.of('Names'), PDFLib.PDFArray);
     for (let i = 0; arr && i < arr.size(); i += 2) {
       if (arr.lookup(i).decodeText() !== 'meridian-progetto.json') continue;
       const spec = arr.lookup(i + 1, PDFLib.PDFDict);
       const st = spec.lookup(PDFLib.PDFName.of('EF'), PDFLib.PDFDict).lookup(PDFLib.PDFName.of('F'), PDFLib.PDFRawStream);
       return JSON.parse(new TextDecoder().decode(PDFLib.decodePDFRawStream(st).decode()));
     }
     return null;
     ```
  4. In Scambio dati, Import accetta anche `.pdf`: se `readProject` trova i dati, li passa a `M.Transfer.importProject` (controllo del checksum compreso) e crea la copia nel nodo BKG con il report; se non li trova, il messaggio è "Questo PDF non contiene dati di meridian da reimportare".
  5. Test: genera un PDF di una pagina con i dati del progetto attivo, rileggilo con `readProject`, reimportalo: stesso numero di attività.
- **Verifica**: test superati; un PDF scaricato dal Centro stampe con l'opzione attiva si reimporta da Scambio dati.
- **Commit**: `Permette di reimportare i PDF che contengono i dati del progetto`.

## T-76 Export Excel con lo stile della vista

- **Backlog**: STA-08.
- **Obiettivo**: l'export Excel della vista tiene larghezze, righe di gruppo colorate e intestazione bloccata come a schermo.
- **Prima leggi**: `js/zip.js` (`xlsx`, `STYLE`); `M.Views.exportActivitiesView` in `js/views/scambio.js`.
- **File**: modifica `js/zip.js`, `js/views/scambio.js`.
- **Passi**:
  1. Larghezze delle colonne dal Focus attivo (pixel / 7 = larghezza Excel).
  2. Righe di gruppo con fondo grigio chiaro e grassetto, rientro del nome come a schermo.
  3. Prima riga bloccata, filtro automatico sull'intestazione.
  4. Numeri come numeri (non testo) con formato a due decimali e date come date.
- **Verifica**: il file si apre in Excel con l'aspetto della vista e i numeri si sommano.
- **Commit**: `Porta lo stile della vista nell'export Excel`.

## T-100 Assistente IA: estrazione dei dati

- **Backlog**: ASS-01.
- **Obiettivo**: il progetto si estrae in un testo compatto e leggibile, pensato per essere dato a un assistente di intelligenza artificiale insieme a un prompt; si sceglie cosa includere e si vede cosa esce.
- **Prima leggi**: [backlog.md](../backlog.md) decisione D-31; `js/transfer.js` (T-13); `js/views/common.js` (`VH.ctx`, `VH.fieldsAll`); `js/costs.js`; `js/lexicon.js`; `js/focus.js`.
- **File**: crea `js/assist.js`, `tools/test/casi/31-assistente.js`; modifica `index.html`.
- **Passi**:
  1. Crea `js/assist.js` con `M.Assist = { SECTIONS, extract(p, opzioni), size(testo) }` (T-101 e T-102 aggiungono il resto).
  2. `SECTIONS`, ognuna una tabella: `programma` (codice, nome, WBS, tipo, durata originale e rimanente, inizio, fine, date reali, % fisica, scorrimento totale, critica sì o no, vincolo, predecessori scritti come nella colonna Predecessori di T-54); `wbs` (codice, nome, livello); `avanzamento` (attività iniziate o che cadono nei 60 giorni dopo la data date, con baseline e scostamento); `costi` (righe di costo e di ricavo per attività, budget, consuntivo, a finire); `risorse` (assegnazioni: attività, risorsa, quantità); `indici` (BAC, PV, EV, AC, SPI, CPI, EAC, fine prevista e fine di baseline); `rischi` (issue e rischi aperti); `log` (avvisi dell'ultima schedulazione).
  3. `opzioni`: `{ sections: [...], scope: 'tutto' | 'focus' | 'selezione', noCosts: false, noNames: false, format: 'testo' | 'json' }`. `noCosts` toglie importi e prezzi (restano le quantità); `noNames` sostituisce i nomi delle risorse di tipo persona e degli utenti con sigle stabili (`R01`, `R02`...).
  4. Formato `testo`: intestazione fissa, poi una sezione per tabella con una riga di intestazione e valori separati da punto e virgola:
```
# meridian-estratto 1
progetto: ED-A_2026-10-31 - Edificio A
data date: 2026-10-31
lessico: costruzioni
unità: durate in giorni lavorativi, importi in euro, date aaaa-mm-gg

## programma (22 righe)
codice;nome;wbs;tipo;durata;rimanente;inizio;fine;inizio reale;fine reale;% fisica;scorrimento;critica;vincolo;predecessori
A1020;Fondazioni;CIV.FON;attività;40;12;2026-09-21;2026-11-17;2026-09-21;;70.00;-10;sì;;A1010 FS
```
     Nell'estratto, e solo lì, date ISO e numeri con il punto: sono dati per una macchina, non testo dell'interfaccia. I nomi delle colonne seguono il lessico del progetto.
  5. Formato `json`: lo stesso contenuto come `{ format: 'meridian-estratto', schema: 1, project, dataDate, sections: { programma: [ ... ] } }`.
  6. `size(testo)` restituisce caratteri e una stima delle parole (caratteri diviso 6): sopra 200.000 caratteri la pagina (T-101) consiglia di restringere sezioni o ambito.
  7. Test: l'estratto del progetto dimostrativo con la sola sezione `programma` ha una riga per attività e la riga di A1020 con la sua durata; con `noCosts` nessun importo del progetto compare nel testo; con `noNames` nessun nome di risorsa persona compare; lo stesso estratto prodotto due volte è identico.
- **Non fare**: nessuna chiamata di rete; non includere utenti, preferenze, cronologia delle immissioni.
- **Verifica**: test superati; `M.Assist.extract(S.P(), { sections: ['programma', 'indici'] })` in console restituisce un testo leggibile.
- **Commit**: `Aggiunge l'estrazione dei dati per l'assistente IA`.

## T-101 Assistente IA: pagina e libreria dei prompt

- **Backlog**: ASS-02.
- **Obiettivo**: in Scambio dati una pagina guida in tre passi: scegliere cosa fare, copiare prompt e dati per l'assistente, riportare la risposta; i prompt sono pronti, specifici per compito e personalizzabili.
- **Prima leggi**: `js/assist.js`; `js/views/scambio.js`; `js/router.js`; `js/nav.js` (sottopagine); `js/info.js`.
- **File**: crea `js/assist-prompts.js`, `js/views/assistente.js`; modifica `index.html`, `js/assist.js`, `js/router.js` (sottopagina `scambio/assistente`), `js/nav.js`, `js/info.js`, `js/commands.js`, `tools/pagine.json`, `css/app.css`.
- **Passi**:
  1. Sottopagina `scambio/assistente`, voce "Assistente IA" sotto Scambio dati. In alto un riquadro fisso: "meridian non invia nulla a nessuno: i dati escono dal browser solo quando li copi tu. Prima di copiarli controlla cosa contengono." con le caselle "Togli gli importi" e "Togli i nomi delle persone" (ricordate in `S.pref('assist')`).
  2. **Passo 1, "Cosa vuoi fare"**: elenco dei prompt come schede (nome, una riga di descrizione, segno "dati" se la risposta si reimporta, "testo" se si legge soltanto). Prompt predefiniti in `js/assist-prompts.js` (`M.Assist.PROMPTS`):
     - `agg-appunti` Aggiornare l'avanzamento da appunti, verbali o messaggi (dati);
     - `agg-tabella` Aggiornare l'avanzamento da una tabella esterna, Excel o CSV (dati);
     - `crea-programma` Creare attività, WBS e legami da un documento: capitolato, offerta, elenco dei lavori (dati);
     - `prezzi` Ricavare l'elenco prezzi da un documento (dati);
     - `rischi` Proporre issue e rischi a partire dal programma e da una descrizione (dati);
     - `qualita` Controllare la qualità del programma e segnalare i punti deboli (testo);
     - `relazione` Scrivere la relazione mensile di avanzamento (testo);
     - `ritardo` Spiegare un ritardo: cause, catena di attività, possibili recuperi (testo).
  3. Ogni prompt è `{ id, name, descr, sections, scope, reply: 'dati' | 'testo', attach, text }`: `sections` e `scope` sono l'estratto proposto (modificabile nella pagina con caselle); `attach` dice cosa aggiungere di proprio (es. "incolla sotto gli appunti del cantiere" oppure "allega il capitolato"); `text` è il testo con i segnaposto `{{progetto}}`, `{{dataDate}}`, `{{lessico}}`, `{{dati}}`, `{{formato}}`.
  4. Ogni `text` ha la stessa ossatura, in italiano: compito in una frase; contesto (progetto, data date, lessico, significato delle colonne); regole ("usa solo i codici presenti nei dati", "non inventare date o quantità: quello che non sai va nell'elenco dubbi", "non proporre eliminazioni", "date aaaa-mm-gg, numeri con il punto"); per i prompt `dati` il blocco `{{formato}}`, cioè la descrizione del formato `meridian-aggiornamento` con un esempio breve (testo unico in `M.Assist.FORMAT_HELP`, scritto da T-102: fino ad allora un segnaposto); per i prompt `testo` la struttura attesa della risposta (titoli, lunghezza, numeri nel formato italiano con la virgola e due decimali); in fondo `{{dati}}`.
  5. **Passo 2, "Copia e passa all'assistente"**: anteprima del testo completo (prompt con i segnaposto riempiti da `M.Assist.fill(prompt, p, opzioni)` più l'estratto), dimensione in caratteri, pulsanti "Copia tutto", "Copia solo il prompt", "Copia solo i dati", "Scarica i dati (.txt)" per allegarli quando sono troppi. Sotto, le istruzioni in quattro righe numerate: apri il tuo assistente; incolla il testo; aggiungi quello che indica "Cosa aggiungere"; copia la risposta e torna qui.
  6. **Passo 3, "Riporta la risposta"**: per i prompt `dati` un campo grande "Incolla qui la risposta" e "Carica un file"; il pulsante "Controlla" apre l'anteprima di T-102 (fino a T-102 è disattivato con la nota "in arrivo"). Per i prompt `testo` la nota "La risposta è un testo: usalo dove ti serve".
  7. **Prompt personali**: "Duplica e modifica" su ogni scheda apre un editor (nome, descrizione, sezioni, testo con l'elenco dei segnaposto inseribili con un clic); nei prompt `dati` il blocco `{{formato}}` non si può togliere (se manca, il salvataggio lo rifiuta e spiega perché). I prompt personali stanno in `S.pref('assist.prompts')`; "Condividi con tutti" (permesso `admin`) li copia in `db.assistPrompts`. Esporta e importa i prompt come file `.json`.
  8. Aggiungi a `M.Commands` "Apri Assistente IA" e un comando per ogni prompt ("Assistente: Relazione mensile"); una voce nel catalogo delle icone i che spiega la pagina, con ancora `g-scambio-assistente`.
  9. Nei testi dell'app e nei prompt non compare il nome di nessun prodotto o fornitore di intelligenza artificiale: sempre "il tuo assistente".
- **Non fare**: nessuna chiamata di rete, nessuna chiave da inserire, nessuna libreria esterna.
- **Verifica**: immagini della pagina nei tre passi; "Copia tutto" di `agg-appunti` mette negli appunti prompt e dati senza segnaposto rimasti; un prompt personale resta dopo un riavvio; con "Togli gli importi" nessun importo nell'anteprima; nel pannello Rete del browser nessuna richiesta parte dalla pagina.
- **Commit**: `Aggiunge la pagina Assistente IA con la libreria dei prompt`.

## T-102 Assistente IA: reimportazione della risposta con anteprima

- **Backlog**: ASS-03.
- **Obiettivo**: la risposta dell'assistente, in un formato dichiarato, si controlla riga per riga e si applica al progetto solo dopo un'anteprima; ogni modifica è annullabile e registrata.
- **Prima leggi**: `js/assist.js`; in `js/views/detail.js` `applyField` (T-54); `VH.parseRels`; `js/store.js` (`mutate`, anteprima); in `js/views/avanzamento.js` gli inserimenti da approvare; [modello-dati.md](../riferimenti/modello-dati.md) sezioni 4 e 10.
- **File**: modifica `js/assist.js`, `js/views/assistente.js`, `js/views/scambio.js`, `js/views/cronologia.js` o il file dove T-35 tiene le etichette delle origini (aggiungi `assistente`: "assistente IA"), `css/app.css`; completa `tools/test/casi/31-assistente.js`.
- **Passi**:
  1. Formato `meridian-aggiornamento`, schema 1 (riportato in [modello-dati.md](../riferimenti/modello-dati.md) sezione 10):
```json
{ "format": "meridian-aggiornamento", "schema": 1, "project": "ED-A_2026-10-31", "dataDate": "2026-11-30",
  "ops": [
    { "op": "avanzamento", "code": "A1020", "as": "2026-09-21", "af": null, "pct": 85, "rd": 6, "note": "getto platea concluso" },
    { "op": "modifica", "code": "A1040", "field": "od", "value": 70 },
    { "op": "attivita", "code": "A1100", "name": "Collaudo impianti", "wbs": "IMP", "od": 10, "preds": "A1040 FS+2" },
    { "op": "legame", "pred": "A1010", "succ": "A1020", "type": "FS", "lag": 0 },
    { "op": "rischio", "title": "Ritardo fornitura serramenti", "type": "minaccia", "prob": 40, "days": 15, "cost": 12000, "code": "A1060" },
    { "op": "issue", "title": "Tavola S-12 da revisionare", "code": "A1030" },
    { "op": "prezzo", "code": "EP.001", "desc": "Scavo di sbancamento", "um": "m3", "price": 8.5 },
    { "op": "nota", "code": "A1020", "text": "Ripresa dopo pioggia" }
  ],
  "dubbi": [ "Per A1035 negli appunti manca la data di inizio" ] }
```
     Non esistono operazioni che eliminano: da un file dell'assistente non si cancella mai nulla.
  2. `M.Assist.FORMAT_HELP`: la descrizione del formato per i prompt (campi di ogni operazione, valori ammessi, esempio); è il testo di `{{formato}}` in T-101.
  3. `M.Assist.parseReply(testo)`: trova il JSON anche dentro una risposta con altro testo o con i recinti di codice (cerca l'oggetto che contiene `"format": "meridian-aggiornamento"`); limite 2 MB; errori in chiaro ("non trovo dati nel formato meridian-aggiornamento", "il testo JSON si interrompe alla riga N"); ignora le chiavi `__proto__`, `constructor`, `prototype`.
  4. `M.Assist.check(p, dati)` restituisce per ogni operazione `{ op, target, changes: [ { field, before, after } ], esito: 'ok' | 'avviso' | 'rifiutata', motivo }`:
     - progetto o data date diversi da quelli aperti: avviso in cima, si può proseguire;
     - codice attività inesistente (tranne in `attivita`, dove deve essere nuovo): rifiutata;
     - `modifica` accetta solo i campi con `edit` di T-54 e passa da `applyField` su una copia; `avanzamento` segue le regole dell'inserimento di Avanzamento (fine reale non prima dell'inizio, date non oltre la data date, percentuale da 0 a 100);
     - legame doppio o che crea un ciclo: rifiutata (stesso controllo dei gesti, T-47);
     - valore uguale a quello presente: esito ok con la nota "nessun cambiamento", non spuntata.
  5. **Anteprima** (finestra larga, anche da Scambio dati › Import, che riconosce il formato da solo): in alto i `dubbi` dell'assistente in un riquadro di avviso; poi la tabella Applica (casella), Oggetto, Campo, Prima → Dopo, Esito, raggruppata per tipo di operazione, con i contatori "N da applicare, N avvisi, N rifiutate". Le rifiutate non si possono spuntare. Ogni testo che viene dal file passa da `U.esc`.
  6. **Applica**: una sola `S.mutate` con `origin: 'assistente'` e `label: 'Aggiornamento da assistente (N modifiche)'`, che segue la modalità di ricalcolo (in anteprima di calcolo si vede l'effetto sulla fine prima di confermare). Permessi: la pagina si apre con `exchange` o `progress`; ogni operazione richiede il permesso del dato che tocca (`schedule` per `modifica`, `attivita` e `legame`, `progress` per `avanzamento` e `nota`, `cost` per `prezzo`), altrimenti è rifiutata con il motivo. Interruttore "Passa dall'approvazione" (acceso e bloccato se l'utente non ha il permesso `approve`): le operazioni `avanzamento` diventano inserimenti con stato "Inviato", da approvare come quelli da campo (T-31). Messaggio finale con "Annulla" e "Apri la Cronologia".
  7. Sotto il passo 3 della pagina, "Come si fa l'aggiornamento con l'assistente", sei righe numerate: copia datata del progetto e nuova data date; prompt "Aggiornare l'avanzamento"; aggiungi appunti o tabella; riporta la risposta; controlla l'anteprima e i dubbi; applica e schedula. Con il collegamento al paragrafo `g-scambio-assistente` della guida.
  8. Test: una risposta di prova con testo prima e dopo il JSON viene letta; un'operazione `avanzamento` su A1020 cambia percentuale e durata rimanente con una sola immissione di origine `assistente`; un codice inesistente è rifiutato e non ferma le altre; un legame che crea un ciclo è rifiutato; dopo Annulla il progetto è identico a prima; un nome con `<script>` compare nell'anteprima come testo.
- **Non fare**: non applicare nulla senza anteprima; non aggiungere operazioni di eliminazione.
- **Verifica**: test superati; giro completo a mano: estratto, risposta di prova scritta a mano nel formato, anteprima, applica, F9, Annulla.
- **Commit**: `Aggiunge la reimportazione con anteprima degli aggiornamenti dall'assistente`.

**Fine della fase 7**: `python3 tools/build.py`, verifiche comuni, test, commit `Fase 7: stampe e assistente`.
