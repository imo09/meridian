# Riferimento - palette e variabili dei colori

Nomi delle variabili CSS da usare in tutta l'app e valori per ogni palette. Nessun colore va scritto direttamente nel codice nuovo: solo `var(--nome)`.

## 1. Variabili del marchio (cambiano con la palette)

| Variabile | Uso |
|---|---|
| `--top` | Fondo della barra superiore, della splash e del telefono; colore del tema del browser |
| `--top-fg` | Testo sulla barra superiore |
| `--top-muted` | Testo secondario sulla barra superiore |
| `--top-2` | Campi e pulsanti dentro la barra superiore |
| `--top-line` | Bordi dentro la barra superiore |
| `--primary` | Pulsante principale, link, scheda attiva |
| `--primary-fg` | Testo sul pulsante principale |
| `--primary-hover` | Pulsante principale al passaggio del mouse |
| `--accent` | Barra e sole del logo, pulsante Schedula, contatori |
| `--accent-fg` | Testo su `--accent` |
| `--accent-light` | Barra e sole del logo su fondo chiaro (stampe, documenti) |
| `--bg` | Sfondo della pagina |
| `--surface` | Riquadri, tabelle, pannelli |
| `--line`, `--line-2` | Bordi e righe delle tabelle (forte, leggero) |
| `--head` | Intestazioni di tabella, righe di gruppo |
| `--fg`, `--muted` | Testo principale e secondario |
| `--rail-bg` | Fondo della barra laterale |
| `--on-bg`, `--on-fg` | Voce attiva, chip informativi, Focus attivo |
| `--bar` | Indicatore della voce attiva, linea di trascinamento |
| `--dd` | Linea della data date nel Gantt |
| `--dd-label`, `--dd-label-fg` | Etichetta della data date |
| `--summary` | Barre riassuntive WBS |
| `--sel` | Riga selezionata |
| `--focus` | Contorno di selezione da tastiera |

## 2. Valori per palette

| Variabile | Meridiana (predefinita) | Terracotta | Petrolio | Cantiere | Indaco |
|---|---|---|---|---|---|
| `--top` | #141B2D | #2A1F1A | #072C33 | #1F2124 | #1E1B4B |
| `--top-fg` | #E6E9EF | #F1EBE1 | #E3F0EF | #F2F1EE | #E9E8F7 |
| `--top-muted` | #9AA3B5 | #BBA998 | #8FB0B2 | #A7A9AB | #A3A1C9 |
| `--top-2` | #222C43 | #3A2C25 | #0D3C44 | #2D3034 | #2B2768 |
| `--top-line` | #36415C | #544237 | #1F5961 | #44484D | #433E8C |
| `--primary` | #141B2D | #B4472C | #0E5F69 | #1F2124 | #4F46E5 |
| `--primary-fg` | #FFFFFF | #FFFFFF | #FFFFFF | #FFFFFF | #FFFFFF |
| `--primary-hover` | #222C43 | #963A24 | #0B4D55 | #2D3034 | #4338CA |
| `--accent` | #F26A1B | #D9A23F | #C4E538 | #FFC20E | #2DD4A7 |
| `--accent-fg` | #141B2D | #2A1F1A | #072C33 | #1F2124 | #1E1B4B |
| `--accent-light` | #F26A1B | #B4472C | #5E8A0E | #B07D00 | #0F9F7E |
| `--bg` | #F7F5F0 | #F1EBE1 | #EEF3F2 | #ECEAE5 | #F4F4FA |
| `--surface` | #FFFFFF | #FFFDF9 | #FFFFFF | #FFFFFF | #FFFFFF |
| `--line` | #E4DFD6 | #E0D5C4 | #D3DFDD | #D7D3CB | #DFDEEE |
| `--line-2` | #EFEBE4 | #EBE3D6 | #E4ECEA | #E6E3DD | #EBEAF5 |
| `--head` | #F5F2EC | #F7F2EA | #F4F8F7 | #F4F2EE | #F7F7FC |
| `--fg` | #1B2230 | #2B2420 | #0F2328 | #1F2124 | #1A1833 |
| `--muted` | #5E6675 | #6E625A | #55686B | #5C6670 | #5E5C78 |
| `--rail-bg` | #F2EFE9 | #EBE3D6 | #E6EEED | #E4E1DB | #ECECF6 |
| `--on-bg` | #FDEBDD | #F5E1D8 | #E1EFEE | #1F2124 | #ECEBFD |
| `--on-fg` | #9A3D07 | #8E3721 | #0B4F57 | #FFC20E | #3F37C9 |
| `--bar` | #F26A1B | #B4472C | #0E5F69 | #FFC20E | #4F46E5 |
| `--dd` | #F26A1B | #B4472C | #0E5F69 | #1F2124 | #0F9F7E |
| `--dd-label` | #F26A1B | #B4472C | #C4E538 | #FFC20E | #2DD4A7 |
| `--dd-label-fg` | #141B2D | #FFFFFF | #072C33 | #1F2124 | #1E1B4B |
| `--summary` | #141B2D | #2A1F1A | #072C33 | #1F2124 | #1E1B4B |
| `--sel` | #FDF3EA | #F8EBE4 | #E7F3F2 | #FFF6D6 | #F0EFFD |
| `--focus` | #D85A10 | #B4472C | #5E8A0E | #B07D00 | #4F46E5 |

