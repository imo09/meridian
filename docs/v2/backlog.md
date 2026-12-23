# meridian 2.0 - backlog completo

Decisioni prese, voci della versione 2.0 e voci rinviate. Ogni voce ha un codice stabile (es. `IDE-03`), una priorità (Alta, Media, Bassa) e i task che la realizzano (`T-xx`, in [istruzioni/](istruzioni/)). I numeri tra parentesi "vecchio n" rimandano al [backlog della 1.0](../backlog.md).

Aggiornato al 21/12/2026.

## 1. Decisioni prese

- **D-01 Identità**: marchio Meridiana (barre di Gantt tagliate dalla barra della data date con il sole) predefinito; chiude vecchio 7.
- **D-02 Palette**: cinque palette nelle impostazioni (Meridiana predefinita, Terracotta, Petrolio, Cantiere, Indaco), stesso marchio; la barra e il sole del logo prendono l'accento della palette.
- **D-03 Nomi**: meridian sempre minuscolo; **nautargo** sempre minuscolo e in grassetto, "by" in carattere normale; vale per app, guida, stampe, file esportati e documenti del repository.
- **D-04 Nome disegnato**: Space Grotesk Bold con le due "i" ridisegnate (gambo arrotondato e sole staccato), stesso colore delle altre lettere.
- **D-05 Versione**: 2.0.
- **D-06 Navigazione**: per compiti, in tre riquadri (Lavori, Progetto aperto, Configurazione) più Preferiti; il modulo di aggiornamento si chiama Avanzamento.
- **D-07 Riordino**: le voci si riordinano solo dentro il proprio riquadro; il riquadro Preferiti, in cima, accoglie qualsiasi pagina o sottopagina.
- **D-08 Focus**: le viste salvate si chiamano Focus (filtro, gruppi, colonne, scala del tempo, opzioni del Gantt); sostituiscono filtri rapidi e menu Layout.
- **D-09 Scorciatoie**: Ctrl+F per la ricerca; combinazioni abituali, senza citarne l'origine; tutte personalizzabili e raggruppate nelle impostazioni.
- **D-10 Altri software**: nessun riferimento ad altri software nell'app e nella guida. In Scambio dati restano tutti i formati, con i loro nomi tecnici (XER, PMXML, MSPDI). I termini si possono adattare per spiegare meglio un concetto.
- **D-11 Pannelli**: agganciabili a destra, in basso, in finestra nella pagina o in una finestra separata del browser (già nella 2.0); con puntina per fissarli e chiusura a tendina.
- **D-12 Navigazione e immissioni**: Indietro e Avanti separati da Annulla e Ripeti, più la Cronologia delle immissioni.
- **D-13 Gesti**: trascinando su un'altra barra si lega fine-inizio, sulla stessa riga si sposta con un vincolo "Inizio non prima del"; le alternative si scelgono nelle impostazioni.
- **D-14 Attività iniziate**: trascinare la parte rimanente le sospende e fissa la ripresa (una sola riga, con l'interruzione visibile nella barra), come comportamento predefinito; il comando "Dividi attività" crea una nuova riga legata, per chi la preferisce. Vedi `GAN-05`.
- **D-15 Clic destro**: menu contestuale su ogni oggetto, con "Apri in..." verso le altre schermate, dove l'oggetto viene selezionato ed evidenziato.
- **D-16 Lessico**: project management (termini PMI), costruzioni, oppure personalizzato voce per voce; di base vale per progetto. Nel lessico costruzioni restano "Attività" e "Lag"; lo scorrimento sostituisce il "margine" per i tempi. I termini si cambiano progetto per progetto dalle impostazioni.
- **D-17 Ricavi**: ricavi voce per voce da un elenco prezzi contrattuale; la Produzione (SIL) si calcola sui ricavi; chiude vecchio 4 con l'opzione (a).
- **D-18 Guida**: solo manuale d'uso di meridian, con i concetti nel glossario; nessun riferimento al corso o ad altri software.
- **D-19 Issue e rischi**: si eliminano e si chiudono; impatti in giorni e in euro con interruttore acceso e spento; i tempi si valutano solo in un'anteprima a parte, che può diventare un progetto di studio (what-if, claim).
- **D-20 Risultato di commessa**: ricavi totali, costi, risultato, opportunità, rischi, risultato con opportunità e rischi.
- **D-21 Stampe**: centro stampe con selezione multipla, unico PDF o file separati, pacchetti predefiniti salvabili, modificabili e duplicabili; formato carta e orientamento; PDF di base, export Excel dove serve; intestazione e piè di pagina formattabili con campi e immagini.
- **D-22 PDF reimportabili**: un PDF può contenere i dati del progetto come allegato e meridian lo reimporta come un file di dati, da Scambio dati come gli altri formati. Includere i dati è una scelta visibile a ogni stampa, ricordata per pacchetto (la prima volta spenta, perché il PDF porterebbe con sé anche i costi).
- **D-23 Apprendimento guidato**: proposto al primo avvio e disponibile dalle impostazioni, con due percorsi: primo piano da zero e aggiornamento mensile.
- **D-24 Immediatezza e velocità**: regola di progetto per ogni schermata (sezione VEL).
- **D-25 Palette funzionale**: i colori con un significato nel Gantt non cambiano con la palette; la baseline diventa grigia.
- **D-26 Curve previsionali**: per risorse, costi e ricavi la distribuzione nel tempo si sceglie tra preset (costante predefinita, lineari, parabolica, iperboliche, a S, trapezoidali e altre realistiche) e si modella a mano con cursori trascinabili, vedendo i valori per periodo cambiare in tempo reale; sul totale finché l'attività non è iniziata, sul residuo quando è in corso.
- **D-27 Risultato di commessa**: oltre al prospetto, il grafico con le curve dell'Earned Value (PV, EV, AC e previsione a finire).
- **D-28 Collaudo obbligatorio**: prima del rilascio un collaudo unico controlla tutte le funzioni su cinque progetti (riferimento calcolato a mano, Villetta bifamiliare, Polo scolastico, Piattaforma gestionale web, Convegno nazionale) più quello da 3.000 attività; con un solo controllo fallito non si rilascia.
- **D-29 Lavoro a blocchi**: lo sviluppo procede per blocchi, uno per sessione, definiti in [blocchi.md](blocchi.md).
- **D-30 Barra di stato e calcoli**: una riga sottile fissa in fondo, presente in ogni schermata; con più celle selezionate mostra conteggio, somma, media, minimo e massimo, e per le date i giorni di calendario e lavorativi; altre operazioni (differenza, prodotto, rapporto, variazione) dal menu della barra e un campo di calcolo libero tra numeri e tra date; ogni risultato si copia con un clic e si incolla nelle celle o altrove.
- **D-31 Assistente IA**: meridian prepara prompt specifici e un estratto dei dati da passare a un assistente di intelligenza artificiale scelto da chi usa l'app, e reimporta la risposta in un formato dichiarato, sempre con anteprima e annullabile. L'app non si collega a nessun servizio e non chiede chiavi: i dati escono solo con una copia fatta dall'utente. Nessun nome di prodotti o fornitori. La regola sul non citare strumenti di intelligenza artificiale riguarda come si scrive il codice, non questa funzione.
- **D-32 Celle come un foglio**: nella tabella del Programma (e nelle altre tabelle) si selezionano intervalli di celle, si copiano verso Excel e si incollano; ogni colonna è dichiarata modificabile o in sola lettura con il motivo.
- **D-33 Programma compatto**: i comandi del Programma stanno in una sola riga di pulsanti piccoli; la ricerca è solo quella della barra superiore; Focus e Percorsi critici sono due righe distinte, chiuse quando si apre la pagina ed espandibili; l'intestazione grande della pagina sparisce, per dare spazio al Gantt.
- **D-34 Telefono e tablet**: la revisione si fa per ultima, su ipotesi scritte nella scheda T-103. Confermate il 21/12/2026: soglia del telefono a 700 px, Gantt in orizzontale in sola lettura sul telefono, gesti sul tablet con tocco prolungato di 300 ms e movimento, scambio dei dati tra telefono e computer con un file (T-108), attenzione alla leggibilità dei dati e all'ordine dell'interfaccia.

## 2. Voci della 2.0

### BAS - Basi tecniche

- **BAS-01** Strumenti di verifica automatica (errori in console, regole di testo) e di test nel browser. Alta. T-01, T-02, T-03.
- **BAS-02** Migrazione dello schema dei dati da 1 a 2, con i nuovi campi e i valori predefiniti. Alta. T-04.
- **BAS-03** Archivio in IndexedDB con sincronizzazione tra schede; immagini e foto in un archivio dedicato (vecchio 41, 45). Alta. T-05.
- **BAS-04** Preferenze per utente (palette, disposizione, scorciatoie, gesti, guida, Focus personali). Alta. T-06.
- **BAS-05** Colori in variabili CSS, anche quelli scritti nei file JS. Alta. T-07, T-08.
- **BAS-06** Gestore unico delle scorciatoie. Alta. T-09.
- **BAS-07** Indirizzi profondi (modulo, sottopagina, oggetto selezionato). Alta. T-10.
- **BAS-08** Ridisegno di una sola regione della pagina e selezione senza ridisegno completo. Alta. T-11.
- **BAS-09** Registro delle immissioni in ogni modifica (vecchio 10). Alta. T-12.
- **BAS-11** Archiviazione persistente richiesta al browser, spazio usato visibile, promemoria di backup. Alta. T-105.
- **BAS-10** Esportazione e importazione di un singolo progetto (vecchio 47), usate anche dai PDF reimportabili. Media. T-13.

### IDE - Identità

- **IDE-01** meridian minuscolo e **nautargo** in grassetto minuscolo ovunque. Alta. T-14.
- **IDE-02** Nessun riferimento ad altri software; nomi tecnici dei formati in Scambio dati. Alta. T-15.
- **IDE-03** Nuovo logo e nome disegnato in barra superiore, telefono, stampe, icone. Alta. T-16, T-17.
- **IDE-04** Cinque palette, colore del browser e favicon che seguono la palette. Alta. T-18.
- **IDE-05** Palette funzionale comune, baseline grigia, adattamenti per palette. Alta. T-19.
- **IDE-06** Carattere Space Grotesk per titoli e nome. Media. T-20.
- **IDE-07** Splash di avvio animato, senza lampo di colori sbagliati. Media. T-21.

### NAV - Navigazione e disposizione

- **NAV-01** Barra laterale in tre riquadri con le nuove voci. Alta. T-22.
- **NAV-02** Sottopagine a fisarmonica al posto delle schede dei moduli. Alta. T-23.
- **NAV-03** Riordino delle voci dentro il riquadro e riquadro Preferiti. Media. T-24.
- **NAV-04** Barra laterale ridimensionabile, comprimibile a tendina. Alta. T-25.
- **NAV-05** Barra superiore nuova, un solo pulsante Schedula. Media. T-30.
- **NAV-06** Notifiche e approvazioni dalla campanella. Media. T-31.

### PAN - Pannelli

- **PAN-01** Gestore dei pannelli: destra, basso, finestra, puntina, tendina, dimensioni ricordate. Alta. T-26.
- **PAN-02** Pannello dettagli con 5 schede e colonne affiancate in basso. Alta. T-27.
- **PAN-03** Finestra separata del browser sincronizzata. Media. T-28.
- **PAN-04** Pannelli Schedulazione, Cronologia e Guida nel gestore. Media. T-29, T-35, T-80.

### IMP - Impostazioni

- **IMP-01** Pagina Impostazioni personali (Aspetto, Interfaccia, Scorciatoie, Gesti, Guida, Lessico) e "Calcolo e regole" in Amministrazione. Alta. T-32.
- **IMP-02** Base ed Esperto più netti (vecchio 53). Media. T-32.

### CRO - Indietro, Annulla, Cronologia, versioni

- **CRO-01** Indietro e Avanti tra le schermate. Alta. T-33.
- **CRO-02** Annulla e Ripeti a più livelli con il nome dell'azione (vecchio 15). Alta. T-34.
- **CRO-03** Pannello Cronologia delle immissioni con filtri, Vai, Annulla fino a qui, export (vecchio 10, 11). Alta. T-35.
- **CRO-04** Versioni con istantanea completa, ripristino come copia, nota obbligatoria opzionale (vecchio 13, 14, 16). Media. T-36.

### RIC - Ricerca

- **RIC-01** Ricerca unica con Ctrl+F su attività, tavole, risorse, Focus, pagine e comandi (vecchio 56). Alta. T-37.
- **RIC-02** Vai a (Ctrl+G) e Trova e sostituisci (Ctrl+H). Media. T-38.

### FOC - Focus

- **FOC-01** Modello dei Focus e Focus predefiniti (vecchio 17, 19). Alta. T-39.
- **FOC-02** Barra dei Focus, salva, modifica, duplica, elimina, riordina, ambito, Alt+1...9 (vecchio 18). Alta. T-40.
- **FOC-03** Programma compatto: una riga di comandi piccoli, righe Focus e Percorsi critici chiuse ed espandibili, ricerca solo in alto, niente intestazione grande. Alta. T-104.

### MEN - Menu contestuali e collegamenti

- **MEN-01** Menu contestuale comune (clic destro, Maiusc+F10, tocco prolungato). Alta. T-41.
- **MEN-02** "Apri in..." con selezione ed evidenziazione nella schermata di arrivo; numeri e KPI cliccabili. Alta. T-42, T-43.

### LES - Lessico

- **LES-01** Registro dei termini con etichette project management e costruzioni. Alta. T-44.
- **LES-02** Lessico per progetto, personalizzabile voce per voce, applicato a tutte le etichette, esportazioni e stampe. Alta. T-44, T-45.

### GAN - Gantt e reticolo

- **GAN-01** Motore dei gesti (mouse, penna, dito), senza ridisegno durante il gesto. Alta. T-46.
- **GAN-02** Gesto lega (vecchio 31). Alta. T-47.
- **GAN-03** Gesto sposta con vincolo. Alta. T-48.
- **GAN-04** Bordo destro per la durata, nuova attività disegnata, avanzamento trascinando. Media. T-49.
- **GAN-05** Sospensione e ripresa delle attività iniziate; comando Dividi attività. Media. T-50.
- **GAN-06** Impostazioni dei gesti. Media. T-51.
- **GAN-07** Menu contestuali del Gantt (barra, legame, area, scala del tempo, colonne) e del reticolo (nodo, fondo); stile delle barre (vecchio 20). Alta. T-52.
- **GAN-08** Doppio clic, scheda al passaggio del mouse, zoom e panoramica, avvisi sulla riga, trascinamento delle righe sui gruppi. Media. T-53.

### TAB - Tabella

- **TAB-01** Modifica nelle celle e colonna Predecessori scrivibile (vecchio 30). Alta. T-54.
- **TAB-02** Riga di inserimento rapido, Ctrl+D, selezione multipla con barra azioni, Ctrl+F2. Alta. T-55.
- **TAB-03** Intestazioni di colonna attive, divisore tabella e Gantt ricordato. Alta. T-56.
- **TAB-04** Intervalli di celle selezionabili, copia verso Excel e incolla sulle celle modificabili; ogni colonna modificabile o in sola lettura con il motivo. Alta. T-98.
- **TAB-05** Barra di stato fissa con i calcoli sulla selezione, campo di calcolo tra numeri e tra date, risultato copiabile. Alta. T-99.

### VEL - Immediatezza e velocità

- **VEL-01** Solo righe visibili in tabella e Gantt (vecchio 52). Alta. T-57.
- **VEL-02** Regole di immediatezza: niente conferme per azioni annullabili, modifica sul posto, ultima scelta ricordata. Alta. T-58, T-85.
- **VEL-03** Obiettivi misurati con un progetto di prova da 3.000 attività. Alta. T-86.

### CUR - Curve previsionali

- **CUR-01** Libreria delle curve: preset con formule, curve personalizzate, quote concentrate a inizio e fine, distribuzione sui giorni lavorativi. Alta. T-91.
- **CUR-02** Editor della curva con cursori trascinabili e tabella dei valori per periodo aggiornata in tempo reale, con celle modificabili. Alta. T-92.
- **CUR-03** Curva previsionale per attività, assegnazioni di risorse, righe di costo e di ricavo, sul totale o sul residuo; libreria in Struttura. Alta. T-93, T-60.

### RIV - Ricavi e produzione

- **RIV-01** Elenco prezzi contrattuale, importabile da Excel (vecchio 4, 36). Alta. T-59.
- **RIV-02** Righe di ricavo per attività, produzione (SIL) a quantità o a percentuale. Alta. T-60.
- **RIV-03** Calcoli di ricavi, produzione programmata, margine, aggregazioni, varianti. Alta. T-61.
- **RIV-04** Modulo Costi e ricavi: sintesi, ricavi e SIL, cash flow in entrata e in uscita. Alta. T-62.

### RIS - Issue e rischi

- **RIS-01** Eliminare, chiudere e riaprire issue e rischi; le soglie non ricreano gli issue chiusi. Alta. T-63.
- **RIS-02** Impatti in giorni e in euro, probabilità, interruttore acceso e spento, valore atteso, riserva nel costo a finire. Alta. T-64.
- **RIS-03** Anteprima what-if dei tempi, separata, e progetto di studio con le assunzioni (vecchio 35 in parte). Media. T-65.
- **RIS-04** Registro di issue e rischi come sottopagina con tutte le funzioni. Alta. T-66.
- **RIS-05** Rapporto risultato di commessa, con il grafico delle curve dell'Earned Value. Alta. T-67.

### STA - Stampe

- **STA-01** Libreria PDF inclusa nell'app. Alta. T-68.
- **STA-02** Modelli di pagina con intestazione e piè di pagina formattabili (vecchio 24). Alta. T-69.
- **STA-03** Elementi stampabili per ogni schermata, Focus e report (vecchio 21, 22, 23). Alta. T-70.
- **STA-04** Composizione delle pagine e generazione del PDF diretto (vecchio 25). Alta. T-71, T-72.
- **STA-05** Centro stampe: selezione multipla, ordine, unico PDF o file separati. Alta. T-73.
- **STA-06** Pacchetti predefiniti e personali (vecchio 26). Alta. T-74.
- **STA-07** Dati del progetto incorporati nel PDF e reimportazione. Media. T-75.
- **STA-08** Export Excel con lo stile della vista (vecchio 27). Bassa. T-76.

### ASS - Assistente IA

- **ASS-01** Estratto dei dati del progetto per un assistente, con scelta di sezioni e ambito e possibilità di togliere importi e nomi. Alta. T-100.
- **ASS-02** Pagina Assistente IA in Scambio dati con libreria di prompt specifici, personalizzabili. Alta. T-101.
- **ASS-03** Reimportazione della risposta nel formato `meridian-aggiornamento`, con anteprima riga per riga, permessi, approvazione e Annulla. Alta. T-102.

### GUI - Guida

- **GUI-01** Nuova struttura della guida come manuale d'uso, con ancore nuove e tabella di passaggio. Alta. T-77.
- **GUI-02** Capitoli scritti sul comportamento reale di meridian. Alta. T-78.
- **GUI-03** Glossario dei concetti nel lessico del progetto. Alta. T-79.
- **GUI-04** Info rapida a tre livelli, acronimi riconosciuti, Approfondisci nel pannello Guida, F1. Alta. T-80.
- **GUI-05** Verifica automatica delle ancore. Media. T-81.

### APP - Apprendimento guidato

- **APP-01** Motore dei percorsi guidati sull'interfaccia vera. Alta. T-82.
- **APP-02** Percorso "Il tuo primo piano" e scelta al primo avvio (vecchio 55). Alta. T-83.
- **APP-03** Percorso "Aggiornamento mensile". Media. T-84.

### QUA - Qualità e rilascio

- **QUA-01** Accessibilità e contrasti verificati per ogni palette. Media. T-87.
- **QUA-02** Test del motore di calcolo (vecchio 57). Alta. T-88.
- **QUA-03** Numero di versione, registro delle modifiche, README, build (vecchio 59). Media. T-89.
- **QUA-04** Verifiche su dispositivi e programmi reali (vecchio 58). Alta. T-90.
- **QUA-05** Progetto di riferimento con valori calcolati a mano. Alta. T-94.
- **QUA-06** Generatori dei progetti di collaudo e caricamento nell'app. Alta. T-95.
- **QUA-07** Scenari completi automatici (villetta, giornata tipo, mese tipo, software, convegno). Alta. T-96.
- **QUA-08** Controlli trasversali, tabella di copertura del backlog e collaudo unico obbligatorio. Alta. T-97.
- **QUA-09** Avviso di nuova versione con "Ricarica ora", senza aggiornamenti a lavoro aperto. Media. T-89.

### MOB - Telefono e tablet

- **MOB-01** Revisione dell'uso su telefono e tablet, sulle ipotesi confermate (D-34). Media. T-103.
- **MOB-02** Scambio dell'avanzamento tra telefono e computer con un file, con anteprima e approvazione. Media. T-108.

### REV - Revisione di funzionamento e interfaccia

- **REV-01** Stato di modifica sempre visibile nella barra superiore e motivo vero di ogni blocco (ruolo, baseline, vista telefono, anteprima altrove). Alta. T-110.
- **REV-02** Permessi sui dati comuni indipendenti dal progetto aperto; resta sempre almeno un amministratore. Alta. T-110.
- **REV-03** Comandi al tocco solo con il dito; foglio dei dettagli a richiesta. Alta. T-111.
- **REV-04** Errori trovati dalla revisione: Reticolo dopo Annulla, codice a schermo in Ricavi e SIL, etichette dei grafici, parole in inglese. Alta. T-112.
- **REV-05** Programma con una sola barra di scorrimento verticale e altezza che riempie la finestra. Alta. T-113.
- **REV-06** Comandi del Programma su una riga; riga di inserimento rapido solo dove serve. Media. T-114.
- **REV-07** Date scrivibili nelle colonne Inizio e Fine. Media. T-115.
- **REV-08** Misure comuni: tre altezze, sei distanze, quattro raggi, quattro tipi di pulsante. Alta. T-116.
- **REV-09** Barra superiore su una riga con posizioni fisse. Alta. T-117.
- **REV-10** Intestazione di pagina unica e nomi uniformi dei comandi. Media. T-118.
- **REV-11** Tabelle senza campi tagliati, moduli in griglia, numeri con la virgola nei campi, scelta dei file con un pulsante dell'app. Alta. T-119.
- **REV-12** Applicazione delle misure pagina per pagina. Media. T-120, T-121, T-122.
- **REV-13** Progetti di esempio in vista, con la Villetta bifamiliare. Alta. T-123.
- **REV-14** Eliminazione di un progetto dall'interfaccia. Alta. T-124.
- **REV-15** Tablet e finestre strette con la struttura del computer. Media. T-125.
- **REV-16** Controlli automatici di disposizione e di clic su ogni comando, obbligatori nel collaudo. Alta. T-109, T-126.
- **REV-17** Nessun testo tagliato o coperto nelle pagine, con un controllo nel collaudo. Media. T-127.
- **REV-18** Lessico Costruzioni senza frasi sgrammaticate né testi tagliati, con i due lessici provati nel collaudo. Media. T-128.

### COR - Correzioni dopo le prove al computer

- **COR-01** Date scritte con la tastiera salvate intere. Alta. T-129.
- **COR-02** Cursore conservato dopo ogni modifica, Tab nella tabella del Programma. Alta. T-129.
- **COR-03** "Sospesa dal" senza ripresa conservata, con avviso. Media. T-129.
- **COR-04** Barra dell'attività in vista e scala del Gantt ricordata. Media. T-130.
- **COR-05** Menu del clic destro sempre dentro lo schermo. Media. T-130.
- **COR-06** Riquadro Visualizza chiuso quando si apre Colonne. Media. T-130.
- **COR-07** Riga rapida: niente legame dopo la fine lavori, attività nuove in fondo al gruppo. Media. T-130.
- **COR-08** ID e Nome fermi scorrendo la tabella di lato. Media. T-130.
- **COR-09** Freccia Avanti visibile nel Gantt. Bassa. T-130.
- **COR-10** Avviso quando si crea un legame con i legami nascosti. Bassa. T-130.
- **COR-11** Ogni pagina si apre dall'alto. Media. T-131.
- **COR-12** Avvisi: al massimo tre, senza ripetizioni e senza coprire i pulsanti. Media. T-131.
- **COR-13** Pannello Dettagli chiuso finché non si apre, più largo e leggibile. Media. T-131.
- **COR-14** Notifiche e menu utente dentro lo schermo. Bassa. T-131.
- **COR-15** Tabelle larghe leggibili anche con lo schermo al 125% e al 150%. Bassa. T-131.
- **COR-16** Incolla nell'elenco prezzi senza perdere righe, doppioni segnalati. Media. T-132.
- **COR-17** Ricavi del contratto non ancora coperti da righe tenuti come "Da ripartire". Alta. T-132.
- **COR-18** Report mensile in PDF senza etichette tagliate, doppie o mancanti. Media. T-133.
- **COR-19** Testi dei grafici leggibili a schermo. Bassa. T-133.
- **COR-20** Etichetta del budget in Costi per mese. Bassa. T-133.
- **COR-21** Tabella Elementi applicati con le righe visibili. Media. T-133.
- **COR-22** Lessico Costruzioni: ultime frasi e termini. Bassa. T-134.
- **COR-23** Singolari, nomi italiani e niente codici interni nei messaggi. Bassa. T-134.
- **COR-24** Scostamenti della fine con la parola accanto al segno. Media. T-134.
- **COR-25** Percorso "Il tuo primo piano": passi già fatti riconosciuti. Bassa. T-134.
- **COR-26** Guida allineata ed eliminazione completa degli esempi. Bassa. T-134.
- **COR-27** XER: il progetto compare tra quelli da importare negli altri programmi, con la durata rimanente giusta. Alta. T-136.
- **COR-28** PMXML con ore e festività del calendario, date, percentuali e vincoli. Alta. T-136.
- **COR-29** MSPDI letto dagli altri programmi, festività comprese. Alta. T-136.
- **COR-30** Import MSPDI: data di stato, festività e resoconto di che cosa resta fuori. Media. T-136.
- **COR-31** Prezzi, quantità e importi in Excel sempre con due decimali. Media. T-137.
- **COR-32** Pannello Dettagli fermo dove si sta lavorando. Media. T-137.
- **COR-33** Barra della sospensione interrotta dalla data di sospensione. Bassa. T-137.
- **COR-34** Lessico Costruzioni nelle etichette: commessa, ruoli al maschile, registro criticità. Bassa. T-138.
- **COR-35** Etichette dei legami nel reticolo accanto all'attività di arrivo. Bassa. T-138.
- **COR-36** Anteprima delle stampe nei browser che non mostrano i PDF. Bassa. T-138.

## 3. Rinviate dopo la 2.0

- **R-01** Confronto tra due versioni qualsiasi (vecchio 12).
- **R-02** Ambito dei layout per ruolo oltre a quanto fanno i Focus (vecchio 18, parte).
- **R-03** Livellamento completo delle risorse (vecchio 28).
- **R-04** Global Change con regole Se/Allora (vecchio 29); la 2.0 ha Trova e sostituisci.
- **R-05** Legami tra progetti (vecchio 32), calendari orari (vecchio 33), vincolo secondario (vecchio 34), analisi dei rischi a tre punti (vecchio 35).
- **R-06** Prezzi variabili nel tempo (vecchio 37), consuntivi da contabilità (vecchio 38), curve EV per WBS (vecchio 39), notifiche delle soglie (vecchio 40).
- **R-07** Approvazione con firma (vecchio 42), promemoria della finestra di inserimento (vecchio 43).
- **R-08** Server di sincronizzazione (vecchio 44), backup automatico (vecchio 46).
- **R-09** Import del formato PMXML (vecchio 48), fedeltà XER (vecchio 49), eliminazione da Excel (vecchio 50), collegamento a un archivio documentale (vecchio 51).
- **R-10** Tema scuro (vecchio 54): le variabili della 2.0 lo rendono un solo blocco di valori.
- **R-12** Campo data proprio dell'app (formato gg/mm/aa uguale in ogni browser, calendario a comparsa) al posto di quello del browser.
- **R-11** Assistente IA collegato direttamente dall'app (con una chiave dell'utente) e formule salvate nelle colonne: la connessione diretta è già decisa per una versione successiva alla 2.0.

