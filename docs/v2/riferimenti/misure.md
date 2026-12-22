# meridian 2.0 - misure dell'interfaccia

Altezze, distanze, raggi e corpi del testo usati in tutta l'app. I valori sono variabili in `:root` di `css/app.css`; nel codice nuovo si scrive la variabile, mai il numero. Tavola di riferimento: [mock-revisione.html](../mock-revisione.html), tavola 1. Controllo automatico: `node tools/disposizione.js`.

## 1. Tabella delle misure

| Cosa | Valore | Variabile | Dove si usa |
|---|---|---|---|
| Altezza dei comandi | 36 px | `--ctl` | Pulsanti, campi, menu a tendina, segmenti: in una riga tutti alti uguali |
| Altezza piccola | 28 px | `--ctl-s` | Barre degli strumenti dense (Programma), comandi dentro le righe di tabella |
| Altezza al tocco | 44 px | `--ctl-t` | Tablet e telefono (prende il posto di 36; la piccola diventa 40) |
| Distanze | 4, 8, 12, 16, 24, 32 px | `--s1 ... --s6` | 8 tra pulsanti, 16 tra gruppi e tra schede, 12 tra una tabella e i suoi comandi, 24 ai lati della pagina |
| Raggi | 4, 6, 8, 12 px | `--r1 ... --r4` | 6 i comandi, 8 le schede, 12 finestre e riquadri |
| Corpi del testo | 12, 13, 14, 15, 17, 22, 28 px | `--t1 ... --t7` | 14 nei comandi e nelle tabelle, 15 nel testo, 17 i titoli di scheda, 28 il titolo di pagina |

Restano fuori dalla scala i raggi di 2 e 3 px per barre e segni piccoli e 999 px per le pillole. La tabella del Programma (`#gl`) e la barra di stato hanno altezze proprie.

## 2. Tipi di pulsante

| Tipo | Classe | Quando |
|---|---|---|
| Primario | `.btn-p` | L'azione principale della pagina o della finestra. Uno solo per zona, sempre l'ultimo a destra |
| Secondario | `.btn` | Tutte le altre azioni con un testo |
| Discreto | `.btn-g` | Azioni di contorno, Annulla nelle finestre, comandi nelle barre dense |
| Pericolo | `.btn-d` | Solo per ciò che non si annulla. Nelle finestre sta a sinistra, lontano dalla conferma |

Un pulsante con la sola icona è `.ib`: quadrato, alto come i pulsanti della riga, sempre con `aria-label` e suggerimento. Con `.g` è senza bordo, per tabelle ed elenchi. `.ibx` è la forma breve di `.ib.sm.g`.

La variante `.sm` vale per tutti i tipi, per i segmenti (`.seg.sm`) e per i campi (`.inp.sm`, `.inp.md`, `.inp.xs`, `.inp.xxs`, che cambiano solo la larghezza): altezza `--ctl-s`. Nessun contesto cambia l'altezza di un pulsante: la decide solo `.sm`.

## 3. Regole

1. **Una riga, una altezza**: pulsanti, campi, menu a tendina e segmenti della stessa riga sono alti uguali.
2. **Distanze**: 8 tra pulsanti, 16 tra gruppi, 12 sotto le tabelle.
3. **Azione principale**: ultima a destra.
4. **Parole**: verbo e oggetto sui pulsanti ("Aggiungi soglia"); il segno più è un'icona, non un carattere; azioni sorelle hanno la stessa forma ("Nuovo issue", "Nuovo rischio").
5. **Tocco**: con `body.tablet` e `body.phone` le variabili salgono a 44 e 40 px; i pulsanti dentro il testo allargano solo l'area di tocco.
6. **Eccezioni**: un elemento che deve restare fuori misura per una ragione scritta prende `data-misura="libera"` e `tools/disposizione.js` lo salta con tutto ciò che contiene. Al massimo dieci in tutta l'app, elencati qui: oggi nessuno.
