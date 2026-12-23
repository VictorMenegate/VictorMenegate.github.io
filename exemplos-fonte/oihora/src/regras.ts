import { type Negocio, pausaDoDia, turnoDoDia } from './negocios.ts'
import { type Dia, diaDe, feriado, type Instante, instante, MINUTOS_DO_DIA, minutoDe } from './tempo.ts'

/** Tudo que ocupa a agenda: atendimento ou bloqueio. */
export type Ocupado = { id: string; inicio: Instante; duracao: number }
export type Trecho = { de: Instante; ate: Instante }
/** Um pedaço do dia, em minutos: "de tarde" é { de: 720, ate: 1080 }. */
export type Faixa = { de: number; ate: number }

export const fimDe = (o: Ocupado) => o.inicio + o.duracao
/** Encostar não é bater: quem sai às 10h libera quem entra às 10h. */
export const bate = (a: Ocupado, inicio: Instante, duracao: number) => a.inicio < inicio + duracao && inicio < fimDe(a)
export const conflito = (ocupados: readonly Ocupado[], inicio: Instante, duracao: number, menos?: string) =>
  ocupados.find((o) => o.id !== menos && bate(o, inicio, duracao))

export type Recusa =
  | { por: 'passado' | 'em-cima' | 'longe' | 'fechado' | 'fora' | 'pausa' }
  | { por: 'feriado'; nome: string }
  | { por: 'ocupado'; com: Ocupado }

/** Por que o cliente não pode marcar sozinho neste horário, ou `null` se pode. */
export function recusaAoCliente(n: Negocio, ocupados: readonly Ocupado[], agora: Instante, inicio: Instante, duracao: number, menos?: string): Recusa | null {
  const dia = diaDe(inicio), turno = turnoDoDia(n, dia)
  if (inicio < agora) return { por: 'passado' }
  const f = feriado(dia)
  if (f) return { por: 'feriado', nome: f }
  if (!turno) return { por: 'fechado' }
  if (dia > diaDe(agora) + n.horizonte) return { por: 'longe' }
  const de = minutoDe(inicio), ate = de + duracao
  if (de < turno.abre || ate > turno.fecha) return { por: 'fora' }
  const pausa = pausaDoDia(n, dia)
  if (pausa && de < pausa.ate && pausa.de < ate) return { por: 'pausa' }
  if (inicio < agora + n.antecedencia) return { por: 'em-cima' }
  const com = conflito(ocupados, inicio, duracao, menos)
  return com ? { por: 'ocupado', com } : null
}

/**
 * O encaixe é do profissional: ele atende no almoço, antes de abrir ou em cima da hora se quiser.
 * O que nem ele pode é marcar no passado, virar o dia ou pôr dois no mesmo horário.
 */
export function recusaAoEncaixe(ocupados: readonly Ocupado[], agora: Instante, inicio: Instante, duracao: number): Recusa | null {
  if (inicio < agora) return { por: 'passado' }
  if (minutoDe(inicio) + duracao > MINUTOS_DO_DIA) return { por: 'fora' }
  const com = conflito(ocupados, inicio, duracao)
  return com ? { por: 'ocupado', com } : null
}

/** Todos os horários em que o serviço cabe naquele dia. */
export function horariosLivres(n: Negocio, ocupados: readonly Ocupado[], agora: Instante, dia: Dia, duracao: number, faixa?: Faixa | null, menos?: string): Instante[] {
  const turno = turnoDoDia(n, dia)
  if (!turno) return []
  const livres: Instante[] = []
  for (let m = Math.ceil(turno.abre / n.passo) * n.passo; m + duracao <= turno.fecha; m += n.passo) {
    if (faixa && (m < faixa.de || m >= faixa.ate)) continue
    if (!recusaAoCliente(n, ocupados, agora, instante(dia, m), duracao, menos)) livres.push(instante(dia, m))
  }
  return livres
}

export const diaCheio = (n: Negocio, ocupados: readonly Ocupado[], agora: Instante, dia: Dia, duracao: number, menos?: string) =>
  !!turnoDoDia(n, dia) && !horariosLivres(n, ocupados, agora, dia, duracao, null, menos).length

