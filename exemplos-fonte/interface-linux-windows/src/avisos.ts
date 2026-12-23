import { acoes } from './acoes.ts'
import { CURVA, animar, fim, h, simb } from './dom.ts'
import { avisar, estado } from './nucleo.ts'
import { hora } from './relogio.ts'
import type { Simbolo } from './simbolos.ts'

// Notificações: aparecem no canto por alguns segundos e ficam guardadas na lateral.

export interface Aviso { id: number; titulo: string; texto: string; cor?: string | undefined; simbolo: Simbolo; quando: string }

export const guardados: Aviso[] = []
export const cantoAvisos = h('div', { id: 'avisos', 'aria-live': 'polite' })
let proximo = 1
let calado = false

/** Com a lateral aberta os avisos já estão nela: os do canto somem e os novos não aparecem. */
export function calarCanto(sim: boolean): void {
  calado = sim
  if (sim) cantoAvisos.replaceChildren()
}

export function cartaoAviso(a: Aviso, aoFechar?: () => void): HTMLElement {
  return h('article', { class: 'aviso-c' },
    a.cor ? h('span', { class: 'aviso-cor', style: `background:${a.cor}` }) : h('span', { class: 'aviso-ic' }, simb(a.simbolo, 20)),
    h('div', null, h('p', null, h('strong', null, a.titulo), h('time', null, a.quando)), a.texto ? h('span', null, a.texto) : null),
    aoFechar ? h('button', { type: 'button', class: 'bs', 'aria-label': 'Dispensar', onclick: aoFechar }, simb('close', 16)) : null)
}

export function notificar(n: { titulo: string; texto?: string; cor?: string; simbolo?: Simbolo }): void {
  const a: Aviso = { id: proximo++, titulo: n.titulo, texto: n.texto ?? '', cor: n.cor, simbolo: n.simbolo ?? 'info', quando: hora() }
  guardados.unshift(a)
  guardados.length = Math.min(guardados.length, 20)
  avisar('avisos')
  if (estado.silencio || calado) return
  let sumiu = false
  const tirar = () => {
    if (sumiu) return
    sumiu = true
    const an = animar(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(40px)' }], 200, CURVA.sai, { fill: 'both' })
    void fim(an).then(() => e.remove())
  }
  const e = cartaoAviso(a, tirar)
  cantoAvisos.append(e)
  while (cantoAvisos.children.length > 3) cantoAvisos.firstElementChild?.remove()
  animar(e, [{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }], 400, CURVA.entra)
  setTimeout(tirar, 4200)
}
acoes.notificar = notificar

export function dispensar(id?: number): void {
  if (id === undefined) guardados.length = 0
  else { const i = guardados.findIndex((x) => x.id === id); if (i >= 0) guardados.splice(i, 1) }
  avisar('avisos')
}
