// O que se faz na janela: abrir, pôr ao lado, fechar, criar, arquivar. Cada ação mexe no estado e pede um desenho.
import { continuar, enviar, proximaSugestao } from '../agente.ts'
import { celular } from '../dom.ts'
import { abrirPasta, app, chatAtivo, chatDe, novoChat, painelAtivo, pastasAbertas, proximo, type Chat, type Painel, type Pasta, type Tela } from '../estado.ts'
import { OUTRAS_PASTAS } from '../projetos.ts'
import type { Ideia } from '../time.ts'
import { aviso, paleta } from './sobrepostos.ts'

/** O que está aberto na aba Bots: um canal, a conversa com um bot ou um fluxo. */
export const time = { aberto: null as { tipo: 'sala' | 'fluxo'; id: string } | null }

let pedir: (o?: { foco?: boolean; lista?: boolean }) => void = () => {}
export const aoDesenhar = (f: typeof pedir) => { pedir = f }
export const redesenhar = (o?: { foco?: boolean; lista?: boolean }) => pedir(o)

const MIN_PAINEL = 320
const larguraDosPaineis = () => document.querySelector<HTMLElement>('.fileira')?.clientWidth ?? innerWidth
const cabe = (largura: number) => !celular() && app.paineis.length < 4 && largura / (app.paineis.length + 1) >= MIN_PAINEL
/** Cabe mais um painel, nem que a lista precise sair da frente. */
export const cabeOutro = () => cabe(larguraDosPaineis()) || cabe(innerWidth - 20)

function ativar(p: Painel, chat: string) { p.chat = chat; if (!p.abas.includes(chat)) p.abas.push(chat); app.ativo = p.id; p.busca = undefined; const c = chatDe(chat); if (c) c.naoLido = false }

/** Clique na lista: vai até onde o chat já está aberto ou abre numa aba do painel ativo. */
export function selecionar(id: string, foco = true) {
  const onde = app.paineis.find((p) => p.chat === id) ?? app.paineis.find((p) => p.abas.includes(id)) ?? painelAtivo()
  if (onde) ativar(onde, id); else app.paineis.push(novoPainel(id))
  app.gaveta = false; app.tela = 'conversas'; time.aberto = null
  pedir({ foco: foco && !celular() })
}
const novoPainel = (id: string): Painel => { const p = { id: proximo(), abas: [id], chat: id, largura: 1 }; app.ativo = p.id; const c = chatDe(id); if (c) c.naoLido = false; return p }

