# 08 - Fase 7, stampe (T-68 ... T-76)

Centro stampe con selezione multipla, modelli di pagina, pacchetti, PDF diretto e PDF reimportabili. Riferimento: [stampe.md](../riferimenti/stampe.md).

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

**Fine della fase 7**: `python3 tools/build.py`, verifiche comuni, test, commit `Fase 7: stampe`.
