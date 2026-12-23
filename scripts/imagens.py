"""Gera public/telas/<id>/<tela>.webp a partir das capturas de docs/ de cada app, e a miniatura da primeira para o índice. Só refaz o que mudou.
Projeto sem docs/ entra pela linha de comando: python3 scripts/imagens.py vitral/inicio=/caminho/conversa.png"""
import re, os, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

aqui = Path(__file__).resolve().parent.parent
apps, telas = Path(os.environ.get('APPS', aqui.parent)), aqui / 'public/telas'
novo = lambda destino, origem: destino.exists() and destino.stat().st_mtime >= origem.stat().st_mtime

def salvar(origem: Path, destino: Path):
    if novo(destino, origem): return
    im = Image.open(origem).convert('RGB')
    if im.width > 1360: im = im.resize((1360, round(im.height * 1360 / im.width)), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, 'WEBP', quality=82, method=6)

def miniatura(pasta: Path):
    origem, destino = pasta / 'inicio.webp', pasta / 'mini.webp'
    if novo(destino, origem): return
    im = Image.open(origem).convert('RGB'); l = min(im.width, round(im.height * 560 / 354))
    im.crop((0, 0, l, round(l * 354 / 560))).resize((560, 354), Image.LANCZOS).save(destino, 'WEBP', quality=80, method=6)

if __name__ == '__main__':
    pares = [(Path(o), telas / f'{n}.webp') for n, o in (a.split('=', 1) for a in sys.argv[1:])]
    for m in re.finditer(r"app\('\w+', '([\w-]+)',.*\[([^\]]*)\]\)", (aqui / 'src/projetos.ts').read_text()):
        pares += [(apps / m[1] / 'docs' / f'{t}.png', telas / m[1] / f'{t}.webp') for t in ['inicio', *re.findall(r"'([\w-]+)'", m[2])]]
    faltam = [o for o, _ in pares if not o.exists()]
    for o in faltam: print('falta', o)
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(salvar, *zip(*[p for p in pares if p[0].exists()])))
        list(ex.map(miniatura, [d for d in telas.iterdir() if (d / 'inicio.webp').exists()]))
    sys.exit(1 if faltam else 0)
