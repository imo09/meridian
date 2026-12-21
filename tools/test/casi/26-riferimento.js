/* progetto di riferimento: valori calcolati a mano (progetti-collaudo.md, sezione 1) */
(function () {
  const U = () => M.U;
  /* contesto del progetto di riferimento caricato e schedulato */
  function rif() { const p = T.carica('riferimento'); const ctx = M.VH.ctx(p); return { p, ctx, s: ctx.s, ev: ctx.ev, rv: M.Revenue.project(p, ctx), res: M.Views.controllo.resultData(ctx) }; }
  const eur = (v) => U().num(v) + ' €';
  const casi = [
    ['Fine del progetto 19/02/27 (giorno 50), scostamento sulla baseline 0 g', (r) => { T.eq(U().fd(r.s.finishDay), '19/02/27'); T.eq(r.s.finishDay - U().dnOf('2027-01-01') + 1, 50); T.eq(M.Cal.between(r.ctx.pcal, r.s.finish, r.ctx.bls.finish), 0); }],
    ['Scorrimento totale di E 12 g (finisce il giorno 33, D parte il giorno 46)', (r) => { const d0 = U().dnOf('2027-01-01'); T.eq(r.s.acts.E.tf, 12); T.eq(r.s.acts.E.ef - d0, 33); T.eq(r.s.acts.D.es - d0 + 1, 46); }],
    ['Scorrimento totale di B, C, D 0 g; A finita senza scorrimento', (r) => { T.eq(['B', 'C', 'D'].map((k) => r.s.acts[k].tf), [0, 0, 0]); T.eq(r.s.acts.A.tf, null); }],
    ['BAC 111.000,00 €', (r) => T.eq(eur(r.ev.BAC), '111.000,00 €')],
    ['PV alla data date 48.000,00 €', (r) => T.eq(eur(r.ev.PV), '48.000,00 €')],
    ['EV 38.000,00 €', (r) => T.eq(eur(r.ev.EV), '38.000,00 €')],
    ['AC 37.000,00 €', (r) => T.eq(eur(r.ev.AC), '37.000,00 €')],
    ['SPI 0,79', (r) => T.eq(U().num(r.ev.SPI), '0,79')],
    ['CPI 1,03', (r) => T.eq(U().num(r.ev.CPI), '1,03')],
    ['EAC (BAC / CPI) 108.078,95 €', (r) => T.eq(eur(r.ev.EAC), '108.078,95 €')],
    ['Ricavi totali 132.000,00 €', (r) => T.eq(eur(r.rv.total), '132.000,00 €')],
    ['Produzione alla data 45.000,00 €', (r) => T.eq(eur(r.rv.prod), '45.000,00 €')],
    ['Risultato 23.921,05 €', (r) => T.eq(eur(r.res.res1), '23.921,05 €')],
    ['Rischio R1: valore atteso 5.000,00 €', (r) => T.eq(eur(M.Risk.expected(r.p.risks.find((x) => x.id === 'R1'))), '5.000,00 €')],
    ['Opportunità O1: valore atteso -2.000,00 €', (r) => T.eq(eur(M.Risk.expected(r.p.risks.find((x) => x.id === 'O1'))), '-2.000,00 €')],
    ['Issue I1: 1.000,00 €', (r) => T.eq(eur(M.Risk.expected(r.p.issues.find((x) => x.id === 'I1'))), '1.000,00 €')],
    ['Risultato con opportunità e rischi 19.921,05 €', (r) => T.eq(eur(r.res.fin1), '19.921,05 €')],
    ['Fine con rischi accesi (what-if) 24/02/27 (giorno 55)', (r) => { const w = M.Risk.whatIf(r.p); T.ok(!w.error, 'what-if calcolato'); T.eq(U().fd(w.finishRisk), '24/02/27'); T.eq(w.finishRisk - U().dnOf('2027-01-01') + 1, 55); T.eq(r.p.sched.finishDay, r.s.finishDay, 'il programma corrente non cambia'); }]
  ];
  casi.forEach(([nome, fn]) => T.test('riferimento: ' + nome, () => fn(rif())));
})();
