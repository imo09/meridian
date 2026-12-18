/* gestore dei pannelli */
T.test('registrazione e aggancio di un pannello', () => {
  const P = M.Panels, S = M.Store;
  P.register({ id: 'prova', title: 'Prova', icon: 'info', render: () => '<p id="prova-x">contenuto di prova</p>' });
  T.ok(P.get('prova'), 'registrato');
  P.set('prova', { dock: 'bottom' }, { render: false });
  T.eq(S.pref('panels.prova.dock'), 'bottom');
  P.set('prova', { size: 300, pinned: true }, { render: false });
  T.eq(S.pref('panels.prova.dock'), 'bottom', 'il resto dello stato resta');
  T.eq(P.state('prova').size, 300);
});
T.test('apertura, disegno e chiusura', () => {
  const P = M.Panels;
  P.set('prova', { dock: 'bottom', pinned: true }, { render: false });
  P.open('prova');
  T.ok(P.isOpen('prova'), 'aperto');
  T.ok(document.querySelector('.dock-b [data-pbody="prova"]'), 'disegnato nella riga in basso');
  P.set('prova', { dock: 'float' });
  T.ok(document.querySelector('.floats .pfloat[data-panel="prova"]'), 'finestra nella pagina');
  P.set('prova', { dock: 'right', pinned: false });
  T.ok(document.querySelector('.dock-r .ptab[data-id="prova"]'), 'non fissato: linguetta');
  P.close('prova');
  T.ok(!P.isOpen('prova'), 'chiuso');
  T.ok(!document.querySelector('[data-panel="prova"]'), 'non più nella pagina');
});