export function abrirAoLado(id: string, alvo?: Painel, lado: 'esquerda' | 'direita' = 'direita') {
  const origem = app.paineis.find((p) => p.abas.includes(id))
  if (origem && origem.abas.length === 1) {
    // Já é um painel só dele: anda para o lugar pedido.
    if (alvo && alvo !== origem) { app.paineis.splice(app.paineis.indexOf(origem), 1); app.paineis.splice(app.paineis.indexOf(alvo) + (lado === 'direita' ? 1 : 0), 0, origem) }
    app.ativo = origem.id; pedir({ foco: true }); return
  }
  if (!cabeOutro()) { aviso(celular() ? 'No celular cabe um chat por vez' : app.paineis.length >= 4 ? 'Já há 4 painéis, o máximo' : 'Falta largura para mais um painel'); return }
  app.tela = 'conversas'; time.aberto = null
  if (!cabe(larguraDosPaineis())) { app.direita = false; app.arquivo = null; if (!cabe(innerWidth - 262)) app.lista = false }
  if (origem) tirarAba(origem, id)
  const ref = alvo ?? painelAtivo(), i = ref ? app.paineis.indexOf(ref) + (lado === 'direita' ? 1 : 0) : 0
  app.paineis.splice(i, 0, novoPainel(id))
  for (const p of app.paineis) p.largura = 1
  app.cheio = false; app.gaveta = false
  pedir({ foco: true })
}
function tirarAba(p: Painel, id: string) {
  const i = p.abas.indexOf(id); if (i < 0) return
  p.abas.splice(i, 1)
  if (p.chat === id) { p.chat = p.abas[Math.min(i, p.abas.length - 1)] ?? ''; p.busca = undefined }
  if (!p.abas.length) app.paineis.splice(app.paineis.indexOf(p), 1)
}
export function moverParaPainel(id: string, alvo: Painel) {
  const origem = app.paineis.find((p) => p.abas.includes(id))
  if (origem && origem !== alvo) tirarAba(origem, id)
  ativar(alvo, id); pedir({ foco: true })
}
export function fecharAba(p: Painel, id: string) {
  tirarAba(p, id); app.fechadas.push(id)
  if (!app.paineis.some((x) => x.id === app.ativo)) app.ativo = app.paineis[0]?.id ?? 0
  if (app.paineis.length < 2) app.cheio = false
  pedir({ foco: true })
}
export function fecharPainel(p: Painel) {
  for (const id of p.abas) app.fechadas.push(id)
  app.paineis.splice(app.paineis.indexOf(p), 1); app.ativo = app.paineis[0]?.id ?? 0; app.cheio = false
  pedir({ foco: true })
}
export function reabrirAba() { const id = app.fechadas.pop(); if (id && chatDe(id)) selecionar(id) }
/** Quando a janela encolhe, as conversas dos painéis que não cabem viram abas do primeiro. */
export function caber() {
  if (app.cheio) return
  const largura = larguraDosPaineis()
  while (app.paineis.length > 1 && (celular() || largura / app.paineis.length < MIN_PAINEL - 30)) {
    const p = app.paineis.findLast((x) => x.id !== app.ativo)!
    app.paineis.splice(app.paineis.indexOf(p), 1)
    for (const id of p.abas) if (!app.paineis[0]!.abas.includes(id)) app.paineis[0]!.abas.push(id)
  }
}

function criarChat(pasta: Pasta | null, aoLado = false): Chat {
  // Uma conversa vazia na mesma pasta serve: não empilha outra.
  const c = app.chats.find((x) => !x.itens.length && !x.rascunho && x.pasta === pasta && !x.arquivado) ?? novoChat(pasta)
  c.sugestao = proximaSugestao(c)
  if (aoLado && cabeOutro()) abrirAoLado(c.id); else selecionar(c.id)
  return c
}
/** O "+" e o Ctrl+N: na hora, na pasta do chat aberto. */
export function chatNovo() { const c = chatAtivo(); if (c) criarChat(c.pasta); else escolherPasta() }
export function escolherPasta(trocando?: Chat) {
  const atual = chatAtivo()?.pasta
  const casa = (nome: string, b: string) => nome.toLowerCase().includes(b.toLowerCase())
  const ir = (p: Pasta | null) => {
    if (trocando && !trocando.itens.length) { trocando.pasta = p; trocando.sugestao = proximaSugestao(trocando); selecionar(trocando.id) } else criarChat(p)
  }
  paleta('Novo chat', 'Em qual pasta?', 'Buscar pasta…', 'Pastas', (b) => [
    ...pastasAbertas().filter((p) => casa(p.projeto.nome, b)).map((p) => ({ chave: p.projeto.nome, titulo: p.projeto.nome, texto: p.caminho, icone: 'folder' as const, ...(p === atual ? { selo: 'atual' } : {}) })),
    ...(!b || casa('outra pasta', b) ? [{ chave: '*outra', titulo: 'Outra pasta…', texto: 'Escolher uma pasta do computador', icone: 'folder-open' as const }] : []),
    ...(!b || casa('sem pasta', b) ? [{ chave: '*sem', titulo: 'Sem pasta', texto: 'Só conversar: o chat ganha uma pasta vazia só dele', icone: 'message-circle' as const }] : []),
  ], (k) => {
    if (k === '*sem') return ir(null)
    if (k !== '*outra') return ir(abrirPasta(k))
    // O seletor do sistema não existe aqui: uma lista de pastas inventadas, ou um nome novo.
    paleta('Outra pasta', 'No exemplo, as pastas são de mentira: escolha uma ou digite um nome', 'Nome da pasta…', '~/Projetos', (b) => {
      const nome = b.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32)
      const l = OUTRAS_PASTAS.filter((n) => casa(n, nome)).map((n) => ({ chave: n, titulo: n, texto: `~/Projetos/${n} · vazia`, icone: 'folder' as const }))
      return nome && !OUTRAS_PASTAS.includes(nome) ? [{ chave: nome, titulo: nome, texto: `Criar ~/Projetos/${nome}`, icone: 'folder-plus' as const }, ...l] : l
    }, (n) => ir(abrirPasta(n)))
  })
}

