/* ancore della guida: ogni collegamento dell'app porta a un id che esiste in guida/index.html */
T.test('ancore della guida: info, indici, lessico e pagine', async () => {
  const r = await fetch('guida/index.html', { cache: 'no-store' });
  T.ok(r.ok, 'guida/index.html non letta: ' + r.status);
  const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  const ids = new Set(Array.from(doc.querySelectorAll('[id]'), (el) => el.id));
  const mancano = [];
  const controlla = (dove, ancora) => { if (!ancora || !ids.has(ancora)) mancano.push(dove + ' → ' + (ancora || '(nessuna ancora)')); };
  /* voci delle icone i e degli indici di Earned Value */
  Object.entries(M.Info.I).forEach(([k, v]) => controlla('M.Info.I.' + k, v.guida));
  Object.entries(M.Info.EVI).forEach(([k, v]) => controlla('M.Info.EVI.' + k, v.guida));
  /* una voce del glossario per ogni chiave del lessico */
  Object.keys(M.Lex.TERMS).forEach((k) => controlla('M.Lex.TERMS.' + k, 'g-gl-' + k));
  /* un paragrafo per ogni modulo e sottopagina, per il pulsante "?" */
  Object.entries(M.Router.ROUTES).forEach(([mod, R]) => {
    controlla('M.Router.ROUTES ' + mod, M.Info.PAGES[mod]);
    (R.subs || []).forEach((sub) => controlla('M.Router.ROUTES ' + mod + '/' + sub, M.Info.PAGES[mod + '/' + sub]));
  });
  T.ok(!mancano.length, mancano.length + ' ancore mancanti: ' + mancano.join('; '));
});
