/* gestore delle scorciatoie */
T.test('combinazione da un evento', () => {
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })), 'Ctrl+z');
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: 'Z', ctrlKey: true, shiftKey: true })), 'Ctrl+Maiusc+z');
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: '?', shiftKey: true })), '?');
  T.eq(M.Keys.label('schedule'), 'F9');
});
T.test('azione di una combinazione', () => {
  T.eq(M.Keys.find('Ctrl+z').id, 'undo');
});
T.test('combinazioni riservate e conflitti', () => {
  T.ok(!M.Keys.setBinding('undo', 'Ctrl+t').ok, 'riservata rifiutata');
  T.eq(M.Keys.setBinding('schedule', 'Ctrl+z').conflict, 'undo');
  T.eq(M.Keys.find('Ctrl+z').id, 'undo', 'niente salvato senza conferma');
  T.ok(M.Keys.setBinding('schedule', 'Ctrl+z', { force: true }).ok, 'sostituzione confermata');
  T.eq(M.Keys.find('Ctrl+z').id, 'schedule');
  T.eq(M.Keys.bindings().undo, [], 'la vecchia resta senza combinazione');
  M.Keys.reset();
  T.eq(M.Keys.find('Ctrl+z').id, 'undo', 'predefinite');
});
