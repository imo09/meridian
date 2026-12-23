/* meridian - stato dell'applicazione, persistenza locale, anteprima, versioni, permessi */
(function (M) {
  'use strict';
  const U = M.U;
  const KEY = 'meridian.db.v1', UIKEY = 'meridian.ui.v1', PVKEY = 'meridian.preview.v1', OUTBOX = 'meridian.outbox.v1';

  const ROLES = {
    admin: { name: 'Amministratore', caps: ['schedule', 'structure', 'cost', 'progress', 'approve', 'baseline', 'exchange', 'admin'] },
    planner: { name: 'Pianificatore', caps: ['schedule', 'structure', 'cost', 'progress', 'approve', 'baseline', 'exchange'] },
    controller: { name: 'Controllo costi', caps: ['cost', 'baseline', 'exchange'] },
    field: { name: 'Capocantiere (campo)', caps: ['progress'] },
    viewer: { name: 'Sola lettura', caps: [] }
  };

  const Store = {
    db: null, useIdb: false, saveTimer: null, remoteVersions: {}, preview: null, undo: [], redo: [], listeners: [], conflict: null, phone: false,
    ui: { route: 'portafoglio', sel: null, layout: 'ly1', filter: 'all', group: 'wbs', search: '', ganttZoom: 'month', showBL: true, showLinks: false, showProgLine: false, view: 'gantt', detailTab: 'Generale', cols: null, collapsed: {}, trace: { on: false, near: 0, depth: 6, hide: false, toward: '' }, net: { scope: 'crit', depth: 3, zoom: 1, group: false, collapsed: {} }, struttTab: 'wbs', risSel: 'r_carp', costTab: 'sintesi', ctrlA: 'pA_bl', ctrlB: 'pA', ctrlWbs: '', advTab: 'inserimento', scambioTab: 'export', adminTab: 'utenti', sortCol: null, sortDir: 1, guideSeen: false },

    async init() {
      let idb = !!(M.Storage && M.Storage.available());
      let stored = null;
      if (idb) { try { stored = await M.Storage.loadDb(); } catch (e) { idb = false; } }
      this.useIdb = idb;
      if (stored && stored.projects) this.db = stored;
      else {
        let raw = null;
        try { raw = localStorage.getItem(KEY); } catch (e) { /* storage non disponibile */ }
        if (raw) { try { this.db = JSON.parse(raw); } catch (e) { this.db = null; } }
        if (idb && this.db && this.db.projects) {
          try { localStorage.setItem(KEY + '.backup', raw); } catch (e) { /* */ }
          try { await M.Storage.saveDb(this.db); } catch (e) { /* */ }
        }
      }
      if (!this.db || !this.db.projects) { this.db = M.Demo.build(); this.save(); }
      if (M.Migrate.run(this.db)) this.save();
      if (!idb) {
        let shown = false;
        try { shown = sessionStorage.getItem(KEY + '.avviso') === '1'; sessionStorage.setItem(KEY + '.avviso', '1'); } catch (e) { /* */ }
        if (!shown && M.UI) setTimeout(() => M.UI.toast('Archivio del browser non disponibile: i dati si salvano nel modo ridotto (circa 5 MB). Esporta spesso un backup da Amministrazione.', 'warn'), 600);
      }
      try { const u = JSON.parse(localStorage.getItem(UIKEY) || 'null'); if (u) this.ui = Object.assign(this.ui, u, { trace: Object.assign({}, this.ui.trace, u.trace || {}), net: Object.assign({}, this.ui.net, u.net || {}) }); } catch (e) { /* */ }
      try { const pv = JSON.parse(sessionStorage.getItem(PVKEY) || 'null'); if (pv && this.db.projects.some((p) => p.id === pv.projectId)) this.preview = pv; } catch (e) { /* */ }
      if (!this.db.projects.some((p) => p.id === this.db.activeProject)) this.db.activeProject = (this.db.projects.find((p) => p.status === 'CURR') || this.db.projects[0]).id;
      if (idb && M.Storage.channel) {
        M.Storage.channel.addEventListener('message', async (ev) => {
          const m = ev.data || {};
          if (m.type !== 'db-saved') return;
          this.remoteVersions = m.versions || {};
          try {
            const fresh = await M.Storage.loadDb();
            if (!fresh || !fresh.projects) return;
            if (this.preview) {
              const v = this.remoteVersions[this.preview.projectId];
              if (v && (v.version || 0) !== this.preview.baseVersion) this.conflict = { version: v.version, by: v.by, at: v.at };
            }
            this.db = fresh;
            this.emit('remote');
          } catch (e) { /* */ }
        });
      }
    },
    /* salvataggio: subito in memoria, sul disco dopo 300 ms (una scrittura per raffica di modifiche) */
    save() {
      this.db.meta.savedAt = U.nowStamp();
      if (!this.useIdb) {
        try { localStorage.setItem(KEY, JSON.stringify(this.db)); return true; }
        catch (e) { if (M.UI) M.UI.toast('Salvataggio locale non riuscito: spazio del browser esaurito o non disponibile. Esporta un backup da Amministrazione.', 'bad'); return false; }
      }
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.flush(), 300);
      return true;
    },
    /* scrive subito le modifiche in attesa */
    flush() {
      clearTimeout(this.saveTimer); this.saveTimer = null;
      if (!this.useIdb || !this.db) return Promise.resolve(true);
      return M.Storage.saveDb(this.db).then(() => true).catch(() => { if (M.UI) M.UI.toast('Salvataggio non riuscito: archivio del browser non disponibile. Esporta un backup da Amministrazione.', 'bad'); return false; });
    },
    /* preferenze dell'utente attivo: non passano da mutate, valgono per ogni ruolo */
    prefs() {
      const u = this.user();
      this.db.prefs = this.db.prefs || {};
      const def = M.Migrate.defaultPrefs(this.db.settings);
      const fill = (t, d) => { Object.keys(d).forEach((k) => { if (t[k] === undefined) t[k] = U.clone(d[k]); else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) fill(t[k], d[k]); }); return t; };
      if (!this.db.prefs[u.id]) this.db.prefs[u.id] = def;
      else fill(this.db.prefs[u.id], def);
      return this.db.prefs[u.id];
    },
    pref(path) { return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), this.prefs()); },
    setPref(path, value, o) {
      const keys = String(path).split('.'), last = keys.pop();
      let t = this.prefs();
      keys.forEach((k) => { if (!t[k] || typeof t[k] !== 'object') t[k] = {}; t = t[k]; });
      t[last] = value;
      this.save();
      if (!o || o.render !== false) this.emit('prefs');
    },
    saveUi() {
      try { localStorage.setItem(UIKEY, JSON.stringify(this.ui)); } catch (e) { /* */ }
      if (this.ui.sel !== this.sentSel) this.sendSel();
    },
    /* selezione condivisa con la finestra separata (canale delle schede) */
    sentSel: undefined,
    sendSel() {
      this.sentSel = this.ui.sel;
      if (M.Storage && M.Storage.channel) { try { M.Storage.channel.postMessage({ type: 'sel', projectId: this.db.activeProject, id: this.ui.sel || null }); } catch (e) { /* */ } }
    },
    /* anteprima aperta nella finestra principale: la finestra separata resta in sola lettura */
    remotePreview: false,
    on(f) { this.listeners.push(f); },
    emit(why) { this.listeners.forEach((f) => f(why)); },
    /* toglie dalla selezione le attività che non esistono più (annulla, ripristini, fine dell'anteprima) */
    fixSel() {
      const p = this.P(); const has = (id) => !!(p && p.activities.some((a) => a.id === id));
      if (this.ui.sel && !has(this.ui.sel)) this.ui.sel = null;
      if (this.ui.cell && !has(this.ui.cell.id)) this.ui.cell = null;
      if (Array.isArray(this.ui.multi)) { const m = this.ui.multi.filter(has); this.ui.multi = m.length > 1 ? m : []; }
      this.saveUi();
    },
    reset() { this.db = M.Demo.build(); M.Migrate.run(this.db); this.preview = null; this.undo = []; this.redo = []; this.fixSel(); try { sessionStorage.removeItem(PVKEY); } catch (e) { /* */ } this.save(); },

    /* accesso */
    S() { return this.db.settings; },
    user() { return this.db.users.find((u) => u.id === this.db.currentUser) || this.db.users[0]; },
    role() { return ROLES[this.user().role] || ROLES.viewer; },
    /* motivo per cui una modifica non passa: null se passa, altrimenti 'phone', 'remote', 'role', 'baseline' */
    lock(cap, p, o) {
      if (this.phone) return 'phone';
      if (this.remotePreview) return 'remote';
      if (!this.role().caps.includes(cap)) return 'role';
      if (o && o.global) return null;
      p = p || this.confirmed();
      if (p && p.status === 'BASE' && cap !== 'baseline' && cap !== 'admin') return 'baseline';
      return null;
    },
    can(cap, p) { return !this.lock(cap, p); },
    /* dati comuni (EPS, nuovo progetto, calendari, risorse, codici, curve, periodi): non dipendono dal progetto aperto */
    canGlobal(cap) { return !this.lock(cap, null, { global: true }); },
    lockText(why, p) {
      p = p || this.confirmed();
      if (why === 'phone') return 'La vista telefono non modifica il programma: allarga la finestra oltre 700 px, oppure usa Avanzamento.';
      if (why === 'remote') return 'C\'è un\'anteprima aperta nella finestra principale: conferma o annulla lì.';
      if (why === 'baseline') return p.code + ' è in sola lettura (' + M.Lex.low(M.L('baseline')) + '): apri il programma corrente per modificare.';
      return 'Il ruolo ' + this.role().name + ' non permette questa modifica. Cambia utente dal menu in alto a destra.';
    },
    /* vero se la modifica non passa: mostra il messaggio con il motivo */
    deny(cap, p, o) { const w = this.lock(cap, p, o); if (!w) return false; if (M.UI) M.UI.toast(this.lockText(w, p), 'warn'); return true; },
    obsAllows(p) {
      const u = this.user();
      if (u.role === 'admin') return true;
      if (!p.obsId) return true;
      let cur = this.db.obs.find((o) => o.id === p.obsId);
      while (cur) { if (cur.id === u.obs) return true; cur = this.db.obs.find((o) => o.id === cur.parent); }
      return false;
    },
    projects(filter) { return this.db.projects.filter((p) => this.obsAllows(p) && (!filter || filter(p))); },
    proj(id) { return this.db.projects.find((p) => p.id === id); },
    confirmed() { return this.proj(this.db.activeProject); },
    /* progetto di lavoro: la copia in anteprima se attiva */
    P() { const c = this.confirmed(); if (this.preview && this.preview.projectId === c.id) return this.preview.work; return c; },
    inPreview() { return !!(this.preview && this.preview.projectId === this.db.activeProject); },
    baseline(p, role) { p = p || this.P(); const id = p.baselines && p.baselines[role || 'project']; return id ? this.proj(id) : null; },
    cal(id) { return this.db.calendars.find((c) => c.id === id); },
    res(id) { return this.db.resources.find((r) => r.id === id); },
    schedOpt() { const s = this.S(); return { criticalMode: s.criticalMode, tfThreshold: Number(s.tfThreshold) || 0, subOn: !!s.subOn, subThreshold: Number(s.subThreshold) || 0, lagCal: s.lagCal, oos: s.oos }; },
    setActive(id) {
      if (this.preview && this.preview.projectId !== id) { this.emit('preview-block'); return false; }
      if (id !== this.db.activeProject) {
        this.undo = []; this.redo = [];
        /* Focus usato l'ultima volta in quel progetto */
        const lf = this.pref('recent.lastChoices.focus.' + id);
        if (lf) { this.ui.focusId = lf; this.ui.focusDraft = null; }
      }
      this.db.activeProject = id; this.save(); this.ui.sel = null; this.saveUi(); this.emit('project'); return true;
    },

    /* schedulazione */
    schedule(p) { p.sched = M.CPM.schedule(p, this.db, this.schedOpt()); if (p.sched.ok) { p.sched.ranBy = this.user().name; } return p.sched; },
    f9(note) {
      const p = this.confirmed();
      if (this.inPreview()) return this.confirmPreview(note);
      const prev = p.sched;
      const r = this.schedule(p);
      if (!r.ok) { this.save(); this.emit('sched'); return { ok: false, sched: r }; }
      p.dirty = false;
      this.undo = []; this.redo = [];
      p.version = (p.version || 0) + 1;
      p.versions = p.versions || [];
      p.versions.push({ n: p.version, at: U.nowStamp(), by: this.user().name, note: note || 'Schedulazione F9', finish: U.isoOf(r.finishDay), snap: M.Demo.snapOf(p), full: this.stripForVersion(p) });
      if (p.versions.length > 60) p.versions.splice(1, p.versions.length - 60);
      this.save();
      this.emit('sched');
      return { ok: true, sched: r, prev };
    },

    /* modifiche: manuale (dato salvato, badge Da ricalcolare) o anteprima (ricalcolo immediato) */
    mutate(fn, o) {
      o = o || {};
      /* durante un percorso guidato le modifiche senza origine sono di apprendimento */
      if (!o.origin && M.Learn && M.Learn.active()) o = Object.assign({}, o, { origin: 'apprendimento' });
      const cap = o.cap || 'schedule';
      const c = this.confirmed();
      if (this.deny(cap, c)) return false;
      const affects = o.affects !== false;
      const wantPreview = affects && (this.inPreview() || o.preview || this.S().recalcMode === 'preview');
      if (wantPreview) {
        if (!this.inPreview()) this.startPreview();
        const w = this.preview.work;
        const snap = JSON.stringify(w);
        const before = JSON.parse(snap);
        fn(w);
        this.pushUndo(w, snap, this.record(w, before, o), o);
        this.schedule(w);
        this.preview.changes = (this.preview.changes || 0) + 1;
        this.persistPreview();
        this.emit('change');
        return true;
      }
      const snap = JSON.stringify(c);
      fn(c);
      this.pushUndo(c, snap, this.record(c, JSON.parse(snap), o), o);
      if (affects) c.dirty = true;
      this.save();
      this.emit('change');
      return true;
    },
    /* pile di Annulla e Ripeti: { label, logId, snap } con snap il progetto prima della modifica (massimo 40 voci) */
    pushUndo(p, snap, entry, o) {
      if (!entry && JSON.stringify(p) === snap) return;
      this.undo.push({ label: entry ? entry.label : ((o && o.label) || 'Modifica'), logId: entry ? entry.id : null, snap });
      if (this.undo.length > 40) this.undo.shift();
      this.redo = [];
    },
    /* progetto su cui lavorano le pile: la copia in anteprima se aperta */
    stackTarget() { return this.inPreview() ? this.preview.work : this.confirmed(); },
    /* rimette al suo posto una copia del progetto, conservando il registro */
    restoreSnap(p, log) {
      p.log = log;
      if (this.inPreview()) { this.preview.work = p; this.schedule(p); this.persistPreview(); return p; }
      const i = this.db.projects.findIndex((x) => x.id === p.id); this.db.projects[i] = p; this.save(); return p;
    },
    /* annulla o ripete l'ultima voce di una pila; restituisce la voce o null */
    swapStack(from, to, origin) {
      const e = this[from].pop();
      if (!e) return null;
      const cur = this.stackTarget();
      const curSnap = JSON.stringify(cur);
      const p = this.restoreSnap(JSON.parse(e.snap), cur.log || []);
      const changes = M.Diff.project(JSON.parse(curSnap), p);
      const lg = changes.length ? this.addLog(p, { label: (origin === 'annulla' ? 'Annullato: ' : 'Ripetuto: ') + e.label, origin, changes }) : null;
      if (this.inPreview()) { this.preview.changes = Math.max(0, (this.preview.changes || 0) + (origin === 'annulla' ? -1 : 1)); this.persistPreview(); }
      else this.save();
      this[to].push({ label: e.label, logId: lg ? lg.id : e.logId, snap: curSnap });
      if (this[to].length > 40) this[to].shift();
      this.fixSel();
      return e;
    },
    undoLast(o) {
      const e = this.swapStack('undo', 'redo', 'annulla');
      if (!e) { if (M.UI && !(o && o.quiet)) M.UI.toast('Niente da annullare.', 'info'); return null; }
      this.emit('change');
      if (M.UI && !(o && o.quiet)) M.UI.toast('Annullato: ' + e.label, 'info', { action: { label: 'Ripeti', run: () => this.redoLast() } });
      return e;
    },
    redoLast(o) {
      const e = this.swapStack('redo', 'undo', 'ripeti');
      if (!e) { if (M.UI && !(o && o.quiet)) M.UI.toast('Niente da ripetere.', 'info'); return null; }
      this.emit('change');
      if (M.UI && !(o && o.quiet)) M.UI.toast('Ripetuto: ' + e.label, 'info', { action: { label: 'Annulla', run: () => this.undoLast() } });
      return e;
    },
    /* registro delle immissioni: chi, quando, cosa, prima e dopo, origine */
    record(p, before, o) {
      const changes = M.Diff.project(before, p);
      if (!changes.length) return null;
      return this.addLog(p, { label: (o && o.label) || M.Diff.label(changes, p), origin: (o && o.origin) || 'manuale', changes });
    },
    addLog(p, e) {
      p.log = p.log || [];
      const entry = Object.assign({ id: U.uid('lg'), at: U.nowStamp(), by: this.user().name, version: p.version || 0, label: '', origin: 'manuale', changes: [] }, e);
      p.log.push(entry);
      if (p.log.length > 5000) p.log.splice(0, p.log.length - 5000);
      return entry;
    },
    /* modifiche ai dati comuni (calendari, risorse, codici...): immissione nel progetto aperto */
    logDb(label, changes, origin) {
      if (!changes || !changes.length) return null;
      const p = this.confirmed(); if (!p) return null;
      return this.addLog(p, { label: label || M.Diff.label(changes, p), origin: origin || 'manuale', changes });
    },
    startPreview() {
      const c = this.confirmed();
      this.preview = { projectId: c.id, baseVersion: c.version || 0, startedAt: U.nowStamp(), work: U.clone(c), changes: 0 };
      this.undo = []; this.redo = [];
      this.conflict = null;
      this.persistPreview();
    },
    persistPreview() { try { sessionStorage.setItem(PVKEY, JSON.stringify(this.preview)); } catch (e) { /* */ } },
    cancelPreview() { this.preview = null; this.conflict = null; this.undo = []; this.redo = []; try { sessionStorage.removeItem(PVKEY); } catch (e) { /* */ } this.fixSel(); this.emit('preview-end'); },
    /* differenze tra anteprima e ultimo schedule confermato */
    previewDiff() {
      if (!this.inPreview()) return null;
      const c = this.confirmed(), w = this.preview.work;
      const a = c.sched && c.sched.acts ? c.sched : null, b = w.sched;
      if (!b || !b.ok) return { error: true, log: b ? b.log : [] };
      const pc = this.cal(w.calId) || M.CPM.DEFAULT_CAL;
      const moved = [];
      w.activities.forEach((x) => {
        const r1 = a && a.acts[x.id], r2 = b.acts[x.id];
        if (!r2) return;
        if (!r1) { moved.push({ act: x, ds: null, df: null, isNew: true }); return; }
        const ds = M.Cal.between(pc, r1.es, r2.es), df = M.Cal.between(pc, r1.ef, r2.ef);
        if (ds || df || !!r1.crit !== !!r2.crit) moved.push({ act: x, ds, df, critFrom: !!r1.crit, critTo: !!r2.crit, r1, r2 });
      });
      const removed = a ? Object.keys(a.acts).filter((id) => !b.acts[id]) : [];
      const dFinish = a ? M.Cal.between(pc, a.finish, b.finish) : 0;
      const cp = (s) => (s && s.paths ? s.paths.map((x) => x.members.join(',')).join('|') : '');
      return { moved, removed, dFinish, finishFrom: a ? a.finishDay : null, finishTo: b.finishDay, critChanged: cp(a) !== cp(b), pathsFrom: a ? a.paths.length : 0, pathsTo: b.paths.length, changes: this.preview.changes };
    },
    /* conferma: tutto o niente, con controllo dei conflitti */
    confirmPreview(note, force) {
      if (!this.inPreview()) return { ok: false };
      const rv = (this.remoteVersions || {})[this.preview.projectId];
      if (!force && rv && (rv.version || 0) > this.preview.baseVersion) {
        this.conflict = { version: rv.version, by: rv.by, at: rv.at };
        return { ok: false, conflict: this.conflict };
      }
      const fp = this.proj(this.preview.projectId);
      const w = this.preview.work;
      if (!w.sched || !w.sched.ok) return { ok: false, error: true };
      w.dirty = false;
      w.version = Math.max(this.preview.baseVersion, fp ? fp.version || 0 : 0) + 1;
      w.versions = (fp ? fp.versions : w.versions) || [];
      w.versions.push({ n: w.version, at: U.nowStamp(), by: this.user().name, note: note || 'Conferma anteprima', finish: U.isoOf(w.sched.finishDay), snap: M.Demo.snapOf(w), full: this.stripForVersion(w) });
      const i = this.db.projects.findIndex((p) => p.id === w.id);
      this.db.projects[i] = w;
      this.preview = null; this.conflict = null;
      try { sessionStorage.removeItem(PVKEY); } catch (e) { /* */ }
      this.undo = []; this.redo = [];
      this.save();
      this.fixSel();
      this.emit('preview-end');
      return { ok: true };
    },

    /* copia completa del progetto per una versione: senza risultati del calcolo, versioni e registro */
    stripForVersion(p) {
      const o = {};
      Object.keys(p).forEach((k) => { if (k !== 'sched' && k !== 'versions' && k !== 'log') o[k] = p[k]; });
      return U.clone(o);
    },
    /* riapre una versione passata come copia nel nodo BKG; restituisce la copia o null se la versione non è completa */
    restoreVersion(n) {
      const c = this.confirmed();
      const v = (c.versions || []).find((x) => x.n === n);
      if (!v || !v.full) return null;
      const p = this.copyProject(v.full, { code: c.code + ' - versione ' + n, name: (c.workName || c.name || '') + ' - versione ' + n, status: 'BKG', epsId: this.epsNodeFor(c.work, 'BKG') || c.epsId, savedAt: U.isoOf(U.todayDn()), log: [], dirty: false });
      return p;
    },

    /* copie, baseline, eliminazione */
    copyProject(src, o) {
      const p = U.clone(src);
      p.id = U.uid('p');
      Object.assign(p, o || {});
      p.versions = []; p.version = 1; p.issues = p.issues || []; p.layouts = p.layouts || [];
      if (p.status !== 'CURR') { p.progress = []; p.proposals = []; }
      this.schedule(p);
      this.db.projects.push(p);
      this.save();
      return p;
    },
    epsNodeFor(work, kind) {
      const node = this.db.eps.find((e) => e.code === work && e.kind === 'node');
      if (!node) return null;
      const n = this.db.eps.find((e) => e.parent === node.id && e.kind === kind);
      return n ? n.id : node.id;
    },
    /* progetti legati a uno da eliminare. Programma corrente: le baseline che usano solo lui e le sue copie, le copie BKG dello stesso lavoro
       e i progetti di studio nati da lui. Baseline: i progetti che la usano. Altri: nessuno */
    projectChildren(id) {
      const p = this.proj(id); if (!p) return [];
      const uses = (x, bl) => Object.values(x.baselines || {}).includes(bl);
      const all = this.db.projects.filter((x) => x.id !== id);
      if (p.status === 'BASE') return all.filter((x) => uses(x, id));
      if (p.status !== 'CURR') return [];
      const copies = all.filter((x) => x.studyOf === id || (x.status === 'BKG' && !x.studyOf && x.work === p.work));
      const fam = new Set([id].concat(copies.map((x) => x.id)));
      const bls = all.filter((x) => x.status === 'BASE' && uses(p, x.id) && all.every((y) => fam.has(y.id) || !uses(y, x.id)));
      return bls.concat(copies);
    },
    /* motivo per cui un progetto non si elimina: 'last' (l'ultimo rimasto), 'preview' (anteprima aperta) o null */
    deleteLock(ids) {
      const via = new Set([].concat(ids));
      if (this.preview && via.has(this.preview.projectId)) return 'preview';
      return this.db.projects.every((p) => via.has(p.id)) ? 'last' : null;
    },
    /* elimina un progetto e, con o.children (elenco di id), anche quelli; false se non si può */
    deleteProject(id, o) {
      const p = this.proj(id); if (!p) return false;
      const gone = [p].concat(((o && o.children) || []).filter((x) => x !== id).map((x) => this.proj(x)).filter(Boolean));
      const via = new Set(gone.map((x) => x.id));
      if (this.deleteLock([...via])) return false;
      this.db.projects = this.db.projects.filter((x) => !via.has(x.id));
      this.db.projects.forEach((x) => { if (x.baselines) Object.keys(x.baselines).forEach((k) => { if (via.has(x.baselines[k])) x.baselines[k] = ''; }); });
      if (via.has(this.db.activeProject)) this.db.activeProject = (this.projects((x) => x.status === 'CURR')[0] || this.projects()[0] || this.db.projects[0]).id;
      /* con l'ultimo esempio se ne vanno anche il nodo Esempi e i dati comuni rimasti senza uso */
      if (gone.some((x) => x.collaudo) && M.Collaudo) M.Collaudo.remove(this.db, []);
      this.undo = []; this.redo = [];
      this.fixSel();
      this.logDb('Elimina progetto ' + p.code, gone.map((x) => ({ type: 'proj', id: x.id, code: x.code, field: '-', before: x.name || x.code, after: null })));
      this.save();
      this.emit('project');
      return true;
    },

    /* coda offline degli inserimenti da campo */
    outbox() { try { return JSON.parse(localStorage.getItem(OUTBOX) || '[]'); } catch (e) { return []; } },
    setOutbox(list) { try { localStorage.setItem(OUTBOX, JSON.stringify(list)); } catch (e) { /* */ } },

    ROLES
  };

  M.Store = Store;
})(window.M = window.M || {});
