/* composizione delle pagine: tabelle divise su più pagine, Gantt diviso in larghezza */
T.test('120 righe di tabella su A4 verticale con margini 10 mm danno 3 pagine con l\'intestazione ripetuta', () => {
  const tpl = Object.assign(M.PrintTpl.get('tpl-std-v') || M.PrintTpl.BUILTIN[0], {});
  const t = JSON.parse(JSON.stringify(tpl)); t.margins = { t: 10, r: 10, b: 10, l: 10 };
  const rows = Array.from({ length: 120 }, (x, i) => ['A' + (1000 + i), 'Attività ' + i, String(i)]);
  const pages = M.PrintLayout.paginate([{ type: 'table', cols: [{ label: 'ID', w: 1 }, { label: 'Nome', w: 3 }, { label: 'Valore', w: 1, align: 'right' }], rows, repeatHead: true }], t, {});
  T.eq(pages.length, 3);
  T.eq(pages[0].size, [595.28, 841.89]);
  pages.forEach((pg) => { const it = pg.items[0]; T.ok(it.slice.head, 'intestazione ripetuta'); T.ok(it.y + it.h <= pg.area.y + pg.area.h + 0.01, 'la tabella resta nell\'area utile'); });
  T.eq(pages.reduce((a, pg) => a + (pg.items[0].slice.r1 - pg.items[0].slice.r0), 0), 120);
});
T.test('una riga di gruppo non resta sola in fondo alla pagina', () => {
  const t = JSON.parse(JSON.stringify(M.PrintTpl.BUILTIN[0])); t.margins = { t: 10, r: 10, b: 10, l: 10 };
  const rows = Array.from({ length: 100 }, (x, i) => ['r' + i]);
  const first = M.PrintLayout.paginate([{ type: 'table', cols: [{ label: 'X' }], rows }], t, {})[0].items[0].slice.r1;
  const pages = M.PrintLayout.paginate([{ type: 'table', cols: [{ label: 'X' }], rows, groups: [first - 1] }], t, {});
  T.eq(pages[0].items[0].slice.r1, first - 1);
});
T.test('un Gantt più largo dell\'area si divide in larghezza e ripete la tabella a sinistra; pagebreak inizia una pagina nuova', () => {
  const t = M.PrintTpl.BUILTIN[2];
  const left = { cols: [{ label: 'ID', px: 70 }, { label: 'Nome', px: 200 }], rows: Array.from({ length: 10 }, () => ['a', 'b']) };
  const b = { type: 'svg', svg: '<svg/>', w: 6000, h: 44 + 10 * 28, split: 'x', left, rowH: 28, headH: 44, nrows: 10, fitPages: 0 };
  const pages = M.PrintLayout.paginate([b], t, {});
  T.ok(pages.length > 1, 'più pagine in larghezza');
  pages.forEach((pg) => T.ok(pg.items[0].slice.leftW > 0, 'tabella a sinistra'));
  const two = M.PrintLayout.paginate([Object.assign({}, b, { fitPages: 2 })], t, {});
  T.eq(two.length, 2);
  const pb = M.PrintLayout.paginate([{ type: 'title', text: 'Uno' }, { type: 'pagebreak' }, { type: 'title', text: 'Due' }], t, {});
  T.eq(pb.length, 2);
});
