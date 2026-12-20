# Riferimento - lessico

Ogni termine dell'interfaccia che può cambiare con il lessico ha una chiave. Il codice usa sempre `L('chiave')` (forma breve) o `L('chiave', 'lungo')` (forma estesa), mai il testo scritto direttamente. Il lessico vale per il progetto aperto (`project.lexicon`); ogni voce si può personalizzare in Impostazioni > Lessico.

I termini del lessico costruzioni restano quelli della tabella; chi vuole parole diverse le cambia per il proprio progetto in Impostazioni > Lessico.

## 1. Programma e calcolo

| Chiave | Project management (breve / esteso) | Costruzioni (breve / esteso) | Nota |
|---|---|---|---|
| `project` | Progetto | Commessa | |
| `eps` | EPS / Struttura dei progetti | Albero delle commesse | |
| `obs` | OBS / Struttura organizzativa | Organigramma | |
| `wbs` | WBS / Struttura analitica del lavoro | Struttura lavori | |
| `activity` | Attività | Attività | |
| `milestone` | Milestone | Scadenza | |
| `loe` | Level of Effort / Attività di supporto | Attività di supporto | |
| `summary` | Riassuntivo WBS | Riepilogo | |
| `dataDate` | Data date / Data di aggiornamento | Data di aggiornamento | |
| `baseline` | Baseline | Programma di riferimento | |
| `od` | Durata originale | Durata prevista | |
| `rd` | Durata rimanente | Durata residua | |
| `ad` | Durata effettiva | Durata trascorsa | |
| `atc` | Durata a completamento | Durata a fine lavori | |
| `as` | Inizio effettivo | Inizio reale | |
| `af` | Fine effettiva | Fine reale | |
| `tf` | TF / Total float | Scorrimento totale | |
| `ff` | FF / Free float | Scorrimento libero | evita "margine", usato per l'economico |
| `crit` | Critica | Critica | |
| `critPath` | Percorso critico | Percorso critico | |
| `longest` | Percorso più lungo | Percorso più lungo | |
| `subcrit` | Sub-critica | Quasi critica | |
| `cstr` | Vincolo | Vincolo | |
| `lag` | Lag / Ritardo del legame | Lag / Ritardo del legame | |
| `relFS`, `relSS`, `relFF`, `relSF` | FS Fine-inizio, SS Inizio-inizio, FF Fine-fine, SF Inizio-fine | uguale | |
| `driving` | Spingente | Che comanda | |
| `physPct` | % fisica | Avanzamento fisico | |
| `durPct` | % durata | Avanzamento a tempo | |
| `retained` | Logica mantenuta | Rispetta i legami | sostituisce un termine in inglese |
| `override` | Priorità all'avanzamento | Segue l'avanzamento reale | sostituisce un termine in inglese |
| `durType` | Tipo di durata | Tipo di durata | i quattro valori diventano: "Durata e quantità fisse", "Durata e ritmo fissi", "Ritmo fisso", "Quantità fissa" |
| `susp` | Sospensione e ripresa | Sospensione e ripresa | nuovo |
| `cutoff` | Cut-off / Chiusura del periodo | Chiusura del periodo | |
| `periodStore` | Storicizza periodo | Chiudi il periodo | |
| `focus` | Focus | Focus | nome scelto |
| `trace` | Traccia | Traccia | |

## 2. Costi, ricavi e controllo

| Chiave | Project management (breve / esteso) | Costruzioni (breve / esteso) | Nota |
|---|---|---|---|
| `bac` | BAC / Budget a completamento | Costo totale di commessa | |
| `pv` | PV / Valore pianificato | Lavoro programmato a budget | |
| `ev` | EV / Valore guadagnato | Lavoro eseguito a budget | resta a costo di budget |
| `ac` | AC / Costo effettivo | Consuntivo costi | |
| `etc` | ETC / Stima per il completamento | Costo a finire | |
| `eac` | EAC / Stima a completamento | Costo a vita intera | |
| `sv` | SV / Varianza di schedulazione | Scostamento lavoro | |
| `cv` | CV / Varianza dei costi | Scostamento costi | |
| `vac` | VAC / Varianza a completamento | Scostamento a fine commessa | |
| `spi` | SPI / Indice di performance della schedulazione | Indice di avanzamento | |
| `cpi` | CPI / Indice di performance dei costi | Indice di efficienza dei costi | |
| `tcpi` | TCPI / Indice di performance a completamento | Efficienza necessaria a finire | |
| `es` | ES / Earned Schedule | Avanzamento in giorni | |
| `revenue` | Ricavi | Ricavi | nuovo |
| `revTotal` | Ricavi totali | Importo contrattuale aggiornato | contratto più varianti approvate |
| `prod` | Valore prodotto a ricavo | Produzione (SIL) | nuovo, calcolato sui prezzi contrattuali |
| `prodPlan` | Valore pianificato a ricavo | Produzione programmata | nuovo |
| `sal` | Stato avanzamento per la fatturazione | SAL | |
| `margin` | Margine | Margine | ricavi meno costi |
| `result` | Risultato del progetto | Risultato di commessa | |
| `contract` | Contratto | Contratto | |
| `variation` | Variante | Variante / perizia | |
| `cbs` | CBS / Conti di costo | Conti di costo | |
| `issue` | Issue | Criticità | |
| `risk` | Rischio | Rischio | |
| `opportunity` | Opportunità | Opportunità | |
| `expected` | Valore atteso | Valore atteso | probabilità per impatto |
| `contingency` | Riserva per rischi | Accantonamento rischi | |
| `curve` | Curva di distribuzione | Curva di distribuzione | |
| `curveTotal` | Curva sul totale | Curva sul totale | attività non iniziata |
| `curveRemaining` | Curva sul residuo | Curva sul residuo | attività in corso |

