/* scambio dell'avanzamento tra telefono e computer con un file (meridian-campo) */
(function () {
  const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  /* file come lo prepara il telefono: due inserimenti Inviato, uno con foto, più uno su un'attività che non esiste */
  function file(p, extra) {
    const A = (c) => p.activities.find((a) => a.code === c);
    const at = p.dataDate + 'T16:00:00Z';
    const entries = [
      { id: 'pgT1', actId: A('A1030').id, actCode: 'A1030', by: 'u2', byName: 'Capocantiere', at, status: 'Inviato', values: { started: true, as: '2026-10-28', finished: false, af: '', pct: 15, rd: 120 }, note: 'Iniziato il getto dei pilastri', photos: [{ src: PX, date: p.dataDate }] },
      { id: 'pgT2', actId: A('A1025').id, actCode: 'A1025', by: 'u2', byName: 'Capocantiere', at, status: 'Inviato', values: { started: true, as: '2026-10-29', finished: false, af: '', pct: 10, rd: 12 }, note: '', photos: [] }
    ].concat(extra || []);
    return { format: 'meridian-campo', version: 1, project: { id: p.id, code: p.code }, by: 'Capocantiere', at, entries };
  }
  T.test('file del telefono con due inserimenti, uno con foto: sul computer due righe Inviato con origine campo-file, programma invariato', () => {
    const S = M.Store, p = S.confirmed(), AV = M.Views.avanzamento;
    const prima = JSON.stringify(p.activities), n0 = (p.progress || []).length, log0 = (p.log || []).length;
    const chk = AV.fieldFileCheck(file(p));
    T.eq(chk.rows.length, 2); T.eq(chk.valid, 2);
    T.eq(chk.rows[0].after, 'inizio 28/10/26, ' + M.U.pct(15) + ', rim. 120 g');
    const r = AV.fieldFileImport(file(p), 'prova.json');
    T.eq(r.added, 2);
    const nuovi = p.progress.slice(n0);
    T.eq(nuovi.map((e) => [e.id, e.status, e.origin]), [['pgT1', 'Inviato', 'campo-file'], ['pgT2', 'Inviato', 'campo-file']]);
    T.eq(nuovi[0].photos[0].src, PX, 'foto conservata');
    T.eq(JSON.stringify(p.activities), prima, 'il programma non cambia prima dell\'approvazione');
    T.eq(p.log.slice(log0).filter((e) => /^Inserimenti da campo/.test(e.label)).map((e) => e.origin), ['import'], 'una immissione nel registro');
    T.ok(M.App.pending(p).entries.some((e) => e.id === 'pgT1'), 'nella campanella');
  });
  T.test('una seconda importazione dello stesso file non crea doppioni', () => {
    const S = M.Store, p = S.confirmed(), AV = M.Views.avanzamento;
    AV.fieldFileImport(file(p));
    const n = p.progress.length;
    const chk = AV.fieldFileCheck(file(p));
    T.eq(chk.valid, 0); T.eq(chk.rows.map((r) => r.issues[0].t), ['già importato', 'già importato']);
    T.eq(AV.fieldFileImport(file(p)).added, 0); T.eq(p.progress.length, n);
  });
  T.test('un\'attività inesistente e un progetto diverso sono segnalati senza fermare le altre righe', () => {
    const S = M.Store, p = S.confirmed(), AV = M.Views.avanzamento;
    const x = { id: 'pgT3', actId: 'nessuna', actCode: 'A9999', by: 'u2', at: p.dataDate + 'T16:00:00Z', status: 'Inviato', values: { started: true, as: '2026-10-20', pct: 5, rd: 3 }, photos: [] };
    const chk = AV.fieldFileCheck(file(p, [x]));
    T.eq(chk.rows.map((r) => r.ok), [true, true, false]);
    T.eq(chk.rows[2].issues[0].t, 'attività mancante (A9999)');
    T.eq(AV.fieldFileImport(file(p, [x])).added, 2);
    const altro = file(p); altro.project = { id: 'pNessuno', code: 'XX' };
    const c2 = AV.fieldFileCheck(altro);
    T.eq(c2.valid, 0); T.ok(/^progetto diverso/.test(c2.rows[0].issues[0].t), 'progetto diverso');
    let msg = ''; try { AV.fieldFileCheck({ format: 'meridian-campo', version: 2, entries: [] }); } catch (e) { msg = e.message; }
    T.eq(msg, 'versione del file non supportata (2, attesa 1)');
  });
  T.test('Ricevi progetto sul telefono sostituisce il progetto con lo stesso id tenendo bozze e inserimenti locali', async () => {
    const S = M.Store, p = S.confirmed();
    const dati = await M.Transfer.exportForPhone(p);
    T.eq(dati.purpose, 'telefono'); T.ok(dati.window && dati.window.before >= 0, 'finestra di inserimento');
    p.progress.push({ id: 'pgB', actId: p.activities[3].id, by: 'u2', at: M.U.nowStamp(), status: 'Bozza', values: { pct: 1 } });
    const n = S.db.projects.length;
    const r = await M.Transfer.receiveProject(dati);
    T.ok(r.replaced, 'sostituito'); T.eq(S.db.projects.length, n);
    T.eq(r.project.id, p.id); T.eq(S.db.activeProject, p.id);
    T.ok(r.project.progress.some((e) => e.id === 'pgB' && e.status === 'Bozza'), 'bozza tenuta');
    T.ok(r.project.progress.filter((e) => e.id !== 'pgB').every((e) => e.onPc), 'quelli del computer non si rimandano');
    dati.project.activities[0].name = 'cambiato';
    let msg = ''; try { await M.Transfer.receiveProject(dati); } catch (e) { msg = e.message; }
    T.eq(msg, 'file modificato o danneggiato');
  });
})();
