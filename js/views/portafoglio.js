/* meridian - 01 Portafoglio */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, VH = M.VH, esc = U.esc, L = M.L, low = (k, f) => M.Lex.low(L(k, f)), fill = (t) => M.Lex.fill(t);

  function projSummary(p) {
    const c = VH.ctx(p);
    const bl = c.bl, s = c.s;
    const fin = s.finishDay, blFin = c.bls ? c.bls.finishDay : null;
    const varF = blFin !== null && fin !== undefined ? M.Cal.between(c.pcal, s.finish, c.bls.finish) : null;
    const e = c.ev;
    let st = ['In linea', 'ok'];
    if ((varF !== null && varF < 0) && e.CPI !== null && e.CPI < 0.95) st = ['Ritardo e extra costo', 'bad'];
    else if (varF !== null && varF < 0) st = ['In ritardo', 'bad'];
    else if (e.CPI !== null && e.CPI < 0.99) st = ['Costi da seguire', 'warn'];
    else if (e.SPI !== null && e.SPI < 0.95) st = ['Produzione da seguire', 'warn'];
    return { p, c, fin, blFin, varF, e, st, bl };
  }

  function epsTree() {
    const projs = S.projects();
    const node = (e, lvl) => {
      const kids = S.db.eps.filter((x) => x.parent === e.id);
      const ps = projs.filter((p) => p.epsId === e.id);
      const collapsed = S.ui.collapsed['eps:' + e.id];
      let h = '';
      if (e.kind === 'node') {
        h += '<div class="tr l' + lvl + '">' + (kids.length || ps.length ? '<button type="button" class="tg" data-a="toggleEps" data-id="' + e.id + '" aria-expanded="' + !collapsed + '" aria-label="' + (collapsed ? 'Espandi ' : 'Comprimi ') + esc(e.name) + '">' + UI.ic(collapsed ? 'chevR' : 'chevD', 14) + '</button>' : '<span class="tg"></span>') + (lvl ? '<b>' + esc(e.code) + '</b> ' : '<b>') + esc(e.name) + (lvl ? '' : '</b>') + '</div>';
      } else {
        h += '<div class="tr l' + lvl + '"><span class="node n' + e.kind + '">' + e.kind + '</span></div>';
      }
      if (!collapsed) {
        ps.forEach((p) => { h += '<div class="tr l' + (lvl + 1) + '" data-ctx="proj" data-id="' + p.id + '"><span class="node n' + p.status + '">' + p.status + '</span><button type="button" class="lnk mono" data-a="openProject" data-id="' + p.id + '">' + esc(p.code) + '</button>' + (p.kind === 'studio' ? ' ' + UI.chip('Studio', 'warn') : '') + (p.id === S.db.activeProject ? ' <span class="chip info">aperto</span>' : '') + '</div>'; });
        kids.forEach((k) => { h += node(k, lvl + 1); });
      }
      return h;
    };
    const root = S.db.eps.find((e) => !e.parent);
    return root ? node(root, 0) : '';
  }

  /* tre punti in fondo alla riga: lo stesso menu del clic destro */
  const more = (p) => '<button type="button" class="ibx" data-a="projMore" aria-haspopup="menu" aria-label="Altri comandi per ' + esc(p.code) + '">' + UI.ic('more', 16) + '</button>';

  /* copia del progetto con i dati comuni che usa (stesso file di Scambio dati) */
  async function exportCopy(p) {
    try { const dati = await M.Transfer.exportProject(p); U.download(U.slug(p.code) + '.meridian.json', new Blob([JSON.stringify(dati)], { type: 'application/json' })); UI.toast('Progetto esportato con i dati comuni che usa.', 'ok'); }
    catch (e) { UI.toast('Esportazione non riuscita: ' + e.message, 'bad'); }
  }
  const DEL_LOCK = { last: 'È l\'unico progetto rimasto: creane o caricane un altro prima di eliminarlo.', preview: 'Ha un\'anteprima aperta: confermala o annullala prima di eliminarlo.' };
  /* motivo per cui un progetto non si può eliminare, vuoto se si può */
  function delWhy(p) { const w = S.lock('structure', null, { global: true }); return w ? S.lockText(w, p) : DEL_LOCK[S.deleteLock(p.id)] || ''; }

  /* menu di una riga di progetto: Portafoglio e Struttura › EPS e OBS */
  if (M.Ctx) {
    const open = M.Ctx.get('proj');
    M.Ctx.register('proj', (el, ev) => {
      const p = S.proj(el.getAttribute('data-id')); if (!p) return [];
      const why = delWhy(p);
      return [{ label: 'Apri', icon: 'gantt', run: () => { if (S.setActive(p.id)) M.App.go('programma', 'gantt'); } }].concat(open ? open(el, ev) : [],
        [{ label: 'Esporta', icon: 'down', run: () => exportCopy(p) }, { sep: true }, { label: L('projDelete') + '...', icon: 'trash', disabled: !!why, reason: why, run: () => askDelete(p) }]);
    });
  }

  /* conferma dell'eliminazione: si scrive il codice del progetto */
  function askDelete(p) {
    const why = delWhy(p); if (why) { UI.toast(why, 'warn'); return; }
    const rel = S.projectChildren(p.id), base = p.status === 'BASE';
    const kind = (x) => (x.status === 'BASE' ? low('baseline') : x.studyOf ? 'progetto di studio' : 'copia');
    const kids = base ? [] : rel;
    UI.modal({
      title: 'Eliminare ' + p.code + '?',
      body: '<p>Si eliminano il progetto, le sue versioni e il suo registro. <b>Non si annulla</b>: prima puoi scaricare una copia.</p>' +
        (base && rel.length ? '<div class="warnbox">' + UI.ic('alert', 16) + '<span>' + esc(rel.map((x) => x.code).join(', ')) + (rel.length === 1 ? ' usa' : ' usano') + ' questa copia (' + low('baseline') + ') e ' + (rel.length === 1 ? 'resta' : 'restano') + ' senza riferimento per i confronti.</span></div>' : '') +
        '<div class="acts"><button type="button" class="btn" data-a="projCopy" data-id="' + esc(p.id) + '">' + UI.ic('down', 16) + 'Scarica una copia del progetto</button></div>' +
        (kids.length ? '<fieldset class="delk"><legend>Elimina anche</legend>' + kids.map((x) => '<label class="ck"><input type="checkbox" value="' + esc(x.id) + '" checked> <span class="mono">' + esc(x.code) + '</span> <span class="small muted">' + esc(kind(x)) + '</span></label>').join('') + '</fieldset>' : '') +
        '<form id="del-f"><label class="fld">Per confermare scrivi il codice del progetto<input class="inp" id="del-code" autofocus autocomplete="off" spellcheck="false" placeholder="' + esc(p.code) + '"></label></form>',
      foot: '<button type="button" class="btn-g" data-a="closeModal">Annulla</button><button type="button" class="btn-d" id="del-ok" disabled>' + UI.ic('trash', 16) + 'Elimina</button>',
      after: (w) => {
        const inp = w.querySelector('#del-code'), ok = w.querySelector('#del-ok'), same = () => inp.value.trim() === p.code;
        const go = () => {
          if (!same()) return;
          const children = [...w.querySelectorAll('.delk input:checked')].map((x) => x.value);
          const lk = S.deleteLock([p.id].concat(children));
          if (lk) { UI.toast(lk === 'last' ? 'Deve restare almeno un progetto: togli la spunta a uno di quelli da eliminare.' : 'Uno dei progetti ha un\'anteprima aperta: confermala o annullala prima.', 'warn'); return; }
          UI.closeModal();
          if (S.deleteProject(p.id, { children })) UI.toast(children.length ? (children.length + 1) + ' progetti eliminati.' : 'Progetto ' + p.code + ' eliminato.', 'ok');
        };
        inp.addEventListener('input', () => { ok.disabled = !same(); });
        w.querySelector('#del-f').addEventListener('submit', (e) => { e.preventDefault(); go(); });
        ok.addEventListener('click', go);
      }
    });
  }

  M.Views.portafoglio = {
    title: 'Portafoglio',
    render() {
      const curr = S.projects((p) => p.status === 'CURR').map(projSummary);
      const worst = curr.filter((x) => x.varF !== null).sort((a, b) => a.varF - b.varF)[0];
      const issues = U.sum(curr, (x) => (x.p.issues || []).filter((i) => i.status !== 'Chiuso').length);
      const fromTh = U.sum(curr, (x) => (x.p.issues || []).filter((i) => i.status !== 'Chiuso' && i.source === 'soglia').length);
      const nextCut = curr.map((x) => x.p.nextCutoff).filter(Boolean).sort()[0];
      const act = S.confirmed();
      const actS = projSummary(S.P());
      const steps = ['Copia datata in BKG', 'Nuova ' + low('dataDate') + ' ' + U.fd(act.dataDate), 'Dati dal cantiere', 'Schedulazione F9 e log', L('periodStore'), 'Confronto con ' + low('baseline')];
      const pending = (act.progress || []).filter((x) => x.status === 'Inviato').length;
      const copies = S.projects((p) => p.status === 'BKG' && p.work === act.work);
      const totalBAC = U.sum(curr, (x) => x.e.BAC), totalEAC = U.sum(curr, (x) => x.e.EAC);
      return UI.head({ ey: 'Enterprise', info: 'portfolio', sub: 'Programmi correnti di tutti i lavori, letti dal nodo CURR di ogni ' + M.Lex.low(L('epsBranch')) + '.', acts: '<button type="button" class="btn" data-a="exGallery">Esempi</button><button type="button" class="btn" data-a="newEps">Nuovo ' + esc(M.Lex.low(M.L('epsNode'))) + '</button><button type="button" class="btn-p" data-a="newProject">' + UI.ic('plus', 16) + esc(L('projNew')) + '</button>' }) +
        '<div class="kpis">' + UI.kpi(L('projCurrent'), String(curr.length), 'uno per lavoro, nodo CURR') +
        UI.kpi('Peggior scostamento fine', worst ? M.Links.num(U.vsBase(worst.varF), 'varFine', worst.p.id) : '-', worst ? esc(worst.p.workName || worst.p.name) + ', rispetto a ' + esc(worst.bl ? worst.bl.code : '') : '', worst && worst.varF < 0 ? 'neg' : '') +
        UI.kpi(L('issue') + ' da chiudere', M.Links.num(String(issues), 'iss'), fromTh + ' da soglie superate') +
        UI.kpi(L('cutoff', 'esteso') + ' successiva', nextCut ? U.fd(nextCut) : '-', 'aggiornamento mensile') +
        VH.kpiT(UI.term('eac') + ' portafoglio', M.Links.num(U.keur(totalEAC), 'eac'), UI.term('bac') + ' ' + U.keur(totalBAC), totalEAC > totalBAC ? 'neg' : '') + '</div>' +
        '<div class="row">' + UI.card(L('epsTree'), '<div class="tree">' + epsTree() + '</div><p class="help">BASE: copie approvate (' + low('baseline') + '), modificabili solo con una ' + low('variation') + '. CURR: programma vivo. BKG: copie e simulazioni.</p>', { info: 'eps', style: 'flex:1 1 300px' }) +
        UI.card('Programmi correnti', UI.table(['Progetto', L('dataDate'), 'Fine ' + low('baseline'), 'Fine prevista', { t: 'Var. fine', n: 1 }, { t: UI.term('spi'), n: 1 }, { t: UI.term('cpi'), n: 1 }, { t: UI.term('eac'), n: 1 }, 'Stato', ''], curr.map((x) => '<tr data-ctx="proj" data-id="' + x.p.id + '"><td><button type="button" class="lnk mono" data-a="openProject" data-id="' + x.p.id + '" data-r="attivita">' + esc(x.p.code) + '</button><br><span class="small muted">' + esc(x.p.workName || x.p.name) + '</span></td><td>' + U.fd(x.p.dataDate) + '</td><td>' + U.fd(x.blFin) + '</td><td>' + U.fd(x.fin) + '</td><td class="n ' + UI.dayCls(x.varF) + '">' + (x.varF === null ? '' : M.Links.num(U.vsBase(x.varF), 'varFine', x.p.id)) + '</td><td class="n ' + (x.e.SPI < 0.95 ? 'neg' : '') + '">' + M.Links.num(U.num(x.e.SPI), 'spi', x.p.id) + '</td><td class="n ' + (x.e.CPI < 0.95 ? 'neg' : '') + '">' + M.Links.num(U.num(x.e.CPI), 'cpi', x.p.id) + '</td><td class="n">' + M.Links.num(U.keur(x.e.EAC), 'eac', x.p.id) + '</td><td>' + UI.chip(x.st[0], x.st[1]) + (x.p.dirty ? ' ' + UI.chip('Da ricalcolare', 'warn') : '') + '</td><td class="ra stk">' + more(x.p) + '</td></tr>'), { scroll: true }) + '<p class="help">Var. fine = ' + low('baseline') + ' - corrente in giorni lavorativi: negativo significa ritardo. Indici alla ' + low('dataDate') + ' di ogni progetto.</p>', { cls: 'pf-corr', style: 'flex:3 1 960px', tools: '<span class="chip info">Filtro: nodo CURR</span><span class="chip info">Raggruppa: lavoro</span>' }) + '</div>' +
        '<div class="row">' + UI.card('Ciclo di aggiornamento - ' + (act.workName || act.name), '<ol class="steps">' + steps.map((t, i) => { const n = i + 1, cur = act.cycleStep || 1; return '<li><span class="dot ' + (n < cur ? 'd-done' : n === cur ? 'd-now' : 'd-todo') + '">' + n + '</span>' + (n === cur ? '<b>' + esc(t) + '</b>' : esc(t)) + (n === 3 && pending ? ' <span class="chip warn">' + pending + ' inserimenti da approvare</span>' : '') + '</li>'; }).join('') + '</ol><div class="acts"><a class="btn-p" href="#/avanzamento">Riprendi aggiornamento</a></div>', { info: 'cycle', style: 'flex:1 1 300px' }) +
        UI.card('Ultima schedulazione', '<p class="muted">' + esc(act.code) + ', eseguita il ' + U.fts(actS.c.s.ranAt) + (actS.c.s.ranBy ? ' da ' + esc(actS.c.s.ranBy) : '') + '</p><dl class="kv"><dt>Fine calcolata</dt><dd><b>' + U.fd(actS.fin) + '</b></dd><dt>Errori (loop)</dt><dd>' + UI.chip(String(actS.c.s.errors || 0), actS.c.s.errors ? 'bad' : 'ok') + '</dd><dt>Avvisi</dt><dd>' + UI.chip(String(actS.c.s.warnings || 0), actS.c.s.warnings ? 'warn' : 'ok') + '</dd><dt>Percorsi critici</dt><dd><b>' + (actS.c.s.paths || []).length + '</b></dd><dt>Controlli qualità superati</dt><dd><b>' + qaScore(S.P(), actS.c) + '</b></dd><dt>Versione</dt><dd>' + (act.version || 0) + '</dd></dl><div class="acts"><a class="btn" href="#/schedula">Apri il log</a></div>', { info: 'log', style: 'flex:1 1 300px' }) +
        UI.card('Copie e scenari', '<p class="muted">Le simulazioni si fanno sempre su una copia nel nodo BKG.</p>' + UI.table(['Copia', 'Creata', 'Fine', ''], copies.map((p) => '<tr data-ctx="proj" data-id="' + p.id + '"><td><button type="button" class="lnk mono" data-a="openProject" data-id="' + p.id + '">' + esc(p.code) + '</button>' + (p.kind === 'studio' ? ' ' + UI.chip('Studio', 'warn') : '') + '</td><td>' + U.fd(p.savedAt || (p.versions[0] || {}).at) + '</td><td>' + U.fd(p.sched && p.sched.finishDay) + '</td><td class="ra">' + more(p) + '</td></tr>'), { empty: 'Nessuna copia' }) + '<div class="acts"><button type="button" class="btn" data-a="newCopy">Nuova copia di simulazione</button><a class="btn" href="#/controllo">Confronta</a></div>', { info: 'copies', style: 'flex:1 1 336px' }) + '</div>';
    }
  };
  function qaScore(p, c) { try { const q = M.CPM.quality(p, c.s, c.bls, S.db, S.S().dcma); return q.filter((x) => x.ok).length + ' su ' + q.length; } catch (e) { return '-'; } }
  M.Views.qaScore = qaScore;

  Object.assign(M.A, {
    toggleEps(el) { const k = 'eps:' + el.getAttribute('data-id'); S.ui.collapsed[k] = !S.ui.collapsed[k]; S.saveUi(); M.App.render(true); },
    openProject(el) { const id = el.getAttribute('data-id'); if (S.setActive(id)) { const r = el.getAttribute('data-r'); if (r) M.App.go(r); else M.App.render(true); } },
    projMore(el) { const tr = el.closest('[data-ctx="proj"]'); if (!tr) return; const r = el.getBoundingClientRect(); M.Ctx.open(tr, r.left, r.bottom + 2); },
    projCopy(el) { const p = S.proj(el.getAttribute('data-id')); if (p) exportCopy(p); },
    newCopy() {
      const c = S.confirmed();
      UI.prompt('Nuova copia di simulazione', 'Nome della copia (nodo BKG)', c.work + '_' + U.isoOf(U.dnOf(c.dataDate)) + '_scenario', (code) => {
        if (!code) return;
        const p = S.copyProject(S.P(), { code, name: c.workName + ' - ' + code, status: 'BKG', epsId: S.epsNodeFor(c.work, 'BKG') || c.epsId, savedAt: U.isoOf(U.todayDn()) });
        UI.toast('Copia ' + p.code + ' creata nel nodo BKG.', 'ok');
        S.setActive(p.id);
      }, { help: 'Il nome dice cosa contiene, ad esempio ED-A_2026-10-31_scenario+10%.' });
    },
    newEps() {
      if (S.deny('structure', null, { global: true })) return;
      UI.modal({ title: 'Nuovo ' + M.Lex.low(L('epsNode')) + ' per un lavoro', info: 'eps', body: '<label class="fld">Codice lavoro<input class="inp" id="ne-code" placeholder="Es. SC-D"></label><label class="fld">Nome<input class="inp" id="ne-name" placeholder="Es. Scuola D"></label><label class="fld"><span>Responsabile (' + UI.term('obs') + ')</span>' + UI.sel('noop', S.db.obs.map((o) => [o.id, o.name]), 'o2', 'id="ne-obs"') + '</label><p class="help">meridian crea il nodo del lavoro con i tre sottonodi BASE, CURR e BKG.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="newEpsOk">Crea</button>' });
    },
    newEpsOk() {
      const code = U.$('#ne-code').value.trim(), name = U.$('#ne-name').value.trim(), obs = U.$('#ne-obs').value;
      if (!code || !name) { UI.toast('Codice e nome sono obbligatori.', 'warn'); return; }
      if (S.db.eps.some((e) => e.code === code)) { UI.toast('Esiste già un nodo con questo codice.', 'warn'); return; }
      const id = U.uid('e');
      S.db.eps.push({ id, code, name, parent: 'e0', kind: 'node', obs });
      ['BASE', 'CURR', 'BKG'].forEach((k) => S.db.eps.push({ id: id + '_' + k, code: code + '.' + k, name: k, parent: id, kind: k }));
      S.save(); UI.closeModal(); UI.toast(L('epsNode') + ' ' + code + ' creato.', 'ok'); M.App.render(true);
    },
    newProject() {
      if (S.deny('structure', null, { global: true })) return;
      const works = S.db.eps.filter((e) => e.kind === 'node' && e.parent);
      UI.modal({ title: L('projNew'), info: 'projDefaults', body: '<div class="grid2"><label class="fld"><span>Lavoro (nodo ' + UI.term('eps') + ')</span>' + UI.sel('noop', works.map((w) => [w.code, w.code + ' ' + w.name]), works[0] && works[0].code, 'id="np-work"') + '</label><label class="fld">Codice ' + low('project') + '<input class="inp" id="np-code" placeholder="Es. SC-D_' + U.isoOf(U.todayDn()) + '"></label><label class="fld">Nome<input class="inp" id="np-name"></label><label class="fld">' + L('plannedStart') + '<input class="inp" type="date" id="np-start" value="' + U.isoOf(U.todayDn()) + '"></label><label class="fld">' + L('mustFinish') + ' (facoltativa)<input class="inp" type="date" id="np-mf"></label><label class="fld">Calendario' + UI.sel('noop', S.db.calendars.map((c) => [c.id, c.name]), 'cal5', 'id="np-cal"') + '</label></div><p class="help">Il progetto nasce nel nodo CURR con una ' + L('wbs') + ' radice e due ' + low('milestone') + '. Per caricare un programma esistente usa Scambio dati.</p>', foot: '<button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="newProjectOk">' + esc(L('projCreate')) + '</button>' });
    },
    newProjectOk() {
      const work = U.$('#np-work').value, code = U.$('#np-code').value.trim(), name = U.$('#np-name').value.trim() || code;
      const start = U.$('#np-start').value, mf = U.$('#np-mf').value, cal = U.$('#np-cal').value;
      if (!code || !start) { UI.toast('Codice ' + low('project') + ' e data di inizio sono obbligatori.', 'warn'); return; }
      const node = S.db.eps.find((e) => e.code === work);
      const id = U.uid('p');
      const p = { id, code, name, work, workName: node ? node.name : work, epsId: S.epsNodeFor(work, 'CURR'), status: 'CURR', obsId: node ? node.obs : '', plannedStart: start, mustFinish: mf, dataDate: U.isoOf(U.dnOf(start) - 1), calId: cal, rateType: 'Price/Unit', lexicon: { base: S.S().defaultLexicon || 'pm', custom: {} }, defaults: { durType: 'FDU', pctType: 'phys', actType: 'task' }, nextCutoff: U.isoOf(U.lastOfMonth(U.dnOf(start))), contractValue: 0,
        wbs: [{ id: 'W-' + id, code: work, name: node ? node.name : name, parent: null }], drawings: [], baselines: {}, versions: [], version: 1, dirty: true, progress: [], proposals: [], issues: [], risks: [], thresholds: [], changes: [], periodHistory: [], layouts: [], notes: [], cycleStep: 1, rels: [],
        activities: [{ id: 'M0010', code: 'M0010', name: 'Inizio lavori', wbsId: 'W-' + id, type: 'start', od: 0, pct: 0, assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] }, { id: 'M9990', code: 'M9990', name: 'Fine lavori', wbsId: 'W-' + id, type: 'finish', od: 0, pct: 0, assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] }] };
      p.rels.push({ id: U.uid('r'), pred: 'M0010', succ: 'M9990', type: 'FS', lag: 0 });
      S.schedule(p); p.dirty = false;
      S.db.projects.push(p); S.save(); UI.closeModal();
      S.setActive(id); M.App.go('attivita');
      UI.toast('Progetto ' + code + ' creato.', 'ok');
    },
    noop() {}
  });
  M.C.noop = function () {};
})(window.M = window.M || {});
