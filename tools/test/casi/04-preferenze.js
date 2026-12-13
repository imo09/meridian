/* preferenze per utente */
T.test('scrittura e lettura di una preferenza', () => {
  const S = M.Store;
  S.setPref('panels.detail.dock', 'bottom', { render: false });
  T.eq(S.pref('panels.detail.dock'), 'bottom');
  T.eq(S.pref('panels.detail.size'), 320, 'le altre chiavi restano');
});
T.test('preferenze distinte per utente', () => {
  const S = M.Store, u0 = S.db.currentUser;
  S.setPref('panels.detail.dock', 'bottom', { render: false });
  S.db.currentUser = S.db.users.find((u) => u.id !== u0).id;
  T.eq(S.pref('panels.detail.dock'), 'right', 'altro utente');
  S.db.currentUser = u0;
  T.eq(S.pref('panels.detail.dock'), 'bottom', 'utente di partenza');
});
T.test('chiavi mancanti completate con i predefiniti', () => {
  const S = M.Store; const p = S.prefs(); delete p.gestures; p.guide = { level: 'essenziale' };
  T.eq(S.pref('gestures.snap'), 'workdays'); T.eq(S.pref('guide.level'), 'essenziale'); T.eq(S.pref('guide.f1'), true);
});
