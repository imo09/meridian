/* gestore delle scorciatoie */
T.test('combinazione da un evento', () => {
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })), 'Ctrl+z');
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: 'F', shiftKey: true })), 'Maiusc+f');
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: '?', shiftKey: true })), '?');
  T.eq(M.Keys.combo(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true })), 'Maiusc+F10');
});
T.test('azione trovata dalla combinazione', () => {
  T.eq(M.Keys.find('Ctrl+z').id, 'undo');
  T.eq(M.Keys.label('undo'), 'Ctrl+Z');
});
T.test('combinazioni riservate e conflitti', () => {
  T.ok(!M.Keys.setBinding('undo', 'Ctrl+t').ok, 'riservata rifiutata');
  T.eq(M.Keys.setBinding('schedule', 'Ctrl+z').conflict, 'undo');
  T.eq(M.Keys.find('Ctrl+z').id, 'undo', 'niente salvato senza conferma');
});
T.test('sostituzione forzata e ritorno alle predefinite', () => {
  T.ok(M.Keys.setBinding('schedule', 'Ctrl+z', { force: true }).ok);
  T.eq(M.Keys.find('Ctrl+z').id, 'schedule');
  T.eq(M.Keys.bindings().undo, [], 'tolta all\'altra azione');
  M.Keys.reset();
  T.eq(M.Keys.find('Ctrl+z').id, 'undo');
  T.eq(M.Keys.bindings().schedule, ['F9']);
});
