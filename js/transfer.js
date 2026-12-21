/* meridian - esportazione e importazione di un singolo progetto, con i dati comuni che usa */
(function (M) {
  'use strict';
  const U = M.U;
  const FORMAT = 'meridian-progetto', SCHEMA = 2;
  const KINDS = ['calendars', 'resources', 'codeTypes', 'udfTypes', 'curves', 'costAccounts'];

  async function checksum(obj) {
    const data = new TextEncoder().encode(JSON.stringify(obj));
    const h = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /* solo i dati comuni che il progetto usa */
  function sharedOf(p, db) {
    const cal = new Set(), res = new Set(), ct = new Set(), udf = new Set(), cur = new Set(), cbs = new Set();
    if (p.calId) cal.add(p.calId);
    const curve = (c) => { if (typeof c === 'string') cur.add(c); };
    (p.activities || []).forEach((a) => {
      if (a.calId) cal.add(a.calId);
      Object.keys(a.codes || {}).forEach((k) => ct.add(k));
      Object.keys(a.udf || {}).forEach((k) => udf.add(k));
      curve(a.curve);
      (a.assign || []).forEach((x) => { res.add(x.resId); curve(x.curve); if (x.cbs) cbs.add(x.cbs); });
      (a.costs || []).forEach((l) => { curve(l.curve); curve(l.dist); if (l.cbs) cbs.add(l.cbs); });
      (a.rev || []).forEach((l) => curve(l.curve));
    });
    /* risorse con i gruppi da cui dipendono */
    const resources = db.resources || [];
    const byId = new Map(resources.map((r) => [r.id, r]));
    [...res].forEach((id) => { let r = byId.get(id); while (r && r.parent && byId.has(r.parent) && !res.has(r.parent)) { res.add(r.parent); r = byId.get(r.parent); } });
    resources.filter((r) => res.has(r.id)).forEach((r) => { if (r.calId) cal.add(r.calId); if (r.cbs) cbs.add(r.cbs); });
    return {
      calendars: (db.calendars || []).filter((c) => cal.has(c.id)),
      resources: resources.filter((r) => res.has(r.id)),
      codeTypes: (db.codeTypes || []).filter((t) => ct.has(t.id)),
      udfTypes: (db.udfTypes || []).filter((t) => udf.has(t.id)),
      curves: (db.curves || []).filter((c) => cur.has(c.id)),
      costAccounts: (db.costAccounts || []).filter((c) => cbs.has(c.id) || cbs.has(c.code))
    };
  }

  async function exportProject(p) {
    const S = M.Store;
    p = p || S.P();
    const project = U.clone(p);
    delete project.sched;
    const shared = U.clone(sharedOf(p, S.db));
    return { format: FORMAT, schema: SCHEMA, app: 'meridian 2.0', createdAt: U.nowStamp(), project, shared, checksum: await checksum({ project, shared }) };
  }

  async function importProject(dati, o) {
    const S = M.Store;
    o = o || {};
    if (!dati || dati.format !== FORMAT) throw new Error('il file non è un progetto meridian');
    if (dati.schema !== SCHEMA) throw new Error('versione del file non supportata (schema ' + (dati.schema === undefined ? 'mancante' : dati.schema) + ', atteso ' + SCHEMA + ')');
    if (!dati.project || !dati.shared) throw new Error('file incompleto');
    if (await checksum({ project: dati.project, shared: dati.shared }) !== dati.checksum) throw new Error('file modificato o danneggiato');
    const added = [], skipped = [];
    KINDS.forEach((k) => {
      S.db[k] = S.db[k] || [];
      (dati.shared[k] || []).forEach((x) => {
        if (S.db[k].some((y) => y.id === x.id)) skipped.push({ kind: k, id: x.id, name: x.name || x.code || x.id });
        else { S.db[k].push(U.clone(x)); added.push({ kind: k, id: x.id, name: x.name || x.code || x.id }); }
      });
    });
    if (M.Cal && M.Cal.invalidate) M.Cal.invalidate();
    const src = dati.project;
    let code = src.code;
    while (S.db.projects.some((x) => x.code === code)) code += '_copia';
    const epsId = o.node || S.epsNodeFor(src.work, 'BKG') || src.epsId;
    /* le baseline restano solo se il progetto di riferimento esiste in questo archivio */
    const baselines = {};
    Object.entries(src.baselines || {}).forEach(([k, v]) => { if (v && S.proj(v)) baselines[k] = v; });
    const project = S.copyProject(src, { code, epsId, status: 'BKG', baselines });
    return { project, added, skipped };
  }

  /* file per il telefono: il progetto esportato e la finestra di inserimento */
  async function exportForPhone(p) {
    const S = M.Store;
    const dati = await exportProject(p);
    dati.purpose = 'telefono';
    dati.window = U.clone(S.S().window || { before: 5, after: 3 });
    return dati;
  }
  /* sul telefono: stesso id = sostituisce tenendo bozze e inserimenti non ancora sul computer; altrimenti aggiunge */
  async function receiveProject(dati) {
    const S = M.Store;
    if (!dati || dati.format !== FORMAT) throw new Error('il file non è un progetto meridian');
    if (dati.schema !== SCHEMA) throw new Error('versione del file non supportata (schema ' + (dati.schema === undefined ? 'mancante' : dati.schema) + ', atteso ' + SCHEMA + ')');
    if (!dati.project || !dati.shared) throw new Error('file incompleto');
    if (await checksum({ project: dati.project, shared: dati.shared }) !== dati.checksum) throw new Error('file modificato o danneggiato');
    KINDS.forEach((k) => {
      S.db[k] = S.db[k] || [];
      (dati.shared[k] || []).forEach((x) => { const i = S.db[k].findIndex((y) => y.id === x.id); if (i < 0) S.db[k].push(U.clone(x)); else S.db[k][i] = U.clone(x); });
    });
    if (M.Cal && M.Cal.invalidate) M.Cal.invalidate();
    if (dati.window) S.S().window = U.clone(dati.window);
    const p = U.clone(dati.project);
    const i = S.db.projects.findIndex((x) => x.id === p.id);
    /* gli inserimenti che arrivano dal computer sono già là: non si mandano di nuovo (onPc) */
    p.progress = (p.progress || []).map((e) => Object.assign(e, { onPc: true }));
    if (i >= 0) {
      const old = S.db.projects[i], ids = new Set(p.progress.map((e) => e.id));
      (old.progress || []).filter((e) => !ids.has(e.id)).forEach((e) => p.progress.push(e));
    }
    if (!S.db.eps.some((e) => e.id === p.epsId)) p.epsId = S.epsNodeFor(p.work, p.status) || (S.db.eps.find((e) => e.kind === p.status) || S.db.eps[0] || {}).id;
    S.schedule(p);
    if (i >= 0) S.db.projects[i] = p; else S.db.projects.push(p);
    S.db.activeProject = p.id;
    S.save();
    return { project: p, replaced: i >= 0 };
  }

  M.Transfer = { exportProject, importProject, checksum, sharedOf, exportForPhone, receiveProject };
})(window.M = window.M || {});
