/* meridian - lessico: ogni termine dell'interfaccia passa da M.L(chiave, forma); valori in docs/v2/riferimenti/lessico.md */
(function (M) {
  'use strict';

  /* chiave: { pm: [breve, esteso], cos: [breve, esteso] } (project management e costruzioni) */
  const TERMS = {
    project: { pm: ['Progetto', 'Progetto'], cos: ['Commessa', 'Commessa'] },
    eps: { pm: ['EPS', 'Struttura dei progetti'], cos: ['Albero delle commesse', 'Albero delle commesse'] },
    obs: { pm: ['OBS', 'Struttura organizzativa'], cos: ['Organigramma', 'Organigramma'] },
    wbs: { pm: ['WBS', 'Struttura analitica del lavoro'], cos: ['Struttura lavori', 'Struttura lavori'] },
    activity: { pm: ['Attività', 'Attività'], cos: ['Attività', 'Attività'] },
    milestone: { pm: ['Milestone', 'Milestone'], cos: ['Scadenza', 'Scadenza'] },
    loe: { pm: ['Level of Effort', 'Attività di supporto'], cos: ['Attività di supporto', 'Attività di supporto'] },
    summary: { pm: ['Riassuntivo WBS', 'Riassuntivo WBS'], cos: ['Riepilogo', 'Riepilogo'] },
    dataDate: { pm: ['Data date', 'Data di aggiornamento'], cos: ['Data di aggiornamento', 'Data di aggiornamento'] },
    baseline: { pm: ['Baseline', 'Baseline'], cos: ['Programma di riferimento', 'Programma di riferimento'] },
    od: { pm: ['Durata originale', 'Durata originale'], cos: ['Durata prevista', 'Durata prevista'] },
    rd: { pm: ['Durata rimanente', 'Durata rimanente'], cos: ['Durata residua', 'Durata residua'] },
    ad: { pm: ['Durata effettiva', 'Durata effettiva'], cos: ['Durata trascorsa', 'Durata trascorsa'] },
    atc: { pm: ['Durata a completamento', 'Durata a completamento'], cos: ['Durata a fine lavori', 'Durata a fine lavori'] },
    as: { pm: ['Inizio effettivo', 'Inizio effettivo'], cos: ['Inizio reale', 'Inizio reale'] },
    af: { pm: ['Fine effettiva', 'Fine effettiva'], cos: ['Fine reale', 'Fine reale'] },
    tf: { pm: ['TF', 'Total float'], cos: ['Scorrimento totale', 'Scorrimento totale'] },
    ff: { pm: ['FF', 'Free float'], cos: ['Scorrimento libero', 'Scorrimento libero'] },
    crit: { pm: ['Critica', 'Critica'], cos: ['Critica', 'Critica'] },
    critPath: { pm: ['Percorso critico', 'Percorso critico'], cos: ['Percorso critico', 'Percorso critico'] },
    longest: { pm: ['Percorso più lungo', 'Percorso più lungo'], cos: ['Percorso più lungo', 'Percorso più lungo'] },
    subcrit: { pm: ['Sub-critica', 'Sub-critica'], cos: ['Quasi critica', 'Quasi critica'] },
    cstr: { pm: ['Vincolo', 'Vincolo'], cos: ['Vincolo', 'Vincolo'] },
    lag: { pm: ['Lag', 'Ritardo del legame'], cos: ['Lag', 'Ritardo del legame'] },
    relFS: { pm: ['FS', 'FS Fine-inizio'], cos: ['FS', 'FS Fine-inizio'] },
    relSS: { pm: ['SS', 'SS Inizio-inizio'], cos: ['SS', 'SS Inizio-inizio'] },
    relFF: { pm: ['FF', 'FF Fine-fine'], cos: ['FF', 'FF Fine-fine'] },
    relSF: { pm: ['SF', 'SF Inizio-fine'], cos: ['SF', 'SF Inizio-fine'] },
    driving: { pm: ['Spingente', 'Spingente'], cos: ['Che comanda', 'Che comanda'] },
    physPct: { pm: ['% fisica', '% fisica'], cos: ['Avanzamento fisico', 'Avanzamento fisico'] },
    durPct: { pm: ['% durata', '% durata'], cos: ['Avanzamento a tempo', 'Avanzamento a tempo'] },
    retained: { pm: ['Logica mantenuta', 'Logica mantenuta'], cos: ['Rispetta i legami', 'Rispetta i legami'] },
    override: { pm: ['Priorità all\'avanzamento', 'Priorità all\'avanzamento'], cos: ['Segue l\'avanzamento reale', 'Segue l\'avanzamento reale'] },
    durType: { pm: ['Tipo di durata', 'Tipo di durata'], cos: ['Tipo di durata', 'Tipo di durata'] },
    susp: { pm: ['Sospensione e ripresa', 'Sospensione e ripresa'], cos: ['Sospensione e ripresa', 'Sospensione e ripresa'] },
    cutoff: { pm: ['Cut-off', 'Chiusura del periodo'], cos: ['Chiusura del periodo', 'Chiusura del periodo'] },
    periodStore: { pm: ['Storicizza periodo', 'Storicizza periodo'], cos: ['Chiudi il periodo', 'Chiudi il periodo'] },
    focus: { pm: ['Focus', 'Focus'], cos: ['Focus', 'Focus'] },
    trace: { pm: ['Traccia', 'Traccia'], cos: ['Traccia', 'Traccia'] },
    bac: { pm: ['BAC', 'Budget a completamento'], cos: ['Costo totale di commessa', 'Costo totale di commessa'] },
    pv: { pm: ['PV', 'Valore pianificato'], cos: ['Lavoro programmato a budget', 'Lavoro programmato a budget'] },
    ev: { pm: ['EV', 'Valore guadagnato'], cos: ['Lavoro eseguito a budget', 'Lavoro eseguito a budget'] },
    ac: { pm: ['AC', 'Costo effettivo'], cos: ['Consuntivo costi', 'Consuntivo costi'] },
    etc: { pm: ['ETC', 'Stima per il completamento'], cos: ['Costo a finire', 'Costo a finire'] },
    eac: { pm: ['EAC', 'Stima a completamento'], cos: ['Costo a vita intera', 'Costo a vita intera'] },
    sv: { pm: ['SV', 'Varianza di schedulazione'], cos: ['Scostamento lavoro', 'Scostamento lavoro'] },
    cv: { pm: ['CV', 'Varianza dei costi'], cos: ['Scostamento costi', 'Scostamento costi'] },
    vac: { pm: ['VAC', 'Varianza a completamento'], cos: ['Scostamento a fine commessa', 'Scostamento a fine commessa'] },
    spi: { pm: ['SPI', 'Indice di performance della schedulazione'], cos: ['Indice di avanzamento', 'Indice di avanzamento'] },
    cpi: { pm: ['CPI', 'Indice di performance dei costi'], cos: ['Indice di efficienza dei costi', 'Indice di efficienza dei costi'] },
    tcpi: { pm: ['TCPI', 'Indice di performance a completamento'], cos: ['Efficienza necessaria a finire', 'Efficienza necessaria a finire'] },
    es: { pm: ['ES', 'Earned Schedule'], cos: ['Avanzamento in giorni', 'Avanzamento in giorni'] },
    revenue: { pm: ['Ricavi', 'Ricavi'], cos: ['Ricavi', 'Ricavi'] },
    revTotal: { pm: ['Ricavi totali', 'Ricavi totali'], cos: ['Importo contrattuale aggiornato', 'Importo contrattuale aggiornato'] },
    prod: { pm: ['Valore prodotto a ricavo', 'Valore prodotto a ricavo'], cos: ['Produzione (SIL)', 'Produzione (SIL)'] },
    prodPlan: { pm: ['Valore pianificato a ricavo', 'Valore pianificato a ricavo'], cos: ['Produzione programmata', 'Produzione programmata'] },
    sal: { pm: ['Stato avanzamento per la fatturazione', 'Stato avanzamento per la fatturazione'], cos: ['SAL', 'SAL'] },
    margin: { pm: ['Margine', 'Margine'], cos: ['Margine', 'Margine'] },
    result: { pm: ['Risultato del progetto', 'Risultato del progetto'], cos: ['Risultato di commessa', 'Risultato di commessa'] },
    contract: { pm: ['Contratto', 'Contratto'], cos: ['Contratto', 'Contratto'] },
    variation: { pm: ['Variante', 'Variante'], cos: ['Variante', 'Variante o perizia'] },
    cbs: { pm: ['CBS', 'Conti di costo'], cos: ['Conti di costo', 'Conti di costo'] },
    issue: { pm: ['Issue', 'Issue'], cos: ['Criticità', 'Criticità'] },
    risk: { pm: ['Rischio', 'Rischio'], cos: ['Rischio', 'Rischio'] },
    opportunity: { pm: ['Opportunità', 'Opportunità'], cos: ['Opportunità', 'Opportunità'] },
    expected: { pm: ['Valore atteso', 'Valore atteso'], cos: ['Valore atteso', 'Valore atteso'] },
    contingency: { pm: ['Riserva per rischi', 'Riserva per rischi'], cos: ['Accantonamento rischi', 'Accantonamento rischi'] },
    curve: { pm: ['Curva di distribuzione', 'Curva di distribuzione'], cos: ['Curva di distribuzione', 'Curva di distribuzione'] },
    curveTotal: { pm: ['Curva sul totale', 'Curva sul totale'], cos: ['Curva sul totale', 'Curva sul totale'] },
    curveRemaining: { pm: ['Curva sul residuo', 'Curva sul residuo'], cos: ['Curva sul residuo', 'Curva sul residuo'] },
    /* valori e intestazioni che sostituiscono termini in inglese (lessico.md, sezione 3) */
    mustFinish: { pm: ['Fine obbligatoria', 'Fine obbligatoria'], cos: ['Fine obbligatoria', 'Fine obbligatoria'] },
    plannedStart: { pm: ['Inizio previsto', 'Inizio previsto'], cos: ['Inizio previsto', 'Inizio previsto'] },
    fperiods: { pm: ['Periodi contabili', 'Periodi contabili'], cos: ['Periodi contabili', 'Periodi contabili'] },
    started: { pm: ['Iniziata', 'Iniziata'], cos: ['Iniziata', 'Iniziata'] },
    finished: { pm: ['Finita', 'Finita'], cos: ['Finita', 'Finita'] },
    upd: { pm: ['Unità al giorno', 'Unità al giorno'], cos: ['Unità al giorno', 'Unità al giorno'] },
    budgeted: { pm: ['A budget', 'A budget'], cos: ['A budget', 'A budget'] },
    actual: { pm: ['Effettive', 'Effettive'], cos: ['Effettive', 'Effettive'] },
    remaining: { pm: ['Rimanenti', 'Rimanenti'], cos: ['Rimanenti', 'Rimanenti'] },
    atCompletion: { pm: ['A completamento', 'A completamento'], cos: ['A completamento', 'A completamento'] },
    unitPrice: { pm: ['Prezzo unitario', 'Prezzo unitario'], cos: ['Prezzo unitario', 'Prezzo unitario'] },
    unitsPct: { pm: ['% unità', '% unità'], cos: ['% unità', '% unità'] },
    typeTask: { pm: ['Legata alle attività', 'Legata alle attività'], cos: ['Legata alle attività', 'Legata alle attività'] },
    typeRsrc: { pm: ['Legata alle risorse', 'Legata alle risorse'], cos: ['Legata alle risorse', 'Legata alle risorse'] },
    dtFDU: { pm: ['Durata e ritmo fissi', 'Durata e ritmo fissi'], cos: ['Durata e ritmo fissi', 'Durata e ritmo fissi'] },
    dtFDQ: { pm: ['Durata e quantità fisse', 'Durata e quantità fisse'], cos: ['Durata e quantità fisse', 'Durata e quantità fisse'] },
    typeStart: { pm: ['Milestone di inizio', 'Milestone di inizio'], cos: ['Scadenza di inizio', 'Scadenza di inizio'] },
    typeFinish: { pm: ['Milestone di fine', 'Milestone di fine'], cos: ['Scadenza di fine', 'Scadenza di fine'] },
    dtFR: { pm: ['Ritmo fisso', 'Ritmo fisso'], cos: ['Ritmo fisso', 'Ritmo fisso'] },
    dtFQ: { pm: ['Quantità fissa', 'Quantità fissa'], cos: ['Quantità fissa', 'Quantità fissa'] },
    cstrSNET: { pm: ['Inizio non prima del', 'Inizio non prima del'], cos: ['Inizio non prima del', 'Inizio non prima del'] },
    cstrFNET: { pm: ['Fine non prima del', 'Fine non prima del'], cos: ['Fine non prima del', 'Fine non prima del'] },
    cstrSNLT: { pm: ['Inizio non oltre il', 'Inizio non oltre il'], cos: ['Inizio non oltre il', 'Inizio non oltre il'] },
    cstrFNLT: { pm: ['Fine non oltre il', 'Fine non oltre il'], cos: ['Fine non oltre il', 'Fine non oltre il'] },
    cstrSO: { pm: ['Inizio il', 'Inizio il'], cos: ['Inizio il', 'Inizio il'] },
    cstrFO: { pm: ['Fine il', 'Fine il'], cos: ['Fine il', 'Fine il'] },
    cstrMSO: { pm: ['Inizio obbligatorio il', 'Inizio obbligatorio il'], cos: ['Inizio obbligatorio il', 'Inizio obbligatorio il'] },
    cstrMFO: { pm: ['Fine obbligatoria il', 'Fine obbligatoria il'], cos: ['Fine obbligatoria il', 'Fine obbligatoria il'] },
    cstrALAP: { pm: ['Il più tardi possibile', 'Il più tardi possibile'], cos: ['Il più tardi possibile', 'Il più tardi possibile'] },
    blProject: { pm: ['Di progetto', 'Di progetto'], cos: ['Di progetto', 'Di progetto'] },
    blPrimary: { pm: ['Primaria', 'Primaria'], cos: ['Primario', 'Primario'] },
    blSecondary: { pm: ['Secondaria', 'Secondaria'], cos: ['Secondario', 'Secondario'] },
    blTertiary: { pm: ['Terziaria', 'Terziaria'], cos: ['Terziario', 'Terziario'] },
    respAvoid: { pm: ['Evitare', 'Evitare'], cos: ['Evitare', 'Evitare'] },
    respMitigate: { pm: ['Mitigare', 'Mitigare'], cos: ['Mitigare', 'Mitigare'] },
    respTransfer: { pm: ['Trasferire', 'Trasferire'], cos: ['Trasferire', 'Trasferire'] },
    respAccept: { pm: ['Accettare', 'Accettare'], cos: ['Accettare', 'Accettare'] },
    respExploit: { pm: ['Sfruttare', 'Sfruttare'], cos: ['Sfruttare', 'Sfruttare'] },
    respEnhance: { pm: ['Migliorare', 'Migliorare'], cos: ['Migliorare', 'Migliorare'] },
    respShare: { pm: ['Condividere', 'Condividere'], cos: ['Condividere', 'Condividere'] }
  };
  /* forme usate dentro le frasi: seguono la base scelta, ma non sono voci del glossario né personalizzabili */
  const FRASI = {
    epsNode: { pm: ['Nodo EPS', 'Nodo EPS'], cos: ['Nodo delle commesse', 'Nodo delle commesse'] },
    epsBranch: { pm: ['Ramo EPS', 'Ramo EPS'], cos: ['Ramo delle commesse', 'Ramo delle commesse'] },
    epsTree: { pm: ['Albero EPS', 'Albero EPS'], cos: ['Albero delle commesse', 'Albero delle commesse'] },
    obsNode: { pm: ['Nodo OBS', 'Nodo OBS'], cos: ['Nodo dell\'organigramma', 'Nodo dell\'organigramma'] },
    obsBranch: { pm: ['Ramo OBS', 'Ramo OBS'], cos: ['Ramo dell\'organigramma', 'Ramo dell\'organigramma'] },
    wbsNode: { pm: ['Nodo WBS', 'Nodo WBS'], cos: ['Nodo della struttura lavori', 'Nodo della struttura lavori'] },
    blNew: { pm: ['Nuova baseline', 'Nuova baseline'], cos: ['Nuovo programma di riferimento', 'Nuovo programma di riferimento'] },
    blShort: { pm: ['BL', 'Baseline'], cos: ['riferimento', 'Programma di riferimento'] },
    blNone: { pm: ['non assegnata', 'non assegnata'], cos: ['non assegnato', 'non assegnato'] },
    projOpen: { pm: ['Progetto aperto', 'Progetto aperto'], cos: ['Commessa aperta', 'Commessa aperta'] },
    projCurrent: { pm: ['Progetti correnti', 'Progetti correnti'], cos: ['Commesse correnti', 'Commesse correnti'] },
    projNew: { pm: ['Nuovo progetto', 'Nuovo progetto'], cos: ['Nuova commessa', 'Nuova commessa'] },
    projCreate: { pm: ['Crea progetto', 'Crea progetto'], cos: ['Crea commessa', 'Crea commessa'] },
    projDelete: { pm: ['Elimina progetto', 'Elimina progetto'], cos: ['Elimina commessa', 'Elimina commessa'] },
    projMany: { pm: ['Progetti', 'Progetti'], cos: ['Commesse', 'Commesse'] },
    projOf: { pm: ['del progetto', 'del progetto'], cos: ['della commessa', 'della commessa'] },
    issueLog: { pm: ['Issue log', 'Issue log'], cos: ['Registro criticità', 'Registro criticità'] },
    lookahead: { pm: ['Look-ahead di cantiere', 'Look-ahead di cantiere'], cos: ['Programma a breve di cantiere', 'Programma a breve di cantiere'] },
    float: { pm: ['Float', 'Float'], cos: ['Scorrimento', 'Scorrimento'] },
    cutoffNext: { pm: ['Prossimo cut-off', 'Prossimo cut-off'], cos: ['Prossima chiusura del periodo', 'Prossima chiusura del periodo'] },
    cutoffPrev: { pm: ['Rispetto al cut-off precedente', 'Rispetto al cut-off precedente'], cos: ['Rispetto alla chiusura precedente', 'Rispetto alla chiusura precedente'] },
    cutoffAt: { pm: ['Il cut-off', 'Il cut-off'], cos: ['La chiusura del periodo', 'La chiusura del periodo'] }
  };
  const BASES = [['pm', 'Project management'], ['cos', 'Costruzioni']];

  /* forma: 'breve' (predefinita) o 'esteso' (anche 'lungo') */
  function L(key, forma) {
    const i = forma === 'esteso' || forma === 'lungo' ? 1 : 0;
    const S = M.Store;
    const lx = (S && S.db && S.P && S.P() && S.P().lexicon) || { base: 'pm', custom: {} };
    const c = (lx.custom || {})[key];
    if (c !== undefined && c !== null && c !== '') return Array.isArray(c) ? (c[i] || c[0]) : String(c);
    const t = TERMS[key] || FRASI[key];
    if (!t) { console.warn('lessico: chiave sconosciuta', key); return '[' + key + ']'; }
    return (t[lx.base] || t.pm)[i];
  }

  /* termine di una base data (pm o cos), senza voci personalizzate e senza M.Store: lo usa anche la guida */
  function label(key, base, forma) {
    const t = TERMS[key] || FRASI[key];
    if (!t) return '[' + key + ']';
    return (t[base] || t.pm)[forma === 'esteso' || forma === 'lungo' ? 1 : 0];
  }

  /* cambia il lessico di un progetto (base e voci personalizzate) */
  function set(p, base, custom) {
    const id = (p || M.Store.P()).id;
    return M.Store.mutate((w) => {
      if (w.id !== id) return;
      w.lexicon = { base: base === 'cos' ? 'cos' : 'pm', custom: Object.assign({}, custom || {}) };
    }, { cap: 'structure', affects: false, label: 'Lessico ' + (base === 'cos' ? 'costruzioni' : 'project management') });
  }

  /* minuscola iniziale per l'uso dentro una frase, salvo acronimi (SPI resta SPI) */
  function low(s) { s = String(s); return s.length > 1 && s[1] === s[1].toLowerCase() && s[1] !== s[1].toUpperCase() ? s[0].toLowerCase() + s.slice(1) : s; }
  /* articoli davanti a "scorrimento": lo, dello, allo */
  /* testo con segnaposto: {chiave}, {chiave|esteso}, {~chiave} in minuscolo */
  function fill(t) { return String(t).replace(/\{(~?)(\w+)(?:\|(\w+))?\}/g, (m, lo, k, f) => { const v = L(k, f); return lo ? low(v) : v; }).replace(/\b(il|del|al|dal|nel|sul) (?=scorrimento)/g, (m, a) => ({ il: 'lo ', del: 'dello ', al: 'allo ', dal: 'dallo ', nel: 'nello ', sul: 'sullo ' })[a]); }

  /* messaggi salvati con il calcolo: i termini seguono il lessico di oggi, non quello di quando sono stati scritti */
  function retell(t) {
    return [['dataDate'], ['tf', 'esteso']].reduce((s, [k, f]) => BASES.reduce((x, [b]) => { const v = low(label(k, b, f)), n = low(L(k, f)); return v === n || n.includes(v) ? x : x.split(v).join(n); }, s), String(t || ''));
  }

  M.Lex = { TERMS, BASES, label, set, low, fill, retell };
  M.L = L;
})(window.M = window.M || {});
