/* meridian - componenti di interfaccia: icone, logo, icone info, finestre, avvisi, grafici SVG */
(function (M) {
  'use strict';
  const U = M.U;
  const esc = U.esc;
  const UI = {};

  const P = {
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    tree: '<path d="M4 3h6v5H4zM14 10h6v5h-6zM14 17h6v4h-6zM7 8v11h7M7 12.5h7"/>',
    bars: '<path d="M4 6h8M8 12h11M6 18h9" stroke-width="3" stroke-linecap="round"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M21 20c0-2.8-1.8-5-4-5.7"/>',
    euro: '<path d="M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
    exchange: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    monitor: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    down: '<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>',
    up: '<path d="M12 20V8M6 14l6-6 6 6M5 4h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    trace: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 12h4l5-5M11.5 12l5 5"/>',
    network: '<rect x="2" y="9" width="6" height="6" rx="1"/><rect x="16" y="3" width="6" height="6" rx="1"/><rect x="16" y="15" width="6" height="6" rx="1"/><path d="M8 12h4V6h4M12 12v6h4"/>',
    gantt: '<path d="M3 5h8M7 10h10M12 15h8M3 20h18"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',
    note: '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
    grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
    pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
    dockR: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    dockB: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 14h18"/>',
    float: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="9" width="7" height="6" rx="1"/>',
    win: '<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M10 4h10v10M20 4l-7 7"/>',
    collapse: '<path d="M13 6l6 6-6 6M5 6l6 6-6 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-6-6-9 9"/>',
    paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V2h6v2M9 11h6M9 15h6"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    hist: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    wifiOff: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18"/>'
  };
  UI.ic = (n, s, extra) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + (P[n] || '') + '</svg>';

  /* logo: marchio Meridiana (js/brand.js) */
  UI.logo = (s, light) => M.Brand.mark(s || 32, light ? 'light' : 'dark');

  /* icona info: livello della guida in S.pref('guide.level') (disattivata, essenziale, completa); ctx mostra l'icona anche in essenziale */
  const level = () => M.Store.pref('guide.level') || 'essenziale';
  UI.i = function (id, ctx) {
    const e = M.Info.I[id] || M.Info.EVI[id];
    if (!e) return '';
    const lv = level();
    if (lv === 'disattivata') return '';
    if (lv !== 'completa' && !e.ess && !ctx) return '';
    return '<button type="button" class="ii" data-a="info" data-id="' + esc(id) + '" data-info="' + esc(id) + '" aria-label="Informazioni: ' + esc(e.t) + '">i</button>';
  };
  /* termine o acronimo del lessico: in Completa sottolineato a puntini e cliccabile (riquadro rapido);
     negli altri livelli il nome esteso al passaggio del mouse, se S.pref('guide.acronymHover') non è spento */
  UI.term = function (k, testo) {
    const t = testo === undefined || testo === null ? M.L(k) : String(testo);
    const ext = M.L(k, 'esteso');
    if (level() === 'completa') return '<button type="button" class="term" data-a="term" data-term="' + esc(k) + '" title="' + esc(ext) + '" aria-label="' + esc(t) + ': informazioni">' + esc(t) + '</button>';
    if (M.Store.pref('guide.acronymHover') !== false && ext !== t) return '<abbr class="term-h" data-term="' + esc(k) + '" title="' + esc(ext) + '">' + esc(t) + '</abbr>';
    return esc(t);
  };
  /* formula di un indice con i termini del lessico disegnati da UI.term */
  UI.formula = function (key) {
    const e = M.Info.EVI[key];
    if (!e) return '';
    const src = e.fx || e.f, re = /\{(~?)(\w+)(?:\|(\w+))?\}/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      let t = M.L(m[2], m[3]); if (m[1]) t = M.Lex.low(t);
      out += UI.term(m[2], t);
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  };

  /* voce del riquadro rapido: indice EV, voce del catalogo info o termine del lessico */
  function infoOf(id, term) {
    const I = M.Info.I, EVI = M.Info.EVI;
    const up = String(id).toUpperCase();
    if (EVI[id]) return { kind: 'evi', key: id, e: EVI[id], g: EVI[id].guida };
    if (EVI[up] && EVI[up].lx === id) return { kind: 'evi', key: up, e: EVI[up], g: EVI[up].guida };
    const lex = !!M.Lex.TERMS[id];
    if (I[id]) return { kind: 'i', key: id, e: I[id], g: term && lex ? 'g-gl-' + id : I[id].guida };
    if (lex) return { kind: 'lex', key: id, g: 'g-gl-' + id };
    return null;
  }
  /* valori EV della pagina (o del progetto aperto) per la lettura degli indici */
  function evNow() {
    if (M.VH && M.VH.lastEV) return M.VH.lastEV;
    try { return M.VH && M.VH.ctx && M.Store.db ? M.VH.ctx().ev : null; } catch (e) { return null; }
  }
  /* contenuto del riquadro rapido: titolo, definizione, formula, lettura del valore, cosa fare, Approfondisci e Chiudi */
  UI.quick = function (id, o) {
    o = o || {};
    const q = infoOf(id, o.term);
    if (!q) return '';
    let h = '';
    if (q.kind === 'evi') {
      const e = q.e, v = evNow(), val = v ? v[q.key] : null;
      h += '<b class="pt">' + esc(e.t) + '</b><p>' + esc(e.cosa) + '</p><span class="f">' + esc(e.short + ' = ' + e.f) + '</span>';
      if (val !== null && val !== undefined) {
        const light = e.light(v);
        const num = ['SPI', 'CPI', 'TCPI'].includes(q.key) ? U.num(val) : U.keur(val);
        const say = e.say(v);
        h += '<div class="now ' + (light || 'neutral') + '"><b>' + esc(num) + '</b>: ' + esc(say.charAt(0).toLowerCase() + say.slice(1)) + (light ? '<small>' + UI.light(light) + 'Soglie: ' + esc(thresholdText(q.key)) + '</small>' : '') + '</div>';
      }
      h += '<p><b>Cosa fare</b>: ' + esc(e.act) + '</p>';
    } else if (q.kind === 'i') {
      const e = q.e;
      h += '<b class="pt">' + esc(e.t) + '</b><p>' + esc(e.cosa) + '</p><p class="small"><b>Cosa impatta</b>: ' + esc(e.impatta) + '</p><p><b>Cosa fare</b>: ' + esc(e.quando) + '</p>';
    } else {
      const b = M.L(q.key), ext = M.L(q.key, 'esteso');
      h += '<b class="pt">' + esc(ext) + (b !== ext ? ' (' + esc(b) + ')' : '') + '</b><p>' + (b !== ext ? esc(b) + ' è la forma breve di "' + esc(M.Lex.low(ext)) + '" nel lessico del progetto.' : 'Termine del lessico del progetto.') + ' Definizione ed esempio nel glossario della Guida.</p>';
    }
    h += '<div class="ft">' + (q.g ? '<button type="button" class="btn-p sm" data-a="guideOpen" data-g="' + esc(q.g) + '">Approfondisci ' + UI.ic('right', 13) + '</button>' : '') +
      (o.preview ? '' : '<button type="button" class="btn sm" data-a="closePop">Chiudi</button>') +
      (q.g ? '<span class="src" data-gref="' + esc(q.g) + '">' + esc(M.Guide && M.Guide.ref ? M.Guide.ref(q.g) : 'Guida') + '</span>' : '<span class="src">Funzione propria di meridian, non ancora descritta nella Guida.</span>') + '</div>';
    return h;
  };
  /* riquadro rapido accanto all'elemento: icona i (data-id o data-info) o termine (data-term) */
  UI.popInfo = function (el) {
    const term = el.hasAttribute('data-term') && !el.hasAttribute('data-info');
    const id = el.getAttribute('data-info') || el.getAttribute('data-id') || el.getAttribute('data-term');
    const html = UI.quick(id, { term });
    if (!html) return;
    UI.popover(el, html, 'gpop');
  };
  function thresholdText(id) {
    return M.Lex.fill(({ SPI: 'verde da 0,95, giallo 0,90-0,95, rosso sotto 0,90', CPI: 'verde da 0,95, giallo 0,90-0,95, rosso sotto 0,90', TCPI: 'verde fino a 1,00, giallo fino a 1,10, rosso oltre', SV: 'verde da 0, giallo fino a -5% di {pv}, rosso oltre', CV: 'verde da 0, giallo fino a -5% di {ev}, rosso oltre', VAC: 'verde da 0, giallo fino a -5% di {bac}, rosso oltre', EAC: 'verde entro {bac}, giallo fino a +5%, rosso oltre' })[id] || 'nessuna soglia: è una grandezza di riferimento');
  }

  /* focus: elementi raggiungibili con Tab dentro un contenitore, ritorno all'elemento che ha aperto */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  UI.focusables = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
  const giveBack = (box, opener) => { if (opener && opener.isConnected && opener.focus && (!document.activeElement || document.activeElement === document.body || box.contains(document.activeElement))) opener.focus(); };
  /* contenitore aperto che tiene il focus: la finestra in cima, il menu contestuale o il riquadro con il focus dentro */
  UI.trapRoot = function () {
    const a = document.activeElement;
    if (UI.modalOpen()) return modalStack[modalStack.length - 1].el.querySelector('.modal');
    if (ctxEl) { const top = ctxStack[ctxStack.length - 1]; if (top && top.el.contains(a)) return top.el; }
    if (popEl && popEl.contains(a)) return popEl;
    return null;
  };
  /* Tab e Maiusc+Tab girano dentro il contenitore aperto */
  UI.trapTab = function (back) {
    const root = UI.trapRoot(); if (!root) return;
    const list = UI.focusables(root); if (!list.length) { root.focus(); return; }
    const i = list.indexOf(document.activeElement);
    const n = back ? (i <= 0 ? list.length - 1 : i - 1) : (i < 0 || i === list.length - 1 ? 0 : i + 1);
    list[n].focus();
  };

  /* popover generico */
  let popEl = null, popFor = null, popOpener = null;
  UI.popover = function (anchor, html, cls) {
    /* la posizione si legge prima di chiudere: il comando può stare nel riquadro aperto (menu di un Focus, icona i) */
    const r = anchor.getBoundingClientRect();
    UI.closePop();
    popOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : anchor;
    popEl = document.createElement('div');
    popEl.className = 'pop' + (cls ? ' ' + cls : '');
    popEl.setAttribute('role', 'dialog');
    popEl.setAttribute('tabindex', '-1');
    popEl.innerHTML = '<button type="button" class="pop-x" data-a="closePop" aria-label="Chiudi">' + UI.ic('x', 16) + '</button>' + html;
    document.body.appendChild(popEl);
    popFor = anchor;
    /* larghezza utile senza la barra di scorrimento della pagina */
    const vw = document.documentElement.clientWidth, pw = Math.min(360, vw - 16);
    popEl.style.width = pw + 'px';
    let left = r.left + window.scrollX - 12;
    left = Math.max(8 + window.scrollX, Math.min(left, window.scrollX + vw - pw - 8));
    let top = r.bottom + window.scrollY + 6;
    popEl.style.left = left + 'px'; popEl.style.top = top + 'px';
    const ph = popEl.offsetHeight;
    if (r.bottom + ph + 12 > window.innerHeight && r.top - ph - 6 > 0) popEl.style.top = (r.top + window.scrollY - ph - 6) + 'px';
    /* il focus entra nel riquadro (prima voce di un menu), salvo quando si sta scrivendo in un campo */
    if (!/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { const mi = popEl.querySelector('.menuit:not([disabled])'); (mi || popEl).focus({ preventScroll: true }); }
  };
  UI.closePop = function () { if (popEl) { const box = popEl, op = popOpener; const had = box.contains(document.activeElement); box.remove(); popEl = null; popFor = null; popOpener = null; if (had) giveBack(box, op); } };
  UI.popOpenFor = (el) => popFor === el;

  /* menu contestuale: voci { label, icon, action (codice di M.Keys), run, disabled, reason, sub, sep } */
  let ctxEl = null, ctxStack = [], ctxAt = 0, ctxOpener = null;
  function ctxBuild(items, level) {
    const m = document.createElement('div');
    m.className = 'ctxm'; m.setAttribute('role', 'menu'); m.setAttribute('data-level', level);
    m.innerHTML = items.map((it, i) => {
      if (it.sep) return '<div class="ctxsep" role="separator"></div>';
      const k = it.action && M.Keys ? M.Keys.label(it.action) : '';
      return '<button type="button" class="ctxi' + (it.sub ? ' hsub' : '') + '" role="menuitem" data-i="' + i + '"' + (it.sub ? ' aria-haspopup="menu"' : '') + (it.disabled ? ' aria-disabled="true"' : '') + (it.disabled && it.reason ? ' title="' + esc(it.reason) + '"' : it.title ? ' title="' + esc(it.title) + '"' : '') + ' tabindex="-1">' +
        '<span class="ctxic">' + (it.icon ? UI.ic(it.icon, 15) : it.checked ? UI.ic('check', 15) : '') + '</span><span class="ctxl">' + esc(it.label) + '</span>' + (k ? '<kbd>' + esc(k) + '</kbd>' : '') + (it.sub ? UI.ic('chevR', 13) : '') + '</button>';
    }).join('');
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('.ctxi'); if (!b) return;
      e.stopPropagation();
      const it = items[Number(b.getAttribute('data-i'))];
      if (!it || it.disabled) return;
      if (it.sub) { ctxOpenSub(m, b, it.sub); return; }
      UI.closeContext();
      try { it.run(e); } catch (er) { console.error(er); UI.toast('Errore: ' + er.message, 'bad'); }
    });
    m.addEventListener('pointerover', (e) => { const b = e.target.closest('.ctxi'); if (!b) return; b.focus(); const it = items[Number(b.getAttribute('data-i'))]; ctxTrim(level); if (it && it.sub && !it.disabled) ctxOpenSub(m, b, it.sub); });
    return m;
  }
  function ctxPlace(m, x, y) {
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(4, Math.min(x, window.innerWidth - w - 4)) + 'px';
    m.style.top = Math.max(4, Math.min(y, window.innerHeight - h - 4)) + 'px';
  }
  function ctxTrim(level) { while (ctxStack.length > level + 1) ctxStack.pop().el.remove(); }
  function ctxOpenSub(m, b, sub) {
    const level = Number(m.getAttribute('data-level'));
    ctxTrim(level);
    const s = ctxBuild(sub, level + 1);
    const r = b.getBoundingClientRect();
    ctxPlace(s, r.right - 2, r.top - 4);
    if (s.getBoundingClientRect().left < r.right - 4) ctxPlace(s, r.left - s.offsetWidth + 2, r.top - 4);
    ctxStack.push({ el: s, items: sub, opener: b });
    b.setAttribute('aria-expanded', 'true');
    return s;
  }
  UI.contextMenu = function (x, y, items) {
    UI.closeContext(); UI.closePop();
    if (!items || !items.length) return null;
    ctxOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    ctxEl = ctxBuild(items, 0); ctxAt = Date.now();
    ctxStack = [{ el: ctxEl, items }];
    ctxPlace(ctxEl, x, y);
    const first = ctxEl.querySelector('.ctxi:not([aria-disabled])'); if (first) first.focus();
    return ctxEl;
  };
  UI.closeContext = function () { const had = ctxStack.some((m) => m.el.contains(document.activeElement)); const box = ctxEl; ctxStack.forEach((m) => m.el.remove()); ctxStack = []; ctxEl = null; if (had && box) giveBack(box, ctxOpener); ctxOpener = null; };
  UI.contextOpen = () => !!ctxEl;
  /* tastiera: d = 1 o -1 (giù, su), 'in' (freccia destra), 'out' (freccia sinistra), 'go' (Invio) */
  UI.contextKey = function (d) {
    const top = ctxStack[ctxStack.length - 1]; if (!top) return;
    const btns = [...top.el.querySelectorAll('.ctxi')];
    let i = btns.indexOf(document.activeElement);
    if (d === 1 || d === -1) { for (let n = 0; n < btns.length; n++) { i = (i + d + btns.length) % btns.length; if (!btns[i].hasAttribute('aria-disabled')) break; } if (btns[i]) btns[i].focus(); return; }
    const b = btns[i]; const it = b ? top.items[Number(b.getAttribute('data-i'))] : null;
    if (d === 'out') { if (ctxStack.length > 1) { const o = ctxStack.pop(); o.el.remove(); if (o.opener) { o.opener.removeAttribute('aria-expanded'); o.opener.focus(); } } return; }
    if (!it || it.disabled) return;
    if (it.sub) { const s = ctxOpenSub(top.el, b, it.sub); const f = s.querySelector('.ctxi:not([aria-disabled])'); if (f) f.focus(); return; }
    if (d === 'go') b.click();
  };
  document.addEventListener('pointerdown', (e) => { if (ctxEl && !(e.target.closest && e.target.closest('.ctxm'))) UI.closeContext(); }, true);
  /* lo scorrimento chiude il menu, tranne quello arrivato subito dopo l'apertura (scorrimento già in corso) */
  document.addEventListener('scroll', (e) => { if (ctxEl && Date.now() - ctxAt > 250 && !(e.target.closest && e.target.closest('.ctxm'))) UI.closeContext(); }, true);
  window.addEventListener('resize', () => UI.closeContext());

  /* finestra modale */
  let modalStack = [];
  UI.modal = function (o) {
    /* un riquadro aperto (Visualizza, Notifiche) coprirebbe la finestra */
    UI.closePop();
    const wrap = document.createElement('div');
    wrap.className = 'modal-bg';
    const id = 'm' + Date.now();
    wrap.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + (o.xwide ? ' xwide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="modal-h"><h2 id="' + id + '">' + esc(o.title) + '</h2>' + (o.info ? UI.i(o.info) : '') + '<button type="button" class="ibx" data-a="closeModal" aria-label="Chiudi">' + UI.ic('x', 18) + '</button></div><div class="modal-b">' + o.body + '</div>' + (o.foot !== false ? '<div class="modal-f">' + (o.foot || '<button type="button" class="btn" data-a="closeModal">Chiudi</button>') + '</div>' : '') + '</div>';
    document.body.appendChild(wrap);
    modalStack.push({ el: wrap, onClose: o.onClose, opener: document.activeElement && document.activeElement !== document.body ? document.activeElement : null });
    toastRoom();
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && !o.sticky) UI.closeModal(); });
    const f = wrap.querySelector('[autofocus], input, select, textarea, button.btn-p');
    /* la finestra si apre dall'inizio: se il primo campo è più in basso, il cursore va al primo comando in vista */
    if (f) setTimeout(() => {
      const b = wrap.querySelector('.modal-b'), r = b && b.contains(f) && !f.hasAttribute('autofocus') ? f.getBoundingClientRect() : null;
      const giu = r && r.bottom > b.getBoundingClientRect().bottom;
      const g = giu ? b.querySelector('button:not([disabled]), a[href]') || wrap.querySelector('.modal-f .btn-p:not([disabled]), .modal-f .btn') : null;
      (g || f).focus(giu ? { preventScroll: true } : undefined);
    }, 30);
    if (o.after) o.after(wrap);
    return wrap;
  };
  /* alla chiusura il focus torna all'elemento che ha aperto la finestra, se c'è ancora */
  UI.closeModal = function () { const m = modalStack.pop(); if (m) { const tb = document.getElementById('toasts'); if (tb) toastPlace(tb); const had = m.el.contains(document.activeElement); m.el.remove(); if (m.onClose) m.onClose(); if (had || document.activeElement === document.body) giveBack(m.el, m.opener); } };
  UI.modalOpen = () => modalStack.length > 0;
  UI.topModal = () => (modalStack.length ? modalStack[modalStack.length - 1].el : null);
  UI.confirm = function (title, text, okLabel, cb, danger) {
    UI.modal({ title, body: '<p>' + text + '</p>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="' + (danger ? 'btn-d' : 'btn-p') + '" data-a="modalOk">' + esc(okLabel || 'Conferma') + '</button>', after: (w) => { w.querySelector('[data-a="modalOk"]').addEventListener('click', (e) => { e.stopPropagation(); UI.closeModal(); cb(); }); } });
  };
  UI.prompt = function (title, label, value, cb, o) {
    o = o || {};
    UI.modal({ title, body: '<form id="pr-f" onsubmit="return false"><label class="fld">' + esc(label) + (o.area ? '<textarea class="inp" rows="3" id="pr-v">' + esc(value || '') + '</textarea>' : '<input class="inp" id="pr-v" value="' + esc(value || '') + '">') + '</label>' + (o.help ? '<p class="help">' + o.help + '</p>' : '') + '</form>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="modalOk">' + esc(o.ok || 'Conferma') + '</button>', after: (w) => { const go = () => { const v = w.querySelector('#pr-v').value; UI.closeModal(); cb(v); }; w.querySelector('[data-a="modalOk"]').addEventListener('click', (e) => { e.stopPropagation(); go(); }); w.querySelector('#pr-f').addEventListener('submit', (e) => { e.preventDefault(); go(); }); } });
  };

  /* avvisi */
  /* o.action = { label, run }: pulsante nel messaggio, che resta visibile 6 secondi */
  /* al massimo tre avvisi; uno uguale sostituisce il precedente; con Annulla o Ripeti vale solo finché l'ultima modifica è quella */
  const TOASTS = 3;
  let toasts = [];
  const tkey = () => { const s = M.Store || {}, u = s.undo || [], r = s.redo || []; return [u[u.length - 1], r[r.length - 1]]; };
  const drop = (t) => { toasts = toasts.filter((x) => x !== t); t.el.remove(); };
  function toastStale() { const k = tkey(); toasts.filter((t) => t.key && (t.key[0] !== k[0] || t.key[1] !== k[1])).forEach(drop); }
  /* lontano dai pulsanti: in alto al centro con una finestra aperta, a sinistra del pannello di destra */
  function toastRoom() { const box = document.getElementById('toasts'); if (!box) return; toasts.slice(0, -1).forEach(drop); toastPlace(box); }
  function toastPlace(box) {
    box.classList.toggle('su', UI.modalOpen());
    const d = document.querySelector('.dock-r');
    box.style.right = d && !UI.modalOpen() && d.offsetWidth < window.innerWidth / 2 ? d.offsetWidth + 16 + 'px' : '';
  }
  UI.toast = function (msg, kind, o) {
    o = o || {};
    if (!UI._toastOn && M.Store && M.Store.on) { UI._toastOn = true; M.Store.on((why) => { if (why === 'change') toastStale(); }); }
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || 'ok');
    const rec = { el: t, msg: String(msg) };
    const out = () => { toasts = toasts.filter((x) => x !== rec); t.classList.add('out'); setTimeout(() => t.remove(), 400); };
    /* uno o più pulsanti: o.action oppure o.actions */
    const acts = o.actions || (o.action ? [o.action] : []);
    if (acts.length) {
      const sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
      acts.forEach((ac) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tact'; b.textContent = ac.label;
        b.addEventListener('click', (e) => { e.stopPropagation(); out(); try { ac.run(); } catch (er) { console.error(er); } });
        t.appendChild(b);
      });
    } else t.textContent = msg;
    if (acts.some((a) => a.label === 'Annulla' || a.label === 'Ripeti')) rec.key = tkey();
    toastStale();
    toasts.filter((x) => x.msg === rec.msg).forEach(drop);
    toasts.push(rec); while (toasts.length > (UI.modalOpen() ? 1 : TOASTS)) drop(toasts[0]);
    toastPlace(box);
    box.appendChild(t);
    setTimeout(out, acts.length ? 6000 : kind === 'bad' ? 7000 : 3800);
  };

  /* elementi ricorrenti */
  UI.chip = (txt, cls) => '<span class="chip ' + (cls || 'info') + '">' + esc(txt) + '</span>';
  /* intestazione di pagina, uguale in tutte le viste: { ey, title, info, sub, acts, more }. Senza title vale il nome della sottopagina,
     senza ey "modulo - codice del progetto" (solo il modulo in Configurazione). sub e acts sono HTML; more: voci del menu Altro { a, t, ic } */
  UI.head = (o) => {
    const r = M.App.route(), bx = M.Nav.BOXES.find((b) => b.items.some(([m]) => m === r.mod));
    const ey = o.ey || M.Router.label(r.mod) + (bx && bx.id !== 'config' ? ' - ' + M.Store.P().code : '');
    const more = o.more && o.more.length ? '<button type="button" class="ib" data-a="headMore" data-m="' + esc(JSON.stringify(o.more)) + '" aria-haspopup="menu" title="Altro" aria-label="Altre azioni della pagina">' + UI.ic('more', 17) + '</button>' : '';
    return '<div class="head"><div class="ht"><p class="ey">' + esc(ey) + '</p><div class="h1r"><h1>' + esc(o.title || M.Router.label(r.mod, r.sub)) + '</h1>' + (o.info ? UI.i(o.info) : '') + '</div>' + (o.sub ? '<p class="sub">' + o.sub + '</p>' : '') + '</div>' +
      (more || o.acts ? '<div class="acts">' + more + (o.acts || '') + '</div>' : '') + '</div>';
  };
  /* menu Altro dell'intestazione: si chiude prima di eseguire la voce scelta */
  UI.headMore = function (el) {
    if (UI.popOpenFor(el)) { UI.closePop(); return; }
    UI.popover(el, '<b class="pt">Altro</b>' + JSON.parse(el.getAttribute('data-m')).map((x) => '<button type="button" class="menuit" data-a="' + esc(x.a) + '"><span>' + esc(x.t) + '</span>' + (x.ic ? UI.ic(x.ic, 16) : '') + '</button>').join(''), 'menu');
    popEl.addEventListener('click', (ev) => { if (ev.target.closest('.menuit')) UI.closePop(); });
  };
  UI.card = (title, body, o) => { o = o || {}; return '<section class="card ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + (o.id ? ' id="' + o.id + '"' : '') + '>' + (title ? '<div class="card-h"><h2>' + esc(title) + (o.info ? ' ' + UI.i(o.info) : '') + '</h2>' + (o.tools ? '<div class="tools">' + o.tools + '</div>' : '') + '</div>' : '') + body + '</section>'; };
  UI.kpi = (label, val, sub, cls, info) => '<div class="kpi"><p class="ey">' + esc(label) + (info ? ' ' + UI.i(info) : '') + '</p><div class="v ' + (cls || '') + '">' + val + '</div>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>';
  /* o.scroll: tabella larga che scorre dentro la scheda, con la prima colonna ferma */
  /* o.empty: testo della tabella vuota; o.emptyHtml: lo stesso già in HTML (termini con spiegazione) */
  UI.table = (heads, rows, o) => { o = o || {}; return '<div class="tw"' + (o.scroll ? ' data-scroll="1"' : '') + '><table class="tb ' + (o.cls || '') + '"' + (o.grid ? ' data-grid="' + esc(o.grid) + '"' : '') + '><thead><tr>' + heads.map((h) => { const hh = typeof h === 'string' ? { t: h } : h; const ty = hh.type || (hh.n ? 'num' : ''); return '<th' + (hh.n ? ' class="n"' : '') + (ty ? ' data-t="' + ty + '"' : '') + '>' + hh.t + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + heads.length + '" class="empty">' + (o.emptyHtml || esc(o.empty || 'Nessun dato')) + '</td></tr>') + '</tbody></table></div>'; };
  UI.light = (l) => (l ? '<span class="dotl ' + l + '" aria-label="' + ({ ok: 'verde', warn: 'giallo', bad: 'rosso' })[l] + '"></span>' : '');
  /* numero in un campo, con la virgola come nel resto dell'app; si legge con UI.numOf */
  UI.numIn = (val, attrs, dec, cls) => { const d = dec === undefined ? 2 : dec; return '<input class="inp n' + (cls ? ' ' + cls : '') + '" inputmode="decimal" autocomplete="off" data-dec="' + d + '" value="' + esc(val === '' || val === null || val === undefined ? '' : U.num(Number(val) || 0, d)) + '" ' + (attrs || '') + '>'; };
  /* valore scritto nel campo (vuoto = 0): riscrive il campo con la virgola; testo non numerico: avvisa, rimette il valore di prima e dà null */
  UI.numOf = (el) => {
    const t = String(el.value).trim(), n = t === '' ? 0 : U.parseNum(t);
    if (Number.isNaN(n)) { el.value = el.defaultValue; UI.toast('"' + t + '" non è un numero: scrivi per esempio 1.250,50.', 'warn'); return null; }
    if (el.hasAttribute('data-dec')) { el.value = U.num(n, Number(el.getAttribute('data-dec'))); el.defaultValue = el.value; }
    return n;
  };
  /* scelta di un file con un pulsante dell'app: { accept, label, name, multiple, capture, disabled }; il nome scelto compare accanto (js/app.js) */
  UI.file = (id, o) => {
    o = o || {};
    return '<span class="filew"><label class="btn"' + (o.disabled ? ' aria-disabled="true"' : '') + '>' + UI.ic('up', 16) + esc(o.label || 'Scegli un file') + '<input type="file" class="sr"' + (id ? ' id="' + esc(id) + '"' : '') + (o.name ? ' name="' + esc(o.name) + '"' : '') + (o.accept ? ' accept="' + esc(o.accept) + '"' : '') + (o.capture ? ' capture="' + esc(o.capture) + '"' : '') + (o.multiple ? ' multiple' : '') + (o.disabled ? ' disabled' : '') + '></label><span class="fname" aria-live="polite">Nessun file scelto</span></span>';
  };
  UI.sel = (name, opts, val, attrs, cls) => '<select class="inp' + (cls ? ' ' + cls : '') + '" ' + (attrs || '') + ' data-c="' + name + '">' + opts.map((o) => { const oo = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(oo[0]) + '"' + (String(oo[0]) === String(val) ? ' selected' : '') + '>' + esc(oo[1]) + '</option>'; }).join('') + '</select>';
  UI.dayCls = (v) => (v < 0 ? 'neg' : v > 0 ? 'pos' : '');

  /* ---------- grafici SVG ---------- */
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; const st = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10]; return st.find((x) => f <= x + 1e-9) * p; }
  UI.niceMax = niceMax;

  /* linee nel tempo: x = indice di categoria */
  /* o.endAbove: nome e valore finale sopra l'ultimo punto, allineati a destra, invece che nel margine destro.
     o.marksCol: etichette di o.marks in colonna accanto alla linea verticale, fuori dalle curve, con un trattino fino al punto (dot: false = senza cerchio).
     Le etichette a fine curva che non stanno nel margine destro vanno su due righe; se non basta il margine cresce */
  let penna = null;
  function textW(s) { if (!penna) penna = document.createElement('canvas').getContext('2d'); penna.font = '700 12px ' + (getComputedStyle(document.documentElement).getPropertyValue('--f-b') || 'sans-serif'); return penna.measureText(s).width * 1.03; }
  UI.textW = textW;
  /* ogni quanti periodi scrivere l'etichetta perché due vicine non si tocchino */
  UI.labStep = (labels, passo) => Math.max(1, Math.ceil((Math.max.apply(null, [0].concat(labels.map(textW))) + 6) / (passo || 1)));
  /* divide un testo in due righe il più possibile uguali */
  function twoLines(s) {
    const w = String(s).split(' '); let best = [s], bw = textW(s);
    for (let i = 1; i < w.length; i++) { const r = [w.slice(0, i).join(' '), w.slice(i).join(' ')], x = Math.max(textW(r[0]), textW(r[1])); if (x < bw) { bw = x; best = r; } }
    return best;
  }
  UI.lineChart = function (o) {
    const W = o.w || 760, H = o.h || 320, ml = o.ml || 64, mt = 18, mb = 34; let mr = o.mr || 120;
    const n = o.labels.length;
    const endLines = new Map();
    o.series.forEach((s) => { const last = s.pts.filter((p) => p && p[1] !== null && p[1] !== undefined).pop(); if (!last || s.label === false) return; const t = s.name + (s.endFmt ? ' ' + s.endFmt(last[1]) : ''); endLines.set(s, o.endAbove || textW(t) <= mr - 8 ? [t] : twoLines(t)); });
    if (!o.endAbove) endLines.forEach((r) => { mr = Math.max(mr, Math.ceil(Math.max.apply(null, r.map(textW))) + 8); });
    const iw = W - ml - mr, ih = H - mt - mb;
    let maxY = 0, minY = 0;
    o.series.forEach((s) => s.pts.forEach((p) => { if (p && p[1] !== null && p[1] !== undefined) { maxY = Math.max(maxY, p[1]); minY = Math.min(minY, p[1]); } }));
    if (o.band) { maxY = Math.max(maxY, o.band[1]); }
    if (o.minY !== undefined) minY = o.minY;
    maxY = o.maxY || niceMax(maxY * 1.05);
    const X = (i) => ml + (n <= 1 ? 0 : (i / (n - 1)) * iw);
    const Y = (v) => mt + ih - ((v - minY) / (maxY - minY || 1)) * ih;
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + esc(o.aria || 'Grafico') + '">';
    for (let k = 0; k <= 4; k++) { const v = minY + ((maxY - minY) * k) / 4; const y = Y(v); g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '" class="cgl"/><text x="' + (ml - 8) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + esc(o.yFmt ? o.yFmt(v) : U.num(v, 0)) + '</text>'; }
    const step = Math.max(Math.ceil(n / (o.maxLabels || 14)), UI.labStep(o.labels, iw / Math.max(1, n - 1)));
    o.labels.forEach((l, i) => { if ((i % step === 0 && (i === n - 1 || n - 1 - i >= step)) || i === n - 1) g += '<text x="' + X(i) + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + esc(l) + '</text>'; });
    if (o.band) g += '<rect x="' + ml + '" y="' + Y(o.band[1]) + '" width="' + iw + '" height="' + Math.max(0, Y(o.band[0]) - Y(o.band[1])) + '" class="band-ref"/>' + (o.refLine !== undefined ? '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(o.refLine) + '" y2="' + Y(o.refLine) + '" class="refl"/><text x="' + (W - mr + 6) + '" y="' + (Y(o.refLine) + 4) + '" class="ax">' + esc(o.refLabel || '') + '</text>' : '');
    (o.areas || []).forEach((a) => { g += '<path d="M' + X(a.x) + ' ' + Y(a.y1) + 'L' + X(a.x) + ' ' + Y(a.y2) + '" class="vbr" style="stroke:' + a.color + '"/><text x="' + (X(a.x) - 6) + '" y="' + ((Y(a.y1) + Y(a.y2)) / 2 + 4) + '" class="lbl" text-anchor="end" style="fill:' + a.color + '">' + esc(a.label) + '</text>'; });
    if (o.vline !== undefined && o.vline !== null) g += '<line x1="' + X(o.vline) + '" x2="' + X(o.vline) + '" y1="' + mt + '" y2="' + (mt + ih) + '" class="ddl"/><text x="' + (X(o.vline) + 4) + '" y="' + (mt + 10) + '" class="ax">' + esc(o.vlabel || '') + '</text>';
    const ends = [];
    o.series.forEach((s) => {
      let d = '', started = false, last = null;
      s.pts.forEach((p, i) => { if (!p || p[1] === null || p[1] === undefined) { started = false; return; } d += (started ? 'L' : 'M') + X(p[0] !== undefined ? p[0] : i) + ' ' + Y(p[1]); started = true; last = p; });
      g += '<path d="' + d + '" fill="none" style="stroke:' + s.color + '" stroke-width="' + (s.w || 2.5) + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + '/>';
      (s.dots || []).forEach((p) => { g += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="4" style="fill:' + s.color + '"/>'; });
      if (last && s.label !== false) ends.push({ y: Y(last[1]), y0: Y(last[1]), x: X(last[0]), lines: endLines.get(s), color: s.color });
    });
    ends.sort((a, b) => a.y - b.y);
    /* y è il centro dell'etichetta: si distanziano verso il basso e, se escono dal riquadro, si torna verso l'alto */
    const passo = (a, b) => (a.lines.length + b.lines.length) * 7;
    for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + passo(ends[i - 1], ends[i]));
    for (let i = ends.length - 1; i >= 0; i--) ends[i].y = Math.min(ends[i].y, i === ends.length - 1 ? H - 4 - ends[i].lines.length * 7 : ends[i + 1].y - passo(ends[i], ends[i + 1]));
    if (o.endAbove) ends.forEach((e) => { g += '<text x="' + e.x + '" y="' + Math.max(mt - 6, e.y - 10) + '" class="lbl" text-anchor="end" style="fill:' + e.color + '">' + esc(e.lines[0]) + '</text>'; });
    else ends.forEach((e) => { e.lines.forEach((t, i) => { g += '<text x="' + (W - mr + 6) + '" y="' + (e.y + 4 + (i - (e.lines.length - 1) / 2) * 14) + '" class="lbl" style="fill:' + e.color + '">' + esc(t) + '</text>'; }); g += '<line x1="' + e.x + '" x2="' + (W - mr + 2) + '" y1="' + e.y0 + '" y2="' + e.y + '" style="stroke:' + e.color + '" stroke-dasharray="2 3" stroke-width="1"/>'; });
    if (o.marksCol && (o.marks || []).length) {
      const ms = o.marks.map((m) => ({ m, y: Y(m.y) })).sort((a, b) => a.y - b.y), px = X(o.marks[0].x);
      const w = Math.max.apply(null, ms.map((e) => e.m.label.length)) * 7 + 18, left = px - w >= ml, st = 16;
      const x0 = left ? px - w : px, x1 = left ? px : px + w;
      /* altezza occupata dalle curve sotto la colonna: le etichette vanno sopra oppure, se non ci stanno, sotto */
      const ys = ms.map((e) => e.y);
      o.series.forEach((s) => { let q = null; s.pts.forEach((p, i) => { if (!p || p[1] === null || p[1] === undefined) { q = null; return; } const c = [X(p[0] !== undefined ? p[0] : i), Y(p[1])]; if (q && c[0] > x0 && q[0] < x1) [Math.max(x0, q[0]), Math.min(x1, c[0])].forEach((x) => ys.push(q[1] + ((c[1] - q[1]) * (x - q[0])) / ((c[0] - q[0]) || 1))); q = c; }); });
      const top = Math.min.apply(null, ys) - 12 - (ms.length - 1) * st;
      const y0 = top >= mt + 22 ? top : Math.min(Math.max.apply(null, ys) + 20, mt + ih - 6 - (ms.length - 1) * st);
      ms.forEach((e, i) => { const y = y0 + i * st, x = left ? px - 14 : px + 14; g += '<line x1="' + (left ? x + 3 : x - 3) + '" y1="' + (y - 4) + '" x2="' + px + '" y2="' + e.y + '" style="stroke:' + e.m.color + '" stroke-width="1"/>' + (e.m.dot === false ? '' : '<circle cx="' + px + '" cy="' + e.y + '" r="4.5" style="fill:' + e.m.color + ';stroke:var(--surface)" stroke-width="1.5"/>') + '<text x="' + x + '" y="' + y + '" class="lbl" text-anchor="' + (left ? 'end' : 'start') + '" style="fill:' + e.m.color + '">' + esc(e.m.label) + '</text>'; });
    } else (o.marks || []).forEach((m) => { g += '<circle cx="' + X(m.x) + '" cy="' + Y(m.y) + '" r="4.5" style="fill:' + m.color + ';stroke:var(--surface)" stroke-width="1.5"/><text x="' + (X(m.x) + (m.dx || -8)) + '" y="' + (Y(m.y) + (m.dy || -8)) + '" class="lbl" text-anchor="' + (m.anchor || 'end') + '" style="fill:' + m.color + '">' + esc(m.label) + '</text>'; });
    return g + '</svg>';
  };

  /* barre impilate con linea di disponibilità */
  UI.barChart = function (o) {
    const W = o.w || 760, H = o.h || 280, ml = 58, mr = 16, mt = 22, mb = 34;
    const n = o.labels.length; const iw = W - ml - mr, ih = H - mt - mb;
    let maxY = 0; o.stacks.forEach((s) => { maxY = Math.max(maxY, U.sum(s)); }); (o.cap || []).forEach((c) => { maxY = Math.max(maxY, c || 0); }); (o.line || []).forEach((c) => { maxY = Math.max(maxY, c || 0); });
    maxY = niceMax(maxY * 1.08);
    const bw = Math.min(46, (iw / Math.max(1, n)) * 0.62);
    const X = (i) => ml + (i + 0.5) * (iw / Math.max(1, n));
    const Y = (v) => mt + ih - (v / maxY) * ih;
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + esc(o.aria || 'Istogramma') + '">';
    for (let k = 0; k <= 4; k++) { const v = (maxY * k) / 4; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="cgl"/><text x="' + (ml - 8) + '" y="' + (Y(v) + 4) + '" class="ax" text-anchor="end">' + esc(o.yFmt ? o.yFmt(v) : U.num(v, 0)) + '</text>'; }
    const step = UI.labStep(o.labels, iw / Math.max(1, n));
    o.labels.forEach((l, i) => {
      let acc = 0;
      const tot = U.sum(o.stacks[i]);
      o.stacks[i].forEach((v, j) => { if (!v) return; const y0 = Y(acc), y1 = Y(acc + v); g += '<rect x="' + (X(i) - bw / 2) + '" y="' + y1 + '" width="' + bw + '" height="' + Math.max(0, y0 - y1) + '" style="fill:' + o.colors[j] + '"><title>' + esc(o.names[j] + ': ' + (o.yFmt ? o.yFmt(v) : U.num(v, 0))) + '</title></rect>'; acc += v; });
      const cap = o.cap ? o.cap[i] : null;
      if (cap !== null && cap !== undefined && tot > cap) g += '<rect x="' + (X(i) - bw / 2) + '" y="' + Y(tot) + '" width="' + bw + '" height="' + Math.max(0, Y(cap) - Y(tot)) + '" class="over"/>';
      if (o.showTotals && tot) g += '<text x="' + X(i) + '" y="' + (Y(tot) - 5) + '" class="lbl" text-anchor="middle">' + esc(o.yFmt ? o.yFmt(tot) : U.num(tot, 0)) + '</text>';
      if (i % step === 0) g += '<text x="' + X(i) + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + esc(l) + '</text>';
    });
    if (o.cap) { let d = ''; o.cap.forEach((c, i) => { const x0 = X(i) - (iw / n) / 2, x1 = X(i) + (iw / n) / 2; d += (i ? 'L' : 'M') + x0 + ' ' + Y(c || 0) + 'L' + x1 + ' ' + Y(c || 0); }); g += '<path d="' + d + '" class="capl"/>'; }
    if (o.line) { let d = ''; o.line.forEach((c, i) => { d += (i ? 'L' : 'M') + X(i) + ' ' + Y(c || 0); }); g += '<path d="' + d + '" fill="none" style="stroke:' + (o.lineColor || 'var(--top)') + '" stroke-width="2.5"><title>' + esc(o.lineName || '') + '</title></path>'; }
    return g + '</svg>';
  };

  UI.legend = (items) => '<div class="leg">' + items.map((it) => '<span><i style="background:' + it[1] + (it[2] ? ';' + it[2] : '') + '"></i>' + esc(it[0]) + '</span>').join('') + '</div>';

  M.UI = UI;
})(window.M = window.M || {});