## 3. Valori e intestazioni

Sostituiscono i termini in inglese presi da altri programmi. Una sola forma, uguale nei due lessici salvo dove indicato.

| Chiave | Termine | Nota |
|---|---|---|
| `mustFinish` | Fine obbligatoria | sostituisce un termine in inglese |
| `plannedStart` | Inizio previsto | sostituisce un termine in inglese |
| `fperiods` | Periodi contabili | sostituisce un termine in inglese |
| `started` | Iniziata | casella dello stato |
| `finished` | Finita | casella dello stato |
| `upd` | Unità al giorno | assegnazioni |
| `budgeted` | A budget | assegnazioni |
| `actual` | Effettive | assegnazioni |
| `remaining` | Rimanenti | assegnazioni |
| `atCompletion` | A completamento | assegnazioni |
| `unitPrice` | Prezzo unitario | tipo di tariffa |
| `unitsPct` | % unità | tipo di % completamento |
| `typeTask` | Legata alle attività | tipo di attività |
| `typeRsrc` | Legata alle risorse | tipo di attività |
| `typeStart` | Milestone di inizio / Scadenza di inizio (costruzioni) | tipo di attività |
| `typeFinish` | Milestone di fine / Scadenza di fine (costruzioni) | tipo di attività |
| `dtFDU` | Durata e ritmo fissi | tipo di durata |
| `dtFDQ` | Durata e quantità fisse | tipo di durata |
| `dtFR` | Ritmo fisso | tipo di durata |
| `dtFQ` | Quantità fissa | tipo di durata |
| `cstrSNET` | Inizio non prima del | vincolo |
| `cstrFNET` | Fine non prima del | vincolo |
| `cstrSNLT` | Inizio non oltre il | vincolo |
| `cstrFNLT` | Fine non oltre il | vincolo |
| `cstrSO` | Inizio il | vincolo |
| `cstrFO` | Fine il | vincolo |
| `cstrMSO` | Inizio obbligatorio il | vincolo |
| `cstrMFO` | Fine obbligatoria il | vincolo |
| `cstrALAP` | Il più tardi possibile | vincolo |
| `blProject` | Di progetto | ruolo della baseline |
| `blPrimary` | Primaria | ruolo della baseline |
| `blSecondary` | Secondaria | ruolo della baseline |
| `blTertiary` | Terziaria | ruolo della baseline |
| `respAvoid` | Evitare | risposta al rischio |
| `respMitigate` | Mitigare | risposta al rischio |
| `respTransfer` | Trasferire | risposta al rischio |
| `respAccept` | Accettare | risposta al rischio |
| `respExploit` | Sfruttare | risposta al rischio |
| `respEnhance` | Migliorare | risposta al rischio |
| `respShare` | Condividere | risposta al rischio |

## 4. Regole

1. **Acronimi**: nel lessico project management l'acronimo resta nella forma breve (SPI, CPI); nel lessico costruzioni si usa la parola, e l'acronimo compare solo nell'info rapida.
2. **Formule e guida**: le formule mostrano la forma del lessico scelto ("Indice di avanzamento = Lavoro eseguito a budget / Lavoro programmato a budget"); il glossario della guida mostra le due forme.
3. **Esportazioni e stampe**: usano il lessico del progetto; le colonne degli export XER, PMXML e MSPDI restano quelle tecniche dei formati.
4. **Personalizzazione**: una voce personalizzata vale per quel progetto; "Ripristina" torna al lessico scelto. Le copie di un progetto ereditano il lessico.
5. **Nuove chiavi**: ogni nuovo termine si aggiunge a `js/lexicon.js` e a questa tabella nello stesso commit.
6. **Testi con più termini**: `M.Lex.fill(testo)` sostituisce i segnaposto `{chiave}`, `{chiave|esteso}` e `{~chiave}` (minuscola iniziale, per l'uso dentro una frase); `M.Lex.low(termine)` mette la minuscola iniziale salvo negli acronimi.
