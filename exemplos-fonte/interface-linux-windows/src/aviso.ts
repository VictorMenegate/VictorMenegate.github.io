import { CURVA, h, painel, simb, texto, trocarSimb } from './dom.ts'
import type { Simbolo } from './simbolos.ts'

// O aviso na tela: a pílula que desce da barra quando o volume ou o brilho muda.

const ic = simb('volume_up', 24)
const nome = h('span', null)
const valor = h('span', null)
const cheio = h('i', null)
const resto = h('i', null)
const e = h('div', { id: 'aviso', role: 'status' }, ic, h('div', null, h('p', null, nome, valor), h('div', { class: 'av-trilho', 'aria-hidden': 'true' }, cheio, resto)))
const p = painel(e, { opacity: 0, transform: 'translate(-50%, -14px) scale(.95)' }, { entra: 220, sai: 180, curvaEntra: CURVA.entra })
let some = 0

export const avisoTela = e

export function mostrarAviso(s: Simbolo, n: string, v: number): void {
  trocarSimb(ic, s)
  texto(nome, n)
  texto(valor, String(v))
  e.style.setProperty('--v', String(v / 100))
  p.abrir()
  clearTimeout(some)
  some = window.setTimeout(p.fechar, 1000)
}
