"""Gera public/telas/<id>/<tela>.webp a partir das capturas de docs/ de cada app."""
import re, os, sys
from pathlib import Path
from PIL import Image
aqui = Path(__file__).resolve().parent.parent
apps = Path(os.environ.get('APPS', aqui.parent))
fonte = (aqui / 'src/projetos.ts').read_text()
extras = {k: v for k, v in (l.split('=', 1) for l in sys.argv[1:])}  # ex.: vitral/inicio=/caminho/conversa.png
def salvar(origem, destino):
    im = Image.open(origem).convert('RGB')
    if im.width > 1360: im = im.resize((1360, round(im.height * 1360 / im.width)), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, 'WEBP', quality=82, method=6)
faltam = 0
for m in re.finditer(r"app\('\w+', '([\w-]+)',.*\[([^\]]*)\]\)", fonte):
    for tela in ['inicio', *re.findall(r"'([\w-]+)'", m[2])]:
        o = apps / m[1] / 'docs' / f'{tela}.png'
        if not o.exists(): print('falta', o); faltam += 1; continue
        salvar(o, aqui / 'public/telas' / m[1] / f'{tela}.webp')
for nome, origem in extras.items(): salvar(origem, aqui / 'public/telas' / f'{nome}.webp')
sys.exit(1 if faltam else 0)
