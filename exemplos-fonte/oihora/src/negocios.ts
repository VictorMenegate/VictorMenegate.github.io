import { diaDaSemana, type Dia, feriado } from './tempo.ts'

export type Servico = { id: string; nome: string; minutos: number; preco: number; termos: RegExp }
export type Pausa = { de: number; ate: number; nome: string }
export type Turno = { abre: number; fecha: number }
export type NegocioId = 'barbearia' | 'unhas' | 'violao'

export type Negocio = {
  id: NegocioId
  aba: string
  nome: string
  profissional: string
  /** "o" ou "a", para dizer "o Nico" e "a Lila". */
  artigo: 'o' | 'a'
  sigla: string
  /** A caneta marca-texto deste negócio. */
  cor: string
  atendimento: string
  cliente: string
  servicos: Servico[]
  /** Por dia da semana, de domingo (0) a sábado (6). Sem turno, não atende. */
  expediente: (Turno | null)[]
  pausa: Pausa | null
  /** Os horários oferecidos começam sempre num múltiplo disto. */
  passo: number
  /** Quanto antes o cliente precisa pedir para marcar sozinho. */
  antecedencia: number
  /** Até quanto antes o cliente muda ou cancela sozinho. */
  prazoParaMudar: number
  /** A que horas, na véspera, sai o lembrete. */
  lembrete: number
  /** Quantos dias para a frente a agenda fica aberta. */
  horizonte: number
  endereco: string
  pagamento: string
  frases: string[]
}

const h = (hora: number, minuto = 0) => hora * 60 + minuto

const barbearia: Negocio = {
  id: 'barbearia', aba: 'Barbearia', nome: 'Barbearia do Nico', profissional: 'Nico', artigo: 'o', sigla: 'Ni', cor: '#d8ff3d',
  atendimento: 'horário', cliente: 'cliente',
  servicos: [
    { id: 'corte', nome: 'Corte', minutos: 45, preco: 50, termos: /\b(cort\w*|cabel\w*|maquina|degrade|tesoura)\b/ },
    { id: 'barba', nome: 'Barba', minutos: 30, preco: 35, termos: /\b(barba\w*|navalha)\b/ },
    { id: 'corte-barba', nome: 'Corte e barba', minutos: 75, preco: 78, termos: /\b(combo|completo|(cort\w*|cabel\w*) (e|com|mais) (a )?barba|barba (e|com|mais) (o )?(cort\w*|cabel\w*))\b/ },
    { id: 'sobrancelha', nome: 'Sobrancelha', minutos: 15, preco: 20, termos: /\bsobrancelhas?\b/ },
  ],
  expediente: [null, null, { abre: h(9), fecha: h(19) }, { abre: h(9), fecha: h(19) }, { abre: h(9), fecha: h(19) }, { abre: h(9), fecha: h(19) }, { abre: h(8), fecha: h(16) }],
  pausa: { de: h(12), ate: h(13), nome: 'almoço' },
  passo: 15, antecedencia: 60, prazoParaMudar: 120, lembrete: h(18), horizonte: 21,
  endereco: 'Rua das Amoreiras, 48, ao lado da praça.', pagamento: 'Pix, cartão ou dinheiro, no dia.',
  frases: ['Oi, queria cortar o cabelo amanhã', 'tem horário hoje de tarde?', 'quanto custa a barba?'],
}

const unhas: Negocio = {
  id: 'unhas', aba: 'Unhas', nome: 'Ateliê da Lila', profissional: 'Lila', artigo: 'a', sigla: 'Li', cor: '#ff9ecf',
  atendimento: 'horário', cliente: 'cliente',
  servicos: [
    { id: 'manicure', nome: 'Manicure', minutos: 40, preco: 38, termos: /\b(manicure|maos?|unhas?)\b/ },
    { id: 'pedicure', nome: 'Pedicure', minutos: 50, preco: 45, termos: /\b(pedicure|pes?|unhas? do pe)\b/ },
    { id: 'pe-e-mao', nome: 'Pé e mão', minutos: 90, preco: 78, termos: /\b(pes? e (as )?maos?|maos? e (os )?pes?|manicure e pedicure|pedicure e manicure)\b/ },
    { id: 'gel', nome: 'Alongamento em gel', minutos: 120, preco: 160, termos: /\b(gel|along\w*|fibra|postica)\b/ },
  ],
  expediente: [null, { abre: h(10), fecha: h(19) }, { abre: h(10), fecha: h(19) }, { abre: h(10), fecha: h(19) }, { abre: h(10), fecha: h(19) }, { abre: h(10), fecha: h(19) }, { abre: h(9), fecha: h(14) }],
  pausa: { de: h(13), ate: h(14), nome: 'almoço' },
  passo: 10, antecedencia: 120, prazoParaMudar: 180, lembrete: h(17), horizonte: 21,
  endereco: 'Rua do Coreto, 210, sala 3.', pagamento: 'Pix ou cartão. Gel, metade na hora de marcar.',
  frases: ['quero fazer pé e mão amanhã', 'tem horário hoje de tarde?', 'quanto fica o gel?'],
}

