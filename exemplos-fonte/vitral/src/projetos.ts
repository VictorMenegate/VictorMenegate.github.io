// As pastas inventadas do exemplo: a loja, o site e o app de uma loja fictícia. O código é de verdade:
// scripts/conferir.mjs grava as pastas no disco, aplica cada pedido e roda os testes de cada uma.

export type Arquivos = Record<string, string>

type Mudanca = { arquivo: string; aplicar: (texto: string) => string }

/** Um pedido que o agente sabe atender numa pasta. */
export type Recurso = {
  id: string
  /** O que a pessoa pediria. Aparece como sugestão na caixa. */
  pedido: string
  /** Radicais sem acento: basta um grupo inteiro aparecer na mensagem. */
  palavras: string[][]
  /** Já feito? Olha o arquivo, e não uma marca à parte. */
  feito: (a: Arquivos) => boolean
  /** O recurso que precisa vir antes deste. */
  depende?: string
  ler: string[]
  buscar?: string
  plano: string[]
  achei: string
  mudancas: Mudanca[]
  pronto: string
  /** Função para mostrar no fim da resposta. */
  mostra?: string
  /** A resposta inteira, já com o código e os testes, no lugar da montada. */
  resposta?: string
}

export type Projeto = {
  id: string
  nome: string
  linguagem: 'js' | 'ts' | 'python' | 'vazio'
  arquivos: Arquivos
  teste?: { comando: string; arquivo: string }
  principal?: string
  sobre: string
  lixo?: string
  recursos: Recurso[]
}

const troca = (arquivo: string, de: string, para: string): Mudanca => ({
  arquivo,
  // Já aplicado (a pessoa desfez só um dos arquivos): não repete.
  aplicar: (t) => (t.includes(para) ? t : t.includes(de) ? t.replace(de, () => para) : t.trimEnd() + '\n\n' + para + '\n'),
})
const antes = (arquivo: string, ancora: string, novo: string) => troca(arquivo, ancora, novo + ancora)
const depois = (arquivo: string, ancora: string, novo: string) => troca(arquivo, ancora, ancora + novo)
const noFim = (arquivo: string, novo: string, vao = '\n\n'): Mudanca => ({ arquivo, aplicar: (t) => (t.includes(novo) ? t : t.trimEnd() + '\n' + vao + novo + '\n') })
const cria = (arquivo: string, texto: string): Mudanca => ({ arquivo, aplicar: (t) => t || texto })
/** O que já entrou antes de o exemplo começar: se pedirem de novo, o agente diz onde está. */
const jaFeito = (id: string, pedido: string, palavras: string[][], ler: string[], pronto: string): Recurso =>
  ({ id, pedido, palavras, feito: () => true, ler, plano: [], achei: '', mudancas: [], pronto })

// ---------------------------------------------------------------- loja (Python)

