/* meridian - calcoli della barra di stato: statistiche e piccolo linguaggio di espressioni (senza eval) */
(function (M) {
  'use strict';
  const U = M.U;
  const NUMS = ['num', 'eur', 'pct', 'int', 'giorni'];
  const isNum = (t) => NUMS.includes(t);

  /* statistiche di una lista di numeri */
  function stats(vals) {
    const v = (vals || []).filter((x) => typeof x === 'number' && Number.isFinite(x));
    const n = v.length;
    if (!n) return { count: 0, sum: 0, mean: null, min: null, max: null, median: null };
    const sum = v.reduce((a, b) => a + b, 0);
    const s = v.slice().sort((a, b) => a - b);
    const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    return { count: n, sum, mean: sum / n, min: s[0], max: s[n - 1], median };
  }

  /* ---------- analisi del testo ---------- */
  function tokens(src) {
    const out = []; let i = 0; const s = String(src || '');
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      let m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s.slice(i));
      if (m) { const d = U.parseDate(m[0]); if (d === null) throw new Error('data non valida: ' + m[0]); out.push({ k: 'data', v: d }); i += m[0].length; continue; }
      m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
      if (m) { out.push({ k: 'num', v: Number(m[0].replace(',', '.')) }); i += m[0].length; continue; }
      m = /^[A-Za-zÀ-ú]+/.exec(s.slice(i));
      if (m) { out.push({ k: 'id', v: m[0].toUpperCase() }); i += m[0].length; continue; }
      if ('+-*/();%'.includes(c)) { out.push({ k: c }); i++; continue; }
      throw new Error('carattere non previsto: ' + c);
    }
    return out;
  }
  /* espr := termine (+|- termine)*; termine := fattore (*|/ fattore)*; fattore := -fattore | primario %? */
  function parse(src) {
    const tk = tokens(src); let p = 0;
    const peek = () => tk[p], eat = (k) => { const t = tk[p]; if (!t || t.k !== k) throw new Error(t ? 'atteso "' + k + '"' : 'espressione incompleta'); p++; return t; };
    function expr() { let n = term(); while (peek() && (peek().k === '+' || peek().k === '-')) { const op = tk[p++].k; n = { op, a: n, b: term() }; } return n; }
    function term() { let n = factor(); while (peek() && (peek().k === '*' || peek().k === '/')) { const op = tk[p++].k; n = { op, a: n, b: factor() }; } return n; }
    function factor() {
      const t = peek(); if (!t) throw new Error('espressione incompleta');
      if (t.k === '-') { p++; return { op: 'neg', a: factor() }; }
      if (t.k === '+') { p++; return factor(); }
      let n = primary();
      while (peek() && peek().k === '%') { p++; n = { op: 'pct', a: n }; }
      return n;
    }
    function primary() {
      const t = tk[p++]; if (!t) throw new Error('espressione incompleta');
      if (t.k === 'num') return { lit: { t: 'num', v: t.v } };
      if (t.k === 'data') return { lit: { t: 'data', v: t.v } };
      if (t.k === '(') { const n = expr(); eat(')'); return n; }
      if (t.k === 'id') {
        if (peek() && peek().k === '(') {
          p++; const args = [];
          if (peek() && peek().k !== ')') { args.push(expr()); while (peek() && peek().k === ';') { p++; args.push(expr()); } }
          eat(')');
          return { fn: t.v, args };
        }
        if (t.v.length > 2) throw new Error('funzione ' + t.v + ' senza parentesi');
        return { ref: t.v };
      }
      throw new Error('"' + t.k + '" fuori posto');
    }
    const n = expr();
    if (p < tk.length) throw new Error('"' + (tk[p].k === 'num' || tk[p].k === 'id' ? tk[p].v : tk[p].k) + '" fuori posto');
    return n;
  }

  /* ---------- calcolo: valori { t: 'num' | 'data', v } ---------- */
  const N = (v) => ({ t: 'num', v });
  const D = (v) => ({ t: 'data', v });
  function letterIndex(l) { let n = 0; for (const ch of l) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; }
  /* cells: [{ t, v }] nell'ordine di selezione (A, B, C ...); cal: calendario per i giorni lavorativi */
  function run(node, cells, cal) {
    cells = cells || [];
    const num = (x, what) => { if (x.t !== 'num') throw new Error((what || 'il valore') + ' è una data, serve un numero'); return x.v; };
    const date = (x, what) => { if (x.t !== 'data') throw new Error((what || 'il valore') + ' non è una data'); return x.v; };
    const allNums = () => cells.filter((c) => isNum(c.t) && typeof c.v === 'number').map((c) => c.v);
    function ev(n) {
      if (n.lit) return n.lit;
      if (n.ref) {
        const i = letterIndex(n.ref); const c = cells[i];
        if (!c) throw new Error('la lettera ' + n.ref + ' non ha una cella selezionata');
        if (c.v === null || c.v === undefined || c.v === '') throw new Error(n.ref + ' è vuota');
        if (c.t === 'data') return D(c.v);
        if (isNum(c.t)) return N(c.v);
        throw new Error(n.ref + ' non è un numero');
      }
      if (n.fn) {
        const a = n.args.map(ev);
        const nums = () => (a.length ? a.map((x, i) => num(x, 'l\'argomento ' + (i + 1))) : allNums());
        switch (n.fn) {
          case 'SOMMA': return N(stats(nums()).sum);
          case 'MEDIA': { const s = stats(nums()); if (!s.count) throw new Error('nessun numero per la media'); return N(s.mean); }
          case 'MIN': { const s = stats(nums()); if (!s.count) throw new Error('nessun numero'); return N(s.min); }
          case 'MAX': { const s = stats(nums()); if (!s.count) throw new Error('nessun numero'); return N(s.max); }
          case 'CONTA': return N(a.length ? a.length : cells.filter((c) => c.v !== null && c.v !== undefined && c.v !== '').length);
          case 'GIORNI': if (a.length !== 2) throw new Error('GIORNI vuole due date: GIORNI(A;B)'); return N(date(a[1], 'il secondo argomento') - date(a[0], 'il primo argomento'));
          case 'GIORNILAV': { if (a.length !== 2) throw new Error('GIORNILAV vuole due date: GIORNILAV(A;B)'); if (!cal) throw new Error('nessun calendario'); const x = date(a[0], 'il primo argomento'), y = date(a[1], 'il secondo argomento'); return N(x <= y ? M.Cal.between(cal, x, y) : -M.Cal.between(cal, y, x)); }
          case 'DATALAV': { if (a.length !== 2) throw new Error('DATALAV vuole una data e un numero: DATALAV(A;10)'); if (!cal) throw new Error('nessun calendario'); return D(M.Cal.add(cal, date(a[0], 'il primo argomento'), Math.round(num(a[1], 'il secondo argomento')))); }
          case 'ARROTONDA': { if (!a.length) throw new Error('ARROTONDA vuole un numero'); const d = a.length > 1 ? Math.round(num(a[1])) : 0; const f = Math.pow(10, d); return N(Math.round(num(a[0]) * f) / f); }
          case 'ASS': if (a.length !== 1) throw new Error('ASS vuole un numero'); return N(Math.abs(num(a[0])));
          default: throw new Error('funzione ' + n.fn + ' sconosciuta');
        }
      }
      if (n.op === 'neg') return N(-num(ev(n.a)));
      if (n.op === 'pct') return N(num(ev(n.a)) / 100);
      const x = ev(n.a), y = ev(n.b);
      if (n.op === '+') { if (x.t === 'data' && y.t === 'data') throw new Error('due date non si sommano'); if (x.t === 'data') return D(x.v + Math.round(y.v)); if (y.t === 'data') return D(y.v + Math.round(x.v)); return N(x.v + y.v); }
      if (n.op === '-') { if (x.t === 'data' && y.t === 'data') return N(x.v - y.v); if (x.t === 'data') return D(x.v - Math.round(y.v)); if (y.t === 'data') throw new Error('non si sottrae una data da un numero'); return N(x.v - y.v); }
      if (n.op === '*') return N(num(x) * num(y));
      if (n.op === '/') { const d = num(y); if (d === 0) throw new Error('divisione per zero'); return N(num(x) / d); }
      throw new Error('operazione sconosciuta');
    }
    const r = ev(node);
    if (r.t === 'num' && !Number.isFinite(r.v)) throw new Error('risultato non finito');
    return r;
  }
  /* comodità: testo → risultato o { err } */
  function evaluate(text, cells, cal) {
    try { return run(parse(text), cells, cal); } catch (e) { return { err: e.message }; }
  }
  /* lettera della n-esima cella selezionata (0 → A, 26 → AA) */
  function letter(i) { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

  M.Calc = { stats, parse, run, evaluate, letter, isNum };
})(window.M = window.M || {});