Nomi e descrizioni mostrati in Impostazioni > Aspetto: Meridiana "Inchiostro e arancio", Terracotta "Terracotta e ocra", Petrolio "Petrolio e lime", Cantiere "Grafite e giallo", Indaco "Indaco e menta".

## 3. Palette funzionale (uguale per tutte, salvo gli adattamenti)

| Variabile | Valore | Uso |
|---|---|---|
| `--g-crit-1` ... `--g-crit-6` | #D7263D, #8E44AD, #C2185B, #A0522D, #D35400, #7B1FA2 | Percorsi critici 1...6 |
| `--g-sub` | #E8A317 | Sub-critiche |
| `--g-actual` | #3566C8 | Parte consuntivata |
| `--g-remaining` | #3C9A5F | Parte rimanente non critica |
| `--g-baseline` | #9AA3AF | Barre e rombi della baseline |
| `--g-loe` | #A9D3B6 | Attività di supporto (Level of Effort) |
| `--g-trace-back`, `--g-trace-fwd` | #7A3FC4, #0B7F86 | Traccia all'indietro e in avanti |
| `--trace-back-bg`, `--trace-fwd-bg` | #EFE6FA, #DEF3F3 | Fondi delle righe nella Traccia |
| `--c-1` ... `--c-6` | #3566C8, #3C9A5F, #D7263D, #B88A00, #7A3FC4, #0B7F86 | Serie dei grafici |
| `--g-susp` | #9AA3AF | Tratteggio dell'interruzione nelle attività sospese |
| `--ok`, `--ok-bg` | #1D6B3A, #E3F3E8 | Stato positivo |
| `--warn`, `--warn-bg` | #7A4F00, #FDF0D8 | Attenzione |
| `--bad`, `--bad-bg` | #A12626, #FBE3E3 | Problema |
| `--neg`, `--pos` | #B42828, #1D6B3A | Numeri negativi e positivi |
| `--band`, `--band-line`, `--band-fg` | #FFD84D, #C79A00, #3D2C00 | Banda dell'anteprima |

**Adattamenti**: con Cantiere `--g-sub` vale #F08A24; con Indaco `--g-crit-2` vale #C0267E.

## 4. Regole

1. **Contrasto** (verificato per tutte e cinque le palette): testo su `--bg`, `--surface` e `--head` almeno 4,50:1; su `--accent` si usa sempre `--accent-fg`; contorno di selezione `--focus`, linea `--dd` e `--accent-light` almeno 3,00:1 sullo sfondo. Per questo il contorno di selezione di Meridiana è un arancio più scuro (#D85A10) e quello di Terracotta è la terracotta.
2. **Giallo e lime**: `--accent` di Cantiere e Petrolio non si usa mai per testi o linee su fondo chiaro: lì si usa `--accent-light`.
3. **Logo**: barra e sole del marchio in `--accent` su fondo scuro, in `--accent-light` su fondo chiaro; il nome è sempre di un solo colore (`--top-fg` o `#FFFFFF` su scuro, `--top` su chiaro).
