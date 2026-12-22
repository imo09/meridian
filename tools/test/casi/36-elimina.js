/* eliminazione di un progetto: copie, baseline, programma corrente con i figli, ultimo rimasto */
(function () {
  const ids = () => M.Store.db.projects.map((p) => p.id).sort();
  T.test('Elimina: una copia BKG toglie un solo progetto, svuota Annulla e scrive nel registro', () => {
    const S = M.Store, prima = ids();
    S.mutate((w) => { w.activities.find((a) => a.type === 'task' && !a.as).od += 1; });
    T.eq(S.undo.length, 1);
    T.eq(S.projectChildren('pA_sc'), []);
    T.eq(S.deleteProject('pA_sc'), true);
    T.eq(ids(), prima.filter((x) => x !== 'pA_sc'));
    T.eq([S.undo.length, S.redo.length, S.db.activeProject], [0, 0, 'pA']);
    const lg = S.confirmed().log.slice(-1)[0];
    T.eq([lg.label, lg.changes.length], ['Elimina progetto ED-A_scenario+10%', 1]);
    T.eq(S.deleteProject('pA_sc'), false, 'già eliminato');
  });
  T.test('Elimina: un programma corrente con i figli toglie anche baseline e copie e apre un altro programma corrente', () => {
    const S = M.Store, prima = ids();
    S.ui.sel = S.confirmed().activities[0].id;
    const figli = S.projectChildren('pA').map((p) => p.id);
    T.eq(figli.slice().sort(), ['pA_0930', 'pA_bl', 'pA_sc']);
    T.eq(S.deleteProject('pA', { children: figli }), true);
    T.eq(ids(), prima.filter((x) => !/^pA/.test(x)));
    T.eq(S.confirmed().status, 'CURR'); T.ok(S.confirmed().id !== 'pA', 'aperto un altro programma');
    T.eq(S.ui.sel, null, 'selezione tolta');
  });
  T.test('Elimina: progetti di studio tra i figli; una baseline usata anche da un altro lavoro resta fuori', () => {
    const S = M.Store;
    const st = S.copyProject(S.proj('pA'), { code: 'STUDIO', status: 'BKG', work: 'ALTRO', kind: 'studio', studyOf: 'pA' });
    T.ok(S.projectChildren('pA').some((p) => p.id === st.id), 'studio nato dal programma');
    S.proj('pB').baselines.secondary = 'pA_bl';
    T.ok(!S.projectChildren('pA').some((p) => p.id === 'pA_bl'), 'baseline usata da un altro lavoro');
  });
  T.test('Elimina: una baseline in uso lascia vuoto il riferimento nei progetti che la usavano', () => {
    const S = M.Store;
    T.ok(S.projectChildren('pA_bl').some((p) => p.id === 'pA'), 'avviso: la usa il programma corrente');
    T.eq(S.deleteProject('pA_bl'), true);
    T.eq(S.proj('pA').baselines.project, ''); T.eq(S.baseline(S.proj('pA')), null);
    T.ok(S.db.projects.every((p) => !Object.values(p.baselines || {}).includes('pA_bl')), 'nessun riferimento rimasto');
  });
  T.test('Elimina: non passano l\'ultimo progetto rimasto e il progetto con un\'anteprima aperta', () => {
    const S = M.Store, tutti = ids();
    S.startPreview();
    T.eq([S.deleteLock('pA'), S.deleteProject('pA')], ['preview', false]);
    T.eq(S.deleteProject('pB', { children: ['pA'] }), false, 'anteprima su un figlio');
    S.cancelPreview();
    T.eq(S.deleteProject('pA', { children: tutti }), false, 'non si eliminano tutti');
    T.eq(ids(), tutti);
    T.eq(S.deleteProject('pA', { children: tutti.filter((x) => x !== 'pA' && x !== 'pB') }), true);
    T.eq(ids(), ['pB']);
    T.eq([S.deleteLock('pB'), S.deleteProject('pB')], ['last', false]);
    T.eq(ids(), ['pB']);
  });
})();
