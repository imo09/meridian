# 03 - Fase 2, identità (T-14 ... T-21)

Il nuovo aspetto di meridian: nomi, logo, palette, carattere, splash. Materiale di partenza: [mock-prossima-versione.html](../../mock-prossima-versione.html) (sezioni Logo e Splash), [identita/](../../identita/), [palette.md](../riferimenti/palette.md).

## T-14 meridian minuscolo, **nautargo** in grassetto

- **Backlog**: IDE-01.
- **Obiettivo**: il nome dell'app è sempre "meridian" e quello dell'azienda sempre "**nautargo**" in grassetto, "by" normale.
- **Prima leggi**: [00-come-lavorare.md](00-come-lavorare.md) regola 4.
- **File**: tutti quelli che `node tools/regole.js` segnala dopo il passo 1 (tipicamente `index.html`, `manifest.webmanifest`, `README.md`, `LEGGIMI-portable.txt`, `docs/backlog.md`, `guida/index.html`, `tools/build.py`, i commenti in testa ai file di `js/`), più `tools/regole.json`.
- **Passi**:
  1. In `tools/regole.json` accendi `"minuscole": true` ed esegui `node tools/regole.js`: è l'elenco dei punti da correggere.
  2. "Meridian" e "MERIDIAN" diventano "meridian", anche a inizio frase, nei titoli, nel `<title>` della pagina, in `document.title` (`js/app.js`), nel nome dell'app installata (`name` e `short_name` del manifest), nei nomi dei file esportati, nei commenti in testa ai file.
  3. Nell'HTML "nautargo" si scrive `<b>nautargo</b>`; nel Markdown `**nautargo**`; "by" resta normale. Nei file di testo semplice (manifest, `.txt`, `.json`) il grassetto non esiste: resta solo il minuscolo.
  4. Il dominio `meridian.nautargo.com` non cambia.
  5. In `tools/build.py` il modello di `sw.js` comincia con `/* meridian - service worker ...`.
  6. Non toccare i documenti storici esclusi dal controllo (proposte, mock, `docs/v2/`).
- **Non fare**: non rinominare variabili o funzioni del codice (es. `window.M`), solo testi e commenti.
- **Verifica**: `node tools/regole.js` a 0 con `minuscole` acceso; nella barra superiore, nella scheda del browser e nell'app installata compare "meridian".
- **Commit**: `Scrive meridian in minuscolo e nautargo in grassetto`.

## T-15 Nessun riferimento ad altri software

