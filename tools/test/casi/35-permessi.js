/* stato di modifica e permessi: motivo della sola lettura, dati comuni, ultimo amministratore */
T.test('Permessi: con una baseline aperta il motivo è la baseline e i dati comuni restano modificabili', () => {
  const S = M.Store;
  S.db.activeProject = S.db.projects.find((p) => p.status === 'BASE').id;
  T.eq(S.lock('schedule'), 'baseline');
  T.eq(S.canGlobal('structure'), true);
  T.eq(S.can('structure'), false);
  const prima = JSON.stringify(S.confirmed());
  T.eq(S.mutate((w) => { w.activities[0].od += 1; }), false);
  T.eq(JSON.stringify(S.confirmed()), prima, 'progetto invariato');
  T.ok(S.lockText('baseline').includes(S.confirmed().code), S.lockText('baseline'));
});
T.test('Permessi: il ruolo Sola lettura blocca per ruolo', () => {
  const S = M.Store;
  S.db.currentUser = 'u4';
  T.eq(S.lock('schedule'), 'role');
  T.eq(S.canGlobal('structure'), false);
  T.ok(S.lockText('role').includes(S.role().name), S.lockText('role'));
});
T.test('Permessi: nella vista telefono il motivo è il telefono', () => {
  const S = M.Store, era = S.phone;
  S.phone = true;
  try { T.eq(S.lock('schedule'), 'phone'); T.eq(S.canGlobal('structure'), false); } finally { S.phone = era; }
  T.eq(S.lock('schedule'), null);
});
T.test('Permessi: l\'unico amministratore non cambia ruolo e non si elimina', () => {
  const S = M.Store, i = S.db.users.findIndex((u) => u.role === 'admin');
  T.eq(S.db.users.filter((u) => u.role === 'admin').length, 1);
  const el = (k, value) => ({ value, getAttribute: (a) => ({ 'data-i': String(i), 'data-k': k })[a] });
  M.C.userF(el('role', 'viewer'));
  T.eq(S.db.users[i].role, 'admin');
  const n = S.db.users.length;
  M.A.userDel(el('role'));
  T.eq([S.db.users.length, M.UI.modalOpen()], [n, false]);
  /* con un secondo amministratore il ruolo si cambia */
  S.db.users.find((u, j) => j !== i).role = 'admin';
  M.C.userF(el('role', 'planner'));
  T.eq(S.db.users[i].role, 'planner');
});
T.test('Permessi: la pillola della barra superiore dice lo stato', () => {
  const S = M.Store;
  T.ok(/class="est ed".*Modifica attiva/.test(M.App.top()));
  S.db.activeProject = S.db.projects.find((p) => p.status === 'BASE').id;
  T.ok(/class="est ro" data-a="lockInfo".*Sola lettura: baseline/.test(M.App.top()));
});
