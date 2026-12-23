/* meridian - ricerca unica (Ctrl+F): attività, progetti, tavole, risorse, Focus, pagine, glossario e comandi */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;
  const MAX = 8;
  let box = null, items = [], cur = -1, timer = null, lastQ = '';

  /* confronto senza maiuscole e senza accenti */
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  /* 0 comincia con il testo, 1 lo contiene, -1 niente */
  function rank(q, texts) {
    let best = -1;
    texts.forEach((t) => { const n = norm(t); if (!n) return; if (n.startsWith(q)) best = 0; else if (best < 0 && n.includes(q)) best = 1; else if (best !== 0 && n.split(/[\s›_-]+/).some((w) => w.startsWith(q))) best = Math.min(best < 0 ? 1 : best, 1); });
    return best;
  }
  function pick(list, q, texts) {
    return list.map((x) => ({ x, r: rank(q, texts(x)) })).filter((o) => o.r >= 0).sort((a, b) => a.r - b.r).slice(0, MAX).map((o) => o.x);
  }

  /* voci del glossario della guida: ogni termine del lessico più i concetti senza termine (ancora g-gl-<chiave>) */
  const CONCETTI = { cpm: 'Metodo del percorso critico', rel: 'Legami e lag', driver: 'Driver e "perché è qui"', secondCstr: 'Margine sul secondo vincolo', levers: 'Leve', quality: 'Controlli di qualità', whatif: 'What-if' };
  function glossario() {
    const voci = Object.keys(M.Lex.TERMS).map((k) => ({ k, t: M.L(k), e: M.L(k, 'esteso') }));
    return voci.concat(Object.keys(CONCETTI).map((k) => ({ k, t: CONCETTI[k], e: '' })));
  }
  /* apre la voce: nel pannello Guida quando c'è, altrimenti in una nuova scheda */
  function apriVoce(k) {
    const ancora = 'g-gl-' + k;
    if (M.Guide && M.Guide.open) return M.Guide.open(ancora);
    const base = ((S.P() || {}).lexicon || {}).base === 'cos' ? 'cos' : 'pm';
    window.open('guida/index.html?lessico=' + base + '#' + ancora, '_blank', 'noopener');
  }

  /* risultati in gruppi: [titolo, [{ label, sub, keys, run }]] */
  function results(text) {
    const q = norm(text);
    if (!q) return [];
    const p = S.P(), App = M.App;
    const groups = [];
    const acts = pick(p.activities, q, (a) => [a.code, a.name]).map((a) => ({ label: '<span class="mono">' + esc(a.code) + '</span> ' + esc(a.name), run: () => App.go('programma', 'gantt', { att: a.code }) }));
    groups.push(['Attività', acts]);
    groups.push([M.L('projMany'), pick(S.projects(), q, (x) => [x.code, x.name]).map((x) => ({ label: '<span class="mono">' + esc(x.code) + '</span> ' + esc(x.name || ''), sub: x.status, run: () => { if (x.id !== S.db.activeProject) S.setActive(x.id); } }))]);
    groups.push(['Tavole', pick(p.drawings || [], q, (d) => [d.code, d.title || d.name || '']).map((d) => ({ label: '<span class="mono">' + esc(d.code) + '</span> ' + esc(d.title || d.name || ''), run: () => App.go('struttura', 'tavole') }))]);
    groups.push(['Risorse', pick((S.db.resources || []).filter((r) => !r.group), q, (r) => [r.code || '', r.name]).map((r) => ({ label: esc(r.name), sub: r.code || '', run: () => { S.ui.risSel = r.id; S.saveUi(); App.go('risorse', 'anagrafica'); } }))]);
    if (M.Focus && M.Focus.list) groups.push(['Focus', pick(M.Focus.list(p), q, (f) => [f.name]).map((f) => ({ label: esc(f.name), run: () => { M.Focus.apply(f.id); App.go('programma', 'gantt'); } }))]);
    const pages = [];
    Object.keys(M.Router.ROUTES).forEach((mod) => {
      if (!M.Router.ready(mod)) return;
      const subs = M.Router.subsReady(mod);
      if (!subs.length) pages.push({ mod, sub: '', t: M.Router.label(mod) });
      subs.forEach((s) => pages.push({ mod, sub: s, t: M.Router.label(mod) + ' › ' + M.Router.label(mod, s), s: M.Router.label(mod, s) }));
    });
    groups.push(['Glossario', pick(glossario(), q, (v) => [v.t, v.e]).map((v) => ({ label: esc(v.t), sub: v.e && v.e !== v.t ? v.e : '', run: () => apriVoce(v.k) }))]);
    groups.push(['Pagine', pick(pages, q, (x) => [x.t, x.s || '']).map((x) => ({ label: esc(x.t), run: () => App.go(x.mod, x.sub) }))]);
    const cmds = M.Commands.list().filter((c) => { try { return c.when(); } catch (e) { return false; } });
    groups.push(['Comandi', pick(cmds, q, (c) => [c.label].concat(c.keys ? (M.Keys.bindings()[c.keys] || []).map((k) => M.Keys.labelOf(k)) : [])).map((c) => ({ label: esc(c.label), keys: c.keys ? M.Keys.label(c.keys) : '', run: () => c.run({}) }))]);
    if (App.route().mod === 'programma' && M.Views.attivita && M.Views.attivita.textFilter) groups.push(['Filtro', [{ label: 'Filtra le righe con "' + esc(text.trim()) + '"', sub: 'nel Focus attivo, Ripristina lo toglie', run: () => M.Views.attivita.textFilter(text.trim()) }]]);
    return groups.filter(([, l]) => l.length);
  }

  function input() { return document.getElementById('gsearch'); }
  function close() { clearTimeout(timer); if (box) { box.remove(); box = null; } items = []; cur = -1; const i = input(); if (i) i.setAttribute('aria-expanded', 'false'); }
  function place() {
    const i = input(); if (!i || !box) return;
    const r = i.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 488)) + 'px';
    box.style.top = (r.bottom + 6) + 'px';
  }
  function show(text) {
    const i = input(); if (!i) return;
    lastQ = text;
    let html = '';
    items = [];
    if (!norm(text)) {
      const rec = (S.pref('recent.searches') || []).slice(0, 5);
      if (!rec.length) { close(); return; }
      html = '<p class="sg">Ricerche recenti</p>' + rec.map((t) => { items.push({ recent: t }); return row(items.length - 1, esc(t), '', ''); }).join('');
    } else {
      const gs = results(text);
      html = gs.length ? gs.map(([t, list]) => '<p class="sg">' + esc(t) + '</p>' + list.map((x) => { items.push(x); return row(items.length - 1, x.label, x.sub || '', x.keys || ''); }).join('')).join('') : '<p class="sempty">Nessun risultato per "' + esc(text) + '".</p>';
    }
    if (!box) { box = document.createElement('div'); box.className = 'sres'; box.id = 'gsearch-res'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Risultati della ricerca'); document.body.appendChild(box); }
    box.innerHTML = html;
    cur = items.length ? 0 : -1;
    mark();
    place();
    i.setAttribute('aria-expanded', 'true');
  }
  function row(n, label, sub, keys) { return '<button type="button" class="sri" role="option" id="sri-' + n + '" data-n="' + n + '"><span class="sl">' + label + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</span>' + (keys ? '<kbd>' + esc(keys) + '</kbd>' : '') + '</button>'; }
  function mark() {
    if (!box) return;
    box.querySelectorAll('.sri').forEach((b) => b.classList.toggle('on', Number(b.getAttribute('data-n')) === cur));
    const on = box.querySelector('.sri.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    const i = input(); if (i) i.setAttribute('aria-activedescendant', cur >= 0 ? 'sri-' + cur : '');
  }
  function exec(n) {
    const x = items[n]; if (!x) return;
    const i = input();
    if (x.recent) { if (i) { i.value = x.recent; i.focus(); } show(x.recent); return; }
    const q = (i && i.value || lastQ).trim();
    if (q) S.setPref('recent.searches', [q].concat((S.pref('recent.searches') || []).filter((t) => t !== q)).slice(0, 5), { render: false });
    close();
    if (i) { i.value = ''; i.blur(); }
    try { x.run(); } catch (e) { console.error(e); UI.toast('Errore: ' + e.message, 'bad'); }
  }

  /* campo della barra superiore */
  M.Views.ricerca = {
    /* sotto i 1.280 px si vede il pulsante con la lente: il campo si apre su tutta la barra */
    field() { return '<button type="button" class="tib tnarrow" data-a="searchOpen" title="Cerca (' + esc(M.Keys.label('search') || 'Ctrl+F') + ')" aria-label="Cerca attività, Focus, pagine e comandi">' + UI.ic('search', 17) + '</button><span class="gsrch" role="search">' + UI.ic('search', 15) + '<input id="gsearch" type="search" autocomplete="off" placeholder="Cerca" title="Cerca attività, Focus, pagine e comandi" aria-label="Cerca attività, Focus, pagine e comandi" aria-controls="gsearch-res" aria-expanded="false" aria-autocomplete="list"><kbd>' + esc(M.Keys.label('search') || 'Ctrl+F') + '</kbd></span>'; },
    results, norm, close
  };
  /* porta il cursore nel campo; se è nascosto (finestra stretta) lo apre al posto degli altri comandi */
  /* Invio: l'elenco si aggiorna subito con il testo scritto, senza aspettare i 120 ms della battitura */
  function vai() {
    clearTimeout(timer);
    const i = input(), v = i ? i.value : '';
    if (i && document.activeElement === i && (!box || v !== lastQ)) { show(v); if (!norm(v)) return; }
    exec(cur);
  }
  const scritto = () => { const i = input(); return !!i && document.activeElement === i && !!norm(i.value); };
  function apri() {
    const i = input(); if (!i) return;
    if (!i.getClientRects().length) { const t = i.closest('.top'); if (t) t.classList.add('searching'); }
    i.focus(); i.select(); show(i.value);
  }
  function richiudi() { const t = document.querySelector('.top.searching'); if (t) t.classList.remove('searching'); }
  M.A.searchOpen = apri;

  document.addEventListener('input', (ev) => { if (ev.target.id !== 'gsearch') return; clearTimeout(timer); const v = ev.target.value; timer = setTimeout(() => show(v), 120); });
  document.addEventListener('focusin', (ev) => { if (ev.target.id === 'gsearch') show(ev.target.value); });
  /* il focus esce dal campo (Tab): l'elenco si chiude, così Invio torna alla pagina */
  document.addEventListener('focusout', (ev) => { if (ev.target.id !== 'gsearch') return; setTimeout(() => { const a = document.activeElement; if (box && !(a && (a.id === 'gsearch' || (a.closest && a.closest('#gsearch-res'))))) close(); if (!(a && (a.id === 'gsearch' || (a.closest && a.closest('#gsearch-res'))))) richiudi(); }, 0); });
  document.addEventListener('pointerdown', (ev) => { if (!box) return; if (ev.target.closest('#gsearch-res') || ev.target.id === 'gsearch') return; close(); });
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('.sri'); if (b) exec(Number(b.getAttribute('data-n'))); });
  window.addEventListener('resize', () => place());

  const open = () => !!box;
  M.Keys.register({ id: 'search', group: 'Generale', label: 'Cerca attività, Focus, pagine e comandi', keys: ['Ctrl+f'], inField: true, when: () => !M.App.isPhone() && !!input(), run: apri });
  M.Keys.register({ id: 'searchDown', hidden: true, first: true, group: 'Ricerca', label: 'Risultato successivo', keys: ['ArrowDown'], inField: true, when: open, run: () => { if (items.length) { cur = (cur + 1) % items.length; mark(); } } });
  M.Keys.register({ id: 'searchUp', hidden: true, first: true, group: 'Ricerca', label: 'Risultato precedente', keys: ['ArrowUp'], inField: true, when: open, run: () => { if (items.length) { cur = (cur - 1 + items.length) % items.length; mark(); } } });
  M.Keys.register({ id: 'searchGo', hidden: true, first: true, group: 'Ricerca', label: 'Apri il risultato', keys: ['Enter'], inField: true, when: () => open() || scritto(), run: vai });
  /* vale anche con il campo aperto sulla barra e nessun risultato */
  M.Keys.register({ id: 'searchClose', hidden: true, first: true, group: 'Ricerca', label: 'Chiudi la ricerca', keys: ['Escape'], inField: true, when: () => open() || !!document.querySelector('.top.searching'), run: () => { close(); const i = input(); if (i) i.blur(); richiudi(); } });
})(window.M = window.M || {});
