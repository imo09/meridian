# meridian 2.0 - copertura del backlog

Ogni voce della sezione 2 di [backlog.md](backlog.md) con i controlli che la verificano. Un controllo si scrive come `percorso#testo`: il file (dalla radice del repository) e il testo che vi si trova, cioè il nome del test in `tools/test/casi/`, il controllo di uno scenario in `tools/scenari/`, la misura o la regola di uno strumento in `tools/`, oppure la voce della prova a mano di T-90 nella scheda. `node tools/copertura.js` controlla che ogni codice abbia almeno un controllo e che ogni controllo citato esista.

Aggiornato al 22/12/2026.

| Codice | Controlli |
|---|---|
| BAS-01 | `tools/verifica.js#errori.length + ' errori'`; `tools/regole.js#violazioni`; `tools/test/run.js#superati` |
| BAS-02 | `tools/test/casi/02-migrazione.js#migrazione dallo schema 1`; `tools/test/casi/30-trasversali.js#il backup della 1.0 si ripristina e si migra` |
| BAS-03 | `tools/test/casi/03-archivio.js#salvataggio e lettura del database` |
| BAS-04 | `tools/test/casi/04-preferenze.js#preferenze distinte per utente`; `docs/v2/istruzioni/10-qualita-rilascio.md#due persone sullo stesso computer con utenti diversi` |
| BAS-05 | `tools/regole.js#R.colori`; `tools/contrasti.js#palette` |
| BAS-06 | `tools/test/casi/05-tasti.js#azione trovata dalla combinazione`; `tools/test/casi/30-trasversali.js#ogni scorciatoia si esegue almeno una volta` |
| BAS-07 | `tools/test/casi/06-indirizzi.js#lettura di un indirizzo completo`; `tools/scenari/02-giornata.js#Ctrl+F trova` |
| BAS-08 | `tools/prestazioni.js#Selezione di un`; `tools/prestazioni.js#Cambio di Focus` |
| BAS-09 | `tools/test/casi/07-registro.js#modifica della durata registrata`; `tools/scenari/02-giornata.js#una immissione per la modifica della cella` |
| BAS-10 | `tools/test/casi/08-trasferimento.js#esporta e reimporta il progetto attivo`; `tools/test/casi/30-trasversali.js#file di progetto e PDF con i dati reimportati` |
| BAS-11 | `tools/test/casi/32-protezione.js#senza backup e con una modifica` |
| IDE-01 | `tools/regole.js#R.minuscole` |
| IDE-02 | `tools/regole.js#R.software` |
| IDE-03 | `tools/icone.js#`; `docs/v2/istruzioni/10-qualita-rilascio.md#splash, logo` |
| IDE-04 | `tools/palette.js#PALETTE`; `tools/test/casi/30-trasversali.js#le cinque palette e i due lessici non cambiano nessun numero` |
| IDE-05 | `tools/contrasti.js#palette` |
| IDE-06 | `docs/v2/istruzioni/10-qualita-rilascio.md#uso senza connessione dell'app installata, compresi PDF e caratteri` |
| IDE-07 | `docs/v2/istruzioni/10-qualita-rilascio.md#splash, logo` |
| NAV-01 | `tools/test/casi/30-trasversali.js#ogni pagina e sottopagina si apre senza errori`; `tools/verifica.js#pagine` |
| NAV-02 | `tools/test/casi/30-trasversali.js#ogni pagina e sottopagina si apre senza errori` |
| NAV-03 | `tools/test/casi/30-trasversali.js#ogni scorciatoia si esegue almeno una volta` |
| NAV-04 | `tools/verifica.js#pagine`; `docs/v2/istruzioni/10-qualita-rilascio.md#avvio, palette, pannelli, finestra separata, stampe` |
| NAV-05 | `tools/scenari/02-giornata.js#anteprima confermata con F9` |
| NAV-06 | `tools/scenari/03-mese.js#approvato dalla campanella e applicato` |
| PAN-01 | `tools/test/casi/09-pannelli.js#registrazione e aggancio di un pannello` |
| PAN-02 | `tools/test/casi/09-pannelli.js#apertura, disegno e chiusura`; `tools/scenari/04-software.js#curva della risorsa modificata a mano dai cursori` |
| PAN-03 | `docs/v2/istruzioni/10-qualita-rilascio.md#avvio, palette, pannelli, finestra separata, stampe` |
| PAN-04 | `tools/scenari/02-giornata.js#Cronologia con le ultime azioni` |
| IMP-01 | `tools/test/casi/30-trasversali.js#ogni pagina e sottopagina si apre senza errori` |
| IMP-02 | `tools/scenari/01-villetta.js#percorso guidato`; `tools/scenari.js#expert` |
| CRO-01 | `tools/scenari/02-giornata.js#Indietro torna al Gantt`; `tools/scenari/02-giornata.js#Avanti torna a Costi e ricavi` |
| CRO-02 | `tools/test/casi/10-annulla.js#tre modifiche e tre Annulla`; `tools/test/casi/30-trasversali.js#20 modifiche diverse e 20 Annulla` |
| CRO-03 | `tools/scenari/02-giornata.js#Cronologia con le ultime azioni`; `tools/test/casi/30-trasversali.js#la Cronologia ha 40 immissioni` |
| CRO-04 | `tools/scenari/02-giornata.js#anteprima confermata con F9`; `tools/scenari/03-mese.js#copia datata` |
| RIC-01 | `tools/scenari/02-giornata.js#Ctrl+F trova`; `tools/prestazioni.js#Ricerca` |
| RIC-02 | `tools/test/casi/30-trasversali.js#ogni scorciatoia si esegue almeno una volta` |
| FOC-01 | `tools/test/casi/11-focus.js#il Focus Percorso critico restituisce le attività critiche` |
| FOC-02 | `tools/scenari/02-giornata.js#Focus Impianti`; `tools/test/casi/11-focus.js#bozza, Focus attivo e conversione dei layout` |
| FOC-03 | `tools/verifica.js#1280x720`; `tools/scenari/02-giornata.js#il selettore mostra il Focus Impianti` |
| MEN-01 | `tools/test/casi/30-trasversali.js#ogni voce di menu contestuale si esegue senza errori`; `tools/scenari/02-giornata.js#sospensione con ripresa` |
| MEN-02 | `tools/scenari/02-giornata.js#porta la voce` |
| LES-01 | `tools/test/casi/12-lessico.js#ogni termine ha le due forme nei due lessici` |
| LES-02 | `tools/scenari/01-villetta.js#lessico costruzioni nelle etichette`; `tools/scenari/04-software.js#lessico project management nelle etichette` |
| GAN-01 | `tools/scenari/01-villetta.js#legami creati trascinando le barre`; `docs/v2/istruzioni/10-qualita-rilascio.md#gesti con il dito` |
| GAN-02 | `tools/scenari/01-villetta.js#legami creati trascinando le barre` |
| GAN-03 | `tools/scenari/02-giornata.js#gesto sposta` |
| GAN-04 | `docs/v2/istruzioni/10-qualita-rilascio.md#gesti con il dito`; `tools/test/casi/30-trasversali.js#ogni voce di menu contestuale si esegue senza errori` |
| GAN-05 | `tools/test/casi/13-sospensione.js#sospensione: il rimanente non riparte prima della ripresa`; `tools/test/casi/13-sospensione.js#Dividi` |
| GAN-06 | `tools/test/casi/04-preferenze.js#chiavi mancanti completate con i predefiniti` |
| GAN-07 | `tools/test/casi/30-trasversali.js#ogni voce di menu contestuale si esegue senza errori` |
| GAN-08 | `tools/test/casi/30-trasversali.js#ogni scorciatoia si esegue almeno una volta` |
| TAB-01 | `tools/test/casi/14-celle.js#durata da cella`; `tools/test/casi/14-celle.js#Predecessori scritti come testo creano il legame` |
| TAB-02 | `tools/scenari/01-villetta.js#riga rapida`; `tools/scenari/02-giornata.js#Ctrl+F2 collega` |
| TAB-03 | `tools/test/casi/30-trasversali.js#ogni voce di menu contestuale si esegue senza errori`; `tools/verifica.js#1280x720` |
| TAB-04 | `tools/test/casi/28-intervallo.js#sei durate copiate`; `tools/scenari/02-giornata.js#intervallo copiato con i numeri nel formato atteso` |
| TAB-05 | `tools/test/casi/29-barra-stato.js#tre durate selezionate`; `tools/scenari/02-giornata.js#Somma nella barra di stato` |
| VEL-01 | `tools/prestazioni.js#Scorrimento del Gantt` |
| VEL-02 | `docs/v2/verifica-immediatezza.md#` |
| VEL-03 | `tools/prestazioni.js#F9 (S.f9)` |
| CUR-01 | `tools/test/casi/25-curve.js#ogni preset` |
| CUR-02 | `tools/scenari/04-software.js#curva della risorsa modificata a mano dai cursori` |
| CUR-03 | `tools/test/casi/25-curve.js#cambiare curva non cambia il totale`; `tools/scenari/05-convegno.js#acconto del 30%` |
| RIV-01 | `tools/test/casi/15-prezzi.js#incollare tre righe crea tre voci`; `tools/scenari/01-villetta.js#elenco prezzi di 15 voci` |
| RIV-02 | `tools/test/casi/16-ricavi.js#riga da 100 unità`; `tools/scenari/05-convegno.js#produzione dalle iscrizioni` |
| RIV-03 | `tools/test/casi/16-ricavi.js#con righe di ricavo`; `tools/test/casi/26-riferimento.js#Ricavi totali` |
| RIV-04 | `tools/test/casi/30-trasversali.js#cash flow`; `tools/scenari/05-convegno.js#catering tutto nel periodo` |
| RIS-01 | `tools/test/casi/17-issue.js#un rischio si chiude, sparisce dagli aperti e si riapre` |
| RIS-02 | `tools/test/casi/18-rischi.js#la finestra di modifica salva acceso, impatti e probabilità`; `tools/test/casi/26-riferimento.js#Risultato con opportunità e rischi` |
| RIS-03 | `tools/scenari/04-software.js#what-if: il programma corrente non cambia`; `tools/scenari/04-software.js#progetto di studio creato` |
| RIS-04 | `tools/test/casi/17-issue.js#eliminare I-014`; `tools/test/casi/30-trasversali.js#ogni pagina e sottopagina si apre senza errori` |
| RIS-05 | `tools/scenari/05-convegno.js#rapporto con risultato di commessa ed Earned Value` |
| STA-01 | `tools/test/casi/22-pdf-dati.js#un PDF di una pagina` |
| STA-02 | `tools/test/casi/19-modelli.js#i campi automatici si sostituiscono con i valori` |
| STA-03 | `tools/test/casi/30-trasversali.js#ogni pacchetto di stampa produce un PDF con almeno una pagina` |
| STA-04 | `tools/test/casi/20-impaginazione.js#una riga di gruppo non resta sola`; `tools/scenari/03-mese.js#numero di pagine atteso` |
| STA-05 | `tools/scenari/05-convegno.js#PDF del rapporto con almeno due pagine` |
| STA-06 | `tools/test/casi/21-pacchetti.js#restore riporta un predefinito`; `tools/scenari/03-mese.js#PDF del report mensile` |
| STA-07 | `tools/test/casi/22-pdf-dati.js#si rilegge e si reimporta`; `tools/scenari/03-mese.js#progetto reimportato con la stessa fine e gli stessi totali` |
| STA-08 | `docs/v2/istruzioni/10-qualita-rilascio.md#Excel su computer` |
| ASS-01 | `tools/test/casi/31-assistente.js#con noCosts nessun importo del progetto compare` |
| ASS-02 | `tools/test/casi/30-trasversali.js#ogni pagina e sottopagina si apre senza errori`; `docs/v2/istruzioni/10-qualita-rilascio.md#Assistente IA: un giro vero` |
| ASS-03 | `tools/test/casi/31-assistente.js#avanzamento su A1020 con una sola immissione di origine assistente`; `tools/scenari/03-mese.js#tre attività aggiornate dal file dell` |
| GUI-01 | `tools/test/casi/23-ancore.js#ancore della guida` |
| GUI-02 | `tools/test/casi/23-ancore.js#un paragrafo per ogni modulo e sottopagina` |
| GUI-03 | `tools/test/casi/23-ancore.js#una voce del glossario per ogni chiave del lessico` |
| GUI-04 | `tools/scenari/03-mese.js#info rapida di` |
| GUI-05 | `tools/test/casi/23-ancore.js#ancore della guida` |
| APP-01 | `tools/scenari/01-villetta.js#percorso guidato` |
| APP-02 | `tools/scenari/01-villetta.js#benvenuto del primo avvio`; `tools/scenari/01-villetta.js#percorso guidato` |
| APP-03 | `tools/scenari/03-mese.js#periodo di settembre storicizzato`; `tools/scenari/03-mese.js#info rapida di` |
| QUA-01 | `tools/contrasti.js#palette`; `docs/v2/istruzioni/10-qualita-rilascio.md#Safari su iPad` |
| QUA-02 | `tools/test/casi/24-motore.js#motore: catena FS`; `tools/test/casi/26-riferimento.js#riferimento: ` |
| QUA-03 | `docs/v2/istruzioni/10-qualita-rilascio.md#M.VERSION` |
| QUA-04 | `docs/v2/istruzioni/10-qualita-rilascio.md#T-90 Verifiche su dispositivi e programmi reali` |
| QUA-05 | `tools/test/casi/26-riferimento.js#Fine del progetto 19/02/27` |
| QUA-06 | `tools/test/casi/27-collaudo.js#due costruzioni danno lo stesso JSON` |
| QUA-07 | `tools/scenari.js#scenari` |
| QUA-08 | `tools/copertura.js#codici del backlog`; `tools/collaudo.js#copertura`; `tools/test/casi/30-trasversali.js#trasversali` |
| QUA-09 | `docs/v2/istruzioni/10-qualita-rilascio.md#Avviso di nuova versione` |
| MOB-01 | `tools/verifica.js#telefono`; `docs/v2/istruzioni/10-qualita-rilascio.md#telefono e tablet: i punti di T-103` |
| MOB-02 | `tools/test/casi/33-scambio-campo.js#una seconda importazione dello stesso file non crea doppioni`; `docs/v2/istruzioni/10-qualita-rilascio.md#lo scambio con il computer di T-108` |
| REV-01 | `tools/test/casi/35-permessi.js#con una baseline aperta il motivo è la baseline`; `tools/test/casi/35-permessi.js#la pillola della barra superiore dice lo stato` |
| REV-02 | `tools/test/casi/35-permessi.js#i dati comuni restano modificabili`; `tools/test/casi/35-permessi.js#il ruolo Sola lettura blocca per ruolo` |
| REV-03 | `tools/verifica.js#comandi al tocco accesi senza tocco`; `tools/verifica.js#comandi al tocco spenti con il tocco` |
| REV-04 | `tools/test/casi/10-annulla.js#Annulla dopo una nuova attività toglie la selezione`; `tools/test/casi/16-ricavi.js#la tabella vuota dei ricavi non mostra codice`; `tools/disposizione.js#markup`; `tools/clic.js#clic` |
| REV-05 | `tools/disposizione.js#scorrimento`; `docs/v2/verifiche-reali.md#Programma con una sola barra verticale` |
| REV-06 | `tools/disposizione.js#distanze`; `tools/scenari/02-giornata.js#il selettore mostra il Focus Impianti` |
| REV-07 | `tools/test/casi/14-celle.js#data scritta in Inizio: vincolo SNET con quella data`; `tools/test/casi/14-celle.js#data scritta in Fine: cambia la durata` |
| REV-08 | `tools/disposizione.js#altezze`; `tools/disposizione.js#distanze`; `tools/disposizione.js#campi` |
| REV-09 | `tools/disposizione.js#barra` |
| REV-10 | `tools/disposizione.js#attaccati`; `tools/verifica.js#titolo di pagina` |
| REV-11 | `tools/disposizione.js#tagliati`; `tools/disposizione.js#larghe` |
| REV-12 | `tools/disposizione.js#altezze`; `tools/disposizione.js#larghe`; `tools/verifica.js#pagine` |
| REV-13 | `tools/test/casi/27-collaudo.js#la villetta ha almeno 20 attività`; `docs/v2/verifiche-reali.md#Galleria degli esempi` |
| REV-14 | `tools/test/casi/36-elimina.js#una copia BKG toglie un solo progetto`; `tools/test/casi/36-elimina.js#un programma corrente con i figli`; `docs/v2/verifiche-reali.md#eliminazione di un progetto con il codice` |
| REV-15 | `tools/verifica.js#tabella e Gantt non alla stessa altezza`; `tools/verifica.js#stretta`; `tools/test/casi/30-trasversali.js#testo scritto e Invio immediato` |
| REV-16 | `tools/collaudo.js#node tools/disposizione.js --obbligatorio`; `tools/collaudo.js#node tools/clic.js --obbligatorio` |
| REV-17 | `tools/disposizione.js#['testi', 'segnaposto, valori, voci scelte nei menu e scritte`; `tools/collaudo.js#node tools/disposizione.js --obbligatorio` |
| REV-18 | `tools/regole.js#RE_ARTICOLI`; `tools/disposizione.js#const LESSICI = `; `tools/collaudo.js#node tools/disposizione.js --obbligatorio` |
| COR-01 | `tools/scenari/06-tastiera.js#Inserimento: 15/11/2026 scritta con la tastiera`; `tools/scenari/06-tastiera.js#data scritta a metà` |
| COR-02 | `tools/scenari/06-tastiera.js#dopo Invio il cursore resta sulla data`; `tools/scenari/06-tastiera.js#Tab va alla cella a destra` |
| COR-03 | `tools/scenari/06-tastiera.js#senza ripresa un avviso la chiede` |
| COR-04 | `tools/scenari/07-gantt.js#Invio dalla ricerca: la barra è in vista`; `tools/scenari/07-gantt.js#la scala del tempo resta dove era` |
| COR-05 | `tools/scenari/07-gantt.js#il menu sta nello schermo`; `tools/scenari/07-gantt.js#voce si raggiunge con la rotella` |
| COR-06 | `tools/scenari/07-gantt.js#il riquadro Visualizza si chiude` |
| COR-07 | `tools/scenari/07-gantt.js#le attività nuove restano in fondo al gruppo`; `tools/scenari/07-gantt.js#dopo una fine lavori la riga rapida non lega` |
| COR-08 | `tools/scenari/07-gantt.js#ID e Nome fermi scorrendo di lato` |
| COR-09 | `tools/scenari/07-gantt.js#la freccia Avanti si vede quando serve` |
| COR-10 | `tools/scenari/07-gantt.js#avviso mostra i legami nascosti` |
| COR-11 | `tools/scenari/08-pagine.js#una pagina nuova si apre dall`; `tools/scenari/08-pagine.js#Indietro riprende il punto` |
| COR-12 | `tools/scenari/08-pagine.js#al massimo tre avvisi, senza doppioni`; `tools/scenari/08-pagine.js#un Annulla superato sparisce`; `tools/scenari/08-pagine.js#con una finestra aperta un solo avviso` |
| COR-13 | `tools/scenari/08-pagine.js#un\'attività non apre i Dettagli`; `tools/scenari/08-pagine.js#aperti, restano aperti`; `tools/scenari/08-pagine.js#nei Dettagli nessuna scheda scorre di lato` |
| COR-14 | `tools/scenari/08-pagine.js#: dentro lo schermo`; `tools/scenari/08-pagine.js#chiusa la finestra separata il pannello torna qui` |
| COR-15 | `tools/scenari/08-pagine.js#tabelle intere a ` |
| COR-16 | `tools/test/casi/15-prezzi.js#incolla prezzi: la voce con il prezzo errato entra senza prezzo` |
| COR-17 | `tools/test/casi/16-ricavi.js#righe per una parte del contratto: il resto è da ripartire` |
| COR-18 | `tools/scenari/09-grafici.js#grafico stampato con linea della data` |
| COR-19 | `tools/scenari/09-grafici.js#testi dei grafici di almeno 10 px` |
| COR-20 | `tools/scenari/09-grafici.js#costi per mese senza scritte sopra le barre` |
| COR-21 | `tools/scenari/09-grafici.js#elementi applicati` |
| COR-22 | `tools/scenari/10-testi.js#termini tradotti`; `tools/scenari/10-testi.js#Cash flow: frase corretta`; `tools/scenari/10-testi.js#tabelle intere anche con i termini lunghi` |
| COR-23 | `tools/scenari/10-testi.js#singolare e plurale`; `tools/scenari/10-testi.js#spostamento di un nodo con il codice`; `tools/scenari/10-testi.js#messaggio di F9 senza` |
| COR-24 | `tools/scenari/10-testi.js#parole degli scostamenti`; `tools/scenari/10-testi.js#Schedulazione: ritardo e più tardi scritti` |
| COR-25 | `tools/scenari/10-testi.js#un passo già fatto non salta da solo`; `tools/scenari/10-testi.js#un passo già fatto si chiude continuando a lavorare` |
| COR-26 | `tools/scenari/10-testi.js#eliminato l\'esempio: nodo, calendari e risorse come prima` |
| COR-27 | `tools/test/casi/37-scambio-programmi.js#XER: la tabella PROJECT ha i campi`; `tools/test/casi/37-scambio-programmi.js#XER: unità rimanenti diviso ritmo` |
| COR-28 | `tools/test/casi/37-scambio-programmi.js#PMXML: ore e festività del calendario` |
| COR-29 | `tools/test/casi/37-scambio-programmi.js#MSPDI: riga del progetto, campi di ogni attività` |
| COR-30 | `tools/test/casi/37-scambio-programmi.js#MSPDI di un altro programma: data di stato al mattino` |
| COR-31 | `tools/test/casi/37-scambio-programmi.js#Excel: prezzi, quantità e importi interi` |
| COR-32 | `tools/scenari/11-prove-windows.js#dopo la data di ripresa il pannello resta dov\'era` |
| COR-33 | `tools/scenari/11-prove-windows.js#il vuoto va dal 15/10/26 al 09/11/26` |
| COR-34 | `tools/test/casi/37-scambio-programmi.js#lessico Costruzioni: ruoli al maschile`; `tools/scenari/11-prove-windows.js#finestra Nuova commessa` |
| COR-35 | `tools/scenari/11-prove-windows.js#etichette dei legami sopra i nodi` |
| COR-36 | `tools/scenari/11-prove-windows.js#senza lettore PDF: messaggio e pulsante Scarica` |
