/* meridian - catalogo unico delle icone "i".
   Ogni voce: titolo, cosa fa, cosa impatta, quando usarlo, ancora nella Guida, essenziale (sempre visibile).
   Lo stesso catalogo alimenta tutti i popover e la pagina "Catalogo info", che fa anche da specifica. */
(function (M) {
  'use strict';
  /* i testi possono contenere segnaposto del lessico ({spi}, {~dataDate}, {ev|esteso}): si risolvono a ogni lettura */
  const F = (s) => (M.Lex && typeof s === 'string' ? M.Lex.fill(s) : s);
  const lazy = (o, vals) => { Object.entries(vals).forEach(([k, v]) => Object.defineProperty(o, k, { enumerable: true, get: () => F(v) })); return o; };
  const E = (t, cosa, impatta, quando, guida, ess, extra) => Object.assign(lazy({ guida: guida || null, ess: !!ess }, { t, cosa, impatta, quando }), extra || {});
  const I = {
    /* Barra superiore e ricalcolo */
    f9: E('Schedula (F9)', 'Ricalcola le date con il metodo del percorso critico: passaggio in avanti per le date al più presto, all\'indietro per quelle al più tardi, poi float, percorsi critici e log.', 'Tutte le date non reali, il float, il percorso critico, le curve di costo e delle risorse. Ogni schedulazione crea una versione nello storico.', 'Dopo ogni modifica di durate, legami, vincoli o avanzamento, e sempre prima di leggere scostamenti ed {ev}.', 's6-2', true),
    preview: E('Modalità Anteprima', 'Ricalcola in tempo reale a ogni modifica e mostra cosa cambia rispetto all\'ultimo schedule confermato: attività spostate, delta sulla fine, cambio del percorso critico.', 'Niente, finché non confermi: l\'anteprima è privata e gli altri utenti vedono solo la versione confermata. Annulla ripristina tutti i dati di prima. La conferma è tutto o niente.', 'Per provare l\'effetto di una modifica prima di renderla ufficiale. Si attiva in Amministrazione oppure da sola quando modifichi in modalità Traccia.', 's6-2', true),
    dirty: E('Da ricalcolare', 'Segnala che dopo l\'ultimo F9 sono cambiati dati che influiscono sulle date.', 'Date, float e percorso critico mostrati restano quelli dell\'ultima schedulazione.', 'Lancia F9 prima di leggere il programma, confrontarlo o esportarlo.', 's6-2', true),
    dataDate: E('{dataDate}', 'Data di aggiornamento del programma: fino a questa data c\'è il consuntivo, dopo il lavoro rimanente. In meridian la {~dataDate} chiude la giornata indicata.', 'Nessuna parte rimanente viene pianificata prima del giorno successivo. È il riferimento di {ev}, scostamenti e controlli.', 'Si sposta a ogni ciclo di aggiornamento, alla {~cutoff|esteso}.', 's6-2', true),
    baselinePill: E('{baseline} ({~blProject})', 'La copia approvata del programma usata come riferimento per scostamenti e {~pv|esteso}.', 'Barre grigie del Gantt, colonne di variazione, {pv} ed {ev}.', 'Si assegna in Controllo; una {~variation} approvata diventa una nuova {~baseline}, la contrattuale resta.', 's9-1'),
    versions: E('Storico versioni', 'Ogni conferma di schedulazione crea una versione con autore, data, nota e le date di tutte le attività.', 'Permette di confrontare due versioni attività per attività.', 'Per ricostruire quando e perché la fine si è spostata.', null),
    conflict: E('Conflitto tra utenti', 'Se mentre lavori in anteprima un altro utente conferma una nuova versione dello stesso progetto, meridian lo segnala prima di accettare la tua.', 'Puoi sovrascrivere consapevolmente oppure annullare e ripartire dalla versione nuova.', 'Capita con più planner sullo stesso progetto (anche in due schede del browser).', null),

    /* Portafoglio e struttura */
    portfolio: E('Portafoglio', 'Mostra i programmi correnti di tutti i lavori, letti dal nodo CURR di ogni ramo EPS, con scostamento sulla fine e indici.', 'Nulla: è una vista di sintesi.', 'All\'apertura e nelle riunioni di avanzamento.', 's3-4'),
    eps: E('EPS e nodi BASE, CURR, BKG', 'L\'albero che ordina i progetti. Ogni lavoro ha tre nodi: BASE per i riferimenti approvati ({~baseline}), CURR per il programma vivo, BKG per copie e simulazioni.', 'Dove si legge il programma ufficiale e chi può accedere.', 'Ogni prova si fa su una copia in BKG, mai sul corrente.', 's4-1', true),
    copies: E('Copie e scenari', 'Crea una copia del programma nel nodo BKG per simulare senza toccare il corrente; le copie datate a ogni {~cutoff} servono per i confronti.', 'Solo la copia.', 'Prima di uno scenario, di un livellamento o di una ripianificazione importante.', 's4-1'),
    obs: E('OBS', 'Gerarchia dei responsabili. In meridian regola anche i permessi: un utente vede i progetti del proprio ramo OBS.', 'Accesso ai progetti e responsabilità sulle soglie.', 'Da impostare prima dei progetti quando lavorano più persone.', 's2-2'),
    wbs: E('{wbs}', 'Scomposizione gerarchica del lavoro. Un nodo WBS non ha durata propria: prende le date dalle attività che contiene.', 'Raggruppamenti, totali, {ev} per area, filtri delle soglie.', 'Si progetta prima delle attività; il codice completo è la catena dei padri.', 's4-4'),
    calendar: E('Calendari', 'Giorni e ore lavorative: settimana tipo, festività ricorrenti, giorni non lavorativi e lavorativi straordinari.', 'Ogni data calcolata, la conversione delle durate e la disponibilità delle risorse.', 'Le festività italiane e la chiusura estiva vanno nel calendario Global, così tutti i progetti le ereditano.', 's4-3'),
    resources: E('Risorse (RBS)', 'Anagrafica comune di persone, mezzi e materiali con prezzo, disponibilità massima e calendario.', 'Costi delle assegnazioni, profili di utilizzo e sovrallocazioni su tutti i progetti.', 'Prima di assegnare le risorse alle attività.', 's8-1'),
    codes: E('Codici attività', 'Attributi con valori ammessi (fase, fornitore, area) per raggruppare, filtrare ed esportare.', 'Viste, report, filtri delle soglie.', 'Quando la WBS da sola non basta a leggere il programma da più punti di vista.', 's12-1'),
    udf: E('Campi personalizzati (UDF)', 'Campi liberi di tipo testo, numero, data, costo o semaforo.', 'Diventano colonne delle viste ed esportabili in Excel.', 'Per informazioni che non hanno un campo standard.', 's12-2'),
    curves: E('Curve di distribuzione', 'Profili percentuali per distribuire ore, costi e quantità nel tempo: uniforme, a S, anticipata, posticipata o personalizzata.', 'Istogrammi delle risorse, curve di costo, {~pv|esteso}.', 'Quando la distribuzione lineare non rappresenta il lavoro reale (es. getti).', 's8-5'),
    fperiods: E('{fperiods}', 'Periodi (mensili) in cui si storicizza quanto fatto, con {periodStore}.', 'Curve di {ev} e {ac} per periodo, cash flow, andamento di {spi} e {cpi}.', 'Una volta per periodo, dopo F9 con {~dataDate} uguale alla fine del periodo.', 's13-1'),
    drawings: E('Registro tavole', 'Elenco delle tavole di progetto con codice, titolo, revisione, data e link. Ogni attività può riferirsi a una o più tavole.', 'Ricerca inversa tavola > attività; quando una tavola cambia revisione le attività collegate vengono evidenziate.', 'Per sapere su quali disegni si basa ogni lavorazione e cosa rivedere a ogni nuova revisione.', null),
    mustFinish: E('{mustFinish}', 'Data da cui parte il calcolo all\'indietro delle date al più tardi. Se la rete non ci sta, il {~tf|esteso} diventa negativo.', 'Float e criticità con il criterio del {~tf|esteso}. Non impedisce alle attività di finire dopo.', 'Quando c\'è una data contrattuale di fine lavori.', 's4-2'),
    projDefaults: E('Default del progetto', 'Tipo di durata, di percentuale e di attività dati a ogni nuova attività.', 'Solo le attività create dopo la modifica.', 'Da controllare subito dopo la creazione del progetto.', 's4-2'),

    /* Attività */
    actType: E('Tipo di attività', '{typeTask} segue il calendario dell\'attività; {typeRsrc} quello delle risorse; {milestone} senza durata; {loe|esteso} prende la durata dai legami; {summary} copre il proprio nodo.', 'Come vengono calcolate le date e se l\'attività può essere critica ({~loe|esteso} e {~summary} mai).', '{typeTask} per quasi tutte le lavorazioni; {loe|esteso} per direzione lavori e noli a tempo.', 's5-2'),
    durType: E('{durType}', 'Decide quale tra durata, unità e unità per tempo resta fissa quando cambi una delle altre.', 'Ore e costi delle assegnazioni quando cambi la durata.', '{dtFDU} è il caso più comune; {dtFQ} quando la quantità di lavoro è nota.', 's5-3'),
    pctType: E('Tipo di % completamento', '{physPct} (inserita o dagli step), {durPct} (dalla {~rd}), {unitsPct} (dalle ore), Quantità (proposta meridian: dalle quantità eseguite nelle righe di costo).', '{ev|esteso} e % mostrata.', '{physPct} o Quantità sono i più affidabili per il {~ev}: misurano il lavoro fatto, non il tempo passato.', 's5-4'),
    constraint: E('Vincoli', 'Forzano una data indipendentemente dai legami: "{cstrSNET}" e "{cstrFNET}" agiscono sulle date al più presto, "{cstrSNLT}" e "{cstrFNLT}" su quelle al più tardi, i vincoli obbligatori anche contro la logica.', 'Date, float e criticità. Ogni vincolo toglie flessibilità e può nascondere problemi della logica.', 'Con parsimonia, per eventi esterni reali (consegne, allacci, autorizzazioni).', 's5-5'),
    relTypes: E('Legami e {~lag}', 'FS, SS, FF, SF con {~lag|esteso} in giorni lavorativi. Nel campo testo puoi scrivere ad esempio "A1020 FS+2".', 'Sequenza logica, date, percorso critico.', 'FS per quasi tutto; SS e FF con {~lag} per lavorazioni sovrapposte. Evita i valori negativi.', 's6-1'),
    steps: E('Step dell\'attività', 'Sotto passi pesati di un\'attività; la {~physPct} è la media pesata degli step.', '{physPct} e quindi {ev}.', 'Per attività lunghe e misurabili (getti, piping).', 's15-3'),
    costLines: E('Righe di costo', 'Righe a quantità per impresa, lavoro, materiale, unità di misura, quantità e costo unitario; l\'importo è calcolato. Nell\'export XER diventano voci di spesa.', 'Budget, {ev}, consuntivo, curve economiche e dei materiali, cash flow.', 'Per subappalti, forniture e noli a misura o a corpo, accanto alle risorse a tempo.', 's15-4'),
    notesAct: E('Note dell\'attività', 'Note datate per attività e periodo, conservate nello storico.', 'Nulla sui calcoli.', 'Per spiegare ritardi, decisioni e richieste del cantiere.', null),

    /* Gantt, tabella, viste */
    layout: E('Layout e colonne', 'Una vista salvata: colonne, filtro, raggruppamento. Ogni campo, standard o personalizzato, può diventare una colonna.', 'Solo la vista, e l\'export Excel che la riproduce.', 'Tieni pochi layout concordati: lavoro, revisione, stampa per il committente.', 's7-5'),
    filters: E('Filtri', 'Mostrano solo le attività che rispettano una condizione: critiche, in corso, prossimi 60 giorni, con una tavola, testo libero.', 'Solo la vista e l\'export.', 'Per concentrarsi su una parte del programma.', 's7-3'),
    group: E('Raggruppa', 'Raggruppa le righe per WBS, codice, responsabile, percorso critico o tipo di driver.', 'Solo la vista e l\'export.', 'Per leggere il programma per area o per fornitore.', 's7-2'),
    gantt: E('Gantt', 'Barre nel tempo: blu il consuntivo, verde il rimanente, colore del percorso per le critiche, grigio sottile la {~baseline}.', 'Nulla: è una vista. Le date cambiano solo con F9 o in anteprima.', 'Per leggere sequenze e ritardi rispetto alla {~baseline}.', 's7-4'),
    progressLine: E('Linea di avanzamento', 'Linea che piega a sinistra sulle attività in ritardo e a destra su quelle in anticipo rispetto alla {~baseline}, solo per quelle iniziate.', 'Nulla.', 'Dopo ogni aggiornamento, per vedere a colpo d\'occhio dove si è in ritardo.', 's7-4'),
    network: E('Reticolo', 'Diagramma delle precedenze: riquadri con ID, nome, durata, date e float, da sinistra a destra per livello di dipendenza.', 'Nulla: è una vista sincronizzata con il Gantt.', 'Per controllare la logica. Di default mostra il percorso critico o la catena della selezione entro N livelli.', 's6-3'),
    tf: E('{tf|esteso}', 'Giorni di cui un\'attività può slittare senza spostare la fine del progetto (fine al più tardi meno fine al più presto). Negativo se la rete non rispetta la {~mustFinish}.', 'Criticità con il criterio {tf}, controlli di qualità.', 'Per capire dove c\'è margine.', 's6-3'),
    ff: E('{ff|esteso}', 'Giorni di cui un\'attività può slittare senza ritardare nessun successore.', 'Non entra nel percorso critico.', 'Per spostare un\'attività senza effetti a valle.', 's6-3'),
    driverPred: E('Predecessore {~driving}', 'Il predecessore che determina la data dell\'attività (legame con float zero). Il tooltip spiega il perché in una frase.', 'Nulla: è un risultato del calcolo.', 'Per capire cosa tiene ferma un\'attività dov\'è.', 's6-3'),
    driverType: E('Tipo di driver', 'Cosa determina la data: legame, vincolo, data reale, {~dataDate}, calendario, risorsa, inizio progetto.', 'Nulla: è un risultato del calcolo.', 'Per distinguere ritardi logici da vincoli e date imposte.', 's6-3'),
    drivenCount: E('Successori spinti', 'Quanti successori sono determinati da questa attività.', 'Nulla.', 'Un numero alto indica un nodo da cui dipende molto programma.', null),

    /* Percorso critico */
    critical: E('Criterio di criticità', '{longest}: la catena di legami che comandano dalla fine del progetto all\'indietro. {tf|esteso}: attività con float sotto la soglia.', 'Quali attività sono critiche, colori del Gantt e del reticolo, numero dei percorsi.', 'Il {~longest} è il più robusto. I due criteri divergono con vincoli e calendari diversi: un vincolo "{cstrSNLT}" o una {~mustFinish} abbassano il {tf} di attività che non sono sulla catena più lunga; un calendario a 6 o 7 giorni dà float diversi alla stessa catena. In quei casi il {tf} segnala critiche anche fuori dal {~longest}, oppure non segnala come critica un\'attività che lo è.', 's6-4', true),
    paths: E('Percorsi critici', 'meridian separa le catene critiche indipendenti che arrivano alla fine e assegna a ognuna un colore, uguale in Gantt e reticolo, con lunghezza e float.', 'Lettura del programma: due percorsi critici significano due cose da recuperare.', 'Per capire se accorciare una catena basta a recuperare la fine.', 's6-4', true),
    subcrit: E('{subcrit}', 'Attività non critiche ma con float verso la fine sotto la soglia configurabile.', 'Solo la lettura: sono le prossime a diventare critiche.', 'Per non farsi sorprendere da un secondo percorso.', 's6-4'),
    log: E('Log della schedulazione', 'Errori (loop) e avvisi: open end, vincoli, fuori sequenza, date reali oltre la {~dataDate}, float negativo. Ogni riga porta all\'attività.', 'Nulla: è il primo controllo di qualità.', 'Dopo ogni F9.', 's6-5', true),
    dcma: E('Controlli di qualità (DCMA)', 'I 14 controlli del modello DCMA: logica, lead, lag, tipi di legame, vincoli rigidi, float, durate, date non valide, risorse, attività mancate, critical path test, CPLI, BEI.', 'Nulla: misura la qualità del programma.', 'Prima di salvare una {~baseline} e a ogni aggiornamento. Le soglie si cambiano in Amministrazione.', 's18-1'),
    oos: E('Attività fuori sequenza', 'Iniziate prima della fine del predecessore. {retained} fa rispettare la logica al rimanente; {override} la ignora.', 'Date del rimanente delle attività avviate.', '{retained} è la scelta prudente.', 's10-5'),
    lagCal: E('Calendario per i {~lag}', 'Su quale calendario si contano i giorni di {~lag|esteso}: del predecessore, del successore, 24 ore, del progetto.', 'Date dei successori legati con {~lag}.', 'Del predecessore è la scelta più comune.', 's6-2'),

    /* Traccia */
    trace: E('Modalità Traccia', 'Selezionata un\'attività, illumina la catena all\'indietro (cosa la spinge) e in avanti (cosa spinge), con la colonna Livello da -N a +N. Il resto si attenua o si nasconde.', 'Nulla finché non modifichi; le modifiche fatte qui vanno sempre in anteprima.', 'Tra migliaia di attività, per capire cosa ha portato un\'attività dove si trova e come spostarla agendo sulle altre.', null, true),
    levers: E('Leve', 'Per ogni legame {~driving}, il margine rispetto al secondo vincolo: accorciando il predecessore {~driving} si recuperano al massimo quei giorni, poi spinge l\'altro.', 'Nulla: è un aiuto alla decisione.', 'Per scegliere dove intervenire con il minimo sforzo.', null),
    nearDriving: E('Quasi spingenti', 'Include nella traccia anche i legami con margine fino a N giorni.', 'Solo la traccia.', 'Per vedere le catene che diventerebbero spingenti con poco.', null),

    /* Risorse */
    histogram: E('Profilo di utilizzo', 'Ore per mese della risorsa su tutti i progetti, confrontate con la disponibilità massima per i giorni lavorativi del suo calendario.', 'Nulla: è una vista.', 'Per individuare i mesi sovrallocati.', 's8-6'),
    overalloc: E('Sovrallocazione', 'La richiesta supera la disponibilità massima della risorsa.', 'La fattibilità del programma.', 'Si risolve spostando attività con float, cambiando il tipo di durata o livellando su una copia.', 's8-6'),
    assignments: E('Assegnazioni', '{upd}, {~budgeted}, {~actual}, {~remaining} e {~atCompletion} per ogni risorsa su ogni attività.', 'Costi e profili.', 'Le unità {~actual} e {~remaining} si aggiornano a ogni ciclo.', 's8-4'),
    leveling: E('Livellamento su copia', 'Ritarda entro il float le attività non critiche che causano la sovrallocazione, su una copia in BKG, poi confronta con il corrente.', 'Solo la copia.', 'Quando le sovrallocazioni non si risolvono a mano.', 's8-6'),

    /* Costi */
    costs: E('Costi', 'Sintesi delle righe di costo e delle risorse per WBS, impresa, materiale, conto, periodo: budget, consuntivo, stima a finire.', 'Nulla: è una vista.', 'Per il controllo di gestione del cantiere.', 's15-4'),
    doubleCount: E('Regola anti doppio conteggio', 'Le risorse a tempo sono costi interni; le righe a quantità costi esterni. La manodopera di un subappalto sta nella riga del subappalto: se la stessa attività ha anche ore di manodopera con prezzo per la stessa impresa, meridian la segnala.', 'Budget ed {eac} gonfiati se ignorata.', 'A ogni inserimento di subappalti con manodopera compresa.', null),
    cbs: E('Conti di costo (CBS)', 'Voci di costo per riconciliare il programma con il budget aziendale.', 'Aggregazioni e confronto con la contabilità.', 'Da assegnare a righe di costo e risorse.', 's2-2'),
    cashflow: E('Cash flow per periodo', 'Budget, consuntivo e previsione distribuiti sui {~fperiods}, per periodo e cumulati.', 'Nulla: è una vista.', 'Per la pianificazione finanziaria e i SAL.', 's13-1'),
    contract: E('Budget e valore contrattuale', 'Confronta il budget (costo previsto) con il valore contrattuale aggiornato con le varianti approvate.', 'Margine atteso.', 'A ogni revisione del budget.', null),
    changes: E('Varianti ed extra', 'Modifiche contrattuali proposte o approvate con importo e stato.', 'Valore contrattuale aggiornato.', 'Quando il committente chiede lavori in più o diversi.', null),
    materials: E('Curve dei materiali', 'Quantità per tipo di materiale e unità di misura: istogramma per periodo e cumulata, previsto ed eseguito, filtrabili per impresa.', 'Nulla: è una vista.', 'Per programmare forniture e controllare la produzione.', null),

    /* Avanzamento */
    cycle: E('Ciclo di aggiornamento', 'Gli stessi passi a ogni {~cutoff}, nello stesso ordine: copia datata, nuova {~dataDate}, dati dal cantiere, F9, {~periodStore}, confronto con la {~baseline}.', 'Tutto il controllo del progetto.', 'A ogni periodo.', 's10-2', true),
    progressEntry: E('Inserimento avanzamento', 'Ordine: spunta, data, percentuale, {~rd}, ore. {actual} e Questo periodo si aggiornano a vicenda.', 'Date reali, rimanenti, {ev}, {ac}.', 'Con i dati del cantiere alla {~dataDate}.', 's10-3'),
    window: E('Finestra di inserimento', 'Dal campo si inserisce da N giorni prima a M giorni dopo la {~cutoff|esteso}; fuori finestra l\'inserimento diventa una proposta da approvare. Vale l\'ora in cui è stato fatto.', 'Chi può inserire e quando.', 'Si imposta in Amministrazione.', null),
    approvals: E('Approvazioni da campo', 'Gli inserimenti hanno stato Bozza, Inviato, Approvato, Respinto con motivo. Il pianificatore approva in blocco nel ciclo di aggiornamento.', 'Solo gli approvati entrano nel programma.', 'Prima di F9.', null),
    proposals: E('Proposte di modifica', 'Dal tablet le modifiche strutturali (durate, legami, nuove attività) diventano proposte da approvare da computer.', 'Solo dopo l\'approvazione.', 'Quando il cantiere vede un cambiamento di logica o durata.', null),
    storePeriod: E('{periodStore}', 'Salva i valori del periodo ({ev}, {ac}, {pv}, ore) e li azzera per il successivo. Un periodo già storicizzato non si divide più.', 'Curve per periodo e indici per periodo.', 'Dopo F9, con {~dataDate} uguale alla fine del periodo.', 's13-2'),
    autoActuals: E('Calcolo automatico delle ore effettive', 'Calcola le ore effettive dalla percentuale. Con i {~fperiods} può generare parziali negativi.', 'Unità effettive e costi.', 'Comodo al primo avanzamento; dopo meglio inserire a mano.', 's13-4'),
    offline: E('Offline e coda', 'Gli inserimenti fatti senza rete restano in coda sul dispositivo e vengono validati alla sincronizzazione.', 'Nulla finché non si sincronizza.', 'In cantiere senza copertura.', null),

    /* Controllo */
    baselines: E('{baseline} per ruolo', '{blProject}, {blPrimary}, {blSecondary}, {blTertiary}: le copie di riferimento per scostamenti e confronti.', 'Barre di riferimento, variazioni, {pv}.', 'Quella {~blProject} è la contrattuale; le altre servono per confronti intermedi.', 's9-1'),
    compare: E('Confronto A contro B', 'Due versioni a scelta ({~baseline}, corrente, copie datate, periodi storicizzati) con la tabella degli scostamenti per attività, filtrabile per WBS.', 'Nulla.', 'Per spiegare cosa è cambiato tra due momenti.', 's9-2'),
    matrix: E('Matrice di lettura', 'Incrocia {spi} e {cpi}: anticipo o ritardo, sotto o sopra budget.', 'Nulla.', 'Per una lettura in una riga della situazione.', 's14-3'),
    es: E('{es|esteso}', 'Proposta meridian, non presente nella Guida: il tempo in cui la {~baseline} prevedeva il valore oggi prodotto. Dà il ritardo in giorni e una previsione di fine.', 'Nulla: è un indicatore.', 'Accanto a {spi}, che verso la fine lavori tende sempre a 1.', null),
    thresholds: E('Soglie', 'Sorvegliano un parametro ({spi}, {cpi}, {tf}, variazione fine) su una parte della {wbs} e generano voci di {~issue} quando escono dai limiti.', 'Registro: {issue}.', 'Con Monitora soglie a ogni aggiornamento.', 's15-2'),
    issues: E('{issue}', 'Problemi già presenti, da assegnare a un responsabile e chiudere.', 'Nulla sui calcoli.', 'Ogni volta che una soglia o il cantiere segnalano un problema.', 's15-2'),
    risks: E('Rischi', 'Eventi incerti, minacce o opportunità, valutati con probabilità per impatto (1-5) e una risposta.', 'Nulla sui calcoli: registro qualitativo.', 'Da rivedere a ogni aggiornamento.', 's15-1'),

    /* Scambio dati e amministrazione */
    import: E('Import guidato', 'Mappatura delle colonne, anteprima, errori per cella, simulazione a vuoto, unione per ID attività o nuovo progetto, report di ciò che non è stato importato.', 'Il progetto di destinazione (solo dopo la conferma).', 'Per caricare elenchi da Excel/CSV, file XER o MSPDI (XML).', 's17-1'),
    paste: E('Incolla da Excel', 'Incolla una tabella copiata da Excel: mappatura colonne, validazione per cella, annulla. I legami si scrivono come testo ("A1020 FS+2").', 'Attività, legami, assegnazioni, avanzamento o righe di costo.', 'Per modifiche in blocco senza passare da un file.', 's5-6'),
    export: E('Export e fedeltà', 'Excel/CSV con modello, PDF e immagine delle viste, XER, PMXML (XML) e MSPDI (XML). Ogni export segnala cosa non è rappresentabile nel formato.', 'Nulla.', 'Per consegnare il programma o lavorare con altri software. Nessuna promessa di round trip perfetto con XER.', 's17-1'),
    roles: E('Ruoli e permessi', 'I permessi dipendono dal ruolo e dal ramo OBS, non dal dispositivo. Sul telefono l\'app è sempre in sola lettura.', 'Cosa ogni utente può vedere e modificare.', 'Alla creazione degli utenti.', 's16-2'),
    guideMode: E('Modalità guida', 'Mostra tutte le icone i. Spenta, restano solo quelle essenziali.', 'Solo l\'interfaccia.', 'Spegnila quando conosci l\'app.', null),
    expert: E('Base ed Esperto', 'In Base i campi avanzati (tipo di durata, calendario dei {~lag}, opzioni di calcolo) sono nascosti.', 'Solo l\'interfaccia.', 'Base per chi aggiorna, Esperto per chi pianifica.', null),
    phone: E('Telefono in sola lettura', 'Su telefono meridian mostra Sintesi, Programma e Controllo senza modifiche.', 'Nulla.', 'Per consultare il programma in cantiere o in riunione.', null)
  };

  /* Indici di Earned Value: formula, frase in linguaggio comune, semaforo, azione */
  const pctS = (x) => M.U.num(x * 100, 2) + '%';
  const k = (x) => M.U.keur(x);
  const lo = (key) => M.Lex.low(M.L(key));
  const EVI = {
    BAC: { f: 'Somma dei budget di tutte le attività', say: (e) => 'Il progetto, come pianificato, costa ' + k(e.BAC) + '.', light: () => null, act: 'Si aggiorna solo con varianti approvate.' },
    PV: { f: 'Budget della {~baseline} distribuito sulle sue date fino alla {~dataDate}', say: (e) => 'Alla ' + lo('dataDate') + ' avremmo dovuto produrre ' + k(e.PV) + ' di lavoro.', light: () => null, act: 'Riferimento per {sv} e {spi}.' },
    EV: { f: 'Budget x % di completamento', say: (e) => 'Il lavoro fatto vale ' + k(e.EV) + ' a prezzi di budget.', light: () => null, act: 'Dipende da percentuali stimate bene: preferisci {physPct} o Quantità.' },
    AC: { f: 'Ore effettive x tariffe + consuntivo delle righe di costo', say: (e) => 'Per farlo abbiamo speso ' + k(e.AC) + '.', light: () => null, act: 'Controlla che i consuntivi siano completi alla {~cutoff|esteso}.' },
    SV: { f: '{ev} - {pv}', say: (e) => (e.SV < 0 ? 'Siamo indietro di ' + k(-e.SV) + ' di lavoro rispetto al piano.' : 'Siamo avanti di ' + k(e.SV) + ' di lavoro rispetto al piano.'), light: (e) => (e.SV >= 0 ? 'ok' : e.PV && e.SV / e.PV >= -0.05 ? 'warn' : 'bad'), act: 'Se rosso: verifica le attività critiche in ritardo e il percorso critico.' },
    SPI: { f: '{ev} / {pv}', say: (e) => 'Stiamo producendo ' + pctS(e.SPI || 0) + ' del lavoro previsto a questa data.', light: (e) => (e.SPI === null ? null : e.SPI >= 0.95 ? 'ok' : e.SPI >= 0.9 ? 'warn' : 'bad'), act: 'Sotto 0,90: piano di recupero sulle critiche. Verso fine lavori tende a 1: guarda anche l\'indicatore {es|esteso}.' },
    CV: { f: '{ev} - {ac}', say: (e) => (e.CV < 0 ? 'Abbiamo speso ' + k(-e.CV) + ' più del valore prodotto.' : 'Abbiamo speso ' + k(e.CV) + ' meno del valore prodotto.'), light: (e) => (e.CV >= 0 ? 'ok' : e.EV && e.CV / e.EV >= -0.05 ? 'warn' : 'bad'), act: 'Se rosso: analizza per impresa e per conto dove si concentra lo scostamento.' },
    CPI: { f: '{ev} / {ac}', say: (e) => 'Per ogni euro speso produciamo ' + M.U.num(e.CPI || 0, 2) + ' € di lavoro.', light: (e) => (e.CPI === null ? null : e.CPI >= 0.95 ? 'ok' : e.CPI >= 0.9 ? 'warn' : 'bad'), act: 'Sotto 0,90: rivedi produttività, prezzi e stima a finire.' },
    EAC: { f: '{bac} / {cpi} (metodo modificabile)', say: (e) => 'Se si continua così il progetto costerà ' + k(e.EAC) + '.', light: (e) => (e.EAC <= e.BAC ? 'ok' : e.EAC <= e.BAC * 1.05 ? 'warn' : 'bad'), act: 'Confrontala con il valore contrattuale per il margine atteso.' },
    ETC: { f: '{eac} - {ac}', say: (e) => 'Per finire servono ancora ' + k(e.ETC) + '.', light: () => null, act: 'Base del cash flow futuro.' },
    VAC: { f: '{bac} - {eac}', say: (e) => (e.VAC < 0 ? 'A fine lavori sforeremo il budget di ' + k(-e.VAC) + '.' : 'A fine lavori resteremo sotto budget di ' + k(e.VAC) + '.'), light: (e) => (e.VAC >= 0 ? 'ok' : e.VAC >= -0.05 * e.BAC ? 'warn' : 'bad'), act: 'Se rosso: serve un piano di recupero dei costi o una variante.' },
    TCPI: { f: '({bac} - {ev}) / ({bac} - {ac})', say: (e) => 'Per chiudere nel budget serve d\'ora in poi un\'efficienza di ' + M.U.num(e.TCPI || 0, 2) + ', contro ' + M.U.num(e.CPI || 0, 2) + ' attuale.', light: (e) => (e.TCPI === null ? null : e.TCPI <= 1 ? 'ok' : e.TCPI <= 1.1 ? 'warn' : 'bad'), act: 'Sopra 1,10 il budget non è più realistico: rivedi il valore {eac}.' }
  };

  /* titolo dal lessico (forma estesa e, se diversa, la breve tra parentesi), formula e azione con i segnaposto */
  Object.entries(EVI).forEach(([key, e]) => {
    const f = e.f, act = e.act; delete e.f; delete e.act;
    e.lx = key.toLowerCase();
    Object.defineProperty(e, 't', { enumerable: true, get: () => { const l = M.L(e.lx, 'esteso'), b = M.L(e.lx); return l === b ? l : l + ' (' + b + ')'; } });
    Object.defineProperty(e, 'short', { enumerable: true, get: () => M.L(e.lx) });
    lazy(e, { f, act });
  });

  M.Info = { I, EVI };
})(window.M = window.M || {});