const LOJA: Projeto = {
  id: 'loja',
  nome: 'loja',
  linguagem: 'python',
  principal: 'loja/carrinho.py',
  sobre: 'É o carrinho de uma loja virtual. O `loja/carrinho.py` guarda os itens e soma o total, o `loja/frete.py` decide quanto custa entregar e o `templates/carrinho.html` é o resumo que o cliente vê antes de fechar.',
  lixo: '.pytest_cache',
  teste: { comando: 'pytest testes/test_cupons.py', arquivo: 'testes/test_cupons.py' },
  arquivos: {
    'README.md': `# Loja

O carrinho, o frete e os pedidos da loja virtual.

## Testes

    pytest
`,
    'pytest.ini': `[pytest]
pythonpath = .
`,
    'loja/__init__.py': '',
    'loja/produto.py': `from dataclasses import dataclass
from decimal import Decimal


@dataclass
class Produto:
    nome: str
    preco: Decimal
    grande: bool = False
`,
    'loja/carrinho.py': `from decimal import Decimal

from .produto import Produto


class Carrinho:
    def __init__(self):
        self.itens = []

    def adicionar(self, produto: Produto, quantidade=1):
        self.itens.append((produto, quantidade))

    def subtotal(self):
        return sum((p.preco * q for p, q in self.itens), Decimal("0"))

    def total(self):
        return self.subtotal()
`,
    'loja/frete.py': `from decimal import Decimal

GRATIS_A_PARTIR = Decimal("200")
NORMAL = Decimal("24.90")
GRANDE = Decimal("89.90")


def frete(carrinho):
    if any(p.grande for p, _ in carrinho.itens):
        return GRANDE
    return Decimal("0") if falta_para_gratis(carrinho) == 0 else NORMAL


def falta_para_gratis(carrinho):
    return max(GRATIS_A_PARTIR - carrinho.subtotal(), Decimal("0"))
`,
    'loja/pedidos.py': `import csv
import io


def exportar_csv(pedidos):
    saida = io.StringIO()
    escrita = csv.writer(saida, delimiter=";")
    escrita.writerow(["numero", "data", "total"])
    for p in pedidos:
        escrita.writerow([p["numero"], p["data"], p["total"]])
    return saida.getvalue()
`,
    'templates/carrinho.html': `<form method="post" class="resumo">
  <h2>Resumo</h2>
  <p>Subtotal <strong>{{ carrinho.subtotal }}</strong></p>
  <p>Total <strong>{{ carrinho.total }}</strong></p>
  <button>Fechar pedido</button>
</form>
`,
    'testes/test_frete.py': `from decimal import Decimal

from loja.carrinho import Carrinho
from loja.frete import falta_para_gratis, frete
from loja.produto import Produto


def carrinho_com(*produtos):
    c = Carrinho()
    for p in produtos:
        c.adicionar(p)
    return c


def test_frete_normal():
    assert frete(carrinho_com(Produto("Caneca", Decimal("39.90")))) == Decimal("24.90")


def test_gratis_a_partir_de_200():
    c = carrinho_com(Produto("Jogo de canecas", Decimal("219.90")))
    assert frete(c) == 0
    assert falta_para_gratis(c) == 0


def test_item_grande_paga_o_dele():
    c = carrinho_com(Produto("Mesa", Decimal("899"), grande=True))
    assert frete(c) == Decimal("89.90")
`,
  },
  recursos: [
    {
      id: 'cupom',
      pedido: 'Quero cupom de desconto no carrinho. Pode ser percentual ou valor fixo, com validade e limite de usos. Quando o cupom não valer, mostre o erro do lado do campo.',
      palavras: [['cupom', 'desconto'], ['cupom', 'carrinho']],
      feito: (a) => 'loja/cupons.py' in a && /aplicar_cupom/.test(a['loja/carrinho.py'] ?? ''),
      ler: ['loja/carrinho.py', 'templates/carrinho.html'],
      buscar: 'def total',
      plano: ['Um `loja/cupons.py` com as regras: percentual, valor fixo, validade e limite de usos', 'O carrinho aplica o cupom em `total()`', 'O campo no resumo, com o erro do lado', 'Os testes das regras'],
      achei: 'O carrinho já tem um `total()`. O desconto cabe ali, com as regras num módulo só delas.',
      mudancas: [
        cria('loja/cupons.py', `from dataclasses import dataclass
from datetime import date
from decimal import Decimal


class CupomInvalido(Exception):
    pass


@dataclass
class Cupom:
    codigo: str
    percentual: Decimal | None = None
    valor: Decimal | None = None
    validade: date | None = None
    usos: int | None = None


def aplicar_cupom(subtotal, cupom):
    if cupom.validade and cupom.validade < date.today():
        raise CupomInvalido("Este cupom venceu.")
    if cupom.usos == 0:
        raise CupomInvalido("Este cupom já foi usado.")
    if cupom.percentual:
        return (subtotal * (1 - cupom.percentual / 100)).quantize(Decimal("0.01"))
    return max(subtotal - cupom.valor, Decimal("0"))
`),
        antes('loja/carrinho.py', 'from .produto import Produto\n', 'from .cupons import aplicar_cupom\n'),
        depois('loja/carrinho.py', '        self.itens = []\n', '        self.cupom = None\n'),
        troca('loja/carrinho.py', '        return self.subtotal()\n', `        total = self.subtotal()
        if self.cupom:
            total = aplicar_cupom(total, self.cupom)
        return total
`),
        troca('templates/carrinho.html', '<form method="post" class="resumo">', '<form method="post" class="resumo" novalidate>'),
        depois('templates/carrinho.html', '  <p>Subtotal <strong>{{ carrinho.subtotal }}</strong></p>\n', `  <label for="cupom">Cupom de desconto</label>
  <div class="campo">
    <input id="cupom" name="cupom" value="{{ digitado }}" aria-describedby="erro-do-cupom">
    <button name="acao" value="aplicar">Aplicar</button>
    {% if erro %}<p id="erro-do-cupom" class="erro">{{ erro }}</p>{% endif %}
  </div>
  {% if carrinho.cupom %}<p>Cupom <strong>{{ carrinho.cupom.codigo }}</strong></p>{% endif %}
`),
        troca('templates/carrinho.html', '  <button>Fechar pedido</button>', '  <button name="acao" value="fechar">Fechar pedido</button>'),
        cria('testes/test_cupons.py', `from datetime import date, timedelta
from decimal import Decimal

import pytest

from loja.cupons import Cupom, CupomInvalido, aplicar_cupom

CEM = Decimal("100")
DEZ = Decimal("10")


def test_percentual():
    cupom = Cupom("DEZ", percentual=DEZ)
    assert aplicar_cupom(CEM, cupom) == Decimal("90.00")


def test_valor_fixo():
    cupom = Cupom("MENOS25", valor=Decimal("25"))
    assert aplicar_cupom(CEM, cupom) == Decimal("75")


def test_valor_fixo_nao_deixa_negativo():
    assert aplicar_cupom(DEZ, Cupom("MENOS25", valor=Decimal("25"))) == 0


def test_arredonda_os_centavos():
    assert aplicar_cupom(Decimal("33.33"), Cupom("DEZ", percentual=DEZ)) == Decimal("30.00")


def test_vale_no_ultimo_dia():
    cupom = Cupom("HOJE", percentual=DEZ, validade=date.today())
    assert aplicar_cupom(CEM, cupom) == Decimal("90.00")


def test_cupom_vencido():
    ontem = date.today() - timedelta(days=1)
    with pytest.raises(CupomInvalido, match="venceu"):
        aplicar_cupom(CEM, Cupom("VELHO", percentual=DEZ, validade=ontem))


def test_cupom_esgotado():
    with pytest.raises(CupomInvalido, match="usado"):
        aplicar_cupom(CEM, Cupom("FIM", valor=DEZ, usos=0))


def test_ainda_tem_uso():
    cupom = Cupom("UM", valor=DEZ, usos=1)
    assert aplicar_cupom(CEM, cupom) == Decimal("90")
`),
      ],
      pronto: 'O cupom está pronto. As regras ficam em `loja/cupons.py`, e o carrinho aplica em `total()`.',
      mostra: 'aplicar_cupom',
      resposta: `O cupom está pronto. As regras ficam em \`loja/cupons.py\`, e o carrinho aplica em \`total()\`:

- **Percentual ou valor fixo**, sem deixar o total negativo.
- **Validade e limite de usos**: cupom vencido ou esgotado levanta \`CupomInvalido\`.
- **O erro aparece do lado do campo**, sem apagar o que o cliente digitou.

O miolo é este:

\`\`\`python
def aplicar_cupom(subtotal, cupom):
    if cupom.validade and cupom.validade < date.today():
        raise CupomInvalido("Este cupom venceu.")
    if cupom.percentual:
        return (subtotal * (1 - cupom.percentual / 100)).quantize(Decimal("0.01"))
    return max(subtotal - cupom.valor, Decimal("0"))
\`\`\`

Os 8 testes de \`testes/test_cupons.py\` passam. O cupom vale também para item que já está em promoção, ou esse item fica de fora?`,
    },
    {
      id: 'promocao',
      pedido: 'Item em promoção fica de fora do cupom',
      palavras: [['promoc'], ['de fora'], ['fica fora']],
      feito: (a) => /promocao: bool/.test(a['loja/produto.py'] ?? ''),
      depende: 'cupom',
      ler: ['loja/produto.py', 'loja/carrinho.py'],
      plano: ['`Produto` ganha `promocao`, desligado por padrão', 'O `total()` aplica o cupom só no que não está em promoção', 'Um teste com os dois tipos de item'],
      achei: 'O `Produto` ainda não diz se está em promoção. Marco ali e tiro esses itens da conta do cupom.',
      mudancas: [
        depois('loja/produto.py', '    grande: bool = False\n', '    promocao: bool = False\n'),
        troca('loja/carrinho.py', '            total = aplicar_cupom(total, self.cupom)\n', `            fora = sum((p.preco * q for p, q in self.itens if p.promocao), Decimal("0"))
            total = fora + aplicar_cupom(total - fora, self.cupom)
`),
        troca('testes/test_cupons.py', 'from loja.cupons import', 'from loja.carrinho import Carrinho\nfrom loja.cupons import'),
        troca('testes/test_cupons.py', 'aplicar_cupom\n\nCEM', 'aplicar_cupom\nfrom loja.produto import Produto\n\nCEM'),
        noFim('testes/test_cupons.py', `def test_item_em_promocao_fica_de_fora():
    c = Carrinho()
    c.adicionar(Produto("Caneca", CEM))
    c.adicionar(Produto("Bule", CEM, promocao=True))
    c.cupom = Cupom("DEZ", percentual=DEZ)
    assert c.total() == Decimal("190.00")`),
      ],
      pronto: 'Item em promoção não entra mais na conta do cupom: ele paga o preço dele, e o desconto vale para o resto do carrinho. A conta ficou no `total()`:',
      mostra: 'total',
    },
    {
      id: 'minimo',
      pedido: 'O cupom só vale em compra a partir de R$ 80',
      palavras: [['compra', 'partir'], ['minim'], ['compra', 'acima']],
      feito: (a) => /minimo: Decimal/.test(a['loja/cupons.py'] ?? ''),
      depende: 'cupom',
      ler: ['loja/cupons.py'],
      plano: ['`Cupom` ganha `minimo`, opcional', 'Abaixo dele, `aplicar_cupom()` levanta `CupomInvalido` com o valor que falta alcançar', 'Um teste logo abaixo do mínimo'],
      achei: 'O mínimo é mais uma regra de validade, então entra junto das outras em `loja/cupons.py`.',
      mudancas: [
        depois('loja/cupons.py', '    usos: int | None = None\n', '    minimo: Decimal | None = None\n'),
        antes('loja/cupons.py', '    if cupom.percentual:\n', `    if cupom.minimo and subtotal < cupom.minimo:
        raise CupomInvalido(f"Este cupom vale a partir de R$ {cupom.minimo}.")
`),
        noFim('testes/test_cupons.py', `def test_abaixo_do_minimo():
    with pytest.raises(CupomInvalido, match="a partir de"):
        aplicar_cupom(Decimal("79.90"), Cupom("OITENTA", percentual=DEZ, minimo=Decimal("80")))`),
      ],
      pronto: 'Cada cupom pode ter o mínimo dele. Abaixo do valor, o cliente lê do lado do campo a partir de quanto o cupom vale. O seu é `minimo=Decimal("80")`.',
    },
    {
      id: 'teto',
      pedido: 'Limite o desconto do cupom a R$ 50',
      palavras: [['teto'], ['desconto maximo'], ['no maximo'], ['limite o desconto'], ['limita', 'desconto']],
      feito: (a) => /teto: Decimal/.test(a['loja/cupons.py'] ?? ''),
      depende: 'cupom',
      ler: ['loja/cupons.py'],
      plano: ['`Cupom` ganha `teto`, opcional', 'O percentual para de crescer quando chega nele', 'Um teste com uma compra grande'],
      achei: 'Só o cupom percentual cresce com a compra. O teto entra nesse ramo.',
      mudancas: [
        depois('loja/cupons.py', '    usos: int | None = None\n', '    teto: Decimal | None = None\n'),
        troca('loja/cupons.py', '        return (subtotal * (1 - cupom.percentual / 100)).quantize(Decimal("0.01"))\n', `        desconto = (subtotal * cupom.percentual / 100).quantize(Decimal("0.01"))
        if cupom.teto:
            desconto = min(desconto, cupom.teto)
        return subtotal - desconto
`),
        noFim('testes/test_cupons.py', `def test_o_desconto_para_no_teto():
    cupom = Cupom("DEZ", percentual=DEZ, teto=Decimal("50"))
    assert aplicar_cupom(Decimal("900"), cupom) == Decimal("850")`),
      ],
      pronto: 'O desconto percentual para no teto. Uma compra de R$ 900 com 10% e teto de R$ 50 sai por R$ 850. As regras ficaram assim:',
      mostra: 'aplicar_cupom',
    },
    {
      id: 'codigo',
      pedido: 'Aceite o código do cupom em minúsculas',
      palavras: [['minuscul'], ['maiuscul'], ['codigo', 'espaco']],
      feito: (a) => /def achar_cupom/.test(a['loja/cupons.py'] ?? ''),
      depende: 'cupom',
      ler: ['loja/cupons.py'],
      plano: ['Uma função que acha o cupom pelo que o cliente digitou', 'Ela ignora espaço nas pontas e maiúsculas', 'Um teste com o código digitado errado'],
      achei: 'Ninguém cuida ainda do que o cliente digita. Faço uma função que limpa o texto e acha o cupom.',
      mudancas: [
        noFim('loja/cupons.py', `def achar_cupom(digitado, cupons):
    codigo = digitado.strip().upper()
    for cupom in cupons:
        if cupom.codigo == codigo:
            return cupom
    raise CupomInvalido("Este cupom não existe.")`),
        troca('testes/test_cupons.py', 'CupomInvalido, aplicar_cupom\n', 'CupomInvalido, achar_cupom, aplicar_cupom\n'),
        noFim('testes/test_cupons.py', `def test_acha_pelo_que_o_cliente_digitou():
    sexta = Cupom("SEXTA15", percentual=Decimal("15"))
    assert achar_cupom(" sexta15 ", [sexta]) is sexta
    with pytest.raises(CupomInvalido, match="não existe"):
        achar_cupom("SABADO", [sexta])`),
      ],
      pronto: 'O cliente pode digitar “sexta15” ou “SEXTA15 ”, com espaço no fim: os dois acham o mesmo cupom.',
      mostra: 'achar_cupom',
    },
    jaFeito('frete', 'Frete grátis em pedidos acima de R$ 200, menos para item grande', [['frete']], ['loja/frete.py'], 'O frete grátis entra a partir de R$ 200 em `loja/frete.py`, e item grande segue com o frete dele.'),
    jaFeito('csv', 'Exporte os pedidos de um período em CSV', [['csv'], ['export']], ['loja/pedidos.py'], 'Quem monta o arquivo é o `exportar_csv()`, em `loja/pedidos.py`.'),
  ],
}

