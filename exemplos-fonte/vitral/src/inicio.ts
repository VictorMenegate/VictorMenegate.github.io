// Como o exemplo abre: a mesma tela das imagens do app, com nove conversas em três pastas. A do cupom mudou a pasta de verdade.
import { proximaSugestao } from './agente.ts'
import { diff } from './diff.ts'
import { abrirPasta, app, novoChat, proximo, type Chamada, type Chat, type Item, type Nome } from './estado.ts'
import { gravar, mudancasDe, procurar, testes } from './pasta.ts'
import { ligarIdeia } from './time.ts'

const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA
const voce = (texto: string, em: number, levou = 0): Item => ({ tipo: 'voce', texto, em, levou, versao: proximo() })
const texto = (md: string, em: number): Item => ({ tipo: 'texto', md, em, versao: proximo() })
const chamada = (nome: Nome, detalhe: string, extra: Partial<Chamada> = {}): Chamada => ({ tipo: 'chamada', nome, detalhe, estado: 'ok', desde: 0, versao: proximo(), ...extra })

function cupom(em: number): Chat {
  const p = abrirPasta('loja'), r = p.projeto.recursos.find((x) => x.id === 'cupom')!
  const c = novoChat(p, { titulo: 'Cupom de desconto no carrinho', em, contexto: 12 })
  const ler = (a: string) => chamada('Read', a, { arquivo: a, saida: p.arquivos[a]!.trimEnd() })
  c.itens = [voce(r.pedido, em - 2 * MIN, 62_000),
    { tipo: 'raciocinio', texto: r.achei.replaceAll('`', ''), levou: 3200, versao: proximo() },
    ler('loja/carrinho.py'),
    chamada('Grep', 'def total', { saida: procurar(p.arquivos, 'def total').map((a) => `${a.arquivo}:${a.linha}: ${a.texto}`).join('\n') }),
    ler(r.ler.find((a) => a.endsWith('.html'))!)]
  p.lote = proximo()
  for (const { arquivo, texto: novo } of mudancasDe(p, r)) {
    const de = p.arquivos[arquivo] ?? ''
    c.itens.push(chamada(arquivo in p.arquivos ? 'Edit' : 'Write', arquivo, { arquivo, diff: diff(de, novo) }))
    gravar(p, arquivo, novo)
  }
  c.itens.push(chamada('Bash', p.projeto.teste!.comando, { saida: testes(p).saida }), texto(r.resposta!, em))
  return c
}

type Pronta = { pasta: string; titulo: string; ha: number; modelo?: string; pedido: string; passos?: [Nome, string][]; levou: number; resposta: string; extra?: Partial<Chat> }
const OUTRAS: Pronta[] = [
  { pasta: 'loja', titulo: 'Frete grátis acima de R$ 200', ha: 14 * MIN, levou: 48_000, extra: { naoLido: true }, passos: [['Read', 'loja/frete.py']],
    pedido: 'Frete grátis em pedidos acima de R$ 200, menos para item grande.',
    resposta: 'O frete grátis entra a partir de R$ 200 em `loja/frete.py`, e item grande segue com o frete dele. A faixa do carrinho diz quanto falta.' },
  { pasta: 'site', titulo: 'Página do produto lenta no celular', ha: 38 * MIN, modelo: 'codex', levou: 96_000, passos: [['Read', 'produto.html']],
    pedido: 'A página do produto leva 4 s para aparecer no celular. Descubra por quê.',
    resposta: 'Eram duas coisas: a foto do topo tinha 2,4 MB e segurava a primeira pintura, e o quadro de avaliações carregava no `<head>`.\n\n- **Foto** no tamanho certo para cada tela, com prioridade.\n- **Avaliações** só quando chegam perto da tela.\n\nO maior elemento agora aparece em **1,6 s**, e antes levava 4,1 s.' },
  { pasta: 'app', titulo: 'Entrar com a Apple', ha: 2 * HORA, levou: 154_000, extra: { fixado: true }, passos: [['Read', 'src/entrar.ts']],
    pedido: 'Ponha o Entrar com a Apple ao lado do Google.',
    resposta: 'O botão está embaixo do Google, em `src/entrar.ts`. O servidor confere o token antes de criar a conta.\n\nFalta a chave da Apple no ambiente: sem ela o botão não aparece.' },
  { pasta: 'loja', titulo: 'Exportar pedidos em CSV', ha: 5 * HORA, modelo: 'gemini', levou: 71_000, passos: [['Read', 'loja/pedidos.py']],
    pedido: 'Um botão para exportar os pedidos de um período em CSV.',
    resposta: 'A lista de pedidos ganhou o botão **Exportar CSV**. Ele respeita o filtro à vista, com datas e estado, e período grande sai em partes, sem travar a página. Quem monta o arquivo é o `loja/pedidos.py`.' },
  { pasta: 'site', titulo: 'Modo escuro no site', ha: 9 * HORA, levou: 83_000, passos: [['Read', 'estilo.css']],
    pedido: 'Faça o site seguir o modo escuro do sistema.',
    resposta: 'O site segue o `prefers-color-scheme`. As cores viraram variáveis em `estilo.css`, e a logo tem uma versão clara para o fundo escuro.' },
  { pasta: 'app', titulo: 'Aviso quando o pedido sai', ha: DIA + HORA, levou: 65_000, passos: [['Read', 'src/avisos.ts']],
    pedido: 'Mande um aviso no celular quando o pedido sair.',
    resposta: 'O cliente recebe o aviso com o código de rastreio assim que o pedido sai. O texto está em `src/avisos.ts`, e quem desligou os avisos recebe por e-mail.' },
  { pasta: 'site', titulo: 'SEO das categorias', ha: 2 * DIA + HORA, levou: 58_000,
    pedido: 'Melhore os títulos e as descrições das categorias.',
    resposta: 'Cada categoria tem título e descrição próprios, com o número de produtos. O caminho da página vai também nos dados estruturados.' },
  { pasta: 'app', titulo: 'Atualizar as dependências', ha: 4 * DIA + HORA, modelo: 'codex', levou: 187_000, passos: [['Read', 'package.json']],
    pedido: 'Atualize as dependências e diga o que quebra.',
    resposta: 'Está tudo em dia, menos a navegação: a versão nova muda os links que abrem o app. Ela ficou na antiga, com a lista do que muda.' },
]

export function comecar() {
  const agora = Date.now(), primeira = cupom(agora - 20_000), abertas = [primeira]
  for (const o of OUTRAS) {
    const p = abrirPasta(o.pasta), em = agora - o.ha
    const c = novoChat(p, { titulo: o.titulo, em, contexto: 8 + (o.levou % 9), ...(o.modelo ? { modelo: o.modelo } : {}), ...o.extra })
    c.itens = [voce(o.pedido, em - o.levou, o.levou), ...(o.passos ?? []).filter(([, a]) => a in p.arquivos).map(([n, a]) => chamada(n, a, { arquivo: a, saida: p.arquivos[a]!.trimEnd() })), texto(o.resposta, em)]
    if (abertas.length < 3) abertas.push(c)
  }
  for (const c of app.chats) c.sugestao = proximaSugestao(c)
  ligarIdeia('Cupom de desconto no carrinho', 'Vai ao ar na sexta.', 'fazendo', primeira)
  const escuro = app.chats.find((c) => c.titulo === 'Modo escuro no site')
  if (escuro) ligarIdeia(escuro.titulo, '', 'feitas', escuro)
  const id = proximo()
  app.paineis = [{ id, abas: abertas.map((c) => c.id), chat: primeira.id, largura: 1 }]
  app.ativo = id
}
