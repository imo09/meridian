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
    curveRemaining: { pm: ['Curva sul residuo', 'Curva sul residuo'], cos: ['Curva sul residuo', 'Curva sul residuo'] }
  };
  const BASES = [['pm', 'Project management'], ['cos', 'Costruzioni']];

  /* forma: 'breve' (predefinita) o 'esteso' (anche 'lungo') */
  function L(key, forma) {
    const i = forma === 'esteso' || forma === 'lungo' ? 1 : 0;
    const S = M.Store;
    const lx = (S && S.db && S.P && S.P() && S.P().lexicon) || { base: 'pm', custom: {} };
    const c = (lx.custom || {})[key];
    if (c !== undefined && c !== null && c !== '') return Array.isArray(c) ? (c[i] || c[0]) : String(c);
    const t = TERMS[key];
    if (!t) { console.warn('lessico: chiave sconosciuta', key); return '[' + key + ']'; }
    return (t[lx.base] || t.pm)[i];
  }

  /* cambia il lessico di un progetto (base e voci personalizzate) */
  function set(p, base, custom) {
    const id = (p || M.Store.P()).id;
    return M.Store.mutate((w) => {
      if (w.id !== id) return;
      w.lexicon = { base: base === 'cos' ? 'cos' : 'pm', custom: Object.assign({}, custom || {}) };
    }, { cap: 'structure', affects: false, label: 'Lessico ' + (base === 'cos' ? 'costruzioni' : 'project management') });
  }

  M.Lex = { TERMS, BASES, set };
  M.L = L;
})(window.M = window.M || {});
