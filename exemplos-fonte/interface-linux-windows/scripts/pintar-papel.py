"""Pinta o papel de parede do exemplo: serra, névoa e lago na paleta azul do tema.

Uso (num ambiente com numpy e pillow): python pintar-papel.py [pasta de prova]
Grava src/imagens/papel.webp e src/imagens/papel-desfocado.webp (o vidro dos painéis).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'src' / 'imagens'
W, H = 2560, 1600
rng = np.random.default_rng(20)
X = np.linspace(0, 1, W)
Y = np.linspace(0, 1, H)


def cor(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


def suave(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ruido(n, passos, semente):
    r = np.random.default_rng(semente).random(passos + 3) * 2 - 1
    p = np.linspace(0, passos, n)
    i = p.astype(int)
    f = p - i
    f = f * f * (3 - 2 * f)
    return r[i] * (1 - f) + r[i + 1] * f


def crista(base, altura, passos, semente, oitavas=7, dureza=0.6):
    """Linha de uma serra: ruído em oitavas, com as grandes puxando para pico."""
    y = np.zeros(W)
    amp, tot = 1.0, 0.0
    for k in range(oitavas):
        n = ruido(W, max(2, int(passos * 1.95 ** k)), semente + k * 17)
        if k < 4:
            n = (1 - np.abs(n)) * 2 * dureza + n * (1 - dureza) - dureza
        y += n * amp
        tot += amp
        amp *= 0.47
    return base - altura * (y / tot + 0.35)


def nuvens(semente, estica, oitavas=5, passos=5):
    """Ruído de duas dimensões esticado na horizontal: vira fiapo de nuvem."""
    tot = np.zeros((H, W))
    amp, soma = 1.0, 0.0
    for k in range(oitavas):
        a = max(2, int(passos * 2 ** k))
        b = max(2, int(passos * estica * 2 ** k))
        g = np.random.default_rng(semente + k).random((b + 2, a + 2)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        tot += np.asarray(img, float) / 255 * amp
        soma += amp
        amp *= 0.5
    return tot / soma


# céu
paradas = [(0.0, '#0a2746'), (0.18, '#0e3f6e'), (0.36, '#1b6198'), (0.5, '#4795c6'), (0.6, '#8cc8e6'), (0.68, '#cdeaf6')]
ceu = np.stack([np.interp(Y, [p[0] for p in paradas], [cor(p[1])[c] for p in paradas]) for c in range(3)], -1)
quadro = np.repeat(ceu[:, None, :], W, 1)

yy, xx = np.meshgrid(Y, X * W / H, indexing='ij')
sol = (0.615 * W / H, 0.545)
dist = np.hypot(xx - sol[0], (yy - sol[1]) * 1.25)
quadro += np.exp(-(dist / 0.34) ** 2)[..., None] * (cor('#fff4df') - quadro) * 0.42
quadro += np.exp(-(dist / 0.10) ** 2)[..., None] * (cor('#fffaf0') - quadro) * 0.62

# nuvens finas, mais claras perto da luz
n1 = nuvens(41, 5.5, 6, 4)
n2 = nuvens(77, 9, 6, 6)
veu = suave(0.52, 0.78, n1 * 0.62 + n2 * 0.38) * suave(0.04, 0.3, yy) * (1 - suave(0.5, 0.66, yy))
clar = 0.35 + 0.65 * np.exp(-(dist / 0.7) ** 2)
quadro += veu[..., None] * (cor('#e9f6fd') - quadro) * (0.62 * clar)[..., None]

# estrelas no alto
for _ in range(150):
    ex, ey = rng.integers(0, W), int(rng.random() ** 1.6 * H * 0.3)
    b = rng.random() ** 2 * 0.65 * (1 - ey / (H * 0.32))
    r = 1 if rng.random() < 0.8 else 2
    quadro[ey:ey + r, ex:ex + r] += (1 - quadro[ey:ey + r, ex:ex + r]) * b

# serras, da mais longe para a mais perto
AGUA = 0.735
nevoa = cor('#d3ebf6')
serras = [
    (0.600, 0.115, 5, 310, '#94c6e2', 0.60),
    (0.640, 0.125, 6, 523, '#65a6cd', 0.62),
    (0.675, 0.115, 7, 911, '#3a80ad', 0.55),
    (0.708, 0.090, 8, 137, '#205d8a', 0.42),
    (0.738, 0.062, 10, 655, '#123f63', 0.22),
]
for base, alt, passos, sem, c, nev in serras:
    linha = crista(base, alt, passos, sem)
    borda = np.clip((yy - linha[None, :]) * H * 0.8 + 0.5, 0, 1)
    larga = np.pad(linha, 420, mode='edge')
    larga = np.convolve(np.convolve(larga, np.ones(421) / 421, 'same'), np.ones(421) / 421, 'same')[420:-420]
    fundo = suave(0, 1, (yy - larga[None, :] + 0.012) / (0.8 - larga[None, :]) * 1.9)
    luz = np.exp(-((xx - sol[0]) / 0.55) ** 2)
    tom = cor(c)[None, None, :] * np.ones((H, W, 1))
    tom += (nevoa - tom) * (fundo * nev)[..., None]
    tom += (cor('#fff1dc') - tom) * (luz * 0.16 * (1 - fundo * 0.5))[..., None]
    quadro += (tom - quadro) * borda[..., None]

# lago: espelho borrado na horizontal, mais escuro para a frente
ya = int(AGUA * H)
alt_agua = H - ya
espelho = quadro[max(0, ya - int(alt_agua * 1.9)):ya][::-1]
img = Image.fromarray((np.clip(espelho, 0, 1) * 255).astype(np.uint8)).resize((W, alt_agua), Image.LANCZOS)
img = img.filter(ImageFilter.GaussianBlur(3)).resize((W // 24, alt_agua), Image.BOX).resize((W, alt_agua), Image.BICUBIC)
agua = np.asarray(img, float) / 255
prof = np.linspace(0, 1, alt_agua)[:, None]
agua = agua * (0.93 - 0.18 * prof[..., None]) + cor('#0c3558') * (0.07 + 0.18 * prof[..., None])
agua += (cor('#071c30') - agua) * (suave(0.35, 1.15, prof) * 0.78)[..., None]
ond = nuvens(303, 60, 4, 7)[ya:ya + alt_agua]
brilho = suave(0.56, 0.72, ond) * np.exp(-((X[None, :] * W / H - sol[0]) / (0.16 + 0.3 * prof)) ** 2) * (1 - prof * 0.7)
agua += brilho[..., None] * (cor('#f4fbff') - agua) * 0.55
agua += (suave(0.55, 0.8, ond) * 0.10)[..., None] * (cor('#bfe2f3') - agua)
quadro[ya:] = agua
faixa = np.exp(-((yy - AGUA) / 0.010) ** 2)
quadro += faixa[..., None] * (cor('#dff2fa') - quadro) * 0.34


# margem de pinheiros nos dois cantos
def pinheiro(m, cx, base, alt):
    larg = alt * 0.20
    y0, y1 = int((base - alt) * H), min(H, int(base * H) + 2)
    x0, x1 = int((cx - larg) * H), int((cx + larg) * H) + 1
    if x1 <= 0 or x0 >= W:
        return
    x0c, x1c = max(0, x0), min(W, x1)
    ty = np.clip((np.arange(max(0, y0), y1) / H - (base - alt)) / alt, 0, 1.2)
    galhos = 9
    dente = (ty * galhos) % 1.0
    meia = larg * (0.06 + 0.94 * ty ** 0.92) * (0.50 + 0.50 * dente) * (1 - suave(0.96, 1.0, ty) * 0.9)
    gx = np.abs(np.arange(x0c, x1c) / H - cx)
    a = np.clip((meia[:, None] - gx[None, :]) * H * 0.7 + 0.5, 0, 1)
    sub = m[max(0, y0):y1, x0c:x1c]
    np.maximum(sub, a, out=sub)


asp = W / H
for fundo_c, chao, alt_b, qtd, sem, claro in (
        ('#0c2c49', 0.80, 0.105, 70, 5, 0.0), ('#061726', 0.915, 0.20, 46, 9, 0.0)):
    r = np.random.default_rng(sem)
    m = np.zeros((H, W))
    # terreno: alto nos cantos, some no meio
    xs = X * asp
    canto = np.maximum(suave(0.62, 0.0, xs), suave(asp - 0.50, asp, xs))
    solo = chao + 0.20 - 0.20 * canto ** 0.8 + 0.008 * ruido(W, 60, sem + 3)
    m = np.clip((yy - solo[None, :]) * H * 0.7 + 0.5, 0, 1)
    for _ in range(qtd):
        lado = r.random() < 0.55
        t = r.random() ** 1.5
        cx = t * 0.58 if lado else asp - t * 0.46
        i = min(W - 1, max(0, int(cx / asp * W)))
        pinheiro(m, cx, solo[i] + 0.012, alt_b * (0.45 + 0.75 * r.random()) * (0.45 + 0.65 * canto[i]))
    tom = cor(fundo_c)[None, None, :] * np.ones((H, W, 1))
    quadro += (tom - quadro) * m[..., None]

quadro += (rng.random((H, W, 1)) - 0.5) / 255 * 1.6
final = Image.fromarray((np.clip(quadro, 0, 1) * 255 + 0.5).astype(np.uint8))
final = final.resize((1920, 1200), Image.LANCZOS)
SAIDA.mkdir(parents=True, exist_ok=True)
final.save(SAIDA / 'papel.webp', quality=84, method=6)
borrado = final.resize((480, 300), Image.LANCZOS).filter(ImageFilter.GaussianBlur(17))
borrado.save(SAIDA / 'papel-desfocado.webp', quality=88, method=6)
for n in ('papel.webp', 'papel-desfocado.webp'):
    print(n, round((SAIDA / n).stat().st_size / 1024, 1), 'KB')
if len(sys.argv) > 1:
    final.save(Path(sys.argv[1]) / 'papel.png')
    borrado.save(Path(sys.argv[1]) / 'papel-desfocado.png')