/** A ideia vira um chat na pasta dela, com o texto na caixa esperando o Enter, e passa para "Fazendo". */
export function chatDaIdeia(i: Ideia) {
  const c = novoChat(abrirPasta(i.pasta || 'loja'), { titulo: i.titulo, rascunho: i.titulo })
  i.chat = c.id; i.raia = 'fazendo'
  selecionar(c.id)
}

export function arquivar(c: Chat) {
  c.turno?.parar(); c.arquivado = true; c.pedido = undefined
  const onde = app.paineis.filter((p) => p.abas.includes(c.id))
  for (const p of onde) tirarAba(p, c.id)
  if (!app.paineis.length) { const outro = app.chats.find((x) => !x.arquivado); if (outro) app.paineis.push(novoPainel(outro.id)) }
  if (!app.paineis.some((x) => x.id === app.ativo)) app.ativo = app.paineis[0]?.id ?? 0
  ultimoArquivado = c
  aviso('Chat arquivado', { rotulo: 'Desfazer', fazer: () => desarquivar(c) })
  pedir()
}
let ultimoArquivado: Chat | null = null
export function desarquivar(c: Chat | null = ultimoArquivado) { if (!c?.arquivado) return; c.arquivado = false; ultimoArquivado = null; selecionar(c.id) }

export function mandar(c: Chat, texto: string) { c.rascunho = ''; enviar(c, texto) }
export function parar(c: Chat) { c.turno?.parar() }
export function seguir(c: Chat) { continuar(c) }
export function responder(c: Chat, sim: boolean) { c.pedido?.responder({ sim }) }

export function abrirArquivo(pasta: Pasta, nome: string, linha?: number, mudancas = false) {
  app.arquivo = { pasta, nome, ...(linha ? { linha } : {}), ...(mudancas ? { mudancas } : {}) }
  app.direita = true; app.gaveta = false; pedir()
}
/** Do arquivo volta ao resumo; do resumo, fecha. */
export function fecharDireita() { app.arquivo = null; app.direita = false; pedir() }
export function abrirDireita(vista: typeof app.vista = 'chat') { app.arquivo = null; app.vista = vista; app.direita = true; pedir() }

export function irPara(tela: Tela) {
  // No celular a gaveta fica aberta para mostrar a lista da tela. As ideias não têm lista, e tocar de novo na mesma fecha.
  if (tela === 'ideias' || tela === app.tela) app.gaveta = false
  app.tela = tela
  if (tela === 'bots') time.aberto ??= { tipo: 'sala', id: 'lancamento' }; else time.aberto = null
  pedir({ foco: tela === 'conversas' && !celular() })
}
export function abrirNoTime(tipo: 'sala' | 'fluxo', id: string) { app.tela = 'bots'; time.aberto = { tipo, id }; app.gaveta = false; pedir({ foco: !celular() }) }

/** O que precisa de você, na ordem da lista. */
export const pendentes = () => app.chats.filter((c) => !c.arquivado && (c.pedido || c.naoLido || c.parado))
export function proximaPendencia(passo = 1) {
  const l = pendentes(); if (!l.length) { aviso('Nenhum chat esperando você'); return }
  const i = l.findIndex((c) => c.id === painelAtivo()?.chat)
  selecionar(l[i < 0 ? (passo > 0 ? 0 : l.length - 1) : (i + passo + l.length) % l.length]!.id)
}
