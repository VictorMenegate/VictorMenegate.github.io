/**
 * Data e hora como número: um `Instante` são minutos corridos desde 1970 no relógio local do negócio, e um `Dia`
 * são os dias corridos. Assim conflito e duração viram conta de somar, sem fuso horário no meio.
 */
export type Instante = number
export type Dia = number

export const MINUTOS_DO_DIA = 1440
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const

export const diaDe = (i: Instante): Dia => Math.floor(i / MINUTOS_DO_DIA)
export const minutoDe = (i: Instante) => i - diaDe(i) * MINUTOS_DO_DIA
export const instante = (dia: Dia, minuto: number): Instante => dia * MINUTOS_DO_DIA + minuto
/** 0 é domingo, como no calendário. O dia 0 (1/1/1970) foi uma quinta. */
export const diaDaSemana = (dia: Dia) => (((dia + 4) % 7) + 7) % 7

export const diaDaData = (ano: number, mes: number, dia: number): Dia => Math.round(Date.UTC(ano, mes - 1, dia) / 86_400_000)
export function dataDoDia(dia: Dia) {
  const d = new Date(dia * 86_400_000)
  return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() }
}
/** A data existe mesmo? "31/02" não. */
export function diaValido(ano: number, mes: number, dia: number): Dia | null {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null
  const r = diaDaData(ano, mes, dia)
  return dataDoDia(r).dia === dia ? r : null
}

export const nomeDaSemana = (dia: Dia) => SEMANA[diaDaSemana(dia)]!
export const semanaCurta = (dia: Dia) => nomeDaSemana(dia).slice(0, 3)
export const mesDe = (dia: Dia) => MESES[dataDoDia(dia).mes - 1]!

const dois = (n: number) => String(n).padStart(2, '0')
/** Como se fala: 9h, 10h30. */
export function horaFalada(minuto: number) {
  const h = Math.floor(minuto / 60), m = minuto % 60
  return m ? `${h}h${dois(m)}` : `${h}h`
}
/** Como se lê no relógio: 09:00. */
export const horaDoRelogio = (minuto: number) => `${dois(Math.floor(minuto / 60))}:${dois(minuto % 60)}`

export function duracaoFalada(minutos: number) {
  const h = Math.floor(minutos / 60), m = minutos % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** hoje, amanhã, sábado, sábado 9 de janeiro: o jeito mais curto que não deixa dúvida. */
export function diaFalado(dia: Dia, hoje: Dia) {
  if (dia === hoje) return 'hoje'
  if (dia === hoje + 1) return 'amanhã'
  if (dia > hoje && dia < hoje + 7) return nomeDaSemana(dia)
  return `${nomeDaSemana(dia)}, ${dataDoDia(dia).dia} de ${mesDe(dia)}`
}
export const dataCurta = (dia: Dia) => `${dois(dataDoDia(dia).dia)}/${dois(dataDoDia(dia).mes)}`
export const dataLonga = (dia: Dia) => `${nomeDaSemana(dia)}, ${dataDoDia(dia).dia} de ${mesDe(dia)}`
export const quando = (i: Instante, hoje: Dia) => `${diaFalado(diaDe(i), hoje)}, às ${horaFalada(minutoDe(i))}`
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const FERIADOS: Record<string, string> = {
  '1-1': 'Ano Novo', '21-4': 'Tiradentes', '1-5': 'Dia do Trabalho', '7-9': 'Independência', '12-10': 'Nossa Senhora Aparecida',
  '2-11': 'Finados', '15-11': 'Proclamação da República', '20-11': 'Consciência Negra', '25-12': 'Natal',
}
const jaVistos = new Map<Dia, string | null>()
export function feriado(dia: Dia): string | null {
  let f = jaVistos.get(dia)
  if (f === undefined) {
    const d = dataDoDia(dia)
    f = FERIADOS[`${d.dia}-${d.mes}`] ?? null
    jaVistos.set(dia, f)
  }
  return f
}