// ---------------------------------------------------------------- site (JavaScript)

const SITE: Projeto = {
  id: 'site',
  nome: 'site',
  linguagem: 'js',
  principal: 'js/preco.js',
  sobre: 'É a página do produto da loja. O `produto.html` tem a página, o `js/preco.js` faz as contas de preço sem saber nada de tela e o `js/produto.js` põe os números no lugar.',
  lixo: 'dist',
  teste: { comando: 'npm test', arquivo: 'js/preco.test.js' },
  arquivos: {
    'README.md': `# Site

A página do produto e as páginas de categoria.

## Rodar

    npx serve .
    npm test
`,
    'package.json': `{
  "name": "site",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
`,
    'produto.html': `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Jogo de canecas</title>
<link rel="stylesheet" href="estilo.css">
<main data-preco="219.9">
  <img src="fotos/canecas.webp" width="720" height="720" alt="Quatro canecas azuis" fetchpriority="high">
  <h1>Jogo de canecas</h1>
  <p id="preco" class="preco"></p>
  <button>Pôr no carrinho</button>
</main>
<script type="module" src="js/produto.js"></script>
</html>
`,
    'estilo.css': `body {
  margin: 0;
  background: #ffffff;
  color: #1b1d22;
  font: 18px/1.6 system-ui;
}

main {
  max-width: 45rem;
  margin: 2rem auto;
  padding: 0 1.5rem;
}

img {
  max-width: 100%;
  height: auto;
}

.preco {
  font-size: 1.75rem;
}
`,
    'js/preco.js': `export const reais = (valor) =>
  'R$ ' + valor.toFixed(2).replace('.', ',')

export function comDesconto(valor, percentual) {
  return Math.round(valor * (100 - percentual)) / 100
}
`,
    'js/produto.js': `import * as conta from './preco.js'

const pagina = document.querySelector('main')
const preco = Number(pagina.dataset.preco)

document.querySelector('#preco').textContent = conta.reais(preco)
`,
    'js/preco.test.js': `import test from 'node:test'
import assert from 'node:assert/strict'
import * as conta from './preco.js'

test('escreve em reais', () => {
  assert.equal(conta.reais(219.9), 'R$ 219,90')
})

test('tira o desconto e arredonda', () => {
  assert.equal(conta.comDesconto(219.9, 10), 197.91)
})
`,
  },
  recursos: [
    {
      id: 'parcelas',
      pedido: 'Mostre o preço em até 10 vezes sem juros',
      palavras: [['parcel'], ['vezes'], ['juros']],
      feito: (a) => /function parcelas/.test(a['js/preco.js'] ?? ''),
      ler: ['js/preco.js', 'produto.html'],
      plano: ['Uma função `parcelas()` em `js/preco.js`, com parcela mínima de R$ 20', 'Uma linha embaixo do preço', 'Dois testes: compra grande e compra pequena'],
      achei: 'O preço sai num lugar só, então basta uma conta nova e uma linha embaixo dele.',
      mudancas: [
        noFim('js/preco.js', `export function parcelas(valor) {
  const vezes = Math.min(10, Math.floor(valor / 20))
  return vezes < 2 ? 'à vista' : \`\${vezes}x de \${reais(valor / vezes)} sem juros\`
}`, '\n'),
        depois('produto.html', '  <p id="preco" class="preco"></p>\n', '  <p id="parcelas"></p>\n'),
        noFim('js/produto.js', 'document.querySelector(\'#parcelas\').textContent = conta.parcelas(preco)', ''),
        noFim('js/preco.test.js', `test('parcela em até 10 vezes', () => {
  assert.equal(conta.parcelas(219.9), '10x de R$ 21,99 sem juros')
})

test('compra pequena é à vista', () => {
  assert.equal(conta.parcelas(35), 'à vista')
})`, '\n'),
      ],
      pronto: 'A página mostra as parcelas embaixo do preço. Nenhuma fica abaixo de R$ 20, e compra pequena aparece como “à vista”:',
      mostra: 'parcelas',
    },
    {
      id: 'pix',
      pedido: 'Mostre o preço com 5% de desconto no Pix',
      palavras: [['pix']],
      feito: (a) => /id="pix"/.test(a['produto.html'] ?? ''),
      ler: ['js/produto.js', 'produto.html'],
      plano: ['Reaproveitar `comDesconto()`, que já arredonda', 'Uma linha com o preço no Pix'],
      achei: 'A conta já existe: `comDesconto()` tira a porcentagem e arredonda. Falta mostrar.',
      mudancas: [
        depois('produto.html', '  <p id="preco" class="preco"></p>\n', '  <p id="pix"></p>\n'),
        noFim('js/produto.js', 'document.querySelector(\'#pix\').textContent = conta.reais(conta.comDesconto(preco, 5)) + \' no Pix\'', ''),
        noFim('js/preco.test.js', `test('5% no Pix', () => {
  assert.equal(conta.comDesconto(219.9, 5), 208.91)
})`, '\n'),
      ],
      pronto: 'O preço no Pix aparece logo embaixo do normal. As canecas de R$ 219,90 saem por R$ 208,91.',
    },
    {
      id: 'topo',
      pedido: 'Ponha um botão de voltar ao topo',
      palavras: [['topo']],
      feito: (a) => /class="topo"/.test(a['produto.html'] ?? ''),
      ler: ['produto.html', 'estilo.css'],
      plano: ['Um link para o começo da página, sem JavaScript', 'O estilo, preso no canto de baixo'],
      achei: 'Dá para fazer com um link, sem JavaScript.',
      mudancas: [
        antes('produto.html', '</main>\n', '  <a class="topo" href="#">Voltar ao topo</a>\n'),
        noFim('estilo.css', `.topo {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  padding: .5rem 1rem;
  border-radius: 2rem;
  background: #1b1d22;
  color: #ffffff;
}`, '\n'),
      ],
      pronto: 'O botão fica no canto de baixo e leva ao começo da página. É um link comum, então funciona também sem JavaScript.',
    },
    jaFeito('lenta', 'A página do produto leva 4 s para aparecer no celular. Descubra por quê.', [['lent'], ['demora'], ['celular']], ['produto.html'], 'A foto do topo tem tamanho certo e carrega primeiro, em `produto.html`.'),
    jaFeito('escuro', 'Faça o site seguir o modo escuro do sistema', [['modo escuro']], ['estilo.css'], 'As cores do modo escuro seguem o sistema.'),
    jaFeito('seo', 'Melhore os títulos e as descrições das categorias', [['seo'], ['categoria']], [], 'Cada categoria tem título e descrição próprios.'),
  ],
}