- **Backlog**: IDE-02.
- **Obiettivo**: interfaccia, testi delle icone i, messaggi e README non citano altri programmi; in Scambio dati i formati restano tutti, con i nomi tecnici.
- **Prima leggi**: `js/views/scambio.js`, `js/exchange.js`, `js/info.js`, `js/views/admin.js`, `README.md`.
- **File**: quelli segnalati dal passo 1 (attesi: `index.html`, `manifest.webmanifest`, `README.md`, `js/app.js`, `js/cpm.js`, `js/info.js`, `js/ui.js`, `js/exchange.js`, `js/views/admin.js`, `js/views/common.js`, `js/views/detail.js`, `js/views/scambio.js`, `js/views/schedula.js`, `js/views/struttura.js`), più `tools/regole.js` e `tools/regole.json`.
- **Passi**:
  1. In `tools/regole.js` aggiungi temporaneamente `'guida/'` all'elenco `SALTA`, con il commento `// fino a T-78`; accendi `"software": true` in `tools/regole.json`; esegui `node tools/regole.js`.
  2. Testi dell'interfaccia: togli i paragoni ("come in ...", "la logica di ...") e scrivi cosa fa meridian. Esempio: "Ricalcolo manuale con F9 (come in <altro programma>)" diventa "Ricalcolo manuale con F9".
  3. Il collegamento "Guida P6" della barra laterale diventa "Guida".
  4. Scambio dati: i formati si chiamano "XER", "PMXML (XML)", "MSPDI (XML)", "Excel", "CSV", "Progetto meridian (.json)". Le descrizioni dicono cosa contiene il file, non da quale programma viene. In `js/exchange.js` cambia solo i testi visibili (messaggi d'errore, nomi nei report); i nomi delle funzioni restano.
  5. Commenti nel codice: stessa regola, perché il controllo li legge.
  6. `README.md`: riscrivi l'introduzione descrivendo meridian per quello che fa, senza paragoni.
  7. I termini tecnici in inglese presi da altri programmi (Retained Logic, Progress Override, Physical, Fixed Duration and Units/Time, Task Dependent, Must finish by, Longest Path, Level of Effort) per ora restano: li sostituisce il lessico (T-44, T-45).
- **Non fare**: non togliere nessun formato di import o export.
- **Verifica**: `node tools/regole.js` a 0 con `software` acceso; Scambio dati mostra tutti i formati con i nomi nuovi; un file XER e un MSPDI si importano come prima.
- **Commit**: `Toglie i riferimenti ad altri software`.

## T-16 Nuovo logo e nome disegnato

- **Backlog**: IDE-03.
- **Obiettivo**: il logo a bussola sparisce; barra superiore, telefono, schermata di avvio e favicon usano il marchio Meridiana e il nome disegnato.
- **Prima leggi**: i file di [identita/](../../identita/); in `js/ui.js` la funzione `UI.logo`; in `js/app.js` la funzione `top`; in `js/views/mobile.js` la barra del telefono.
- **File**: crea `js/brand.js`; modifica `index.html`, `js/ui.js`, `js/app.js`, `js/views/mobile.js`, `css/app.css`; sostituisci `img/logo.svg`, `img/favicon.svg`, `img/maskable.svg`.
- **Passi**:
  1. Crea `js/brand.js` (prima di `js/ui.js`) con `M.Brand`:
     ```js
     const MARK = (ink, acc, tile) => (tile ? '<rect width="64" height="64" rx="14" style="fill:' + tile + '"/>' : '') +
       '<rect class="b b1" x="8" y="16" width="20" height="7.5" rx="2" style="fill:' + ink + '"/>' +
       '<g class="b b2"><rect x="17" y="28.25" width="15" height="7.5" rx="2" style="fill:' + ink + '"/><rect x="32" y="28.25" width="14" height="7.5" rx="2" style="fill:' + ink + '" opacity=".3"/></g>' +
       '<g class="b b3"><rect x="25" y="40.5" width="7" height="7.5" rx="2" style="fill:' + ink + '"/><rect x="32" y="40.5" width="24" height="7.5" rx="2" style="fill:' + ink + '" opacity=".3"/></g>' +
       '<path class="ln" d="M32 10V56" style="stroke:' + acc + '" stroke-width="3.4" stroke-linecap="round"/><circle class="sun" cx="32" cy="8.5" r="4" style="fill:' + acc + '"/>';
     /* mode: 'dark' su fondo scuro, 'light' su fondo chiaro, 'tile' icona, 'mono' a un colore */
     function mark(size, mode) {
       const m = mode || 'dark';
       const ink = m === 'light' ? 'var(--top)' : m === 'mono' ? 'currentColor' : '#FFFFFF';
       const acc = m === 'light' ? 'var(--accent-light)' : m === 'mono' ? 'currentColor' : 'var(--accent)';
       return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true">' + MARK(ink, acc, m === 'tile' ? 'var(--top)' : '') + '</svg>';
     }
     ```
     `#FFFFFF` qui è ammesso solo come eccezione documentata: aggiungi `js/brand.js` alle eccezioni della regola `colori` in `tools/regole.js`, accanto a `js/palettes.js`.
  2. Nome disegnato: copia il contenuto del gruppo `<g transform="scale(1 -1)" ...>` di `docs/identita/meridian-nome.svg` (solo i tracciati, senza l'attributo `fill`) nella costante `WORD` di `js/brand.js`; `word(altezza, colore)` restituisce `<svg height="<altezza>" viewBox="50 -770 4060 800" role="img" aria-label="meridian"><g transform="scale(1 -1)" style="fill:<colore>">` + `WORD` + `</g></svg>`.
  3. `lockup(altezza, mode)`: marchio alto `altezza * 1.45` e nome alto `altezza`, affiancati con spazio `altezza * 0.28`, allineati al centro; sotto, se richiesto (`o.by`), "by <b>nautargo</b>" in carattere normale, 11 px, colore `--top-muted` su scuro.
  4. `UI.logo(s, light)` diventa `M.Brand.mark(s, light ? 'light' : 'dark')`, così chi la usa non cambia.
  5. Barra superiore: al posto di logo, "Meridian" e "by nautargo" metti `M.Brand.lockup(17, 'dark', { by: true })`; il collegamento resta verso il Portafoglio, con `aria-label="meridian, torna al portafoglio"`.
  6. Telefono: `M.Brand.lockup(16, 'dark')` nella barra in alto.
  7. Sostituisci `img/logo.svg` con `docs/identita/meridian-marchio.svg`, `img/favicon.svg` con `docs/identita/meridian-icona.svg`; per `img/maskable.svg` usa lo stesso disegno con il marchio ridotto al 60% al centro di un fondo pieno (come nello script di T-17).
  8. Gli stili `.brand b` e `.brand small` di `css/app.css` non servono più: toglili.
- **Non fare**: non scrivere "meridian" come testo nella barra superiore: si usa il nome disegnato.
- **Verifica**: barra superiore, telefono e scheda del browser mostrano il nuovo logo; a 16 px di altezza il nome si legge; regole a 0.
- **Commit**: `Sostituisce il logo con il marchio Meridiana e il nome disegnato`.

## T-17 Icone dell'app

- **Backlog**: IDE-03.
- **Obiettivo**: le icone PNG dell'app (favicon, installazione, iPhone, maskable) nascono dal nuovo marchio con uno script ripetibile.
- **Prima leggi**: `manifest.webmanifest`, `index.html` (righe dei `link rel="icon"`).
- **File**: crea `tools/icone.js`; rigenera i file `img/*.png`.
- **Passi**:
  1. Crea `tools/icone.js` (già provato):
     ```js
     /* meridian - genera le icone PNG dell'app dal marchio in docs/identita (palette predefinita) */
     const { chromium } = require('playwright');
     const fs = require('fs');
     const path = require('path');
     const ROOT = path.resolve(__dirname, '..');
     const icona = fs.readFileSync(path.join(ROOT, 'docs/identita/meridian-icona.svg'), 'utf8');
     const marchioNeg = fs.readFileSync(path.join(ROOT, 'docs/identita/meridian-marchio-negativo.svg'), 'utf8');
     const SFONDO = '#141B2D';
     const USCITE = [
       { file: 'img/favicon-32.png', size: 32, html: icona },
       { file: 'img/icon-192.png', size: 192, html: icona },
       { file: 'img/icon-512.png', size: 512, html: icona },
       { file: 'img/apple-touch-icon.png', size: 180, html: '<div style="background:' + SFONDO + ';width:100%;height:100%;display:flex;align-items:center;justify-content:center">' + marchioNeg.replace('<svg ', '<svg width="78%" height="78%" ') + '</div>' },
       /* maskable: fondo pieno e marchio entro la zona sicura (60% centrale) */
       { file: 'img/icon-maskable-512.png', size: 512, html: '<div style="background:' + SFONDO + ';width:100%;height:100%;display:flex;align-items:center;justify-content:center">' + marchioNeg.replace('<svg ', '<svg width="60%" height="60%" ') + '</div>' }
     ];
     (async () => {
       const browser = await chromium.launch();
       for (const u of USCITE) {
         const page = await browser.newPage({ viewport: { width: u.size, height: u.size }, deviceScaleFactor: 1 });
         await page.setContent('<html><body style="margin:0;width:' + u.size + 'px;height:' + u.size + 'px;overflow:hidden;background:transparent">' + (u.html.startsWith('<svg') ? u.html.replace('<svg ', '<svg style="display:block;width:100%;height:100%" ') : u.html) + '</body></html>');
         await page.screenshot({ path: path.join(ROOT, u.file), omitBackground: true });
         await page.close();
         console.log('creato ' + u.file);
       }
       await browser.close();
     })();
     ```
  2. Esegui `node tools/icone.js`: crea o sostituisce i cinque PNG.
  3. In `manifest.webmanifest` `background_color` e `theme_color` diventano `#141B2D`; in `index.html` `<meta name="theme-color" content="#141B2D">`.
- **Non fare**: non disegnare le icone a mano; si rigenerano sempre con lo script.
- **Verifica**: aprendo i PNG, il marchio è centrato; nella maskable sta dentro il cerchio centrale (60%).
- **Commit**: `Rigenera le icone dell'app dal nuovo marchio`.

## T-18 Cinque palette

- **Backlog**: IDE-04.
- **Obiettivo**: la palette scelta nelle preferenze cambia i colori del marchio in tutta l'app, nel colore del browser e nella favicon, senza ricaricare.
- **Prima leggi**: [palette.md](../riferimenti/palette.md) sezioni 2 e 3; `js/store.js` (`prefs`, `setPref`).
- **File**: crea `js/palettes.js`; modifica `index.html`, `js/app.js`.
- **Passi**:
  1. Crea `js/palettes.js` (dopo `js/brand.js`) con `M.Palettes = { list, apply, current }`. `list` ha le chiavi `meridiana`, `terracotta`, `petrolio`, `cantiere`, `indaco`, ognuna con `name`, `desc` e `vars` (tutte le righe della tabella della sezione 2, più gli adattamenti della sezione 3: `g-sub` per Cantiere, `g-crit-2` per Indaco).
  2. `apply(chiave)`: imposta ogni variabile con `document.documentElement.style.setProperty('--' + nome, valore)`; toglie le variabili di adattamento quando la palette non le ha; aggiorna `<meta name="theme-color">` con `--top`; sostituisce la favicon con un `data:image/svg+xml` costruito con `M.Brand.mark(64, 'tile')` dopo `M.Theme.resolve`; salva la chiave anche in `localStorage` alla voce `meridian.palette` (la legge la splash, T-21, prima che i dati siano caricati).
  3. In `js/app.js`, all'avvio dopo `S.init()` e a ogni evento `'prefs'`, chiama `M.Palettes.apply(S.pref('palette'))`.
  4. Crea `tools/palette.js`: come `tools/verifica.js`, ma per ognuna delle cinque palette imposta la preferenza (`M.Store.setPref('palette', chiave)`) e salva le immagini di `portafoglio`, `programma/gantt`, `controllo` in `tools/out/palette-<chiave>-<pagina>.png`.
- **Non fare**: non scrivere colori in altri file: tutti i valori stanno in `js/palettes.js`.
- **Verifica**: in console `M.Store.setPref('palette', 'cantiere')` cambia subito barra superiore, pulsanti e logo; `node tools/palette.js` produce 15 immagini senza errori.
- **Commit**: `Aggiunge le cinque palette`.

## T-19 Palette funzionale e baseline grigia

- **Backlog**: IDE-05.
- **Obiettivo**: i colori con un significato sono uguali in tutte le palette; la baseline è grigia ovunque.
- **Prima leggi**: [palette.md](../riferimenti/palette.md) sezione 3; in `js/info.js` la voce `baselinePill`; in `js/views/attivita.js` la legenda.
- **File**: modifica `js/info.js`, `js/views/attivita.js`, `js/views/mobile.js`, `js/views/controllo.js` e ogni vista con una legenda.
- **Passi**:
  1. Cerca ogni legenda (`UI.legend`) e ogni testo che parla di barre "gialle" o "oro": baseline in `var(--g-baseline)` e testo "barre grigie".
  2. Nel Gantt la data date usa `--dd` (linea) e `--dd-label` con `--dd-label-fg` (etichetta); le barre riassuntive WBS `--summary`.
  3. Con `node tools/palette.js` controlla che in ogni palette le sub-critiche si distinguano dal colore del marchio (Cantiere: arancio) e il percorso 2 dall'indaco (Indaco: magenta).
- **Non fare**: non legare i colori del Gantt alla palette, salvo `--dd`, `--dd-label` e `--summary`.
- **Verifica**: immagini delle cinque palette controllate; nessun testo parla di barre gialle.
- **Commit**: `Uniforma la palette funzionale e rende grigia la baseline`.

## T-20 Carattere dei titoli

- **Backlog**: IDE-06.
- **Obiettivo**: titoli e numeri grandi in Space Grotesk, incluso nell'app per l'uso offline.
- **Prima leggi**: `fonts/fonts.css`; in `css/app.css` la variabile `--f-d` e dove si usa.
- **File**: aggiungi i file `fonts/SpaceGrotesk-*.woff2` e `fonts/OFL-SpaceGrotesk.txt`; modifica `fonts/fonts.css`, `css/app.css`.
- **Passi**:
  1. Scarica il foglio di stile dei caratteri con un browser moderno come agente: `curl -s -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap"`.
  2. Dal testo ottenuto prendi i blocchi `@font-face` dei sottoinsiemi `latin` e `latin-ext`; scarica ogni file `.woff2` indicato e salvalo in `fonts/` con il nome `SpaceGrotesk-<peso>-<sottoinsieme>.woff2` (se lo stesso file serve due pesi, salvalo una volta sola con il nome `SpaceGrotesk-var-<sottoinsieme>.woff2`).
  3. In `fonts/fonts.css` aggiungi i blocchi `@font-face` con gli indirizzi locali, mantenendo `font-weight`, `unicode-range` e `font-display: swap` come nel testo scaricato.
  4. Scarica la licenza da `https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/OFL.txt` in `fonts/OFL-SpaceGrotesk.txt`.
  5. In `css/app.css` `--f-d` diventa `'Space Grotesk', 'Barlow Condensed', 'Arial Narrow', sans-serif`. Space Grotesk è più largo di Barlow Condensed: riduci la dimensione di `h1` da 36 a 32 px e di `.kpi .v` da 32 a 28 px, poi controlla le immagini.
  6. Barlow Condensed resta per le etichette maiuscole (`.ey`, intestazioni di tabella), che in tabelle strette devono restare compatte: usa per queste una nuova variabile `--f-c` con il valore di prima.
- **Non fare**: non caricare caratteri da internet a ogni avvio.
- **Verifica**: con la rete staccata (scheda Network, "Offline") i titoli restano in Space Grotesk; nessun titolo va a capo in modo diverso nelle immagini di `tools/out/`.
- **Commit**: `Aggiunge Space Grotesk per titoli e numeri`.

## T-21 Splash di avvio

- **Backlog**: IDE-07.
- **Obiettivo**: all'avvio compare la splash animata nei colori della palette scelta, finché l'app non è pronta.
- **Prima leggi**: mock, sezione Splash (stili `.splash`, `.anim` e animazioni `grow`, `draw`, `pop`, `up`, `prog`); `index.html` (blocco `.boot`).
- **File**: modifica `index.html`, `js/app.js`, `js/palettes.js`.
- **Passi**:
  1. In `index.html`, nel `<head>`, uno `<style>` con gli stili della splash del mock (fondo `--top`, testo `--top-fg`, barra di caricamento `--accent`) e uno `<script>` piccolo, prima dei fogli di stile, che:
     - legge `localStorage.getItem('meridian.palette')` (predefinita `meridiana`);
     - imposta solo le variabili che servono alla splash (`--top`, `--top-fg`, `--top-muted`, `--top-2`, `--accent`) da una piccola tabella con i valori delle cinque palette (copiati da [palette.md](../riferimenti/palette.md));
     - legge `localStorage.getItem('meridian.splash')`: se vale `'0'` aggiunge alla splash la classe `ferma` (niente animazione).
  2. Il blocco `.boot` diventa la splash: marchio a 136 px (stesso SVG di `M.Brand.mark`, scritto qui direttamente, con le classi `b1`, `b2`, `b3`, `ln`, `sun`), nome disegnato alto 54 px in bianco, "by <b>nautargo</b>", barra di caricamento, testo "Avvio di meridian", numero di versione in alto a destra. Classe `anim` per l'animazione.
  3. `@media (prefers-reduced-motion: reduce)`: nessuna animazione, splash ferma.
  4. In `js/app.js`, finito il primo disegno, la splash sfuma in 200 ms e viene tolta dal documento.
  5. In `js/palettes.js` `apply` salva anche `meridian.splash` (`'1'` o `'0'`) da `S.pref('splash')`.
  6. Il `<noscript>` resta, con il testo "meridian richiede JavaScript attivo."
- **Non fare**: non trattenere la splash quando l'app è pronta: dura solo il caricamento.
- **Verifica**: con la palette Indaco salvata, al riavvio la splash è indaco fin dal primo istante (scheda Performance, prime immagini); con "riduci animazioni" attivo nel sistema compare ferma.
- **Commit**: `Aggiunge la splash di avvio`.

**Fine della fase 2**: `python3 tools/build.py`, verifiche comuni, `node tools/palette.js`, commit `Fase 2: identità`.
