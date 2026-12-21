/* meridian - Scambio dati › Assistente IA: scegliere cosa fare, copiare prompt e dati per il proprio assistente, riportare la risposta */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc, L = M.L;
  let draft = null; /* prompt in modifica */

  const opts = () => Object.assign({ noCosts: false, noNames: false }, S.pref('assist') || {});
  function st() { const s = S.ui.assist = S.ui.assist || {}; const all = M.Assist.prompts(); if (!all.some((p) => p.id === s.promptId)) s.promptId = 'agg-appunti'; return s; }
  const current = () => M.Assist.prompts().find((p) => p.id === st().promptId) || M.Assist.PROMPTS[0];
  /* sezioni e ambito: quelli del prompt, modificabili nella pagina */
  function chosen(pr) { const s = st(); const o = (s.over || {})[pr.id] || {}; return { sections: o.sections || pr.sections, scope: o.scope || pr.scope || 'tutto' }; }
  function filled() { const pr = current(); const c = chosen(pr); return M.Assist.fill(pr, S.P(), Object.assign({}, opts(), c)); }
  const secLabel = (k) => { const x = M.Assist.SECTIONS[k].label; return typeof x === 'function' ? x() : x; };

  /* copia negli appunti, anche senza permesso del browser */
  function copy(text, what) {
    M.Views.assistente.lastCopy = text;
    const fallback = () => { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } t.remove(); return ok; };
    const done = () => UI.toast('Copiato negli appunti: ' + what + ' (' + U.num(text.length, 0) + ' caratteri).', 'ok');
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, () => { fallback(); done(); }); return; } } catch (e) { /* si usa la copia classica */ }
    fallback(); done();
  }

  function card(pr) {
    const on = pr.id === st().promptId;
    return '<button type="button" class="as-card' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-a="asPick" data-id="' + esc(pr.id) + '"><span class="as-ch">' + UI.chip(pr.reply === 'dati' ? 'dati' : 'testo', pr.reply === 'dati' ? 'ok' : 'info') + (pr.origin !== 'predefinito' ? UI.chip(pr.origin, 'neutral') : '') + '</span><b>' + esc(pr.name) + '</b><span class="small muted">' + esc(pr.descr || '') + '</span></button>';
  }
  function step1() {
    const pr = current();
    const list = M.Assist.prompts().map(card).join('');
    return UI.card('1. Cosa vuoi fare', '<div class="as-grid">' + list + '</div><div class="acts"><button type="button" class="btn sm" data-a="asDup">' + UI.ic('copy', 14) + 'Duplica e modifica</button>' + (pr.origin === 'personale' ? '<button type="button" class="btn sm" data-a="asEdit">' + UI.ic('edit', 14) + 'Modifica</button><button type="button" class="btn sm" data-a="asDel">' + UI.ic('trash', 14) + 'Elimina</button>' + (S.can('admin') ? '<button type="button" class="btn sm" data-a="asShare">Condividi con tutti</button>' : '') : '') + (pr.origin === 'condiviso' && S.can('admin') ? '<button type="button" class="btn sm" data-a="asUnshare">Togli dai condivisi</button>' : '') + '<span class="sp"></span><button type="button" class="btn sm" data-a="asExport">' + UI.ic('down', 14) + 'Esporta i prompt</button><label class="btn sm">' + UI.ic('up', 14) + 'Importa i prompt<input type="file" accept=".json" data-c="asImport" hidden></label></div>', { info: 'assistant' });
  }
  function step2() {
    const pr = current(); const c = chosen(pr); const f = filled(); const sz = M.Assist.size(f.full);
    const secs = M.Assist.ORDER.map((k) => '<label class="ck"><input type="checkbox" data-c="asSec" data-k="' + k + '"' + (c.sections.includes(k) ? ' checked' : '') + '> ' + esc(secLabel(k)) + '</label>').join('');
    const scope = '<label class="lbl">Ambito ' + UI.sel('asScope', [['tutto', 'Tutto il progetto'], ['focus', 'Focus attivo'], ['selezione', 'Attività selezionate']], c.scope) + '</label>';
    return UI.card('2. Copia e passa all\'assistente', '<p><b>' + esc(pr.name) + '</b>. Cosa aggiungere: ' + esc(pr.attach || 'niente') + '</p><div class="as-secs">' + secs + scope + '</div>' +
      '<textarea class="inp as-prev" readonly aria-label="Testo completo da copiare">' + esc(f.full) + '</textarea>' +
      '<p class="small ' + (sz.tooBig ? 'neg' : 'muted') + '">' + U.num(sz.chars, 0) + ' caratteri, circa ' + U.num(sz.words, 0) + ' parole.' + (sz.tooBig ? ' Il testo è molto lungo: togli qualche sezione o restringi l\'ambito al Focus o alla selezione.' : '') + '</p>' +
      '<div class="acts"><button type="button" class="btn-p" data-a="asCopyAll">' + UI.ic('copy', 15) + 'Copia tutto</button><button type="button" class="btn" data-a="asCopyPrompt">Copia solo il prompt</button><button type="button" class="btn" data-a="asCopyData">Copia solo i dati</button><button type="button" class="btn" data-a="asDownload">' + UI.ic('down', 15) + 'Scarica i dati (.txt)</button></div>' +
      '<ol class="as-how"><li>Apri il tuo assistente.</li><li>Incolla il testo copiato.</li><li>Aggiungi quello che indica "Cosa aggiungere".</li><li>Copia la risposta e torna qui.</li></ol>');
  }
  function step3() {
    const pr = current();
    if (pr.reply !== 'dati') return UI.card('3. Riporta la risposta', '<p class="muted">La risposta è un testo: usalo dove ti serve.</p>');
    const s = st();
    const ready = !!(M.Assist.parseReply && M.Views.assistente.review);
    return UI.card('3. Riporta la risposta', '<textarea class="inp as-reply" data-i="asReply" placeholder="Incolla qui la risposta" aria-label="Incolla qui la risposta">' + esc(s.reply || '') + '</textarea><div class="acts"><label class="btn">' + UI.ic('up', 15) + 'Carica un file<input type="file" accept=".json,.txt,.md" data-c="asFile" hidden></label><button type="button" class="btn-p" data-a="asCheck"' + (ready ? '' : ' disabled') + '>Controlla</button>' + (ready ? '' : '<span class="small muted">in arrivo</span>') + '</div>' + (M.Views.assistente.howTo ? M.Views.assistente.howTo() : ''));
  }

  M.Views.assistente = {
    title: 'Assistente IA',
    render() {
      const o = opts(); const p = S.P();
      const head = '<div class="head"><div><p class="ey">' + esc(p.code) + ' - ' + esc(p.workName || p.name) + '</p><h1>Assistente IA</h1><p class="sub">Prompt pronti per il tuo assistente, con l\'estratto dei dati del progetto; la risposta si riporta qui e si applica solo dopo l\'anteprima.</p></div><div class="acts">' + UI.i('assistant') + '</div></div>';
      const safe = '<div class="as-safe">' + UI.ic('lock', 18) + '<div><p><b>meridian non invia nulla a nessuno: i dati escono dal browser solo quando li copi tu. Prima di copiarli controlla cosa contengono.</b></p><label class="ck"><input type="checkbox" data-c="asOpt" data-k="noCosts"' + (o.noCosts ? ' checked' : '') + '> Togli gli importi</label> <label class="ck"><input type="checkbox" data-c="asOpt" data-k="noNames"' + (o.noNames ? ' checked' : '') + '> Togli i nomi delle persone</label></div></div>';
      return head + safe + '<div class="as-steps">' + step1() + step2() + step3() + '</div>';
    },
    copy,
    /* editor dei prompt personali */
    edit(pr, isNew) {
      draft = U.clone(pr); draft._new = !!isNew;
      const secs = M.Assist.ORDER.map((k) => '<label class="ck"><input type="checkbox" class="as-esec" value="' + k + '"' + ((draft.sections || []).includes(k) ? ' checked' : '') + '> ' + esc(secLabel(k)) + '</label>').join('');
      UI.modal({ title: isNew ? 'Nuovo prompt personale' : 'Modifica il prompt', xwide: true, sticky: true,
        body: '<div class="grid2"><label class="fld">Nome<input class="inp" id="as-name" value="' + esc(draft.name) + '"></label><label class="fld">Risposta' + UI.sel('noop', [['dati', 'dati da reimportare'], ['testo', 'testo da leggere']], draft.reply, 'id="as-reply"') + '</label></div><label class="fld">Descrizione<input class="inp" id="as-descr" value="' + esc(draft.descr || '') + '"></label><label class="fld">Cosa aggiungere<input class="inp" id="as-attach" value="' + esc(draft.attach || '') + '"></label><p class="lbl">Sezioni dell\'estratto</p><div class="as-secs">' + secs + '</div>' +
          '<p class="lbl">Segnaposto: ' + M.Assist.PLACEHOLDERS.map((k) => '<button type="button" class="btn sm" data-a="asPh" data-k="' + k + '">{{' + k + '}}</button>').join(' ') + '</p><textarea class="inp as-etext" id="as-text" aria-label="Testo del prompt">' + esc(draft.text) + '</textarea><p class="small muted">Nei prompt con risposta da reimportare il blocco {{formato}} è obbligatorio.</p><p class="small neg" id="as-err"></p>',
        foot: '<span class="sp"></span><button type="button" class="btn" data-a="closeModal">Annulla</button><button type="button" class="btn-p" data-a="asSave">Salva</button>' });
    }
  };

  /* prompt personali in S.pref('assist.prompts') */
  const personal = () => (S.pref('assist.prompts') || []).slice();
  const setPersonal = (list) => S.setPref('assist.prompts', list, { render: false });

  M.A = M.A || {}; M.C = M.C || {}; M.I = M.I || {};
  Object.assign(M.A, {
    asPick(el) { st().promptId = el.getAttribute('data-id'); S.saveUi(); M.App.render(true); },
    asCopyAll() { copy(filled().full, 'prompt e dati'); },
    asCopyPrompt() { copy(filled().prompt, 'solo il prompt'); },
    asCopyData() { copy(filled().dati, 'solo i dati'); },
    asDownload() { const p = S.P(); U.download(U.slug(p.code) + '_estratto_' + U.isoOf(U.todayDn()) + '.txt', new Blob([filled().dati], { type: 'text/plain;charset=utf-8' })); },
    asDup() { const pr = current(); M.Views.assistente.edit(Object.assign(U.clone(pr), { id: U.uid('ap'), name: pr.name + ' (mio)', origin: 'personale' }), true); },
    asEdit() { const pr = current(); if (pr.origin === 'personale') M.Views.assistente.edit(pr, false); },
    asDel() {
      const pr = current(); if (pr.origin !== 'personale') return; const before = personal();
      setPersonal(before.filter((x) => x.id !== pr.id)); st().promptId = 'agg-appunti'; S.saveUi(); M.App.render(true);
      UI.toast('Prompt "' + pr.name + '" eliminato.', 'ok', { action: { label: 'Annulla', run: () => { setPersonal(before); st().promptId = pr.id; S.saveUi(); M.App.render(true); } } });
    },
    asShare() {
      const pr = current(); if (pr.origin !== 'personale' || !S.can('admin')) return;
      const x = U.clone(pr); delete x.origin; S.db.assistPrompts = (S.db.assistPrompts || []).filter((y) => y.id !== x.id).concat([x]);
      setPersonal(personal().filter((y) => y.id !== pr.id));
      S.logDb('Prompt condiviso "' + pr.name + '"', [{ type: 'prompt', id: x.id, code: pr.name, field: 'condiviso', before: 'personale', after: 'condiviso' }]); S.save();
      UI.toast('Prompt "' + pr.name + '" condiviso con tutti.', 'ok'); M.App.render(true);
    },
    asUnshare() {
      const pr = current(); if (pr.origin !== 'condiviso' || !S.can('admin')) return;
      S.db.assistPrompts = (S.db.assistPrompts || []).filter((y) => y.id !== pr.id);
      const x = U.clone(pr); delete x.origin; setPersonal(personal().concat([x]));
      S.logDb('Prompt tolto dai condivisi "' + pr.name + '"', [{ type: 'prompt', id: pr.id, code: pr.name, field: 'condiviso', before: 'condiviso', after: 'personale' }]); S.save(); M.App.render(true);
    },
    asExport() {
      const list = M.Assist.prompts().filter((x) => x.origin !== 'predefinito').map((x) => { const y = U.clone(x); delete y.origin; return y; });
      if (!list.length) { UI.toast('Non ci sono prompt personali o condivisi da esportare.', 'info'); return; }
      U.download('Prompt_assistente_' + U.isoOf(U.todayDn()) + '.json', new Blob([JSON.stringify({ format: 'meridian-prompt', schema: 1, prompts: list }, null, 1)], { type: 'application/json' }));
    },
    asPh(el) { const t = document.getElementById('as-text'); if (!t) return; const k = '{{' + el.getAttribute('data-k') + '}}'; const a = t.selectionStart || t.value.length, b = t.selectionEnd || a; t.value = t.value.slice(0, a) + k + t.value.slice(b); t.focus(); t.selectionStart = t.selectionEnd = a + k.length; },
    asSave() {
      if (!draft) return;
      const g = (id) => (document.getElementById(id) || {}).value || '';
      const pr = { id: draft.id, name: g('as-name').trim(), descr: g('as-descr').trim(), attach: g('as-attach').trim(), reply: g('as-reply') || 'dati', text: g('as-text'), scope: draft.scope || 'tutto', sections: [...document.querySelectorAll('.as-esec:checked')].map((x) => x.value) };
      if (!pr.sections.length) pr.sections = ['programma'];
      const err = M.Assist.validate(pr);
      if (err) { const e = document.getElementById('as-err'); if (e) e.textContent = err; return; }
      const list = personal(); const i = list.findIndex((x) => x.id === pr.id); if (i >= 0) list[i] = pr; else list.push(pr);
      setPersonal(list); st().promptId = pr.id; S.saveUi(); draft = null; UI.closeModal(); UI.toast('Prompt "' + pr.name + '" salvato tra i tuoi.', 'ok'); M.App.render(true);
    }
  });
  Object.assign(M.C, {
    asOpt(el) { S.setPref('assist.' + el.getAttribute('data-k'), el.checked, { render: false }); M.App.render(true); },
    asSec(el) { const pr = current(); const s = st(); s.over = s.over || {}; const c = chosen(pr); const k = el.getAttribute('data-k'); const secs = el.checked ? c.sections.concat([k]) : c.sections.filter((x) => x !== k); s.over[pr.id] = Object.assign({}, s.over[pr.id], { sections: M.Assist.ORDER.filter((x) => secs.includes(x)) }); S.saveUi(); M.App.render(true); },
    asScope(el) { const pr = current(); const s = st(); s.over = s.over || {}; s.over[pr.id] = Object.assign({}, s.over[pr.id], { scope: el.value }); S.saveUi(); M.App.render(true); },
    asFile(el) { const f = el.files && el.files[0]; if (!f) return; U.readFile(f, true).then((t) => { st().reply = String(t).slice(0, 2 * 1024 * 1024); S.saveUi(); M.App.render(true); }); },
    asImport(el) {
      const f = el.files && el.files[0]; if (!f) return;
      U.readFile(f, true).then((t) => {
        let d = null; try { d = JSON.parse(t); } catch (e) { d = null; }
        if (!d || d.format !== 'meridian-prompt' || !Array.isArray(d.prompts)) { UI.toast('Il file non contiene prompt di meridian.', 'bad'); return; }
        const list = personal(); let n = 0, ko = 0;
        d.prompts.forEach((x) => { const pr = { id: U.uid('ap'), name: String(x.name || ''), descr: String(x.descr || ''), attach: String(x.attach || ''), reply: x.reply === 'testo' ? 'testo' : 'dati', text: String(x.text || ''), scope: 'tutto', sections: (Array.isArray(x.sections) ? x.sections : []).filter((k) => M.Assist.SECTIONS[k]) }; if (M.Assist.validate(pr)) { ko++; return; } list.push(pr); n++; });
        setPersonal(list); UI.toast(n + ' prompt importati tra i tuoi' + (ko ? ', ' + ko + ' scartati perché incompleti' : '') + '.', n ? 'ok' : 'warn'); M.App.render(true);
      });
    }
  });
  Object.assign(M.I, {
    asReply(el) { st().reply = String(el.value || '').slice(0, 2 * 1024 * 1024); S.saveUi(); }
  });

  /* comandi: apri la pagina e un comando per ogni prompt predefinito */
  if (M.Commands) {
    M.Commands.add({ id: 'cmdAssist', label: 'Apri Assistente IA', run: () => M.App.go('scambio', 'assistente') });
    M.Assist.PROMPTS.forEach((pr) => M.Commands.add({ id: 'cmdAssist_' + pr.id, label: 'Assistente: ' + pr.name, run: () => { st().promptId = pr.id; S.saveUi(); M.App.go('scambio', 'assistente'); } }));
  }
})(window.M = window.M || {});