// ---------------------------------------------------------------- app (TypeScript)

const APP: Projeto = {
  id: 'app',
  nome: 'app',
  linguagem: 'ts',
  principal: 'src/avisos.ts',
  sobre: 'É o app da loja. O `src/avisos.ts` decide o que dizer ao cliente quando um pedido muda, e o `src/entrar.ts` lista os jeitos de entrar na conta.',
  teste: { comando: 'npm test', arquivo: 'src/avisos.test.ts' },
  arquivos: {
    'README.md': `# App

Os avisos de pedido e a tela de entrar.

    npm test
`,
    'package.json': `{
  "name": "app",
  "version": "1.4.0",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
`,
    'src/avisos.ts': `export type Pedido = {
  numero: number
  estado: 'pago' | 'enviado' | 'entregue'
  rastreio?: string
}

/** O texto do aviso, ou nada quando a mudança não interessa ao cliente. */
export function aviso(p: Pedido): string | null {
  if (p.estado === 'enviado') return \`O pedido \${p.numero} saiu. Rastreio: \${p.rastreio}\`
  return null
}
`,
    'src/entrar.ts': `export const JEITOS = ['e-mail', 'google', 'apple'] as const
export type Jeito = (typeof JEITOS)[number]
`,
    'src/avisos.test.ts': `import test from 'node:test'
import assert from 'node:assert/strict'
import { aviso } from './avisos.ts'

test('avisa quando o pedido sai', () => {
  assert.match(aviso({ numero: 1042, estado: 'enviado', rastreio: 'BR123' })!, /1042 saiu/)
})

test('pedido pago não avisa', () => {
  assert.equal(aviso({ numero: 1042, estado: 'pago' }), null)
})
`,
  },
  recursos: [
    {
      id: 'chegou',
      pedido: 'Avise também quando o pedido chegar',
      palavras: [['chegar'], ['chegou'], ['entregue']],
      feito: (a) => /chegou/.test(a['src/avisos.ts'] ?? ''),
      ler: ['src/avisos.ts'],
      buscar: 'estado',
      plano: ['Mais um caso em `aviso()`', 'Um teste para o pedido entregue'],
      achei: 'O estado `entregue` já existe, só não vira aviso.',
      mudancas: [
        antes('src/avisos.ts', '  return null\n', "  if (p.estado === 'entregue') return `O pedido ${p.numero} chegou. Como foi?`\n"),
        noFim('src/avisos.test.ts', `test('avisa quando o pedido chega', () => {
  assert.match(aviso({ numero: 1042, estado: 'entregue' })!, /1042 chegou/)
})`, '\n'),
      ],
      pronto: 'O cliente também recebe um aviso quando o pedido chega, com um convite para contar como foi:',
      mostra: 'aviso',
    },
    {
      id: 'prazo',
      pedido: 'Diga no aviso em quantos dias o pedido chega',
      palavras: [['prazo'], ['quantos dias']],
      feito: (a) => /prazo\?/.test(a['src/avisos.ts'] ?? ''),
      ler: ['src/avisos.ts'],
      plano: ['`Pedido` ganha `prazo`, opcional', 'O aviso de envio diz os dias quando há prazo', 'Um teste com prazo'],
      achei: 'O pedido ainda não traz o prazo. Ponho opcional, para os antigos continuarem valendo.',
      mudancas: [
        depois('src/avisos.ts', '  rastreio?: string\n', '  prazo?: number\n'),
        troca('src/avisos.ts', 'saiu. Rastreio: ${p.rastreio}`', "saiu${p.prazo ? ` e chega em ${p.prazo} dias` : ''}. Rastreio: ${p.rastreio}`"),
        noFim('src/avisos.test.ts', `test('diz o prazo quando há um', () => {
  assert.match(aviso({ numero: 7, estado: 'enviado', rastreio: 'BR7', prazo: 3 })!, /chega em 3 dias/)
})`, '\n'),
      ],
      pronto: 'O aviso de envio agora diz em quantos dias chega. Pedido sem prazo continua com o texto de antes.',
    },
    jaFeito('apple', 'Ponha o Entrar com a Apple ao lado do Google', [['apple'], ['login']], ['src/entrar.ts'], 'O botão está em `src/entrar.ts`, depois do Google.'),
    jaFeito('push', 'Mande um aviso no celular quando o pedido sair', [['push'], ['pedido', 'sair']], ['src/avisos.ts'], 'Quem escreve o texto é o `aviso()`, em `src/avisos.ts`.'),
    jaFeito('pacotes', 'Atualize as dependências e diga o que quebra', [['dependenc'], ['atualiz']], ['package.json'], 'Está tudo em dia, menos a navegação, que muda os links na versão nova.'),
  ],
}

