/* meridian - editor della curva previsionale: preset, cursori trascinabili, valori per periodo in tempo reale */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc;
  const W = 760, H = 260, ML = 8, MR = 46, MT = 14, MB = 26;
  let ed = null; /* { o, curve, orig, n (tratti), days, periods, raf } */

  const r2 = (x) => Math.round(x * 100) / 100;
  /* valore della linea cumulata (0 ... 100) alla frazione t, con le quote iniziale e finale */
  function lineAt(c, t) {
    const st = Number(c.start) || 0, en = Number(c.end) || 0;
    if (t <= 0) return st;
    if (t >= 1) return 100;
    return st + ((100 - st - en) * M.Curves.cumulative(c, t)) / 100;
  }
  /* periodi: contabili se l'intervallo ne copre almeno due, altrimenti settimane */
  function periodsOf(days) {
    if (!days.length) return [];
    const fps = (S.db.periods || []).map((f) => ({ name: f.name, s: U.dnOf(f.start), e: U.dnOf(f.end) }));
    const hit = fps.filter((f) => days.some((d) => d >= f.s && d <= f.e));
    let list;
    if (hit.length >= 2 && days.every((d) => hit.some((f) => d >= f.s && d <= f.e))) list = hit.map((f) => ({ name: f.name, test: (d) => d >= f.s && d <= f.e }));
    else {
      const wk = new Map();
      days.forEach((d) => { const m = d - U.weekday(d); if (!wk.has(m)) wk.set(m, { name: 'Settimana dal ' + U.fd(m), test: (x) => x >= m && x < m + 7 }); });
      list = [...wk.values()];
    }
    return list.map((p) => { const idx = []; days.forEach((d, i) => { if (p.test(d)) idx.push(i); }); return { name: p.name, idx }; }).filter((p) => p.idx.length);
  }
  /* quote per periodo dalla curva corrente */
  function perPeriod() {
    const q = M.Curves.shares(ed.curve, ed.days.length);
    let cum = 0;
    return ed.periods.map((p) => { const s = p.idx.reduce((a, i) => a + q[i], 0); cum += s; return { name: p.name, n: p.idx.length, pct: s * 100, amt: s * ed.o.amount, cpct: cum * 100, camt: cum * ed.o.amount }; });
  }

  /* ---------- disegno ---------- */
  const X = (t) => ML + t * (W - ML - MR);
  const Y = (v) => MT + (1 - v / 100) * (H - MT - MB);
  function chart() {
    const c = ed.curve; const n = ed.days.length; const pp = perPeriod();
    const maxA = Math.max(1, ...pp.map((x) => x.amt));
    let g = '';
    for (let k = 0; k <= 4; k++) { const v = k * 25; g += '<line x1="' + ML + '" x2="' + (W - MR) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="cgl"/><text x="' + (W - MR + 6) + '" y="' + (Y(v) + 4) + '" class="ax">' + v + '%</text>'; }
    /* barre per periodo, alte in proporzione all'importo */
    pp.forEach((x, k) => {
      const i0 = ed.periods[k].idx[0], i1 = ed.periods[k].idx[ed.periods[k].idx.length - 1] + 1;
      const x0 = X(i0 / n) + 1, x1 = X(i1 / n) - 1; const h = (x.amt / maxA) * (H - MT - MB) * 0.55;
      g += '<rect class="cvbar" data-k="' + k + '" x="' + x0 + '" y="' + (Y(0) - h) + '" width="' + Math.max(1, x1 - x0) + '" height="' + h + '"><title>' + esc(x.name + ': ' + U.num(x.amt)) + '</title></rect>';
    });
    if (ed.o.mode === 'residua' && ed.o.actual) g += '<text x="' + ML + '" y="' + (MT + 10) + '" class="ax cvact">Consuntivo ' + esc(U.num(ed.o.actual)) + ' € (non modificabile)</text>';
    /* linea cumulata con un cursore per punto */
    const pts = []; const m = c.points.length - 1;
    for (let i = 0; i <= m; i++) pts.push([X(i / m), Y(i === 0 ? 0 : lineAt(c, i / m))]);
    if (c.start) pts.splice(1, 0, [X(0), Y(c.start)]);
    g += '<polyline class="cvline" points="' + pts.map((p) => p.join(',')).join(' ') + '"/>';
    for (let i = 1; i < m; i++) g += '<circle class="cvk" tabindex="0" role="slider" aria-label="Punto ' + i + ' di ' + m + ': cumulata ' + U.num(lineAt(c, i / m)) + '%" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r2(lineAt(c, i / m)) + '" data-i="' + i + '" cx="' + X(i / m) + '" cy="' + Y(lineAt(c, i / m)) + '" r="7"/>';
    g += '<rect class="cvq" x="' + (X(0) - 5) + '" y="' + Y(c.start || 0) + '" width="10" height="' + (Y(0) - Y(c.start || 0)) + '"/><circle class="cvk q" tabindex="0" role="slider" aria-label="Quota iniziale ' + U.num(c.start || 0) + '%" aria-valuenow="' + r2(c.start || 0) + '" data-i="start" cx="' + X(0) + '" cy="' + Y(c.start || 0) + '" r="7"/>';
    g += '<rect class="cvq" x="' + (X(1) - 5) + '" y="' + Y(c.end || 0) + '" width="10" height="' + (Y(0) - Y(c.end || 0)) + '"/><circle class="cvk q" tabindex="0" role="slider" aria-label="Quota finale ' + U.num(c.end || 0) + '%" aria-valuenow="' + r2(c.end || 0) + '" data-i="end" cx="' + X(1) + '" cy="' + Y(c.end || 0) + '" r="7"/>';
    g += '<text x="' + X(0) + '" y="' + (H - 8) + '" class="ax">' + U.fd(ed.days[0]) + '</text><text x="' + X(1) + '" y="' + (H - 8) + '" class="ax" text-anchor="end">' + U.fd(ed.days[n - 1]) + '</text>';
    return g;
  }
  function tbody() {
    const pp = perPeriod(); const ro = !ed.o.onApply;
    const cell = (k, f, v) => '<td class="n"><input class="inp xs n cvin" data-k="' + k + '" data-f="' + f + '" value="' + U.num(v) + '"' + (ro ? ' disabled' : '') + ' aria-label="' + (f === 'pct' ? '% del periodo ' : 'Importo del periodo ') + esc(pp[k].name) + '"></td>';
    return pp.map((x, k) => '<tr data-k="' + k + '"><td>' + esc(x.name) + '</td><td class="n">' + x.n + '</td>' + cell(k, 'pct', x.pct) + cell(k, 'amt', x.amt) + '<td class="n">' + U.num(x.cpct) + '%</td><td class="n">' + U.num(x.camt) + '</td></tr>').join('') +
      '<tr class="tot"><td>Totale</td><td class="n">' + ed.days.length + '</td><td class="n">' + U.num(pp.reduce((a, x) => a + x.pct, 0)) + '%</td><td class="n">' + U.num(pp.reduce((a, x) => a + x.amt, 0)) + '</td><td></td><td></td></tr>';
  }
  /* aggiorna disegno e celle, al massimo una volta per fotogramma; evidenzia le celle cambiate */
  function refresh() {
    if (!ed || ed.raf) return;
    ed.raf = requestAnimationFrame(() => {
      ed.raf = 0;
      const w = ed.wrap; if (!w) return;
      const focus = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-i');
      w.querySelector('#cv-svg').innerHTML = chart();
      if (focus) { const k = w.querySelector('.cvk[data-i="' + focus + '"]'); if (k) k.focus(); }
      const old = [...w.querySelectorAll('#cv-tb .cvin')].map((x) => x.value);
      w.querySelector('#cv-tb').innerHTML = tbody();
      [...w.querySelectorAll('#cv-tb .cvin')].forEach((x, i) => { if (old[i] !== undefined && old[i] !== x.value) { x.classList.add('chg'); setTimeout(() => x.classList.remove('chg'), 450); } });
      w.querySelector('#cv-name').textContent = ed.curve.name || 'Personalizzata';
    });
  }

  /* ---------- modifica ---------- */
  function setPoint(i, v) {
    const c = ed.curve;
    if (i === 'start' || i === 'end') { const other = i === 'start' ? c.end || 0 : c.start || 0; c[i] = r2(Math.max(0, Math.min(100 - other, v))); }
    else {
      const st = c.start || 0, en = c.end || 0, rest = 100 - st - en;
      let pv = rest > 0 ? ((v - st) / rest) * 100 : 0;
      pv = Math.max(c.points[i - 1], Math.min(c.points[i + 1], pv));
      c.points[i] = r2(pv);
    }
    c.kind = 'mano'; c.id = null; if (!/personalizzata/i.test(c.name || '')) c.name = 'Personalizzata da ' + (ed.origName || 'curva');
    refresh();
  }
  /* % o importo scritto per un periodo: la cumulata a fine periodo diventa quella scritta, i periodi dopo si riscalano */
  function setPeriod(k, f, txt) {
    const v = U.parseNum(txt); const pp = perPeriod();
    const pct = f === 'amt' ? (ed.o.amount ? (v / ed.o.amount) * 100 : NaN) : v;
    const before = pp.slice(0, k).reduce((a, x) => a + x.pct, 0);
    if (Number.isNaN(pct) || pct < 0) return 'Valore non valido.';
    if (pct > 100 - before + 1e-9) return 'Oltre il residuo: al massimo ' + U.num(100 - before) + '% (' + U.num(((100 - before) / 100) * ed.o.amount) + ').';
    const after = pp.slice(k + 1).reduce((a, x) => a + x.pct, 0);
    const left = 100 - before - pct;
    const target = pp.map((x, j) => (j < k ? x.pct : j === k ? pct : after > 0 ? (x.pct * left) / after : left / Math.max(1, pp.length - k - 1)));
    /* quote giornaliere: dentro ogni periodo resta la forma di oggi */
    const q = M.Curves.shares(ed.curve, ed.days.length); const day = new Array(ed.days.length).fill(0);
    ed.periods.forEach((p, j) => { const s = p.idx.reduce((a, i) => a + q[i], 0); p.idx.forEach((i) => { day[i] = s > 0 ? (q[i] / s) * target[j] : target[j] / p.idx.length; }); });
    const n = ed.days.length; const cum = [0]; day.forEach((x, i) => cum.push(cum[i] + x));
    const tot = cum[n] || 1; const F = (t) => { const xx = t * n; const i = Math.floor(xx); if (i >= n) return 1; return (cum[i] + (cum[i + 1] - cum[i]) * (xx - i)) / tot; };
    const steps = Math.min(40, Math.max(2, n));
    const pts = M.Curves.sample(F, steps);
    /* con più giorni che tratti i confini dei periodi cadono dentro un tratto: si corregge il punto vicino perché la cumulata a fine periodo sia quella voluta */
    if (steps < n) {
      for (let pass = 0; pass < 3; pass++) {
        let acc = 0;
        ed.periods.forEach((p, j) => {
          acc += target[j]; if (j === ed.periods.length - 1) return;
          const t = (p.idx[p.idx.length - 1] + 1) / n; const x = t * steps; const i = Math.floor(x); const f = x - i; if (f < 1e-9) { if (i > 0 && i < steps) pts[i] = r2(Math.max(pts[i - 1], Math.min(pts[i + 1], acc))); return; }
          if (f >= 0.5 && i + 1 < steps) pts[i + 1] = r2(Math.max(pts[i], Math.min(pts[i + 2], pts[i] + (acc - pts[i]) / f)));
          else if (i > 0) pts[i] = r2(Math.max(pts[i - 1], Math.min(pts[i + 1], (acc - pts[i + 1] * f) / (1 - f))));
        });
      }
    }
    ed.curve = { id: null, kind: 'mano', name: 'Personalizzata da ' + (ed.origName || 'curva'), start: 0, end: 0, points: pts };
    refresh();
    return null;
  }

  function presetList() {
    const thumb = (c) => { const pts = []; for (let i = 0; i <= 20; i++) pts.push((2 + i * 1.8).toFixed(1) + ',' + (16 - (lineAt(c, i / 20) / 100) * 14).toFixed(1)); return '<svg class="cvth" viewBox="0 0 40 18" aria-hidden="true"><polyline points="' + pts.join(' ') + '"/></svg>'; };
    const lib = (S.db.curves || []).map((c) => M.Curves.resolve(c.id, S.db));
    const item = (c, kind) => '<button type="button" class="cvp' + (ed.curve.id === c.id ? ' on' : '') + '" data-a="cvPick" data-id="' + esc(c.id) + '" title="' + esc(c.descr || c.name) + '">' + thumb(c) + '<span>' + esc(c.name) + '</span>' + (kind ? '<small>' + kind + '</small>' : '') + '</button>';
    return M.Curves.PRESETS.map((p) => item(M.Curves.resolve(p.id))).join('') + lib.map((c) => item(c, 'libreria')).join('');
  }

  function open(o) {
    const days = (o.days || []).slice();
    if (!days.length) { UI.toast('Nessun giorno lavorativo da distribuire.', 'warn'); return; }
    const c0 = M.Curves.resolve(o.curve, S.db);
    ed = { o, orig: JSON.parse(JSON.stringify(c0)), origName: c0.name, curve: M.Curves.resample(c0, 10), n: 10, days, periods: periodsOf(days), raf: 0 };
    ed.curve.name = c0.name; ed.curve.id = c0.id; ed.curve.kind = c0.kind; ed.curve.start = c0.start; ed.curve.end = c0.end;
    const what = o.mode === 'residua' ? 'il ' + M.Lex.low(M.L('remaining')) + ' di ' + U.num(o.amount) + ' € dal ' + U.fd(days[0]) + ' al ' + U.fd(days[days.length - 1]) + (o.actual ? ' (' + M.Lex.low(M.L('actual')) + ' ' + U.num(o.actual) + ' €)' : '') : 'il totale di ' + U.num(o.amount) + ' € dal ' + U.fd(days[0]) + ' al ' + U.fd(days[days.length - 1]);
    UI.modal({
      title: o.title || 'Curva previsionale', xwide: true, sticky: true,
      body: '<div class="cvpre" role="list" aria-label="Preset e curve della libreria">' + presetList() + '</div>' +
        '<p class="cvsum">Curva <b id="cv-name">' + esc(c0.name) + '</b>: distribuisce ' + what + '.</p>' +
        '<div class="cvtools"><span class="lbl">Dettaglio</span><span class="seg"><button type="button" class="btn sm on" data-a="cvDet" data-v="10">10 tratti</button><button type="button" class="btn sm" data-a="cvDet" data-v="20">20 tratti</button></span><span class="help">Trascina i cerchi (o usa ↑ e ↓, con Maiusc di 5 punti); i quadratini ai bordi sono le quote al primo e all\'ultimo giorno.</span></div>' +
        '<svg id="cv-svg" class="chart cvchart" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Curva cumulata con i cursori">' + chart() + '</svg>' +
        '<div class="tw"><table class="tb cvt"><thead><tr><th>Periodo</th><th class="n">Giorni lav.</th><th class="n">% del periodo</th><th class="n">Importo</th><th class="n">% cumulata</th><th class="n">Importo cumulato</th></tr></thead><tbody id="cv-tb">' + tbody() + '</tbody></table></div>',
      foot: '<button type="button" class="btn" data-a="cvReset">Ripristina il preset</button><button type="button" class="btn" data-a="cvSave">Salva in libreria...</button><span class="sp"></span><button type="button" class="btn" data-a="closeModal">Annulla</button>' + (o.onApply ? '<button type="button" class="btn-p" data-a="cvApply">Applica</button>' : ''),
      onClose: () => { ed = null; },
      after: (w) => {
        ed.wrap = w;
        const svg = w.querySelector('#cv-svg');
        let drag = null;
        svg.addEventListener('pointerdown', (e) => { const k = e.target.closest('.cvk'); if (!k || !o.onApply) return; e.preventDefault(); drag = k.getAttribute('data-i'); svg.setPointerCapture(e.pointerId); k.focus(); });
        svg.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const r = svg.getBoundingClientRect(); const y = ((e.clientY - r.top) / r.height) * H;
          const v = Math.max(0, Math.min(100, (1 - (y - MT) / (H - MT - MB)) * 100));
          setPoint(drag === 'start' || drag === 'end' ? drag : Number(drag), v);
        });
        const up = () => { drag = null; };
        svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
        w.addEventListener('change', (e) => {
          const inp = e.target.closest('.cvin'); if (!inp) return;
          const err = setPeriod(Number(inp.getAttribute('data-k')), inp.getAttribute('data-f'), inp.value);
          if (err) { inp.classList.add('bad'); inp.title = err; inp.setAttribute('aria-invalid', 'true'); UI.toast(err, 'warn'); }
        });
      }
    });
  }
  /* frecce sui cursori (registrate nel gestore unico dei tasti) */
  const onKnob = () => !!ed && !!document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('cvk') && !!ed.o.onApply;
  const nudge = (d) => { const k = document.activeElement; const i = k.getAttribute('data-i'); const c = ed.curve; const m = c.points.length - 1; const cur = i === 'start' ? c.start || 0 : i === 'end' ? c.end || 0 : lineAt(c, Number(i) / m); setPoint(i === 'start' || i === 'end' ? i : Number(i), cur + d); };
  M.Keys.register({ id: 'curveUp', group: 'Curve', label: 'Cursore della curva su di 1 punto', keys: ['ArrowUp'], first: true, inModal: true, hidden: true, when: onKnob, run: () => nudge(1) });
  M.Keys.register({ id: 'curveDown', group: 'Curve', label: 'Cursore della curva giù di 1 punto', keys: ['ArrowDown'], first: true, inModal: true, hidden: true, when: onKnob, run: () => nudge(-1) });
  M.Keys.register({ id: 'curveUp5', group: 'Curve', label: 'Cursore della curva su di 5 punti', keys: ['Maiusc+ArrowUp'], first: true, inModal: true, hidden: true, when: onKnob, run: () => nudge(5) });
  M.Keys.register({ id: 'curveDown5', group: 'Curve', label: 'Cursore della curva giù di 5 punti', keys: ['Maiusc+ArrowDown'], first: true, inModal: true, hidden: true, when: onKnob, run: () => nudge(-5) });

  Object.assign(M.A, {
    cvPick(el) { if (!ed) return; const c = M.Curves.resolve(el.getAttribute('data-id'), S.db); ed.origName = c.name; ed.curve = Object.assign(M.Curves.resample(c, ed.n), { id: c.id, kind: c.kind, name: c.name, start: c.start, end: c.end }); ed.wrap.querySelectorAll('.cvp').forEach((b) => b.classList.toggle('on', b.getAttribute('data-id') === c.id)); refresh(); },
    cvDet(el) { if (!ed) return; const n = Number(el.getAttribute('data-v')); const keep = { id: ed.curve.id, kind: ed.curve.kind, name: ed.curve.name, start: ed.curve.start, end: ed.curve.end }; ed.curve = Object.assign(M.Curves.resample(ed.curve, n), keep); ed.n = n; ed.wrap.querySelectorAll('[data-a="cvDet"]').forEach((b) => b.classList.toggle('on', b === el)); refresh(); },
    cvReset() { if (!ed) return; const c = ed.orig; ed.curve = Object.assign(M.Curves.resample(c, ed.n), { id: c.id, kind: c.kind, name: c.name, start: c.start, end: c.end }); ed.origName = c.name; refresh(); },
    cvSave() {
      if (!ed) return; const c = ed.curve;
      UI.prompt('Salva la curva in libreria', 'Nome della curva', /^Personalizzata/.test(c.name || '') ? '' : c.name, (name) => {
        name = String(name || '').trim(); if (!name) { UI.toast('Il nome è obbligatorio.', 'warn'); return; }
        if (!S.can('structure') && !S.can('cost')) { UI.toast('Il tuo ruolo non permette di cambiare la libreria.', 'warn'); return; }
        const item = { id: U.uid('cv'), name, start: c.start || 0, end: c.end || 0, points: c.points.slice() };
        S.db.curves = (S.db.curves || []).concat([item]); S.save();
        if (S.logDb) S.logDb('Curva "' + name + '" salvata in libreria', [{ type: 'curve', id: item.id, code: name, field: '+', before: null, after: name }]);
        if (ed) { ed.curve.id = item.id; ed.curve.kind = 'libreria'; ed.curve.name = name; ed.wrap.querySelector('.cvpre').innerHTML = presetList(); refresh(); }
        UI.toast('Curva "' + name + '" salvata in libreria.', 'ok');
      });
    },
    cvApply() { if (!ed) return; const c = ed.curve; const out = c.kind === 'mano' ? { kind: 'mano', name: c.name, start: c.start || 0, end: c.end || 0, points: c.points.slice() } : { kind: c.kind, id: c.id, name: c.name }; if (ed.o.mode === 'residua' && c.kind === 'mano') { out.mode = 'residua'; out.dataDate = S.P().dataDate; } const f = ed.o.onApply; UI.closeModal(); f(out); }
  });

  M.CurveEditor = { open, lineAt, periodsOf, state: () => ed };
})(window.M = window.M || {});
