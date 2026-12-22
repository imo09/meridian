# Riferimento - menu contestuali e collegamenti "Apri in..."

Il menu contestuale si apre con il clic destro, con `Maiusc+F10` sull'elemento con il focus e con un tocco prolungato (500 ms) sul tablet. Le voci non permesse dal ruolo si mostrano disattivate, con il motivo al passaggio del mouse. Ogni voce mostra a destra la sua scorciatoia, se ne ha una.

## 1. Destinazioni "Apri in..." (registro `M.Links`, task T-42)

Aprire una destinazione porta alla schermata indicata, seleziona l'oggetto corrispondente, lo porta al centro della vista e lo evidenzia per 2 secondi (classe `flash`). Indietro riporta alla schermata di partenza. Ctrl+clic sulla voce apre la destinazione nella finestra separata.

| Oggetto (tipo) | Destinazioni |
|---|---|
| Attività (`act`) | Gantt; Reticolo; Avanzamento (la sua riga nel passo 3); Costi e ricavi (le sue righe); Risorse (le sue assegnazioni); Struttura > WBS (il nodo); Registro tavole (le tavole collegate); Issue e rischi (quelli collegati); Cronologia (filtrata sull'attività) |
| Nodo WBS (`wbs`) | Gantt filtrato sul nodo; Costi e ricavi (aggregazione del nodo); Controllo (Earned Value del nodo); Struttura > WBS |
| Risorsa (`res`) | Risorse > Profilo di utilizzo; Gantt con le attività assegnate (Focus temporaneo); Struttura > Risorse e ruoli |
| Tavola (`dwg`) | Registro tavole; Gantt con le attività collegate |
| Issue (`iss`) | Registro issue e rischi; attività o WBS collegata nel Gantt |
| Rischio (`risk`) | Registro issue e rischi; attività collegate nel Gantt; Anteprima what-if |
| Voce di elenco prezzi (`item`) | Struttura > Elenco prezzi; Gantt con le attività che la usano |
| Riga di costo o ricavo (`line`) | Attività nel Gantt con il pannello sulla scheda Costi e ricavi |
| Versione (`ver`) | Cronologia filtrata su quella versione; Ripristina come copia |
| Progetto (`proj`) | Gantt del progetto; Controllo; Struttura > Progetto |
| Riga del log di schedulazione (`log`) | L'attività segnalata nel Gantt |

## 2. Gantt

| Dove si clicca | Voci |
|---|---|
| **Barra di un'attività** | Informazioni attività (`Maiusc+F2`); Lega a... (poi clic sulla barra di arrivo); Scollega; Aggiungi predecessore; Aggiungi successore; Inserisci attività sotto (`Ins`); Vincolo...; Sospendi e riprendi... (solo se iniziata); Dividi attività (solo se iniziata); Assegna risorsa; Aggiorna avanzamento; Traccia da qui (`t`); Mostra solo la catena; Apri in... (sottomenu); Aggiungi ai Preferiti; Copia ID; Duplica; Elimina (`Canc`); Stile di questa barra... |
| **Legame** | Tipo (FS, SS, FF, SF); Lag...; Vai al predecessore; Vai al successore; Elimina legame |
| **Area vuota del Gantt** | Scala del tempo (Giorni, Settimane, Mesi, Trimestri, Anni); Adatta al programma; Adatta alla selezione (`Maiusc+f`); Vai alla data date (`d`); Mostra baseline; Mostra legami; Mostra linea di avanzamento; Mostra giorni non lavorativi; Etichette delle barre (nessuna, codice, nome, date); Altezza delle righe (compatta, normale, ampia); Griglia (nessuna, mesi, settimane); Stile delle barre...; Salva come Focus...; Esporta immagine; Stampa quest'area |
| **Intestazione del tempo** | Unità della fascia superiore e inferiore; Formato delle date; Evidenzia la data date; Evidenzia oggi |
| **Intestazione di una colonna** | Ordina crescente o decrescente; Filtra per valore...; Raggruppa per questa colonna; Adatta la larghezza; Nascondi la colonna; Colonne... |
| **Riga di gruppo (WBS o codice)** | Comprimi o espandi; Comprimi tutto; Espandi tutto; Nuova attività in questo gruppo; Apri in... (come nodo WBS) |
| **Più righe selezionate** | Collega in sequenza (`Ctrl+F2`); Scollega (`Ctrl+Maiusc+F2`); Imposta WBS...; Imposta calendario...; Imposta codice...; Imposta vincolo...; Esporta selezione; Elimina |

"Stile di questa barra" apre una finestra con colore, forma (piena, a contorno, sottile) ed etichetta per quella sola attività; "Stile delle barre" con le stesse scelte per categoria (critiche, sub-critiche, completate, attività di supporto, riassuntivi, baseline). Gli stili si salvano nel Focus attivo.

| **Intervallo di celle** | Copia (`Ctrl+c`); Copia con intestazioni; Incolla (`Ctrl+v`); Svuota (`Canc`); Riempi verso il basso (`Ctrl+d`); Calcola nella barra di stato (`=`) |
| **Barra di stato** | Voci da mostrare (Conteggio, Somma, Media, Min, Max, Mediana, Differenza, Prodotto, Rapporto, Variazione %); Campo di calcolo; Copia il risultato (`Ctrl+Maiusc+c`) |

## 3. Reticolo

| Dove si clicca | Voci |
|---|---|
| **Nodo** | Le voci della barra del Gantt, più "Centra la catena" |
| **Legame** | Le voci del legame del Gantt |
| **Fondo** | Disposizione (sottomenu: per date, per WBS); Mostra solo il percorso critico (unica scelta di ciò che si vede; la catena di un'attività si sceglie con Profondità della catena o con Centra la catena sul nodo); Profondità della catena...; Campi nel nodo (sottomenu con le spunte: nome, durata, date, scorrimento, percentuale fisica; il codice è sempre visibile); Stile dei nodi (sottomenu: completo, compatto); Adatta alla finestra; Mostra minimappa; Stampa quest'area; Esporta immagine |

## 4. Altre schermate (stessa logica)

| Schermata | Oggetti con menu |
|---|---|
| Portafoglio | Progetto, nell'albero EPS e nelle tabelle Programmi correnti e Copie e scenari, anche con il pulsante a tre punti in fondo alla riga (Apri, Apri in..., Esporta, separatore, Elimina progetto...), nodo EPS (Nuovo progetto qui, Rinomina) |
| Struttura | Progetto in EPS e OBS (lo stesso menu del Portafoglio), nodo WBS (Nuovo figlio, Rientro, Riduci rientro, Su, Giù, Elimina, Apri in...), calendario, risorsa, codice, tavola, voce di elenco prezzi |
| Avanzamento | Riga di inserimento (Segna iniziata, Segna finita, Apri in..., Aggiungi nota) e inserimento da campo (Approva, Respingi) |
| Costi e ricavi | Riga di costo o di ricavo (Apri attività, Duplica, Elimina), riga di aggregazione (Apri in Gantt filtrato) |
| Controllo | KPI (Mostra l'elenco che lo genera), issue e rischi (Modifica, Accendi o spegni, Chiudi, Elimina, Apri in...) |
| Cronologia | Voce (Vai, Annulla fino a qui, Filtra su questo oggetto) |
| Barra laterale | Voce (Aggiungi ai Preferiti o Togli, Sposta su, Sposta giù, Apri nella finestra separata) |
