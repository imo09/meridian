/* meridian - marchio Meridiana e nome disegnato (docs/identita) */
(function (M) {
  'use strict';

  /* tracciati del marchio: tre barre come un piccolo Gantt e la linea della data con il sole */
  const MARK = (ink, acc, tile) => (tile ? '<rect width="64" height="64" rx="14" style="fill:' + tile + '"/>' : '') +
    '<rect class="b b1" x="8" y="16" width="20" height="7.5" rx="2" style="fill:' + ink + '"/>' +
    '<g class="b b2"><rect x="17" y="28.25" width="15" height="7.5" rx="2" style="fill:' + ink + '"/><rect x="32" y="28.25" width="14" height="7.5" rx="2" style="fill:' + ink + '" opacity=".3"/></g>' +
    '<g class="b b3"><rect x="25" y="40.5" width="7" height="7.5" rx="2" style="fill:' + ink + '"/><rect x="32" y="40.5" width="24" height="7.5" rx="2" style="fill:' + ink + '" opacity=".3"/></g>' +
    '<path class="ln" d="M32 10V56" style="stroke:' + acc + '" stroke-width="3.4" stroke-linecap="round"/><circle class="sun" cx="32" cy="8.5" r="4" style="fill:' + acc + '"/>';

  /* tracciati del nome disegnato (docs/identita/meridian-nome.svg, senza colore) */
  const WORD = '<path transform="translate(0 0)" d="M70 0V496H194V442H212Q225 467 255.0 485.5Q285 504 334 504Q387 504 419.0 483.5Q451 463 468 430H486Q503 462 534.0 483.0Q565 504 622 504Q668 504 705.5 484.5Q743 465 765.5 425.5Q788 386 788 326V0H662V317Q662 358 641.0 378.5Q620 399 582 399Q539 399 515.5 371.5Q492 344 492 293V0H366V317Q366 358 345.0 378.5Q324 399 286 399Q243 399 219.5 371.5Q196 344 196 293V0Z"/><path transform="translate(848 0)" d="M296 -14Q222 -14 165.5 17.5Q109 49 77.5 106.5Q46 164 46 242V254Q46 332 77.0 389.5Q108 447 164.0 478.5Q220 510 294 510Q367 510 421.0 477.5Q475 445 505.0 387.5Q535 330 535 254V211H174Q176 160 212.0 128.0Q248 96 300 96Q353 96 378.0 119.0Q403 142 416 170L519 116Q505 90 478.5 59.5Q452 29 408.0 7.5Q364 -14 296 -14ZM175 305H407Q403 348 372.5 374.0Q342 400 293 400Q242 400 212.0 374.0Q182 348 175 305Z"/><path transform="translate(1419 0)" d="M70 0V496H194V440H212Q223 470 248.5 484.0Q274 498 308 498H368V386H306Q258 386 227.0 360.5Q196 335 196 282V0Z"/><g transform="translate(1809 0)"><rect x="70" y="0" width="126" height="496" rx="63"/><circle cx="133" cy="654" r="86"/></g><path transform="translate(2069 0)" d="M270 -14Q211 -14 159.5 15.5Q108 45 77.0 102.0Q46 159 46 240V256Q46 337 77.0 394.0Q108 451 159.0 480.5Q210 510 270 510Q315 510 345.5 499.5Q376 489 395.0 473.0Q414 457 424 439H442V700H568V0H444V60H426Q409 32 373.5 9.0Q338 -14 270 -14ZM308 96Q366 96 405.0 133.5Q444 171 444 243V253Q444 325 405.5 362.5Q367 400 308 400Q250 400 211.0 362.5Q172 325 172 253V243Q172 171 211.0 133.5Q250 96 308 96Z"/><g transform="translate(2701 0)"><rect x="70" y="0" width="126" height="496" rx="63"/><circle cx="133" cy="654" r="86"/></g><path transform="translate(2961 0)" d="M224 -14Q171 -14 129.0 4.5Q87 23 62.5 58.5Q38 94 38 145Q38 196 62.5 230.5Q87 265 130.5 282.5Q174 300 230 300H366V328Q366 363 344.0 385.5Q322 408 274 408Q227 408 204.0 386.5Q181 365 174 331L58 370Q70 408 96.5 439.5Q123 471 167.5 490.5Q212 510 276 510Q374 510 431.0 461.0Q488 412 488 319V134Q488 104 516 104H556V0H472Q435 0 411.0 18.0Q387 36 387 66V67H368Q364 55 350.0 35.5Q336 16 306.0 1.0Q276 -14 224 -14ZM246 88Q299 88 332.5 117.5Q366 147 366 196V206H239Q204 206 184.0 191.0Q164 176 164 149Q164 122 185.0 105.0Q206 88 246 88Z"/><path transform="translate(3533 0)" d="M70 0V496H194V431H212Q224 457 257.0 480.5Q290 504 357 504Q415 504 458.5 477.5Q502 451 526.0 404.5Q550 358 550 296V0H424V286Q424 342 396.5 370.0Q369 398 318 398Q260 398 228.0 359.5Q196 321 196 252V0Z"/>';

  /* mode: 'dark' su fondo scuro, 'light' su fondo chiaro, 'tile' icona, 'mono' a un colore */
  function mark(size, mode) {
    const m = mode || 'dark';
    const ink = m === 'light' ? 'var(--top)' : m === 'mono' ? 'currentColor' : '#FFFFFF';
    const acc = m === 'light' ? 'var(--accent-light)' : m === 'mono' ? 'currentColor' : 'var(--accent)';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true">' + MARK(ink, acc, m === 'tile' ? 'var(--top)' : '') + '</svg>';
  }

  /* nome disegnato alto h pixel */
  function word(h, color) {
    return '<svg height="' + h + '" width="' + Math.round(h * 4060 / 800 * 10) / 10 + '" viewBox="50 -770 4060 800" role="img" aria-label="meridian"><g transform="scale(1 -1)" style="fill:' + (color || 'currentColor') + '">' + WORD + '</g></svg>';
  }

  /* marchio e nome affiancati; con o.by sotto il nome la riga della firma */
  function lockup(h, mode, o) {
    o = o || {};
    const m = mode || 'dark';
    const color = m === 'light' ? 'var(--top)' : m === 'mono' ? 'currentColor' : 'var(--top-fg)';
    const mk = Math.round(h * 1.45 * 10) / 10, gap = Math.round(h * 0.28 * 10) / 10;
    return '<span class="lockup ' + m + '"><span class="lk-r" style="gap:' + gap + 'px">' + mark(mk, m) + word(h, color) + '</span>' +
      (o.by ? '<small class="lk-by" style="padding-left:' + (mk + gap) + 'px">by <b>nautargo</b></small>' : '') + '</span>';
  }

  M.Brand = { mark, word, lockup };
})(window.M = window.M || {});
