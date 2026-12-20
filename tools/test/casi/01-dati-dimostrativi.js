/* valori del progetto dimostrativo (README): fine 14/10/27, SPI 0,80, CPI 0,87 */
T.test('fine prevista del progetto dimostrativo', () => {
  const S = M.Store, p = S.confirmed();
  S.schedule(p);
  T.eq(M.U.fd(p.sched.finishDay), '14/10/27');
});
T.test('indici SPI e CPI del progetto dimostrativo', () => {
  const ctx = M.VH.ctx();
  T.eq(M.U.num(ctx.ev.SPI), '0,80', 'SPI');
  T.eq(M.U.num(ctx.ev.CPI), '0,87', 'CPI');
});
