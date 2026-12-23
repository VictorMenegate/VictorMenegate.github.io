import { dois } from './dom.ts'
import { avisar, estado } from './nucleo.ts'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export const hora = (d = new Date()): string => estado.h24 ? `${dois(d.getHours())}:${dois(d.getMinutes())}` : `${d.getHours() % 12 || 12}:${dois(d.getMinutes())} ${d.getHours() < 12 ? 'am' : 'pm'}`
export const dataCurta = (d = new Date()): string => `${DIAS[d.getDay()]}, ${dois(d.getDate())}/${dois(d.getMonth() + 1)}`
export const dataLonga = (d = new Date()): string => {
  const t = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Avisa na virada de cada minuto, sem um relógio batendo à toa. */
function agendar(): void {
  setTimeout(() => { avisar('relogio'); agendar() }, 60_050 - (Date.now() % 60_000))
}
agendar()
document.addEventListener('visibilitychange', () => { if (!document.hidden) avisar('relogio') })
