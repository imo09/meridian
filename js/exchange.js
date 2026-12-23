/* meridian - scambio dati nei formati XER, PMXML (XML) e MSPDI (XML) */
(function (M) {
  'use strict';
  const U = M.U, Cal = M.Cal;
  const HPD = 8;
  const xe = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const xerDate = (dn, end) => (dn === null || dn === undefined ? '' : U.isoOf(dn) + (end ? ' 17:00' : ' 08:00'));
  const isoT = (dn, end) => (dn === null || dn === undefined ? '' : U.isoOf(dn) + (end ? 'T17:00:00' : 'T08:00:00'));

  const TT = { task: 'TT_Task', rsrc: 'TT_Rsrc', start: 'TT_Mile', finish: 'TT_FinMile', loe: 'TT_LOE', wbs: 'TT_WBS' };
  const TT_R = Object.fromEntries(Object.entries(TT).map(([k, v]) => [v, k]));
  const CS = { SNET: 'CS_MSOA', SNLT: 'CS_MSOB', FNET: 'CS_MEOA', FNLT: 'CS_MEOB', SO: 'CS_MSO', FO: 'CS_MEO', MSO: 'CS_MANDSTART', MFO: 'CS_MANDFIN', ALAP: 'CS_ALAP' };
  const CS_R = Object.fromEntries(Object.entries(CS).map(([k, v]) => [v, k]));
  const DT = { FDU: 'DT_FixedDUR2', FDQ: 'DT_FixedDrtn', FR: 'DT_FixedRate', FQ: 'DT_FixedQty' };
  const DT_R = Object.fromEntries(Object.entries(DT).map(([k, v]) => [v, k]));
  const CP = { phys: 'CP_Phys', dur: 'CP_Drtn', units: 'CP_Units', qty: 'CP_Phys' };
  const CP_R = { CP_Phys: 'phys', CP_Drtn: 'dur', CP_Units: 'units' };
  const RT = { Labor: 'RT_Labor', Nonlabor: 'RT_Equip', Material: 'RT_Mat' };
  const RT_R = { RT_Labor: 'Labor', RT_Equip: 'Nonlabor', RT_Mat: 'Material' };

  function scheduleDates(p, a) {
    const r = p.sched && p.sched.acts ? p.sched.acts[a.id] : null;
    if (!r) return {};
    const fin = M.CPM.isMile(a) ? (a.type === 'start' ? r.es : r.ef - 1) : r.ef - 1;
    return { es: r.es, ef: fin, ls: r.ls, lf: M.CPM.isMile(a) && a.type === 'start' ? r.lf : r.lf - 1, tf: r.tf, ff: r.ff, crit: r.crit, rs: r.rs };
  }

  /* fasce orarie di un giorno in minuti: mattina 08-12 e pomeriggio dalle 13; fino a 4 ore solo mattina, oltre 15 ore dalla mezzanotte */
  function slots(h) {
    if (!(h > 0)) return [];
    const m = Math.round(Math.min(24, h) * 60);
    if (m <= 240) return [[480, 480 + m]];
    if (m <= 900) return [[480, 720], [780, 540 + m]];
    return [[0, m]];
  }
  const hm = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  /* calendari usati dal progetto (attività e risorse assegnate): gli altri non entrano nel file */
  function usedCals(p, db) {
    const u = new Set([p.calId]);
    p.activities.forEach((a) => { u.add(a.calId || p.calId); });
    const l = db.calendars.filter((c) => u.has(c.id));
    return l.length ? l : db.calendars.slice(0, 1);
  }
  const hoursOf = (cals, id) => (cals.find((c) => c.id === id) || {}).hoursDay || HPD;

  function clndrData(cal) {
    const days = [];
    const week = cal.week || [8, 8, 8, 8, 8, 0, 0];
    for (let d = 1; d <= 7; d++) {
      const h = week[(d + 5) % 7];
      days.push('(0||' + d + '()(' + slots(h).map(([a, b], i) => '(0||' + i + '(s|' + hm(a) + '|f|' + hm(b) + ')())').join('') + '))');
    }
    const exc = [];
    const from = U.dnYmd(2025, 0, 1), to = U.dnYmd(2030, 11, 31);
    for (let d = from; d <= to; d++) { if ((week[U.weekday(d)] || 0) > 0 && !Cal.isWork(cal, d)) exc.push('(0||' + exc.length + '(d|' + (d + 25569) + ')())'); }
    return '(0||CalendarData()((0||DaysOfWeek()(' + days.join('') + '))(0||VIEW(ShowTotal|Y)())(0||Exceptions()(' + exc.join('') + '))))';
  }

  /* ---------- export XER ---------- */
  function toXer(p, db) {
    const notes = [];
    const lines = ['ERMHDR\t19.12\t' + U.isoOf(U.todayDn()) + '\tProject\tmeridian\tMeridian\tdbxDatabaseNoName\tProject Management\tEUR'];
    const T = (name, fields, rows) => { lines.push('%T\t' + name); lines.push('%F\t' + fields.join('\t')); rows.forEach((r) => lines.push('%R\t' + fields.map((f) => { const v = r[f]; return v === null || v === undefined ? '' : String(v).replace(/[\t\r\n]+/g, ' '); }).join('\t'))); };
    let nid = 1000;
    const idm = new Map(); const id = (k) => { if (!idm.has(k)) idm.set(k, ++nid); return idm.get(k); };
    const PID = id('proj:' + p.id);
    const usedCals = new Set([p.calId]); p.activities.forEach((a) => usedCals.add(a.calId || p.calId));
    (db.resources || []).forEach((r) => { if (r.calId) usedCals.add(r.calId); });
    const cals = db.calendars.filter((c) => usedCals.has(c.id));
    T('CALENDAR', ['clndr_id', 'default_flag', 'clndr_name', 'proj_id', 'base_clndr_id', 'last_chng_date', 'clndr_type', 'day_hr_cnt', 'week_hr_cnt', 'month_hr_cnt', 'year_hr_cnt', 'rsrc_private', 'clndr_data'],
      cals.map((c) => ({ clndr_id: id('cal:' + c.id), default_flag: c.id === p.calId ? 'Y' : 'N', clndr_name: c.name, proj_id: '', base_clndr_id: '', last_chng_date: xerDate(U.todayDn()), clndr_type: c.type === 'resource' ? 'CA_Rsrc' : c.type === 'project' ? 'CA_Project' : 'CA_Base', day_hr_cnt: c.hoursDay || HPD, week_hr_cnt: U.sum(c.week || []), month_hr_cnt: Math.round(U.sum(c.week || []) * 4.33), year_hr_cnt: U.sum(c.week || []) * 52, rsrc_private: 'N', clndr_data: clndrData(c) })));
    const S = p.sched || {};
    T('PROJECT', ['proj_id', 'proj_short_name', 'clndr_id', 'project_flag', 'name_sep_char', 'def_duration_type', 'def_complete_pct_type', 'def_task_type', 'critical_path_type', 'plan_start_date', 'plan_end_date', 'scd_end_date', 'last_recalc_date', 'next_data_date', 'def_rate_type', 'add_date', 'orig_proj_id', 'export_flag', 'act_this_per_link_flag', 'add_act_remain_flag', 'act_pct_link_flag', 'control_updates_flag', 'hist_interval', 'hist_level', 'loaded_scope_level'],
      /* gli ultimi nove campi servono a chi legge il file: senza, il progetto non compare tra quelli da importare */
      [{ orig_proj_id: '', export_flag: 'Y', act_this_per_link_flag: 'Y', add_act_remain_flag: 'N', act_pct_link_flag: 'N', control_updates_flag: 'N', hist_interval: 'Month', hist_level: 'HL_None', loaded_scope_level: 7, proj_id: PID, proj_short_name: p.code, clndr_id: id('cal:' + p.calId), project_flag: 'Y', name_sep_char: '.', def_duration_type: DT[p.defaults && p.defaults.durType] || 'DT_FixedDUR2', def_complete_pct_type: CP[p.defaults && p.defaults.pctType] || 'CP_Phys', def_task_type: TT[p.defaults && p.defaults.actType] || 'TT_Task', critical_path_type: M.Store && M.Store.S().criticalMode === 'TF' ? 'CT_TotFloat' : 'CT_DrivPath', plan_start_date: xerDate(U.dnOf(p.plannedStart)), plan_end_date: p.mustFinish ? xerDate(U.dnOf(p.mustFinish), true) : '', scd_end_date: S.finishDay ? xerDate(S.finishDay, true) : '', last_recalc_date: xerDate(U.dnOf(p.dataDate) + 1), next_data_date: xerDate(U.dnOf(p.dataDate) + 1), def_rate_type: 'COST_PER_QTY', add_date: xerDate(U.todayDn()) }]);
    const root = (p.wbs || []).find((w) => !w.parent);
    const wbsRows = (p.wbs || []).map((w, i) => ({ wbs_id: id('wbs:' + w.id), proj_id: PID, obs_id: '', seq_num: (i + 1) * 10, est_wt: 1, proj_node_flag: w === root ? 'Y' : 'N', sum_data_flag: 'Y', status_code: 'WS_Open', wbs_short_name: w === root ? p.code : w.code, wbs_name: w === root ? p.name : w.name, parent_wbs_id: w.parent ? id('wbs:' + w.parent) : '' }));
    T('PROJWBS', ['wbs_id', 'proj_id', 'obs_id', 'seq_num', 'est_wt', 'proj_node_flag', 'sum_data_flag', 'status_code', 'wbs_short_name', 'wbs_name', 'parent_wbs_id'], wbsRows);
    const ress = (db.resources || []).filter((r) => !r.group && p.activities.some((a) => (a.assign || []).some((x) => x.resId === r.id)));
    T('RSRC', ['rsrc_id', 'parent_rsrc_id', 'clndr_id', 'rsrc_short_name', 'rsrc_name', 'rsrc_type', 'def_qty_per_hr', 'active_flag', 'unit_id'], ress.map((r) => ({ rsrc_id: id('res:' + r.id), parent_rsrc_id: '', clndr_id: id('cal:' + (r.calId || p.calId)), rsrc_short_name: r.code, rsrc_name: r.name, rsrc_type: RT[r.type] || 'RT_Labor', def_qty_per_hr: r.type === 'Material' ? '' : U.round2((r.defUpd || 8) / HPD), active_flag: 'Y', unit_id: '' })));
    T('RSRCRATE', ['rsrc_rate_id', 'rsrc_id', 'max_qty_per_hr', 'cost_per_qty', 'start_date'], ress.map((r) => ({ rsrc_rate_id: id('rate:' + r.id), rsrc_id: id('res:' + r.id), max_qty_per_hr: U.round2((r.maxUpd || 8) / HPD), cost_per_qty: r.price, start_date: '1990-01-01 00:00' })));
    const taskRows = p.activities.map((a) => {
      const d = scheduleDates(p, a);
      const st = M.CPM.statusOf(a);
      const r = S.acts && S.acts[a.id];
      /* ore per giorno del calendario dell'attività: l'import le riconverte in giorni con lo stesso calendario */
      const hpd = (cals.find((c) => c.id === (a.calId || p.calId)) || {}).hoursDay || HPD;
      return {
        task_id: id('t:' + a.id), proj_id: PID, wbs_id: id('wbs:' + a.wbsId), clndr_id: id('cal:' + (a.calId || p.calId)), phys_complete_pct: a.af ? 100 : U.round2(Number(a.pct) || 0), complete_pct_type: CP[a.pctType] || 'CP_Phys', task_type: TT[a.type] || 'TT_Task', duration_type: DT[a.durType] || 'DT_FixedDUR2',
        status_code: st === 'done' ? 'TK_Complete' : st === 'active' ? 'TK_Active' : 'TK_NotStart', task_code: a.code, task_name: a.name,
        total_float_hr_cnt: r && r.tf !== null && r.tf !== undefined ? r.tf * hpd : '', free_float_hr_cnt: r && r.ff !== null && r.ff !== undefined ? r.ff * hpd : '',
        remain_drtn_hr_cnt: st === 'done' ? 0 : ((st === 'active' ? a.rd : a.od) || 0) * hpd, target_drtn_hr_cnt: (a.od || (r && r.odCalc) || 0) * hpd,
        cstr_type: a.cstr && a.cstr.t ? CS[a.cstr.t] : '', cstr_date: a.cstr && a.cstr.d ? xerDate(U.dnOf(a.cstr.d), a.cstr.t && a.cstr.t[0] === 'F') : '',
        act_start_date: a.as ? xerDate(U.dnOf(a.as)) : '', act_end_date: a.af ? xerDate(U.dnOf(a.af), true) : '',
        early_start_date: xerDate(d.rs !== undefined && d.rs !== null ? d.rs : d.es), early_end_date: xerDate(d.ef, true), late_start_date: xerDate(d.ls), late_end_date: xerDate(d.lf, true),
        target_start_date: xerDate(d.es), target_end_date: xerDate(d.ef, true), restart_date: st === 'done' ? '' : xerDate(d.rs !== undefined && d.rs !== null ? d.rs : d.es), reend_date: st === 'done' ? '' : xerDate(d.ef, true),
        driving_path_flag: r && r.crit ? 'Y' : 'N'
      };
    });
    T('TASK', ['task_id', 'proj_id', 'wbs_id', 'clndr_id', 'phys_complete_pct', 'complete_pct_type', 'task_type', 'duration_type', 'status_code', 'task_code', 'task_name', 'total_float_hr_cnt', 'free_float_hr_cnt', 'remain_drtn_hr_cnt', 'target_drtn_hr_cnt', 'cstr_type', 'cstr_date', 'act_start_date', 'act_end_date', 'early_start_date', 'early_end_date', 'late_start_date', 'late_end_date', 'target_start_date', 'target_end_date', 'restart_date', 'reend_date', 'driving_path_flag'], taskRows);
    T('TASKPRED', ['task_pred_id', 'task_id', 'pred_task_id', 'proj_id', 'pred_proj_id', 'pred_type', 'lag_hr_cnt'], (p.rels || []).map((r) => ({ task_pred_id: id('rel:' + r.id), task_id: id('t:' + r.succ), pred_task_id: id('t:' + r.pred), proj_id: PID, pred_proj_id: PID, pred_type: 'PR_' + r.type, lag_hr_cnt: (r.lag || 0) * HPD })));
    const asg = [];
    p.activities.forEach((a) => (a.assign || []).forEach((x) => { const r = M.Store ? M.Store.res(x.resId) : (db.resources || []).find((y) => y.id === x.resId); if (!r) return; const pr = Number(x.price !== undefined ? x.price : r.price) || 0; const pace = (q, days) => { const h = (Number(days) || 0) * hoursOf(cals, a.calId || p.calId); return h > 0 && Number(q) > 0 && a.type !== 'loe' ? Math.round((Number(q) / h) * 1e6) / 1e6 : U.round2((x.upd || 0) / HPD); };
      /* ritmi uguali a unità / durata: chi legge il file ricava la durata dalle unità e deve ritrovare quella di meridian */
      asg.push({ taskrsrc_id: id('as:' + x.id), task_id: id('t:' + a.id), proj_id: PID, rsrc_id: id('res:' + r.id), target_qty: x.bud, act_reg_qty: x.act, remain_qty: x.rem, target_qty_per_hr: pace(x.bud, a.od), remain_qty_per_hr: a.af ? U.round2((x.upd || 0) / HPD) : pace(x.rem, a.as ? a.rd : a.od), cost_per_qty: pr, target_cost: U.round2(x.bud * pr), act_reg_cost: U.round2(x.act * pr), remain_cost: U.round2(x.rem * pr) }); }));
    T('TASKRSRC', ['taskrsrc_id', 'task_id', 'proj_id', 'rsrc_id', 'target_qty', 'act_reg_qty', 'remain_qty', 'target_qty_per_hr', 'remain_qty_per_hr', 'cost_per_qty', 'target_cost', 'act_reg_cost', 'remain_cost'], asg);
    const costs = [];
    p.activities.forEach((a) => (a.costs || []).forEach((l) => { const amt = M.Costs.lineAmount(l); costs.push({ cost_item_id: id('c:' + l.id), proj_id: PID, task_id: id('t:' + a.id), cost_name: (l.desc || '').slice(0, 120), vendor_name: l.company || '', qty_name: l.um || '', target_qty: l.qty, cost_per_qty: l.unit, target_cost: U.round2(amt), act_cost: U.round2(Number(l.actual) || 0), remain_cost: U.round2(Math.max(0, amt - (Number(l.qtyDone) || 0) * (Number(l.unit) || 0))), cost_load_type: l.dist === 'start' ? 'CL_Start' : l.dist === 'end' ? 'CL_End' : 'CL_Uniform', cost_descr: [l.mat, l.kind, l.cbs].filter(Boolean).join(' - ') }); }));
    T('PROJCOST', ['cost_item_id', 'proj_id', 'task_id', 'cost_name', 'vendor_name', 'qty_name', 'target_qty', 'cost_per_qty', 'target_cost', 'act_cost', 'remain_cost', 'cost_load_type', 'cost_descr'], costs);
    const types = (db.codeTypes || []);
    T('ACTVTYPE', ['actv_code_type_id', 'actv_short_len', 'seq_num', 'actv_code_type', 'proj_id', 'actv_code_type_scope'], types.map((t, i) => ({ actv_code_type_id: id('ct:' + t.id), actv_short_len: 20, seq_num: i + 1, actv_code_type: t.name, proj_id: t.scope === 'project' ? PID : '', actv_code_type_scope: t.scope === 'project' ? 'AS_Project' : 'AS_Global' })));
    const codes = []; types.forEach((t) => t.values.forEach((v, i) => codes.push({ actv_code_id: id('cv:' + t.id + ':' + v.code), parent_actv_code_id: '', actv_code_type_id: id('ct:' + t.id), actv_code_name: v.desc, short_name: v.code, seq_num: i + 1 })));
    T('ACTVCODE', ['actv_code_id', 'parent_actv_code_id', 'actv_code_type_id', 'actv_code_name', 'short_name', 'seq_num'], codes);
    const ta = []; p.activities.forEach((a) => Object.entries(a.codes || {}).forEach(([t, v]) => { if (v && idm.has('cv:' + t + ':' + v)) ta.push({ task_id: id('t:' + a.id), actv_code_type_id: id('ct:' + t), actv_code_id: id('cv:' + t + ':' + v), proj_id: PID }); }));
    T('TASKACTV', ['task_id', 'actv_code_type_id', 'actv_code_id', 'proj_id'], ta);
    lines.push('%E');
    notes.push('Calendari: esportati come settimana tipo 08:00-12:00 e 13:00-17:00 più le eccezioni 2025-2030; i dettagli orari non sono rappresentati.');
    notes.push('Righe di costo: esportate come Expenses (PROJCOST) con fornitore, unità, quantità e prezzo; tipo di materiale, natura e conto finiscono nella descrizione.');
    notes.push('Tavole, note, foto, approvazioni da campo, step e UDF non sono esportati nel formato XER di meridian.');
    notes.push('Tipo % "Quantità" (meridian) esportato come percentuale fisica con il valore calcolato.');
    notes.push('Gli ID interni sono numerici e generati all\'export: un nuovo import del file crea un progetto nuovo, non aggiorna quello esistente.');
    return { blob: new Blob([lines.join('\r\n')], { type: 'text/plain' }), name: p.code + '.xer', notes };
  }

  /* ---------- import XER ---------- */
  function parseXer(text) {
    const tables = {}; let cur = null, fields = null;
    text.split(/\r?\n/).forEach((ln) => {
      if (ln.startsWith('%T')) { cur = ln.split('\t')[1]; tables[cur] = []; fields = null; }
      else if (ln.startsWith('%F')) fields = ln.split('\t').slice(1);
      else if (ln.startsWith('%R') && cur && fields) { const v = ln.split('\t').slice(1); const o = {}; fields.forEach((f, i) => { o[f] = v[i] === undefined ? '' : v[i]; }); tables[cur].push(o); }
    });
    if (!tables.PROJECT || !tables.TASK) throw new Error('Il file non contiene le tabelle PROJECT e TASK: non sembra un XER valido.');
    return tables;
  }
  const xd = (s) => { if (!s) return null; const m = /^(\d{4}-\d{2}-\d{2})/.exec(s); return m ? m[1] : null; };

  function calFromXer(c) {
    const week = [0, 0, 0, 0, 0, 0, 0];
    const data = c.clndr_data || '';
    const i0 = data.indexOf('DaysOfWeek()(');
    const iv = data.indexOf('(0||VIEW'), ie = data.indexOf('Exceptions()(');
    const i1 = [iv, ie, data.length].filter((x) => x > i0).reduce((m, x) => Math.min(m, x), data.length);
    const block = i0 >= 0 ? data.slice(i0, i1) : '';
    for (let d = 1; d <= 7; d++) {
      const st = block.indexOf('(0||' + d + '()(');
      let h = 0;
      if (st >= 0) {
        let en = block.length;
        for (let k = d + 1; k <= 7; k++) { const x = block.indexOf('(0||' + k + '()(', st + 1); if (x > 0) { en = x; break; } }
        const seg = block.slice(st, en);
        (seg.match(/s\|(\d\d):(\d\d)\|f\|(\d\d):(\d\d)/g) || []).forEach((t) => { const x = /s\|(\d\d):(\d\d)\|f\|(\d\d):(\d\d)/.exec(t); const a = +x[1] + x[2] / 60; let b = +x[3] + x[4] / 60; if (b <= a) b += 24; h += b - a; });
      }
      week[(d + 5) % 7] = Math.round(h * 100) / 100;
    }
    if (!week.some((h) => h > 0)) { week[0] = week[1] = week[2] = week[3] = week[4] = Number(c.day_hr_cnt) || 8; }
    const hol = [];
    const exc = /Exceptions\(\)\((.*)$/.exec(data);
    if (exc) { const re = /\(0\|\|\d+\(d\|(\d+)\)\((.*?)\)\)/g; let m; while ((m = re.exec(exc[1]))) { if (!/s\|/.test(m[2])) hol.push(U.isoOf(Number(m[1]) - 25569)); } }
    return { name: c.clndr_name || 'Calendario importato', week, hoursDay: Number(c.day_hr_cnt) || 8, holidays: hol, recurring: [], workdays: [] };
  }

  /* trasforma un XER in un progetto meridian (il primo progetto del file o quello scelto) */
  function xerToProject(tables, projIdx) {
    const P = tables.PROJECT[projIdx || 0];
    const pid = P.proj_id;
    const report = [];
    const cals = {};
    (tables.CALENDAR || []).forEach((c) => { cals[c.clndr_id] = Object.assign(calFromXer(c), { id: U.uid('cal'), xid: c.clndr_id, type: c.clndr_type === 'CA_Rsrc' ? 'resource' : c.clndr_type === 'CA_Project' ? 'project' : 'global' }); });
    const hpdOf = (cid) => (cals[cid] && cals[cid].hoursDay) || 8;
    const wbsRows = (tables.PROJWBS || []).filter((w) => w.proj_id === pid);
    const wbs = wbsRows.map((w) => ({ id: 'W' + w.wbs_id, code: w.proj_node_flag === 'Y' ? (P.proj_short_name || 'PRJ') : w.wbs_short_name, name: w.wbs_name || (w.proj_node_flag === 'Y' ? P.proj_short_name || '' : ''), parent: w.parent_wbs_id && wbsRows.some((x) => x.wbs_id === w.parent_wbs_id) ? 'W' + w.parent_wbs_id : null, seq: Number(w.seq_num) || 0 }));
    if (!wbs.length) wbs.push({ id: 'W0', code: P.proj_short_name || 'PRJ', name: 'Progetto', parent: null });
    const rootW = wbs.find((w) => !w.parent) || wbs[0];
    const tasks = tables.TASK.filter((t) => t.proj_id === pid);
    const codeById = {};
    const acts = tasks.map((t) => {
      const hpd = hpdOf(t.clndr_id);
      const type = TT_R[t.task_type] || 'task';
      const a = { id: t.task_code || 'T' + t.task_id, code: t.task_code || 'T' + t.task_id, name: t.task_name || '', wbsId: wbs.some((w) => w.id === 'W' + t.wbs_id) ? 'W' + t.wbs_id : rootW.id, type, calId: cals[t.clndr_id] ? cals[t.clndr_id].id : undefined, od: Math.round((Number(t.target_drtn_hr_cnt) || 0) / hpd), pct: Number(t.phys_complete_pct) || 0, pctType: CP_R[t.complete_pct_type] || 'phys', durType: DT_R[t.duration_type] || 'FDU', assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] };
      if (M.CPM.isMile(a)) a.od = 0;
      const as = xd(t.act_start_date), af = xd(t.act_end_date);
      if (as) a.as = as; if (af) a.af = af;
      if (as && !af) a.rd = Math.round((Number(t.remain_drtn_hr_cnt) || 0) / hpd);
      if (t.cstr_type && CS_R[t.cstr_type]) a.cstr = { t: CS_R[t.cstr_type], d: xd(t.cstr_date) || '' };
      codeById[t.task_id] = a.id;
      return a;
    });
    const seen = new Set(); acts.forEach((a) => { let c = a.id, n = 1; while (seen.has(c)) c = a.code + '_' + (++n); if (c !== a.id) { report.push('ID duplicato ' + a.code + ' rinominato in ' + c + '.'); a.id = c; a.code = c; } seen.add(c); });
    const rels = (tables.TASKPRED || []).filter((r) => codeById[r.task_id] && codeById[r.pred_task_id]).map((r) => ({ id: U.uid('r'), pred: codeById[r.pred_task_id], succ: codeById[r.task_id], type: (r.pred_type || 'PR_FS').replace('PR_', ''), lag: Math.round((Number(r.lag_hr_cnt) || 0) / 8) }));
    const ext = (tables.TASKPRED || []).filter((r) => codeById[r.task_id] && !codeById[r.pred_task_id]).length;
    if (ext) report.push(M.U.cnt(ext, 'legame verso un altro progetto non importato', 'legami verso altri progetti non importati') + '.');
    const rsrc = {}; (tables.RSRC || []).forEach((r) => { rsrc[r.rsrc_id] = r; });
    const rates = {}; (tables.RSRCRATE || []).forEach((r) => { rates[r.rsrc_id] = r; });
    const resources = [];
    (tables.TASKRSRC || []).filter((x) => codeById[x.task_id]).forEach((x) => {
      const r = rsrc[x.rsrc_id]; if (!r) return;
      let res = resources.find((y) => y.xid === x.rsrc_id);
      if (!res) { res = { id: U.uid('r'), xid: x.rsrc_id, code: r.rsrc_short_name, name: r.rsrc_name, type: RT_R[r.rsrc_type] || 'Labor', unit: r.rsrc_type === 'RT_Mat' ? 'u' : 'h', price: Number((rates[x.rsrc_id] || {}).cost_per_qty) || Number(x.cost_per_qty) || 0, defUpd: (Number(r.def_qty_per_hr) || 1) * 8, maxUpd: (Number((rates[x.rsrc_id] || {}).max_qty_per_hr) || 1) * 8, calId: '' }; resources.push(res); }
      const a = acts.find((y) => y.id === codeById[x.task_id]);
      a.assign.push({ id: U.uid('as'), resId: res.id, upd: U.round2((Number(x.target_qty_per_hr) || 0) * 8), bud: Number(x.target_qty) || 0, act: (Number(x.act_reg_qty) || 0) + (Number(x.act_ot_qty) || 0), rem: Number(x.remain_qty) || 0, curve: 'uniform' });
    });
    (tables.PROJCOST || []).filter((c) => codeById[c.task_id]).forEach((c) => {
      const a = acts.find((y) => y.id === codeById[c.task_id]);
      const qty = Number(c.target_qty) || 1, unit = Number(c.cost_per_qty) || (Number(c.target_cost) || 0) / qty;
      a.costs.push({ id: U.uid('c'), company: c.vendor_name || '', desc: c.cost_name || '', mat: '', um: c.qty_name || 'a corpo', qty, unit: U.round2(unit), qtyDone: 0, actual: Number(c.act_cost) || 0, dist: c.cost_load_type === 'CL_Start' ? 'start' : c.cost_load_type === 'CL_End' ? 'end' : 'linear', kind: 'Spesa', cbs: '' });
    });
    const types = {}; (tables.ACTVTYPE || []).forEach((t) => { types[t.actv_code_type_id] = t; });
    const cvals = {}; (tables.ACTVCODE || []).forEach((v) => { cvals[v.actv_code_id] = v; });
    const codeTypes = {};
    (tables.TASKACTV || []).filter((x) => codeById[x.task_id]).forEach((x) => {
      const t = types[x.actv_code_type_id], v = cvals[x.actv_code_id]; if (!t || !v) return;
      const key = U.slug(t.actv_code_type).toUpperCase().slice(0, 12) || 'COD';
      if (!codeTypes[key]) codeTypes[key] = { id: key, name: t.actv_code_type, scope: 'project', values: [] };
      if (!codeTypes[key].values.some((y) => y.code === v.short_name)) codeTypes[key].values.push({ code: v.short_name, desc: v.actv_code_name });
      acts.find((y) => y.id === codeById[x.task_id]).codes[key] = v.short_name;
    });
    const unmapped = Object.keys(tables).filter((k) => !['PROJECT', 'CALENDAR', 'PROJWBS', 'TASK', 'TASKPRED', 'RSRC', 'RSRCRATE', 'TASKRSRC', 'PROJCOST', 'ACTVTYPE', 'ACTVCODE', 'TASKACTV'].includes(k) && tables[k].length);
    if (unmapped.length) report.push('Tabelle non importate: ' + unmapped.join(', ') + '.');
    const projCal = cals[P.clndr_id] || Object.values(cals)[0];
    return {
      project: { code: P.proj_short_name || 'IMPORT', name: (wbsRows.find((w) => w.proj_node_flag === 'Y') || {}).wbs_name || P.proj_short_name || 'Progetto importato', plannedStart: xd(P.plan_start_date) || xd(P.last_recalc_date) || U.isoOf(U.todayDn()), mustFinish: xd(P.plan_end_date) || '', dataDate: (function () { const d = xd(P.last_recalc_date || P.next_data_date); return d ? U.isoOf(U.dnOf(d) - 1) : U.isoOf(U.todayDn()); })(), wbs, activities: acts, rels, calXid: projCal ? projCal.xid : null },
      calendars: Object.values(cals), resources, codeTypes: Object.values(codeTypes), report, counts: { attività: acts.length, legami: rels.length, wbs: wbs.length, assegnazioni: U.sum(acts, (a) => a.assign.length), costi: U.sum(acts, (a) => a.costs.length) }
    };
  }

  /* ---------- export PMXML (XML, semplificato) ---------- */
  /* nomi fissi del formato: non passano dal lessico */
  const P6 = {
    type: { task: 'Task Dependent', rsrc: 'Resource Dependent', start: 'Start Milestone', finish: 'Finish Milestone', loe: 'Level of Effort', wbs: 'WBS Summary' },
    cstr: { SNET: 'Start On or After', SNLT: 'Start On or Before', FNET: 'Finish On or After', FNLT: 'Finish On or Before', SO: 'Start On', FO: 'Finish On', MSO: 'Mandatory Start', MFO: 'Mandatory Finish', ALAP: 'As Late As Possible' },
    dur: { FDU: 'Fixed Duration and Units', FDQ: 'Fixed Duration and Units/Time', FR: 'Fixed Units/Time', FQ: 'Fixed Units' },
    pct: { phys: 'Physical', dur: 'Duration', units: 'Units', qty: 'Physical' },
    rel: { FS: 'Finish to Start', SS: 'Start to Start', FF: 'Finish to Finish', SF: 'Start to Finish' },
    st: { done: 'Completed', active: 'In Progress', todo: 'Not Started' }
  };
  /* numeri con il punto decimale, come vuole il formato, senza code di arrotondamento */
  const dec = (v) => String(Math.round((Number(v) || 0) * 1e6) / 1e6);
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CAL_FROM = U.dnYmd(2025, 0, 1), CAL_TO = U.dnYmd(2030, 11, 31);
  function toP6Xml(p, db) {
    const S = p.sched || {};
    const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<APIBusinessObjects xmlns="http://xmlns.oracle.com/Primavera/P6/V19.12/API/BusinessObjects" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'];
    const cals = usedCals(p, db);
    /* l'ultimo minuto della fascia è compreso: 08:00-11:59 sono quattro ore */
    const times = (h) => slots(h).map(([a, b]) => '<WorkTime><Start>' + hm(a) + ':00</Start><Finish>' + hm(b - 1) + ':00</Finish></WorkTime>').join('') || '<WorkTime xsi:nil="true"/>';
    cals.forEach((c, i) => {
      const week = c.week || [8, 8, 8, 8, 8, 0, 0], wh = U.sum(week);
      const exc = [];
      for (let d = CAL_FROM; d <= CAL_TO; d++) { const w = (week[U.weekday(d)] || 0) > 0, k = Cal.isWork(c, d); if (w !== k) exc.push('<HolidayOrException><Date>' + U.isoOf(d) + 'T00:00:00</Date>' + times(k ? c.hoursDay || HPD : 0) + '</HolidayOrException>'); }
      out.push('<Calendar><HoursPerDay>' + dec(c.hoursDay || HPD) + '</HoursPerDay><HoursPerMonth>' + Math.round(wh * 4.33) + '</HoursPerMonth><HoursPerWeek>' + dec(wh) + '</HoursPerWeek><HoursPerYear>' + dec(wh * 52) + '</HoursPerYear><IsDefault>0</IsDefault><IsPersonal>0</IsPersonal><Name>' + xe(c.name) + '</Name><ObjectId>' + (9000 + i) + '</ObjectId><Type>Global</Type><StandardWorkWeek>' + DAYS.map((n, d) => '<StandardWorkHours><DayOfWeek>' + n + '</DayOfWeek>' + times(week[(d + 6) % 7]) + '</StandardWorkHours>').join('') + '</StandardWorkWeek><HolidayOrExceptions>' + exc.join('') + '</HolidayOrExceptions></Calendar>');
    });
    const calObj = (id) => 9000 + Math.max(0, cals.findIndex((c) => c.id === id));
    out.push('<Project><ActivityDefaultActivityType>' + (P6.type[p.defaults && p.defaults.actType] || P6.type.task) + '</ActivityDefaultActivityType><ActivityDefaultCalendarObjectId>' + calObj(p.calId) + '</ActivityDefaultCalendarObjectId><ActivityDefaultDurationType>' + (P6.dur[p.defaults && p.defaults.durType] || P6.dur.FDU) + '</ActivityDefaultDurationType><ActivityDefaultPercentCompleteType>' + (P6.pct[p.defaults && p.defaults.pctType] || P6.pct.phys) + '</ActivityDefaultPercentCompleteType><DataDate>' + isoT(U.dnOf(p.dataDate) + 1) + '</DataDate><Id>' + xe(p.code) + '</Id>' + (p.mustFinish ? '<MustFinishByDate>' + isoT(U.dnOf(p.mustFinish), true) + '</MustFinishByDate>' : '') + '<Name>' + xe(p.name) + '</Name><ObjectId>1</ObjectId><PlannedStartDate>' + isoT(U.dnOf(p.plannedStart)) + '</PlannedStartDate>' + (S.finishDay ? '<ScheduledFinishDate>' + isoT(S.finishDay, true) + '</ScheduledFinishDate>' : '') + '<Status>Active</Status>');
    const wid = new Map((p.wbs || []).map((w, i) => [w.id, 100 + i]));
    const root = (p.wbs || []).find((w) => !w.parent);
    (p.wbs || []).filter((w) => w !== root).forEach((w, i) => out.push('<WBS><Code>' + xe(w.code) + '</Code><Name>' + xe(w.name) + '</Name><ObjectId>' + wid.get(w.id) + '</ObjectId><ParentObjectId>' + (w.parent && w.parent !== root.id ? wid.get(w.parent) : '') + '</ParentObjectId><ProjectObjectId>1</ProjectObjectId><SequenceNumber>' + (i + 1) * 10 + '</SequenceNumber><Status>Active</Status></WBS>'));
    const aid = new Map(p.activities.map((a, i) => [a.id, 1000 + i]));
    p.activities.forEach((a) => {
      const d = scheduleDates(p, a), r = (S.acts && S.acts[a.id]) || {}, h = hoursOf(cals, a.calId || p.calId), st = M.CPM.statusOf(a);
      const ok = (v) => v !== null && v !== undefined;
      const tag = (t, dn, end) => (ok(dn) ? '<' + t + '>' + isoT(dn, end) + '</' + t + '>' : '');
      const fm = a.type === 'finish', sm = a.type === 'start';
      const od = (a.type === 'loe' || a.type === 'wbs' ? r.odCalc : a.od) || 0;
      const rem = a.af ? 0 : a.type === 'loe' || a.type === 'wbs' ? (ok(r.ef) ? Math.max(0, Cal.between(cals.find((c) => c.id === (a.calId || p.calId)) || M.CPM.DEFAULT_CAL, Math.max(d.es, a.as ? U.dnOf(p.dataDate) + 1 : d.es), r.ef)) : 0) : (a.as ? a.rd : a.od) || 0;
      const phys = a.af ? 1 : Math.round((Number(a.pct) || 0) * 100) / 10000;
      /* una milestone di fine inizia e finisce alla fine del giorno, una di inizio all'inizio */
      const s0 = a.as ? U.dnOf(a.as) : fm ? d.ef : d.es, f0 = a.af ? U.dnOf(a.af) : sm ? d.es : d.ef;
      const rs = fm ? d.ef : ok(d.rs) ? d.rs : d.es;
      const c = a.cstr && a.cstr.t ? P6.cstr[a.cstr.t] : '';
      out.push('<Activity>' + tag('ActualFinishDate', a.af ? U.dnOf(a.af) : null, !sm) + tag('ActualStartDate', a.as ? U.dnOf(a.as) : null, fm) + '<CalendarObjectId>' + calObj(a.calId || p.calId) + '</CalendarObjectId><DurationType>' + (P6.dur[a.durType] || P6.dur.FDU) + '</DurationType>' + tag('FinishDate', f0, !sm) + '<Id>' + xe(a.code) + '</Id><Name>' + xe(a.name) + '</Name><ObjectId>' + aid.get(a.id) + '</ObjectId><PercentCompleteType>' + (P6.pct[a.pctType] || P6.pct.phys) + '</PercentCompleteType><PhysicalPercentComplete>' + dec(phys) + '</PhysicalPercentComplete><PlannedDuration>' + dec(od * h) + '</PlannedDuration>' + tag('PlannedFinishDate', f0, !sm) + tag('PlannedStartDate', s0, fm) +
        (c ? (a.cstr.d ? tag('PrimaryConstraintDate', U.dnOf(a.cstr.d), a.cstr.t[0] === 'F' || a.cstr.t === 'MFO') : '') + '<PrimaryConstraintType>' + c + '</PrimaryConstraintType>' : '') +
        '<ProjectObjectId>1</ProjectObjectId><RemainingDuration>' + dec(rem * h) + '</RemainingDuration>' + (a.af ? '' : tag('RemainingEarlyFinishDate', sm ? d.es : d.ef, !sm) + tag('RemainingEarlyStartDate', rs, fm) + tag('RemainingLateFinishDate', d.lf, !sm) + tag('RemainingLateStartDate', fm ? d.lf : d.ls, fm)) + tag('StartDate', s0, fm) + '<Status>' + (P6.st[st] || P6.st.todo) + '</Status><Type>' + P6.type[a.type] + '</Type><WBSObjectId>' + (a.wbsId === (root && root.id) ? '' : wid.get(a.wbsId) || '') + '</WBSObjectId></Activity>');
    });
    (p.rels || []).forEach((r, i) => out.push('<Relationship><Lag>' + dec((r.lag || 0) * HPD) + '</Lag><ObjectId>' + (5000 + i) + '</ObjectId><PredecessorActivityObjectId>' + aid.get(r.pred) + '</PredecessorActivityObjectId><PredecessorProjectObjectId>1</PredecessorProjectObjectId><SuccessorActivityObjectId>' + aid.get(r.succ) + '</SuccessorActivityObjectId><SuccessorProjectObjectId>1</SuccessorProjectObjectId><Type>' + P6.rel[r.type] + '</Type></Relationship>'));
    out.push('</Project></APIBusinessObjects>');
    return { blob: new Blob([out.join('\n')], { type: 'application/xml' }), name: p.code + '_PMXML.xml', notes: ['PMXML semplificato: progetto, WBS, attività con date, percentuali e vincoli, legami e calendari con ore e giorni non lavorativi dal 2025 al 2030. Risorse, costi, codici e UDF non sono inclusi.', 'Le date sono quelle dell\'ultima schedulazione; il programma che legge il file le ricalcola alla prima schedulazione.'] };
  }

  /* ---------- MSPDI (XML) ---------- */
  const dur = (days) => 'PT' + Math.round((days || 0) * 8) + 'H0M0S';
  /* campo Testo1, dove va l'ID attività di meridian */
  const TEXT1 = '188743731';
  const SUB = '<IsSubproject>0</IsSubproject><ExternalTask>0</ExternalTask>';
  function toMspXml(p, db) {
    const S = p.sched || {};
    const cals = usedCals(p, db);
    const calUid = (id) => Math.max(0, cals.findIndex((c) => c.id === id)) + 1;
    const out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<Project xmlns="http://schemas.microsoft.com/project">', '<Name>' + xe(p.code) + '</Name><Title>' + xe(p.name) + '</Title><ScheduleFromStart>1</ScheduleFromStart><StartDate>' + isoT(U.dnOf(p.plannedStart)) + '</StartDate>' + (S.finishDay ? '<FinishDate>' + isoT(S.finishDay, true) + '</FinishDate>' : '') + '<CalendarUID>' + calUid(p.calId) + '</CalendarUID><MinutesPerDay>480</MinutesPerDay><MinutesPerWeek>2400</MinutesPerWeek><DaysPerMonth>20</DaysPerMonth><DefaultTaskType>1</DefaultTaskType><DurationFormat>7</DurationFormat><WorkFormat>2</WorkFormat><HonorConstraints>1</HonorConstraints><StatusDate>' + isoT(U.dnOf(p.dataDate), true) + '</StatusDate><CurrentDate>' + isoT(U.dnOf(p.dataDate), true) + '</CurrentDate>'];
    out.push('<ExtendedAttributes><ExtendedAttribute><FieldID>' + TEXT1 + '</FieldID><FieldName>Text1</FieldName><Alias>ID attività</Alias></ExtendedAttribute></ExtendedAttributes>');
    out.push('<Calendars>');
    const times = (h) => '<WorkingTimes>' + slots(h).map(([a, b]) => '<WorkingTime><FromTime>' + hm(a) + ':00</FromTime><ToTime>' + hm(b) + ':00</ToTime></WorkingTime>').join('') + '</WorkingTimes>';
    cals.forEach((c, i) => {
      out.push('<Calendar><UID>' + (i + 1) + '</UID><Name>' + xe(c.name) + '</Name><IsBaseCalendar>1</IsBaseCalendar><BaseCalendarUID>-1</BaseCalendarUID><WeekDays>');
      for (let d = 1; d <= 7; d++) { const h = (c.week || [])[(d + 5) % 7] || 0; out.push('<WeekDay><DayType>' + d + '</DayType><DayWorking>' + (h ? 1 : 0) + '</DayWorking>' + (h ? times(h) : '') + '</WeekDay>'); }
      /* giorni non lavorativi nelle due forme del formato: giorno di tipo 0 (la sola che alcuni programmi leggono) ed eccezione */
      const off = []; for (let d = CAL_FROM; d <= CAL_TO; d++) if (((c.week || [])[U.weekday(d)] || 0) > 0 && !Cal.isWork(c, d)) off.push(d);
      off.forEach((d) => out.push('<WeekDay><DayType>0</DayType><DayWorking>0</DayWorking><TimePeriod><FromDate>' + U.isoOf(d) + 'T00:00:00</FromDate><ToDate>' + U.isoOf(d) + 'T23:59:00</ToDate></TimePeriod></WeekDay>'));
      out.push('</WeekDays><Exceptions>');
      off.forEach((d) => out.push('<Exception><EnteredByOccurrences>0</EnteredByOccurrences><TimePeriod><FromDate>' + U.isoOf(d) + 'T00:00:00</FromDate><ToDate>' + U.isoOf(d) + 'T23:59:00</ToDate></TimePeriod><Occurrences>1</Occurrences><Type>1</Type><DayWorking>0</DayWorking></Exception>'));
      out.push('</Exceptions></Calendar>');
    });
    /* attività 0: il progetto. Il nodo WBS principale coincide con il progetto e non si ripete; senza questa riga alcuni programmi non leggono le attività */
    out.push('</Calendars><Tasks><Task><UID>0</UID><ID>0</ID><Name>' + xe(p.name || p.code) + '</Name><Type>1</Type><IsNull>0</IsNull><OutlineNumber>0</OutlineNumber><OutlineLevel>0</OutlineLevel><Priority>500</Priority><Summary>1</Summary>' + SUB + '</Task>');
    let uid = 0;
    const uidOf = new Map();
    const kids = new Map(); (p.wbs || []).forEach((w) => { const k = w.parent || '__'; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(w); });
    const actsBy = U.groupBy(p.activities, (a) => a.wbsId);
    const CT = { SNET: 4, SNLT: 5, FNET: 6, FNLT: 7, MSO: 2, MFO: 3, SO: 2, FO: 3, ALAP: 1 };
    const walk = (w, lvl, path) => {
      if (lvl > 0) { uid++; out.push('<Task><UID>' + uid + '</UID><ID>' + uid + '</ID><Name>' + xe(w.name || w.code) + '</Name><Type>1</Type><IsNull>0</IsNull><WBS>' + xe(path) + '</WBS><OutlineLevel>' + lvl + '</OutlineLevel><Summary>1</Summary>' + SUB + '<FixedCostAccrual>3</FixedCostAccrual><ConstraintType>0</ConstraintType></Task>'); }
      (actsBy.get(w.id) || []).forEach((a) => {
        uid++; uidOf.set(a.id, uid);
        const d = scheduleDates(p, a);
        const od = a.type === 'loe' ? ((S.acts && S.acts[a.id] && S.acts[a.id].odCalc) || 0) : a.od || 0;
        let rem = a.af ? 0 : a.as ? a.rd || 0 : od;
        /* LOE: attività normale che parte alle date calcolate; se è già cominciata alla data date si scrive come iniziata, con il rimanente fino alla fine calcolata */
        let asDn = a.as ? U.dnOf(a.as) : null;
        const sr = S.acts && S.acts[a.id], DD = U.dnOf(p.dataDate);
        if (a.type === 'loe' && sr && !a.as && sr.es <= DD && sr.ef > DD + 1) { const cal = db.calendars.find((c) => c.id === (a.calId || p.calId)) || M.CPM.DEFAULT_CAL; asDn = sr.es; rem = Cal.between(cal, DD + 1, sr.ef); }
        const milestone = M.CPM.isMile(a), end = !(milestone && a.type === 'start');
        const start = a.as ? U.dnOf(a.as) : milestone && end ? d.ef : d.es, finish = a.af ? U.dnOf(a.af) : d.ef;
        const pct = Math.round(a.af ? 100 : M.Costs.actPct(a, S.acts && S.acts[a.id], db));
        /* durata effettiva: giorni lavorati dall'inizio alla fine reale o alla data date */
        const cal0 = cals.find((c) => c.id === (a.calId || p.calId)) || M.CPM.DEFAULT_CAL;
        const adur = asDn === null ? 0 : Math.max(0, Cal.between(cal0, asDn, a.af ? U.dnOf(a.af) + 1 : DD + 1));
        const preds = (p.rels || []).filter((r) => r.succ === a.id).map((r) => '<PredecessorLink><PredecessorUID>' + '{{' + r.pred + '}}' + '</PredecessorUID><Type>' + { FF: 0, FS: 1, SF: 2, SS: 3 }[r.type] + '</Type><CrossProject>0</CrossProject><LinkLag>' + (r.lag || 0) * 4800 + '</LinkLag><LagFormat>7</LagFormat></PredecessorLink>').join('');
        out.push('<Task><UID>' + uid + '</UID><ID>' + uid + '</ID><Name>' + xe(a.name) + '</Name><Type>1</Type><IsNull>0</IsNull><WBS>' + xe(path) + '</WBS><OutlineLevel>' + (lvl + 1) + '</OutlineLevel><Priority>500</Priority>' + (start !== undefined && start !== null ? '<Start>' + isoT(start, milestone && end) + '</Start>' : '') + (finish !== undefined && finish !== null ? '<Finish>' + isoT(end ? finish : start, end) + '</Finish>' : '') + '<Duration>' + dur(milestone ? 0 : od) + '</Duration><DurationFormat>7</DurationFormat><Work>PT0H0M0S</Work><EffortDriven>0</EffortDriven><Milestone>' + (milestone ? 1 : 0) + '</Milestone><Summary>0</Summary>' + SUB + '<FixedCost>0</FixedCost><FixedCostAccrual>3</FixedCostAccrual><PercentComplete>' + pct + '</PercentComplete>' + (asDn !== null ? '<ActualStart>' + isoT(asDn, milestone && end) + '</ActualStart>' : '') + (a.af ? '<ActualFinish>' + isoT(U.dnOf(a.af), end) + '</ActualFinish>' : '') + '<ActualDuration>' + dur(milestone ? 0 : adur) + '</ActualDuration><ActualWork>PT0H0M0S</ActualWork><RemainingDuration>' + dur(milestone ? 0 : rem) + '</RemainingDuration><ConstraintType>' + (a.cstr && a.cstr.t ? CT[a.cstr.t] : 0) + '</ConstraintType><CalendarUID>' + calUid(a.calId || p.calId) + '</CalendarUID>' + (a.cstr && a.cstr.d ? '<ConstraintDate>' + isoT(U.dnOf(a.cstr.d), a.cstr.t[0] === 'F' || a.cstr.t === 'MFO') + '</ConstraintDate>' : '') + '<IgnoreResourceCalendar>' + (a.type === 'rsrc' ? 0 : 1) + '</IgnoreResourceCalendar><PhysicalPercentComplete>' + Math.round(a.af ? 100 : Number(a.pct) || 0) + '</PhysicalPercentComplete>' + preds + '<ExtendedAttribute><FieldID>' + TEXT1 + '</FieldID><Value>' + xe(a.code) + '</Value></ExtendedAttribute></Task>');
      });
      (kids.get(w.id) || []).forEach((c) => walk(c, lvl + 1, path ? path + '.' + c.code : c.code));
    };
    const top = kids.get('__') || [];
    if (top.length === 1) walk(top[0], 0, ''); else top.forEach((w) => walk(w, 1, w.code));
    out.push('</Tasks></Project>');
    const xml = out.join('\n').replace(/\{\{([^}]+)\}\}/g, (m, id) => String(uidOf.get(id) || 0));
    return { blob: new Blob([xml], { type: 'application/xml' }), name: p.code + '_MSPDI.xml', notes: ['Formato MSPDI (XML). I file .mpp non sono supportati.', 'I nodi WBS diventano attività di riepilogo; l\'ID attività di meridian va nel campo Testo1.', 'LOE e WBS Summary diventano attività normali con la durata calcolata; vincoli Start On e Finish On diventano Mandatory.', 'Risorse, costi, codici e baseline non sono inclusi.'] };
  }

  /* codice corto dal nome del progetto: fino a 20 caratteri, senza parole tagliate */
  function shortCode(t) {
    t = String(t).trim(); if (t.length <= 20) return t;
    const c = t.slice(0, 21), i = c.lastIndexOf(' ');
    return (i > 3 ? c.slice(0, i) : t.slice(0, 20)).replace(/[\s\-_.,:]+$/, '');
  }
  function parseMsp(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML non valido.');
    const g = (el, tag) => { const x = el.getElementsByTagName(tag)[0]; return x ? x.textContent : ''; };
    const own = (el, tag) => { const x = Array.from(el.children).find((c) => c.tagName === tag); return x ? x.textContent : ''; };
    const projCode = shortCode(own(doc.documentElement, 'Name') || own(doc.documentElement, 'Title') || 'IMPORT');
    const projName = own(doc.documentElement, 'Title') || own(doc.documentElement, 'Name') || 'Progetto importato';
    const tasks = Array.from(doc.getElementsByTagName('Task'));
    const wbs = [{ id: 'W0', code: projCode, name: projName, parent: null }];
    const stack = [{ lvl: 0, id: 'W0', path: '' }];
    const acts = [], rels = [], uidMap = {}, report = [];
    /* calendari: giorni lavorativi con le ore e giorni non lavorativi (eccezioni) */
    const hrs = (t) => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] + +m[2] / 60 : 0; };
    /* i calendari personali delle risorse restano fuori con le risorse */
    const calendars = Array.from(doc.getElementsByTagName('Calendar')).filter((c) => g(c, 'IsBaseCalendar') !== '0').map((c) => {
      const week = [0, 0, 0, 0, 0, 0, 0];
      Array.from(c.getElementsByTagName('WeekDay')).forEach((w) => { const t = Number(g(w, 'DayType')); if (!t) return; let h = 0; Array.from(w.getElementsByTagName('WorkingTime')).forEach((x) => { const a = hrs(g(x, 'FromTime')); let b = hrs(g(x, 'ToTime')); if (b <= a) b += 24; h += b - a; }); week[(t + 5) % 7] = g(w, 'DayWorking') === '1' ? Math.round(h) || 8 : 0; });
      /* giorni non lavorativi: eccezioni e giorni di tipo 0, che possono ripetere gli stessi */
      const holidays = [];
      const day0 = Array.from(c.getElementsByTagName('WeekDay')).filter((w) => g(w, 'DayType') === '0');
      day0.concat(Array.from(c.getElementsByTagName('Exception'))).forEach((e) => { if (g(e, 'DayWorking') === '1') return; const f = g(e, 'FromDate').slice(0, 10), t = g(e, 'ToDate').slice(0, 10); if (!f) return; const h = !t || t === f ? f : f + '..' + t; if (!holidays.includes(h)) holidays.push(h); });
      return { id: U.uid('cal'), xid: g(c, 'UID'), name: g(c, 'Name') || 'Calendario', type: 'global', week, hoursDay: Math.max.apply(null, week) || 8, recurring: [], holidays, workdays: [] };
    });
    const calOf = (uid) => (calendars.find((c) => c.xid === uid) || {}).id;
    const durDays = (s) => { const m = /PT(\d+(?:\.\d+)?)H(\d+)M/.exec(s || ''); return m ? Math.round((+m[1] + +m[2] / 60) / 8) : 0; };
    const CTR = { 1: 'ALAP', 2: 'MSO', 3: 'MFO', 4: 'SNET', 5: 'SNLT', 6: 'FNET', 7: 'FNLT' };
    tasks.forEach((t) => {
      const lvl = Number(g(t, 'OutlineLevel')) || 0; if (lvl === 0) return;
      const uid = g(t, 'UID');
      while (stack.length > 1 && stack[stack.length - 1].lvl >= lvl) stack.pop();
      if (g(t, 'Summary') === '1') {
        /* il codice WBS può essere completo (CIV.FON): nel nodo resta solo l'ultima parte */
        const id = 'W' + uid, up = stack[stack.length - 1], path = g(t, 'WBS') || uid;
        wbs.push({ id, code: (up.path && path.startsWith(up.path + '.') ? path.slice(up.path.length + 1) : path).slice(0, 20), name: g(t, 'Name'), parent: up.id }); stack.push({ lvl, id, path }); return;
      }
      const ext = Array.from(t.children).find((x) => x.tagName === 'ExtendedAttribute' && g(x, 'FieldID') === TEXT1);
      const code = (ext && g(ext, 'Value')) || g(t, 'Text1') || ('T' + (g(t, 'ID') || uid));
      const ms = g(t, 'Milestone') === '1';
      const a = { id: code, code, name: g(t, 'Name'), wbsId: stack[stack.length - 1].id, type: ms ? 'finish' : 'task', od: ms ? 0 : durDays(g(t, 'Duration')), pct: Number(g(t, 'PercentComplete')) || 0, pctType: 'dur', durType: 'FDU', assign: [], costs: [], steps: [], codes: {}, udf: {}, drawings: [], notes: [] };
      const as = (g(t, 'ActualStart') || '').slice(0, 10), af = (g(t, 'ActualFinish') || '').slice(0, 10);
      if (as) a.as = as; if (af) a.af = af; if (as && !af) a.rd = durDays(g(t, 'RemainingDuration'));
      const ct = CTR[g(t, 'ConstraintType')]; if (ct) a.cstr = { t: ct, d: (g(t, 'ConstraintDate') || '').slice(0, 10) };
      const cal = calOf(g(t, 'CalendarUID')); if (cal) a.calId = cal;
      uidMap[uid] = a.id; acts.push(a);
      Array.from(t.getElementsByTagName('PredecessorLink')).forEach((l) => rels.push({ pu: g(l, 'PredecessorUID'), succ: a.id, type: ({ 0: 'FF', 1: 'FS', 2: 'SF', 3: 'SS' })[g(l, 'Type')] || 'FS', lag: Math.round((Number(g(l, 'LinkLag')) || 0) / 4800) }));
    });
    const R = rels.filter((r) => uidMap[r.pu]).map((r) => ({ id: U.uid('r'), pred: uidMap[r.pu], succ: r.succ, type: r.type, lag: r.lag }));
    if (R.length < rels.length) report.push(M.U.cnt(rels.length - R.length, 'legame verso un\'attività di riepilogo o esterna non importato', 'legami verso attività di riepilogo o esterne non importati') + '.');
    acts.forEach((a) => { if (a.type === 'finish' && !R.some((r) => r.succ === a.id)) a.type = 'start'; });
    const start = (g(doc.documentElement, 'StartDate') || '').slice(0, 10) || U.isoOf(U.todayDn());
    /* data di stato al mattino: la giornata non è ancora lavorata, quindi vale il giorno prima (come nello XER) */
    const st = own(doc.documentElement, 'StatusDate');
    const status = st ? U.isoOf(U.dnOf(st.slice(0, 10)) - (st.length > 12 && Number(st.slice(11, 13)) < 12 ? 1 : 0)) : '';
    /* che cosa c'è nel file e non entra */
    const all = (tag) => Array.from(doc.getElementsByTagName(tag));
    const res = all('Resource').filter((r) => g(r, 'Name')).length, asg = all('Assignment');
    const cost = (el, tag) => Number(String(own(el, tag)).replace(',', '.')) > 0;
    const fixed = tasks.filter((t) => cost(t, 'FixedCost') || cost(t, 'Cost')).length, asgCost = asg.filter((x) => ['Cost', 'ActualCost', 'RemainingCost'].some((k) => cost(x, k))).length;
    const bl = tasks.filter((t) => Array.from(t.children).some((x) => x.tagName === 'Baseline')).length;
    const alias = [...new Set(all('OutlineCode').concat(all('ExtendedAttribute')).filter((x) => own(x, 'FieldID') !== TEXT1).map((x) => own(x, 'Alias') || own(x, 'FieldName')).filter(Boolean))];
    if (res || asg.length) report.push('Risorse e assegnazioni: nel file ci sono ' + U.cnt(res, 'risorsa', 'risorse') + ' e ' + U.cnt(asg.length, 'assegnazione', 'assegnazioni') + ', da questo formato non entrano.');
    if (fixed || asgCost) report.push('Costi: ' + [fixed ? U.cnt(fixed, 'attività con un costo', 'attività con un costo') : '', asgCost ? U.cnt(asgCost, 'assegnazione con un costo', 'assegnazioni con un costo') : ''].filter(Boolean).join(' e ') + '; il progetto nasce con costi 0,00.');
    if (bl) report.push((M.L ? M.L('baseline') : 'Baseline') + ': date e durate di riferimento di ' + U.cnt(bl, 'attività', 'attività') + '.');
    if (alias.length) report.push('Codici e campi personalizzati: ' + alias.join(', ') + '.');
    report.push('Tipo di attività: il formato non distingue ' + (M.L ? M.L('loe') : 'LOE') + ' e riepiloghi: entrano come attività normali, con la durata scritta nel file, e possono spostare la fine.');
    if (res || asg.length || fixed || asgCost) report.push('Se il programma di partenza esporta anche in XER, quel formato porta con sé risorse, costi e codici.');
    const pcal = Array.from(doc.documentElement.children).find((x) => x.tagName === 'CalendarUID');
    return { project: { code: projCode, name: projName, plannedStart: start, mustFinish: '', dataDate: status || U.isoOf(U.dnOf(start) - 1), wbs, activities: acts, rels: R, calXid: pcal ? pcal.textContent : '' }, calendars, resources: [], codeTypes: [], report, counts: { attività: acts.length, legami: R.length, wbs: wbs.length, calendari: calendars.length } };
  }

  M.Exchange = { toXer, parseXer, xerToProject, toP6Xml, toMspXml, parseMsp };
})(window.M = window.M || {});