/**
 * Poucos horários bons em vez de todos: primeiro os que encostam em outro atendimento (não deixam buraco na agenda),
 * e sempre afastados entre si para a pessoa ter o que escolher.
 */
export function sugerir(livres: readonly Instante[], ocupados: readonly Ocupado[], duracao: number, quantos: number): Instante[] {
  if (livres.length <= quantos) return maisPerto(livres, livres[0] ?? 0, quantos)
  const encosta = (i: Instante) => ocupados.some((o) => fimDe(o) === i || o.inicio === i + duracao)
  const vao = Math.max(duracao, 45)
  const escolhidos: Instante[] = []
  // Uma fatia do dia para cada opção, senão todas sairiam de manhã.
  const fatia = livres.length / quantos
  for (let k = 0; k < quantos; k++) {
    const pedaco = livres.slice(Math.floor(k * fatia), Math.floor((k + 1) * fatia)).filter((i) => escolhidos.every((e) => Math.abs(e - i) >= vao))
    const bom = pedaco.find((i) => i % 30 === 0 && encosta(i)) ?? pedaco.find((i) => i % 60 === 0) ?? pedaco.find((i) => i % 30 === 0) ?? pedaco[0]
    if (bom !== undefined) escolhidos.push(bom)
  }
  return escolhidos.sort((a, b) => a - b)
}

/** Os livres mais perto da hora pedida, em ordem de relógio. */
export const maisPerto = (livres: readonly Instante[], alvo: Instante, quantos: number, vao = 30): Instante[] => {
  const r: Instante[] = []
  for (const i of [...livres].sort((a, b) => Math.abs(a - alvo) - Math.abs(b - alvo) || a - b)) {
    if (r.length < quantos && r.every((x) => Math.abs(x - i) >= vao)) r.push(i)
  }
  return r.sort((a, b) => a - b)
}

/** Os próximos dias com vaga para a duração, a partir de um dia. */
export function diasComVaga(n: Negocio, ocupados: readonly Ocupado[], agora: Instante, aPartirDe: Dia, duracao: number, quantos: number, faixa?: Faixa | null, menos?: string): { dia: Dia; livres: Instante[] }[] {
  const r: { dia: Dia; livres: Instante[] }[] = []
  for (let d = Math.max(aPartirDe, diaDe(agora)); d <= diaDe(agora) + n.horizonte && r.length < quantos; d++) {
    const livres = horariosLivres(n, ocupados, agora, d, duracao, faixa, menos)
    if (livres.length) r.push({ dia: d, livres })
  }
  return r
}

/**
 * Quando sai o lembrete. Na véspera, na hora que o profissional escolheu; se a pessoa marcou depois disso,
 * no próprio dia, duas horas antes; se nem isso dá, não sai (ela acabou de marcar).
 */
export function momentoDoLembrete(n: Negocio, marcadoEm: Instante, inicio: Instante): Instante | null {
  const vespera = instante(diaDe(inicio) - 1, n.lembrete)
  if (vespera > marcadoEm) return vespera
  const noDia = inicio - 120
  return noDia > marcadoEm + 30 ? noDia : null
}

/** Os trechos do dia sem ninguém, de agora até o fim do turno. */
export function trechosLivres(n: Negocio, ocupados: readonly Ocupado[], agora: Instante, dia: Dia): Trecho[] {
  const turno = turnoDoDia(n, dia)
  if (!turno) return []
  const pausa = pausaDoDia(n, dia)
  const paredes = ocupados.filter((o) => diaDe(o.inicio) === dia).map((o) => ({ de: o.inicio, ate: fimDe(o) }))
  if (pausa) paredes.push({ de: instante(dia, pausa.de), ate: instante(dia, pausa.ate) })
  paredes.sort((a, b) => a.de - b.de)
  const fim = instante(dia, turno.fecha), r: Trecho[] = []
  let de = Math.max(instante(dia, turno.abre), agora)
  for (const p of paredes) {
    if (p.de > de) r.push({ de, ate: Math.min(p.de, fim) })
    de = Math.max(de, p.ate)
  }
  if (de < fim) r.push({ de, ate: fim })
  return r
}
export const minutosLivres = (trechos: readonly Trecho[]) => trechos.reduce((s, t) => s + t.ate - t.de, 0)