const violao: Negocio = {
  id: 'violao', aba: 'Violão', nome: 'Aulas do Téo', profissional: 'Téo', artigo: 'o', sigla: 'Té', cor: '#7fd6ff',
  atendimento: 'aula', cliente: 'aluno',
  servicos: [
    { id: 'aula-1h', nome: 'Aula de 1 hora', minutos: 60, preco: 90, termos: /\b(aulas? de (1|uma) hora|(1|uma) hora de aula|aulas?|violao|tocar)\b/ },
    { id: 'aula-30', nome: 'Aula de 30 min', minutos: 30, preco: 50, termos: /\b((aulas? de )?(30 ?min\w*|meia hora)( de aula)?|aula curta)\b/ },
    { id: 'experimental', nome: 'Aula de teste', minutos: 30, preco: 0, termos: /\b((aulas? )?(experimenta\w*|teste|gratis|gratuita)|primeira aula|sem custo|nunca toquei|comecar do zero)\b/ },
  ],
  expediente: [null, { abre: h(13), fecha: h(21) }, { abre: h(13), fecha: h(21) }, { abre: h(13), fecha: h(21) }, { abre: h(13), fecha: h(21) }, { abre: h(13), fecha: h(18) }, { abre: h(9), fecha: h(13) }],
  pausa: { de: h(18), ate: h(18, 30), nome: 'lanche' },
  passo: 30, antecedencia: 180, prazoParaMudar: 240, lembrete: h(19), horizonte: 21,
  endereco: 'Rua da Estação, 12, casa dos fundos.', pagamento: 'Pix, no dia ou no começo do mês.',
  frases: ['tem aula amanhã?', 'nunca toquei, dá para fazer uma aula teste?', 'quanto custa a aula?'],
}

export const NEGOCIOS: Record<NegocioId, Negocio> = { barbearia, unhas, violao }
export const ORDEM: NegocioId[] = ['barbearia', 'unhas', 'violao']

/** O turno do dia, já descontando feriado. */
export function turnoDoDia(n: Negocio, dia: Dia): Turno | null {
  return feriado(dia) ? null : n.expediente[diaDaSemana(dia)] ?? null
}
/** A pausa só conta quando cai dentro do turno: no sábado curto ninguém para para almoçar. */
export function pausaDoDia(n: Negocio, dia: Dia): Pausa | null {
  const t = turnoDoDia(n, dia)
  if (!t || !n.pausa || diaDaSemana(dia) === 6) return null
  return n.pausa.de >= t.abre && n.pausa.ate <= t.fecha ? n.pausa : null
}
/** Do primeiro ao último minuto em que o negócio abre na semana: é a altura da régua da agenda. */
export function reguaDoNegocio(n: Negocio): Turno {
  const turnos = n.expediente.filter((t) => t !== null)
  return { abre: Math.min(...turnos.map((t) => t.abre)), fecha: Math.max(...turnos.map((t) => t.fecha)) }
}
export const servicoDe = (n: Negocio, id: string) => n.servicos.find((s) => s.id === id)!
export const precoFalado = (reais: number) => (reais ? `R$ ${reais}` : 'sem custo')
export const comArtigo = (n: Negocio) => `${n.artigo} ${n.profissional}`
export const deQuem = (n: Negocio) => `d${n.artigo} ${n.profissional}`
export const paraQuem = (n: Negocio) => `${n.artigo === 'o' ? 'ao' : 'à'} ${n.profissional}`
