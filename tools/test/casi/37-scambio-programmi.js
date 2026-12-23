/* scambio con altri programmi: campi che servono a chi legge i file, provati il 23/12/2026 con un programma reale */
(function () {
  const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const own = (el, tag) => { const x = [...el.children].find((c) => c.tagName === tag); return x ? x.textContent : ''; };
  const testo = (r) => r.blob.text();
  T.test('XER: la tabella PROJECT ha i campi senza cui il progetto non compare all\'importazione', async () => {
    const S = M.Store, t = M.Exchange.parseXer(await testo(M.Exchange.toXer(S.P(), S.db))), P = t.PROJECT[0];
    ['orig_proj_id', 'export_flag', 'act_this_per_link_flag', 'add_act_remain_flag', 'act_pct_link_flag', 'control_updates_flag', 'hist_interval', 'hist_level', 'loaded_scope_level'].forEach((k) => T.ok(k in P, 'manca ' + k));
    T.eq(P.export_flag, 'Y');
  });
  T.test('XER: unità rimanenti diviso ritmo danno la durata rimanente', async () => {
    const S = M.Store, t = M.Exchange.parseXer(await testo(M.Exchange.toXer(S.P(), S.db)));
    let n = 0;
    t.TASKRSRC.forEach((x) => { const a = t.TASK.find((y) => y.task_id === x.task_id); if (a.status_code !== 'TK_Active' || a.task_type === 'TT_LOE' || !Number(x.remain_qty)) return; n++; T.ok(Math.abs(Number(x.remain_qty) / Number(x.remain_qty_per_hr) - Number(a.remain_drtn_hr_cnt)) < 0.01, a.task_code + ': ' + x.remain_qty + ' / ' + x.remain_qty_per_hr); });
    T.ok(n > 0, 'nessuna assegnazione in corso nel dimostrativo');
  });
  T.test('XER: mezza giornata e giornata intera tornano con le stesse ore', async () => {
    const S = M.Store, p = JSON.parse(JSON.stringify(S.P())), db = JSON.parse(JSON.stringify(S.db)), c = db.calendars.find((x) => x.id === p.calId);
    c.week = [8, 8, 8, 8, 6, 4, 0];
    const r = M.Exchange.xerToProject(M.Exchange.parseXer(await testo(M.Exchange.toXer(p, db))), 0);
    T.eq(r.calendars.find((x) => x.name === c.name).week, [8, 8, 8, 8, 6, 4, 0]);
    T.eq(r.project.name, p.name);
  });
  T.test('PMXML: ore e festività del calendario, percentuali da 0 a 1, vincoli con i nomi del formato, date', async () => {
    const S = M.Store, p = S.P(), lx = p.lexicon;
    const d = xml(await testo(M.Exchange.toP6Xml(p, S.db)));
    const cal = d.getElementsByTagName('Calendar')[0];
    T.eq([...cal.getElementsByTagName('StandardWorkHours')].filter((x) => x.getElementsByTagName('Start').length).length, 5);
    T.ok(cal.getElementsByTagName('HolidayOrException').length > 40, 'festività');
    const A = (c) => [...d.getElementsByTagName('Activity')].find((x) => own(x, 'Id') === c);
    T.eq(own(A('A1020'), 'PhysicalPercentComplete'), '0.7');
    T.eq([own(A('A1040'), 'PrimaryConstraintType'), own(A('A1040'), 'PrimaryConstraintDate').slice(0, 10)], ['Start On or After', '2027-03-03']);
    T.eq([own(A('M1999'), 'FinishDate'), own(A('A1030'), 'RemainingEarlyStartDate'), own(A('A1030'), 'RemainingEarlyFinishDate')], ['2027-10-14T17:00:00', '2026-11-18T08:00:00', '2027-05-26T17:00:00']);
    T.eq(lx, p.lexicon);
  });
  T.test('MSPDI: riga del progetto, campi di ogni attività e festività nelle due forme', async () => {
    const S = M.Store, p = S.P(), t = await testo(M.Exchange.toMspXml(p, S.db)), d = xml(t);
    const tk = [...d.getElementsByTagName('Task')];
    T.eq([own(tk[0], 'UID'), own(tk[0], 'OutlineLevel')], ['0', '0']);
    T.ok(tk.every((x) => own(x, 'IsSubproject') === '0' && own(x, 'ExternalTask') === '0'), 'senza IsSubproject ed ExternalTask le attività non vengono lette');
    const f0 = [...d.getElementsByTagName('WeekDay')].filter((x) => own(x, 'DayType') === '0').length;
    T.ok(f0 > 40 && f0 === d.getElementsByTagName('Exception').length, 'festività ' + f0);
    const r = M.Exchange.parseMsp(t);
    T.eq([r.project.code, r.project.name, r.project.dataDate, r.project.wbs.length], [p.code, p.name, p.dataDate, p.wbs.length]);
    T.eq(r.project.activities.map((a) => a.code).sort(), p.activities.map((a) => a.code).sort());
    T.eq(r.calendars[0].holidays.length, f0);
  });
  T.test('MSPDI di un altro programma: data di stato al mattino, festività di tipo 0, resoconto di che cosa resta fuori', () => {
    const t = '<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><Name>Palazzina uffici - programma corrente</Name><StartDate>2026-06-01T08:00:00</StartDate><StatusDate>2026-11-01T08:00:00</StatusDate><CalendarUID>7</CalendarUID>' +
      '<OutlineCodes><OutlineCode><FieldID>188744096</FieldID><Alias>Area</Alias></OutlineCode></OutlineCodes>' +
      '<Calendars><Calendar><UID>7</UID><Name>Base</Name><IsBaseCalendar>1</IsBaseCalendar><WeekDays><WeekDay><DayType>2</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>00:00:00</FromTime><ToTime>00:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay><WeekDay><DayType>0</DayType><DayWorking>0</DayWorking><TimePeriod><FromDate>2026-12-25T00:00:00</FromDate><ToDate>2026-12-25T00:00:00</ToDate></TimePeriod></WeekDay></WeekDays></Calendar><Calendar><UID>8</UID><Name>Capocantiere</Name><IsBaseCalendar>0</IsBaseCalendar></Calendar></Calendars>' +
      '<Tasks><Task><UID>0</UID><ID>0</ID><OutlineLevel>0</OutlineLevel><Summary>1</Summary></Task><Task><UID>1</UID><ID>1</ID><Name>Opere civili</Name><WBS>CIV</WBS><OutlineLevel>1</OutlineLevel><Summary>1</Summary></Task><Task><UID>2</UID><ID>2</ID><Name>Fondazioni</Name><WBS>CIV.FON</WBS><OutlineLevel>2</OutlineLevel><Summary>1</Summary></Task><Task><UID>3</UID><ID>3</ID><Name>Getto</Name><WBS>CIV.FON</WBS><OutlineLevel>3</OutlineLevel><Duration>PT80H0M0S</Duration><Summary>0</Summary><FixedCost>1200000</FixedCost><Baseline><Number>0</Number></Baseline></Task></Tasks>' +
      '<Resources><Resource><UID>1</UID><Name>Capocantiere</Name></Resource></Resources><Assignments><Assignment><UID>1</UID><TaskUID>3</TaskUID><RemainingCost>50,5</RemainingCost></Assignment></Assignments></Project>';
    const r = M.Exchange.parseMsp(t), rep = r.report.join(' ');
    T.eq([r.project.dataDate, r.project.code, r.project.wbs.map((w) => w.code).join(',')], ['2026-10-31', 'Palazzina uffici', 'Palazzina uffici,CIV,FON']);
    T.eq([r.calendars.length, r.calendars[0].week[0], r.calendars[0].holidays.join()], [1, 24, '2026-12-25']);
    ['1 risorsa e 1 assegnazione', '1 attività con un costo e 1 assegnazione con un costo', 'riferimento di 1 attività', 'Area', 'normali'].forEach((x) => T.ok(rep.includes(x), 'nel resoconto manca: ' + x + ' - ' + rep));
  });
  T.test('Excel: prezzi, quantità e importi interi hanno il formato a due decimali', async () => {
    const S = M.Store, orig = M.U.download, visti = {};
    M.U.download = (n, b) => { visti[n.split('_')[0]] = b; };
    try {
      S.mutate((w) => { w.priceList = [{ id: 'pzT', code: 'EP.T', desc: 'Prova', um: 'm³', price: 150 }]; }, { cap: 'cost', affects: false, label: 'prova' });
      M.A.pricesExport(); M.A.costExport();
    } finally { M.U.download = orig; }
    const foglio = async (b) => { const z = await M.Zip.unzip(await b.arrayBuffer()); return xml(await z.text('xl/worksheets/sheet1.xml')); };
    const cella = (d, ref) => [...d.getElementsByTagName('c')].find((c) => c.getAttribute('r') === ref);
    const st = String(M.Zip.STYLE.num);
    T.eq(cella(await foglio(visti.Elenco), 'D2').getAttribute('s'), st);
    const c = await foglio(visti.Righe);
    ['H2', 'I2', 'J2', 'K2', 'L2'].forEach((x) => T.eq(cella(c, x).getAttribute('s'), st, x));
  });
  T.test('lessico Costruzioni: ruoli al maschile, commessa nelle etichette, registro criticità', () => {
    const p = M.Store.P(); M.Lex.set(p, 'cos', {});
    try {
      T.eq(M.VH.BL_ROLES().map((x) => x[1]), ['Di progetto', 'Primario', 'Secondario', 'Terziario']);
      T.eq([M.L('projOpen'), M.L('projCurrent'), M.L('projNew'), M.L('blNone')], ['Commessa aperta', 'Commesse correnti', 'Nuova commessa', 'non assegnato']);
      T.eq([M.Printables.get('issue').label, M.Printables.get('lookahead').label, M.Printables.get('sintesi').label], ['Registro criticità', 'Programma a breve di cantiere', 'Sintesi della commessa']);
      T.eq(M.Nav.BOXES.find((b) => b.id === 'progetto').title, 'Commessa aperta');
    } finally { M.Lex.set(p, 'pm', {}); }
    T.eq([M.L('projNew'), M.Printables.get('issue').label], ['Nuovo progetto', 'Issue log']);
  });
})();
