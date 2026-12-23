"""Comprime em public/arte e public/planetas o que scripts/arte.mjs pintou.
Uso: python3 scripts/arte.py <pasta dos pixels crus> [universo planetas respingos nuvens nome miniaturas]"""
import re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

bruta, so = Path(sys.argv[1]), sys.argv[2:]
site = Path(__file__).resolve().parent.parent
arte, minis = site / 'public/arte', site / 'public/planetas'
perto = arte / 'perto'
NITIDO = 56  # as faces grandes chegam por último e por cima das leves
quer = lambda n: not so or n in so
nome = lambda p: p.name.split('.')[0]

def le(p: Path) -> Image.Image:
    l, a = map(int, re.search(r'\.(\d+)x(\d+)\.rgba$', p.name).groups())
    return Image.frombytes('RGBA', (l, a), p.read_bytes())

def grava(tarefa):
    origem, destino, op = tarefa
    im = le(origem)
    if 'alpha_quality' not in op: im = Image.merge('RGB', im.split()[:3])  # o alfa do universo só marca as estrelas; a folha pronta vai sem ele
    if destino.parent == minis: im = im.transpose(Image.FLIP_TOP_BOTTOM).resize((280, 280), Image.LANCZOS)
    if destino.stem == 'respingos': im = im.resize((256, 256), Image.LANCZOS)  # na tela uma estrela não passa de uns 30 px
    im.save(destino, 'WEBP', method=6, **op)
    return destino

def superficies():
    """as superfícies dos planetas numa folha só, cinco por linha, na ordem de PLANETAS"""
    ordem = re.findall(r"^  '?([\w-]+)'?: \{ raio", (site / 'src/ceu/planetas.ts').read_text(), re.M)
    mapas = {nome(p)[8:]: p for p in bruta.glob('planeta-*.rgba')}
    L, A = 512, 256; folha = Image.new('RGB', (L * 5, A * -(-len(ordem) // 5)))
    for i, id in enumerate(ordem): folha.paste(Image.merge('RGB', le(mapas[id]).split()[:3]).resize((L, A), Image.LANCZOS), (i % 5 * L, i // 5 * A))
    folha.save(arte / 'planetas.webp', 'WEBP', quality=76, method=6)
    return arte / 'planetas.webp'

if __name__ == '__main__':
    perto.mkdir(parents=True, exist_ok=True); minis.mkdir(exist_ok=True)
    t = []
    if quer('universo'): t += [(p, arte / f'{nome(p)}.webp', dict(quality=68)) for p in bruta.glob('universo-*.rgba')] + [(p, arte / f'{nome(p)}.webp', dict(quality=NITIDO)) for p in bruta.glob('nitido-*.rgba')]
    if quer('planetas'): t += [(p, perto / f'{nome(p)[8:]}.webp', dict(quality=72)) for p in bruta.glob('planeta-*.rgba')]
    if quer('respingos'): t += [(p, arte / 'respingos.webp', dict(lossless=True, quality=100)) for p in bruta.glob('respingos.*.rgba')]
    if quer('nuvens'): t += [(p, arte / f'{nome(p)}.webp', dict(quality=74, alpha_quality=75, exact=True)) for p in bruta.glob('nuvem-*.rgba')] + [(p, arte / 'dia.webp', dict(quality=82)) for p in bruta.glob('dia.*.rgba')]
    if quer('nome'): t += [(p, arte / f'{nome(p)}.webp', dict(quality=80, alpha_quality=85, exact=True)) for p in bruta.glob('nome*.rgba')]
    if quer('miniaturas'): t += [(p, minis / f'{nome(p)[5:]}.webp', dict(quality=82, alpha_quality=80)) for p in bruta.glob('mini-*.rgba')]
    with ProcessPoolExecutor(4) as ex:
        folha = ex.submit(superficies) if quer('planetas') else None
        feitos = [*ex.map(grava, t), *([folha.result()] if folha else [])]
    for pasta in (arte, perto, minis):
        f = [p.stat().st_size for p in feitos if p.parent == pasta]
        if f: print(pasta.name, len(f), 'arquivos', sum(f) // 1024, 'KB')
