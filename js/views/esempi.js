/* meridian - Progetti di esempio: galleria aperta dal Portafoglio, dal benvenuto e da Amministrazione */
(function (M) {
  'use strict';
  const U = M.U, UI = M.UI, S = M.Store, esc = U.esc, C = M.Collaudo;
  /* disegno fisso di tre barre per ogni esempio: sinistra %, larghezza %, barra critica */
  const MINI = {
    villetta: [[6, 30], [30, 40, 1], [62, 30]], polo: [[4, 50], [20, 70, 1], [40, 50]], software: [[8, 24], [30, 26], [54, 36, 1]], convegno: [[10, 60], [70, 8, 1], [20, 40]],
    riferimento: [[8, 26], [34, 34, 1], [68, 22, 1]], grande: [[4, 88], [12, 76, 1], [24, 70]]
  };
  const LEX = { cos: 'costruzioni', pm: 'project management' };
  const ids = () => C.ESEMPI.concat(S.pref('expert') ? C.ESPERTO : []);
  /* esempio in creazione: la sua scheda aspetta e gli altri comandi sono spenti */
  let busy = null;

  function card(id) {
    const x = C.INFO[id], p = C.loaded(id), off = busy || !S.canGlobal('structure') ? ' disabled' : '';
    const mini = '<div class="exm" aria-hidden="true">' + (MINI[id] || []).map(([l, w, c], i) => '<i class="e' + i + (c ? ' c' : '') + '" style="left:' + l + '%;width:' + w + '%"></i>').join('') + '</div>';
    const b = (cls, a, t) => '<button type="button" class="' + cls + ' sm" data-a="' + a + '" data-id="' + id + '" aria-label="' + esc(t + ' ' + x.name) + '"' + (a === 'exOpen' ? (busy ? ' disabled' : '') : off) + '>' + t + '</button>';
    const cmd = p ? UI.chip('caricato', 'ok') + '<span class="sp"></span>' + b('btn-g', 'exRemove', 'Togli') + b('btn', 'exOpen', 'Apri')
      : (busy === id ? '<span class="small muted">Creazione in corso...</span>' : '') + '<span class="sp"></span>' + b('btn-p', 'exLoad', 'Carica');
    return '<div class="ex" data-id="' + id + '">' + mini + '<h3>' + esc(x.name) + '</h3><p>' + U.num(x.n, 0) + ' attività - ' + LEX[x.lex] + '. ' + esc(x.desc) + '</p><div class="acts">' + cmd + '</div></div>';
  }
  function body() {
    const lk = S.lock('structure', null, { global: true });
    return '<p>Si aggiungono al ' + esc(M.Lex.low(M.L('epsBranch'))) + ' "Esempi", accanto ai tuoi progetti. Si tolgono quando vuoi, uno alla volta.</p>' +
      (lk ? '<p class="help">' + esc(S.lockText(lk)) + '</p>' : '') + '<div class="exg">' + ids().map(card).join('') + '</div>';
  }
  /* ridisegna la galleria, se è aperta, e la pagina sotto */
  function refresh() { M.App.render(true); const g = document.querySelector('.modal-bg .exg'); if (g) g.closest('.modal-b').innerHTML = body(); }

  M.Views.esempi = {
    open() {
      UI.modal({
        title: 'Progetti di esempio', wide: true, body: body(),
        foot: '<span class="small muted">' + (S.pref('expert') ? 'Livello Esperto: compresi il progetto di riferimento e quello da 3.000 attività.' : 'Livello Esperto: anche il progetto di riferimento e quello da 3.000 attività.') + '</span><span class="sp"></span><button type="button" class="btn-g" data-a="closeModal">Chiudi</button>'
      });
    }
  };

  Object.assign(M.A, {
    exGallery() { M.Views.esempi.open(); },
    exLoad(el) {
      const id = el.getAttribute('data-id');
      if (busy || !C.INFO[id] || S.deny('structure', null, { global: true })) return;
      busy = id; refresh();
      UI.toast('Creazione in corso...', 'info');
      setTimeout(() => {
        try { const p = C.install([id])[0]; S.save(); busy = null; refresh(); UI.toast(p.name + ' caricato nel ramo EPS Esempi.', 'ok'); }
        catch (e) { busy = null; refresh(); UI.toast('Esempio non caricato: ' + e.message, 'bad'); }
      }, 30);
    },
    exOpen(el) {
      const p = C.loaded(el.getAttribute('data-id')); if (!p) return;
      if (!S.setActive(p.id)) return;
      while (UI.modalOpen()) UI.closeModal();
      M.App.go('programma', 'gantt');
    },
    exRemove(el) {
      const id = el.getAttribute('data-id'), x = C.INFO[id];
      if (S.deny('structure', null, { global: true })) return;
      const pv = S.preview && S.proj(S.preview.projectId);
      if (pv && pv.collaudo && (pv.esempio === id || pv.id === 'pK-' + id)) { UI.toast('Conferma o annulla prima l\'anteprima aperta.', 'warn'); return; }
      UI.confirm('Togliere ' + x.name + '?', 'Si tolgono il progetto di esempio, la sua baseline e le copie fatte da lì, con le tue modifiche. Gli altri progetti non cambiano. Puoi ricaricarlo quando vuoi.', 'Togli', () => {
        const prima = S.db.activeProject;
        C.remove(S.db, [id]);
        if (S.db.activeProject !== prima) { S.undo = []; S.redo = []; S.fixSel(); }
        S.save(); refresh(); UI.toast(x.name + ' tolto.', 'ok');
      });
    }
  });
})(window.M = window.M || {});
