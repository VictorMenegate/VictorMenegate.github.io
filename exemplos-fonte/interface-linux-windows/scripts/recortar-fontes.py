"""Recorta as fontes do projeto só com o que a tela usa.

Uso (num ambiente com fonttools e brotli):
    python recortar-fontes.py <pasta das fontes originais> <pasta do Open Sans>

Grava os .woff2 em src/fontes e o mapa nome -> letra dos ícones em src/simbolos.ts.
"""
import io
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ORIGEM, SANS = Path(sys.argv[1]), Path(sys.argv[2])
RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'src' / 'fontes'

TEXTO = ''.join(chr(c) for c in range(0x20, 0x7F))
TEXTO += 'ÁÂÃÀÇÉÊÍÓÔÕÚÜáâãàçéêíóôõúüñÑªº°·•…“”‘’«»×÷−±√²³¹%‰'
TEXTO += '\u00a0'
MONO = TEXTO + '─│┌┐└┘├┤┬┴┼█▓▒░▀▄▌▐■□▪●○▲▼▶◀→←↑↓❯'

ICONES = """
memory videogame_asset planner_review pause play_arrow music_note skip_previous skip_next
screenshot_region colorize expand_more expand_less lan signal_disconnected
volume_up volume_down volume_mute volume_off light_mode usb shield cloud_done wifi
search image_search music_cast terminal calculate travel_explore apps
edit restart_alt settings power_settings_new bluetooth bluetooth_disabled nightlight
notifications notifications_active notifications_paused delete_sweep calendar_month done_outline schedule
chevron_left chevron_right check remove_done delete_forever add close info timer flag
lock dark_mode logout browse_activity downloading settings_applications
arrow_back arrow_forward arrow_upward refresh star more_horiz home folder description image download desktop_windows
format_bold format_italic format_list_bulleted title backspace history menu open_in_new
rounded_corner space_dashboard toolbar tune content_copy language article battery_5_bar near_me
""".split()


def opcoes(liga=True):
    o = Options()
    o.flavor = 'woff2'
    o.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum'] + (['liga'] if liga else [])
    o.hinting = False
    o.desubroutinize = True
    o.name_IDs = [0, 1, 2, 13, 14]
    o.notdef_outline = True
    return o


def grava(arquivo, letras, nome, liga=True, eixos=None):
    fonte = TTFont(arquivo)
    r = Subsetter(opcoes(liga))
    r.populate(unicodes=[ord(c) for c in letras])
    r.subset(fonte)
    if eixos:  # recorta antes de fixar os eixos: fica rápido e o fonttools não tropeça nos glifos sem variação
        meio = io.BytesIO()
        fonte.save(meio)
        meio.seek(0)
        fonte = instantiateVariableFont(TTFont(meio), eixos)
    fonte.flavor = 'woff2'
    b = io.BytesIO()
    fonte.save(b)
    (SAIDA / nome).write_bytes(b.getvalue())
    print(f'{nome:28} {len(b.getvalue()) / 1024:6.1f} KB')


def acha(padrao):
    return next(p for p in ORIGEM.iterdir() if p.name.startswith(padrao))


SAIDA.mkdir(parents=True, exist_ok=True)

grava(acha('GoogleSansFlex'), TEXTO, 'google-sans-flex.woff2', eixos={
    'opsz': 18, 'wdth': 100, 'GRAD': 0, 'ROND': 0, 'slnt': 0, 'wght': (400, 400, 700)})

# O relógio grande da área de trabalho usa a mesma fonte, estreita e um pouco arredondada.
grava(acha('GoogleSansFlex'), '0123456789: amp', 'relogio.woff2', eixos={
    'opsz': 18, 'wdth': 78, 'GRAD': 0, 'ROND': 44, 'slnt': 0, 'wght': 583})

grava(acha('SpaceGrotesk-Bold'), '0123456789', 'space-grotesk.woff2')
grava(acha('JetBrainsMonoNerdFont-Regular'), MONO, 'jetbrains-mono.woff2', liga=False)
grava(SANS / 'OpenSans-Regular.ttf', TEXTO, 'open-sans.woff2')
grava(SANS / 'OpenSans-Semibold.ttf', TEXTO, 'open-sans-600.woff2')

simbolos = acha('MaterialSymbols')
por_nome = {}
for codigo, glifo in TTFont(simbolos, lazy=True).getBestCmap().items():
    por_nome[glifo] = min(codigo, por_nome.get(glifo, 0x10FFFF))
nomes = sorted(set(ICONES))
grava(simbolos, ''.join(chr(por_nome[n]) for n in nomes), 'simbolos.woff2', liga=False, eixos={
    'GRAD': 0, 'opsz': 24, 'wght': (300, 400, 600)})

linhas = [f"  {n}: '\\u{{{por_nome[n]:x}}}'," for n in nomes]
(RAIZ / 'src' / 'simbolos.ts').write_text(
    '// Gerado por scripts/recortar-fontes.py: a letra de cada ícone na fonte recortada.\n'
    'export const LETRA = {\n' + '\n'.join(linhas) + '\n} as const\n\n'
    'export type Simbolo = keyof typeof LETRA\n')
print(len(nomes), 'ícones')