// ---------------------------------------------------------------- uma pasta vazia

export const vazio = (nome: string): Projeto => ({
  id: nome, nome, linguagem: 'vazio', sobre: '', arquivos: {}, recursos: [
    {
      id: 'pagina',
      pedido: 'Crie uma página inicial simples',
      palavras: [['pagina'], ['site'], ['html'], ['landing']],
      feito: (a) => 'index.html' in a,
      ler: [],
      plano: ['Um `index.html` com título e um parágrafo', 'Um `estilo.css` pequeno, sem biblioteca'],
      achei: 'Não há página nesta pasta ainda. Começo com dois arquivos e nenhuma dependência.',
      mudancas: [
        { arquivo: 'index.html', aplicar: () => `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${nome}</title>
<link rel="stylesheet" href="estilo.css">
<main>
  <h1>${nome}</h1>
  <p>Escreva aqui o que isto faz, numa frase.</p>
</main>
</html>
` },
        { arquivo: 'estilo.css', aplicar: () => `body {
  margin: 0;
  font: 18px/1.6 system-ui;
}

main {
  max-width: 40rem;
  margin: 15vh auto;
  padding: 0 1.5rem;
}
` },
      ],
      pronto: 'A página abre direto no navegador, sem servidor. O texto está curto de propósito: troque o parágrafo pelo que a pasta vai ser.',
    },
    {
      id: 'readme',
      pedido: 'Escreva um README para esta pasta',
      palavras: [['readme'], ['documenta']],
      feito: (a) => 'README.md' in a,
      ler: [],
      plano: ['Um `README.md` com o que é e como rodar'],
      achei: 'Ainda não há README. Faço um curto, com o que é e como rodar.',
      mudancas: [{ arquivo: 'README.md', aplicar: () => `# ${nome}

O que é: uma frase.

## Rodar

Ainda não há nada para rodar.
` }],
      pronto: 'O README tem só o necessário. Quando houver código, eu completo a parte de rodar.',
    },
  ],
})

export const PROJETOS: Record<string, Projeto> = { [LOJA.id]: LOJA, [SITE.id]: SITE, [APP.id]: APP }
/** Pastas que aparecem em “Outra pasta…”, ainda sem chat. */
export const OUTRAS_PASTAS = ['painel-de-vendas', 'catalogo', 'fotos']
