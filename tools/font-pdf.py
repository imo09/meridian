#!/usr/bin/env python3
"""meridian - crea i caratteri TTF statici per i PDF in fonts/pdf/.
Uso: python3 tools/font-pdf.py (dalla radice del repository). Richiede fonttools (pip install fonttools)."""
import io, os, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'fonts', 'pdf')
BASE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
VARIABILI = [  # (file sorgente, peso, nome di uscita)
    ('sourcesans3/SourceSans3%5Bwght%5D.ttf', 400, 'SourceSans3-400.ttf'),
    ('sourcesans3/SourceSans3%5Bwght%5D.ttf', 700, 'SourceSans3-700.ttf'),
    ('sourcesans3/SourceSans3-Italic%5Bwght%5D.ttf', 400, 'SourceSans3-400i.ttf'),
    ('spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf', 700, 'SpaceGrotesk-700.ttf'),
]
STATICI = [('ibmplexmono/IBMPlexMono-Regular.ttf', 'IBMPlexMono-400.ttf')]

def scarica(rel):
    with urllib.request.urlopen(BASE + rel) as r:
        return r.read()

def main():
    os.makedirs(OUT, exist_ok=True)
    cache = {}
    for rel, peso, nome in VARIABILI:
        if rel not in cache:
            cache[rel] = scarica(rel)
        f = instantiateVariableFont(TTFont(io.BytesIO(cache[rel])), {'wght': peso})
        f.save(os.path.join(OUT, nome))
        print('creato', nome)
    for rel, nome in STATICI:
        with open(os.path.join(OUT, nome), 'wb') as fh:
            fh.write(scarica(rel))
        print('copiato', nome)
    for lic, nome in [('sourcesans3/OFL.txt', 'OFL-SourceSans3.txt'), ('spacegrotesk/OFL.txt', 'OFL-SpaceGrotesk.txt'), ('ibmplexmono/OFL.txt', 'OFL-IBMPlexMono.txt')]:
        with open(os.path.join(OUT, nome), 'wb') as fh:
            fh.write(scarica(lic))

if __name__ == '__main__':
    main()
