import { type Negocio, type NegocioId, NEGOCIOS, pausaDoDia, type Turno, turnoDoDia } from './negocios.ts'
import { bate, conflito, horariosLivres, type Ocupado, sugerir } from './regras.ts'
import { type Dia, diaDaSemana, diaDe, type Instante, instante, minutoDe } from './tempo.ts'

export type Marcacao = Ocupado & {
  quem: string
  servico: string
  /** `voce` é quem visita a página; `agenda` já estava lá; `encaixe` o profissional pôs na mão. */
  origem: 'voce' | 'agenda' | 'encaixe'
  confirmado: boolean
  /** Quando sai o lembrete desta marcação, ou `null` se já saiu ou se não sai. */
  lembrete: Instante | null
}
export type Bloqueio = Ocupado & { motivo: string }

const NOMES = ['Bia', 'Caio', 'Nara', 'Otto', 'Iara', 'Enzo', 'Malu', 'Ravi', 'Cecília', 'Jonas', 'Vera', 'Igor', 'Duda', 'Aline', 'Tomás', 'Lívia', 'Breno', 'Olga', 'Heitor', 'Nina', 'Ivo', 'Clara', 'Davi', 'Rosa']

/** Sorteio que dá sempre o mesmo resultado para a mesma semente: a agenda não muda ao recarregar. */
function sorteio(semente: number) {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Quanto do dia já está tomado, contando só os dias em que abre: hoje, amanhã, o dia cheio, e a semana vai esvaziando. */
const CHEIO = 2
const LOTACAO = [0.5, 0.42, 1, 0.62, 0.4, 0.7, 0.34, 0.45, 0.26, 0.3, 0.18, 0.24]
const SEMENTE: Record<NegocioId, number> = { barbearia: 7, unhas: 23, violao: 41 }

function semearDia(n: Negocio, dia: Dia, lotacao: number, semente: number, bloqueios: Bloqueio[], confirma: number): Marcacao[] {
  const turno = turnoDoDia(n, dia)!, pausa = pausaDoDia(n, dia), acaso = sorteio(semente), r: Marcacao[] = []
  const partes = pausa ? [[turno.abre, pausa.de], [pausa.ate, turno.fecha]] : [[turno.abre, turno.fecha]]
  let nome = Math.floor(acaso() * NOMES.length)
  for (const [abre, fecha] of partes as [number, number][]) {
    for (let m = abre; m < fecha;) {
      const cabem = n.servicos.filter((s) => m + s.minutos <= fecha && !conflito(bloqueios, instante(dia, m), s.minutos))
      if (!cabem.length) { m += n.passo; continue }
      if (acaso() >= lotacao) { m += Math.max(30, n.passo); continue }
      const s = cabem[Math.floor(acaso() ** 1.8 * cabem.length)]!
      r.push({
        id: `a${dia}-${m}`, quem: NOMES[nome++ % NOMES.length]!, servico: s.id, inicio: instante(dia, m), duracao: s.minutos,
        origem: 'agenda', confirmado: acaso() < confirma, lembrete: null,
      })
      m += s.minutos
    }
  }
  return r
}

/** Quantas escolhas de verdade o dia ainda oferece a quem chega agora, somando os serviços; serviço sem saída pesa contra. */
const escolhas = (n: Negocio, ocupados: Ocupado[], agora: Instante, dia: Dia) =>
  n.servicos.reduce((soma, s) => {
    const k = sugerir(horariosLivres(n, ocupados, agora, dia, s.minutos), [], s.minutos, 4).length
    return soma + Math.min(3, k) - (k < (s.minutos > 100 ? 1 : 2) ? 6 : 0)
  }, 0)

/** Metade do dia sem ninguém, ou dia feito só de serviço de quinze minutos, não parece agenda de verdade. */
function buraco(m: Marcacao[], t: Turno) {
  const meio = (t.abre + t.fecha) / 2, antes = m.filter((x) => minutoDe(x.inicio) < meio).length
  return (antes ? 0 : 2) + (m.length > antes ? 0 : 2) + m.filter((x) => x.duracao < 30).length / 2
}

export function semear(id: NegocioId, agora: Instante): { marcacoes: Marcacao[]; bloqueios: Bloqueio[] } {
  const n = NEGOCIOS[id], hoje = diaDe(agora), marcacoes: Marcacao[] = [], bloqueios: Bloqueio[] = []
  const segunda = hoje - ((diaDaSemana(hoje) + 6) % 7)
  let aberto = 0
  for (let dia = segunda; dia <= hoje + n.horizonte + 6; dia++) {
    const turno = turnoDoDia(n, dia)
    if (!turno) continue
    const semente = SEMENTE[id] * 1000 + (dia - segunda), indice = dia < hoje ? -1 : aberto++
    if (indice === 0) bloqueios.push({ id: 'b0', inicio: instante(dia, turno.fecha - 60), duracao: 60, motivo: 'Dentista' })
    if (indice !== 0 && indice !== 1) { marcacoes.push(...semearDia(n, dia, indice < 0 ? 0.85 : LOTACAO[indice] ?? 0.12, semente, bloqueios, indice < 0 ? 1 : 0)); continue }
    // Hoje e amanhã são os dias de que todo mundo fala: entre alguns sorteios, fica o que deixa movimento e ainda dá escolha.
    let melhor: Marcacao[] = [], nota = -Infinity
    for (let k = 0; k < 60; k++) {
      const m = semearDia(n, dia, LOTACAO[indice]!, semente + k * 100, bloqueios, 0.7)
      const vaga = escolhas(n, [...m, ...bloqueios], agora, dia), cheio = m.reduce((x, y) => x + y.duracao, 0) / (turno.fecha - turno.abre)
      const x = vaga + (cheio > 0.36 && cheio < 0.6 ? 2 : 0) - (m.length < 2 ? 6 : 0) - buraco(m, turno) * 2
      if (x > nota) { nota = x; melhor = m }
    }
    marcacoes.push(...melhor)
  }
  return { marcacoes, bloqueios }
}

/** O primeiro dia, a partir de hoje, em que o negócio abre e abre também no seguinte: "amanhã" sempre tem o que mostrar. */
export function comecoDaCena(n: Negocio, hoje: Dia): Instante {
  let dia = hoje
  while (!turnoDoDia(n, dia) || !turnoDoDia(n, dia + 1)) dia++
  return instante(dia, 10 * 60 + 12)
}

export const doDia = <T extends Ocupado>(lista: readonly T[], dia: Dia) => lista.filter((o) => diaDe(o.inicio) === dia).sort((a, b) => a.inicio - b.inicio)
export const semChoque = (ocupados: readonly Ocupado[]) => ocupados.every((a, i) => ocupados.slice(i + 1).every((b) => !bate(a, b.inicio, b.duracao)))
export { CHEIO as DIA_CHEIO }
