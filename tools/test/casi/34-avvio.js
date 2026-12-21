/* splash di avvio: esce da sola, con un tocco o dopo 5 secondi, e si può spegnere; file della pagina con l'impronta */
(function () {
  const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
  /* pagina vera in un riquadro, senza gli altri script: è il caso in cui l'avvio non finisce mai */
  async function pagina(spenta) {
    const html = (await (await fetch('index.html', { cache: 'no-store' })).text()).replace(/<script src="[^"]*"><\/script>/g, '');
    const prima = localStorage.getItem('meridian.splash');
    localStorage.setItem('meridian.splash', spenta ? '0' : '1');
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:600px';
    document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    /* gli script della pagina partono dopo i fogli di stile: si aspetta la fine del caricamento */
    for (let i = 0; i < 100 && f.contentDocument.readyState !== 'complete'; i++) await attendi(20);
    if (prima === null) localStorage.removeItem('meridian.splash'); else localStorage.setItem('meridian.splash', prima);
    return f;
  }

  T.test('Avvio: la splash si chiude con un tocco e lascia l\'avviso con Ricarica', async () => {
    const f = await pagina(false), d = f.contentDocument;
    try {
      T.ok(d.getElementById('splash'), 'la splash non compare');
      d.getElementById('splash').click();
      await attendi(400);
      T.ok(!d.getElementById('splash'), 'la splash è rimasta dopo il tocco');
      T.ok(d.querySelector('#app .avvio button'), 'manca il pulsante Ricarica');
    } finally { f.remove(); }
  });
  T.test('Avvio: la splash si chiude da sola dopo 5 secondi anche se l\'avvio non finisce', async () => {
    const f = await pagina(false), d = f.contentDocument;
    try {
      await attendi(3000);
      T.ok(d.getElementById('splash'), 'la splash è uscita troppo presto');
      await attendi(2700);
      T.ok(!d.getElementById('splash'), 'la splash è rimasta dopo 5 secondi');
    } finally { f.remove(); }
  });
  T.test('Avvio: con la schermata di avvio disattivata la splash non si vede', async () => {
    const f = await pagina(true), d = f.contentDocument;
    try { T.eq(f.contentWindow.getComputedStyle(d.getElementById('splash')).display, 'none'); } finally { f.remove(); }
  });
  T.test('Avvio: ogni script e foglio di stile di index.html porta l\'impronta del contenuto', async () => {
    const html = await (await fetch('index.html', { cache: 'no-store' })).text();
    const senza = (html.match(/(?:<script src|<link rel="stylesheet" href)="[^"]+"/g) || []).filter((x) => !/\?v=[0-9a-f]{10}"/.test(x));
    T.eq(senza.length, 0, senza.join(', '));
  });
})();