## 4. Decisioni ancora aperte (non bloccano lo sviluppo)

- **P-03 Verifica dei marchi** "meridian" e **nautargo** (vecchio 5) e uso previsto (vecchio 6): fuori dallo sviluppo, da chiudere prima di pubblicare la 2.0.

## 5. Revisione di funzionamento e interfaccia (21/12/2026)

Nata dall'esame completo dell'app dopo il collaudo: riscontri e soluzioni in [revisione.md](revisione.md), mock in [mock-revisione.html](mock-revisione.html), schede in [istruzioni/11-revisione.md](istruzioni/11-revisione.md).

### 5.1 Scelte confermate il 22/12/2026

- **D-35 Comandi al tocco**: si accendono solo con il dito (puntatore impreciso), non per larghezza della finestra; preferenza Automatico, Sempre, Mai.
- **D-36 Foglio dei dettagli sul tablet**: si apre a richiesta, non a ogni tocco.
- **D-37 Focus e percorsi critici**: due selettori nella barra degli strumenti del Programma, al posto delle due righe richiudibili di D-33.
- **D-38 Riga di inserimento rapido**: solo nel gruppo dell'attività selezionata e in fondo al programma.
- **D-39 Date scritte in Inizio e Fine**: Inizio crea il vincolo "non prima del" (o la data reale se l'attività è iniziata); Fine ricalcola la durata.
- **D-40 Titolo di pagina**: il nome della sottopagina, con il modulo nella riga sopra.
- **D-41 Progetti di esempio**: galleria dal Portafoglio e dal benvenuto, con la Villetta bifamiliare; il ramo EPS si chiama Esempi.
- **D-42 Elimina progetto**: con conferma scrivendo il codice; permesso ai ruoli Amministratore e Pianificatore.

### 5.2 Voci

Le voci REV-01 ... REV-18 sono nella sezione 2, area "REV - Revisione", con i loro controlli in [copertura.md](copertura.md).

### 5.3 Scelte dopo le prove al computer (confermate il 23/12/2026)

- **D-43 Pannello Dettagli**: chiuso finché non si apre; una volta aperto resta aperto finché non si chiude.
- **D-44 Ricavi da ripartire**: il ricavo totale resta quello del contratto; la parte non coperta da righe si mostra come "Da ripartire" e si stima come quando non ci sono righe. Se le righe superano il contratto valgono le righe.
- **D-45 Segno del ritardo**: i segni non cambiano; accanto al numero c'è la parola (ritardo, anticipo, più tardi, prima).
- **D-46 Barra della sospensione**: il vuoto parte dalla data di sospensione, anche se è prima della data date. La durata effettiva non cambia.
- **D-47 Commessa**: con il lessico Costruzioni "Progetto" diventa "Commessa" anche in Progetto aperto, Progetti correnti e Nuovo progetto.
