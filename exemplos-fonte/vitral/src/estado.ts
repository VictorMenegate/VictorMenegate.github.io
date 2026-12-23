import type { LinhaDoDiff } from './diff.ts'
import { PROJETOS, vazio, type Arquivos, type Projeto } from './projetos.ts'

export type Nome = 'Read' | 'Grep' | 'Glob' | 'Edit' | 'Write' | 'Bash'
export type Chamada = {
  tipo: 'chamada'
  nome: Nome
  detalhe: string
  estado: 'rodando' | 'ok' | 'erro' | 'negada' | 'parada'
  arquivo?: string
  saida?: string
  diff?: LinhaDoDiff[]
  aberta?: boolean
  desde: number
  versao: number
}
export type Item =
  | { tipo: 'voce'; texto: string; em: number; versao: number; levou?: number }
  | { tipo: 'raciocinio'; texto: string; levou: number; versao: number; vivo?: boolean }
  | { tipo: 'texto'; md: string; vivo?: boolean; versao: number; em?: number }
  | Chamada
  | { tipo: 'marco'; texto: string; versao: number }

export type Modo = 'manual' | 'edicoes' | 'planejar' | 'auto' | 'livre'
export type Resposta = { sim: boolean; modo?: Modo }
export type Pedido = {
  id: number
  tipo: 'comando' | 'edicao' | 'plano'
  titulo: string
  etiqueta: string
  motivo?: string
  comando?: string
  perigosos?: string[]
  diff?: LinhaDoDiff[]
  plano?: string[]
  regra?: string
  rotuloDaRegra?: string
  marcado?: boolean
  responder: (r: Resposta) => void
}
type Turno = { texto: string; desde: number; parar: () => void; registro: unknown[]; atividade: string }

export type Chat = {
  id: string
  titulo: string
  pasta: Pasta | null
  itens: Item[]
  modo: Modo
  modelo: string
  esforco: number
  turno?: Turno
  pedido?: Pedido
  /** Você parou: o texto e o que já tinha sido feito, para continuar do ponto. */
  parado?: { texto: string; registro: unknown[] }
  fila: string[]
  rascunho: string
  naoLido: boolean
  em: number
  contexto: number
  regras: Set<string>
  sugestao: string
  arquivado?: boolean
  fixado?: boolean
  /** Os passos de um turno, ou o corpo de um passo, abertos ou fechados à mão. */
  grupos: Map<string, boolean>
}

/** Uma pasta em uso: os arquivos valem para todos os chats abertos nela. */
export type Pasta = {
  projeto: Projeto
  caminho: string
  arquivos: Arquivos
  /** Como estava no último commit. */
  commit: Arquivos
  /** Cada gravação, com a pasta como estava antes. As de um mesmo pedido têm o mesmo lote e se desfazem juntas. */
  passos: { arquivos: Arquivos; trocas: [string, string][]; lote: number }[]
  lote: number
  trocas: [string, string][]
  lixo: boolean
}

export type Painel = { id: number; abas: string[]; chat: string; largura: number; busca?: { termo: string; atual: number } }

const pastas = new Map<string, Pasta>()
export function abrirPasta(nome: string): Pasta {
  const ja = pastas.get(nome)
  if (ja) return ja
  const projeto = PROJETOS[nome] ?? vazio(nome)
  const pasta: Pasta = { projeto, caminho: `~/Projetos/${nome}`, arquivos: { ...projeto.arquivos }, commit: { ...projeto.arquivos }, passos: [], lote: 0, trocas: [], lixo: Boolean(projeto.lixo) }
  pastas.set(nome, pasta)
  return pasta
}
export const pastasAbertas = () => [...pastas.values()]

export const MODOS: { id: Modo; nome: string; texto: string; icone: 'shield' | 'file-pen' | 'map' | 'wand-sparkles' | 'shield-off' }[] = [
  { id: 'manual', nome: 'Manual', texto: 'Pede aprovação antes de cada edição ou comando', icone: 'shield' },
  { id: 'edicoes', nome: 'Aceitar edições', texto: 'Edita arquivos sem perguntar; comandos ainda pedem', icone: 'file-pen' },
  { id: 'planejar', nome: 'Planejar', texto: 'Explora o código e apresenta um plano antes de mexer', icone: 'map' },
  { id: 'auto', nome: 'Automático', texto: 'Só pergunta antes do que é arriscado', icone: 'wand-sparkles' },
  { id: 'livre', nome: 'Sem perguntar', texto: 'Faz tudo sem pedir permissão', icone: 'shield-off' },
]
export type Marca = 'claude' | 'codex' | 'gemini'
export const AGENTES: Record<Marca, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini' }
export const MODELOS: { id: string; nome: string; curto: string; marca: Marca; texto: string }[] = [
  { id: 'padrao', nome: 'Claude', curto: 'Padrão', marca: 'claude', texto: 'O modelo padrão da sua conta' },
  { id: 'opus', nome: 'Claude Opus', curto: 'Opus', marca: 'claude', texto: 'Tarefas longas e código difícil' },
  { id: 'haiku', nome: 'Claude Haiku', curto: 'Haiku', marca: 'claude', texto: 'Respostas curtas e rápidas' },
  { id: 'codex', nome: 'Codex', curto: 'Codex', marca: 'codex', texto: 'Usa o login do Codex' },
  { id: 'gemini', nome: 'Gemini', curto: 'Gemini', marca: 'gemini', texto: 'Usa o login do Gemini' },
]
export const modeloDe = (c: Chat) => MODELOS.find((m) => m.id === c.modelo) ?? MODELOS[0]!
export const ESFORCOS = ['Automático', 'Baixo', 'Médio', 'Alto', 'Extra', 'Máximo']

export type Tela = 'conversas' | 'ideias' | 'bots'
export const app = {
  chats: [] as Chat[],
  paineis: [] as Painel[],
  ativo: 0,
  tela: 'conversas' as Tela,
  lista: true,
  gaveta: false,
  cheio: false,
  /** O painel da direita: o resumo do chat, os arquivos da pasta ou um arquivo aberto. */
  direita: false,
  vista: 'chat' as 'chat' | 'arquivos',
  arquivo: null as { pasta: Pasta; nome: string; linha?: number; mudancas?: boolean } | null,
  fechadas: [] as string[],
  /** Grupos da lista recolhidos, pelo nome. */
  recolhidas: new Set<string>(),
}
export const chatDe = (id: string) => app.chats.find((c) => c.id === id)
export const painelAtivo = () => app.paineis.find((p) => p.id === app.ativo) ?? app.paineis[0]
export const chatAtivo = () => chatDe(painelAtivo()?.chat ?? '')
export const aVista = (id: string) => app.paineis.some((p) => p.chat === id)

let serie = 0
export const proximo = () => ++serie
export const tique = (i: Item) => { i.versao = ++serie }
export const agora = () => Date.now()

export function novoChat(pasta: Pasta | null, extra: Partial<Chat> = {}): Chat {
  const c: Chat = {
    id: `c${proximo()}`, titulo: 'Nova conversa', pasta, itens: [], modo: 'edicoes', modelo: 'padrao', esforco: 0,
    fila: [], rascunho: '', naoLido: false, em: agora(), contexto: 6, regras: new Set(), sugestao: '', grupos: new Map(), ...extra,
  }
  app.chats.push(c)
  return c
}
