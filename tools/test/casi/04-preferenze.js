/* preferenze per utente */
T.test('scrittura e lettura di una preferenza', () => {
  const S = M.Store;
  S.setPref('panels.detail.dock', 'bottom');
  T.eq(S.pref('panels.detail.dock'), 'bottom');
  T.eq(S.pref('panels.detail.size'), 320, 'le altre chiavi restano');
});
T.test('preferenze distinte per utente', () => {
  const S = M.Store, u1 = S.db.users[0].id, u2 = S.db.users[1].id;
  S.db.currentUser = u1; S.setPref('palette', 'indaco', { render: false });
  S.db.currentUser = u2; T.eq(S.pref('palette'), 'meridiana', 'secondo utente');
  S.setPref('palette', 'petrolio', { render: false });
  S.db.currentUser = u1; T.eq(S.pref('palette'), 'indaco', 'primo utente');
});
T.test('chiavi mancanti completate con i predefiniti', () => {
  const S = M.Store, u = S.user();
  S.db.prefs[u.id] = { palette: 'cantiere', panels: { detail: { dock: 'left' } } };
  T.eq(S.pref('palette'), 'cantiere');
  T.eq(S.pref('panels.detail.dock'), 'left');
  T.eq(S.pref('panels.detail.size'), 320);
  T.eq(S.pref('gestures.snap'), 'workdays');
});
