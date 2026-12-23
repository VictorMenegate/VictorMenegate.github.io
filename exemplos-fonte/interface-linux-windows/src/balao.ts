import { CURVA, h, limitar, painel } from './dom.ts'
import { alturaBarra } from './janelas.ts'
import { tela } from './nucleo.ts'
import { alinharVidro } from './vidro.ts'

// Os cartões que descem da barra e as dicas curtas ao parar o cursor.

export const andar = h('div', { id: 'baloes' })
const abertos = new Set<() => void>()
const passageiros = new Set<() => void>()

/** Cartão preso a um pedaço da barra. "passar" abre ao parar o cursor; "clicar" abre e fecha no clique. */
export function balao(ancora: HTMLElement, conteudo: HTMLElement, op: { modo: 'passar' | 'clicar'; classe?: string; aoAbrir?: () => void }) {
  const e = h('div', { class: `balao vidro ${op.classe ?? ''}` }, conteudo)
  const p = painel(e, { opacity: 0, transform: 'translateY(-8px) scale(.96)' }, { entra: 260, sai: 130, curvaEntra: CURVA.entra })
  let espera = 0
  andar.append(e)

  function posicionar(): void {
    const r = ancora.getBoundingClientRect()
    const l = e.offsetWidth
    e.style.left = `${limitar(r.x + r.width / 2 - l / 2, 8, tela.l - l - 8)}px`
    e.style.top = `${alturaBarra() + 6}px`
    alinharVidro(e)
  }
  const fechar = () => { clearTimeout(espera); abertos.delete(fechar); p.fechar(); removeEventListener('pointerdown', fora, true) }
  const fora = (ev: Event) => { const t = ev.target as Node; if (!e.contains(t) && !ancora.contains(t)) fechar() }
  const abrir = () => {
    if (p.aberto()) return
    for (const f of [...abertos]) f()
    op.aoAbrir?.()
    p.abrir()
    posicionar()
    abertos.add(fechar)
    addEventListener('pointerdown', fora, true)
  }
  if (op.modo === 'passar') {
    passageiros.add(fechar)
    ancora.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { clearTimeout(espera); espera = window.setTimeout(abrir, 220) } })
    ancora.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') { clearTimeout(espera); espera = window.setTimeout(fechar, 90) } })
    ancora.addEventListener('click', (ev) => { if ((ev as PointerEvent).pointerType !== 'mouse') { if (p.aberto()) fechar(); else abrir() } })
  } else ancora.addEventListener('click', (ev) => { if (p.aberto()) fechar(); else abrir(); if (ev.detail) ancora.blur() })
  return { e, abrir, fechar, aberto: p.aberto, posicionar }
}

/** O aviso de volume aparece no mesmo lugar: os cartões de passar o cursor dão licença. */
export function darLicenca(): void { for (const f of passageiros) f() }

export function fecharBaloes(): boolean {
  const havia = abertos.size > 0
  for (const f of [...abertos]) f()
  return havia
}

// Dicas ------------------------------------------------------------------------------------------

const dica = h('div', { id: 'dica', role: 'tooltip', hidden: true })
andar.append(dica)
let esperaDica = 0
let donaDica: Element | null = null

function esconderDica(): void {
  clearTimeout(esperaDica)
  donaDica = null
  dica.hidden = true
}

addEventListener('pointermove', (ev) => {
  if (ev.pointerType !== 'mouse' || ev.buttons) return
  const a = (ev.target as Element).closest?.('[data-dica]') ?? null
  if (a === donaDica) return
  esconderDica()
  if (!a) return
  donaDica = a
  esperaDica = window.setTimeout(() => {
    if (!a.isConnected) return
    dica.textContent = a.getAttribute('data-dica')
    dica.hidden = false
    const r = a.getBoundingClientRect()
    const abaixo = r.bottom + 34 < tela.a
    dica.style.left = `${limitar(r.x + r.width / 2 - dica.offsetWidth / 2, 6, tela.l - dica.offsetWidth - 6)}px`
    dica.style.top = `${abaixo ? r.bottom + 7 : r.top - dica.offsetHeight - 7}px`
  }, 480)
})
addEventListener('pointerdown', esconderDica, true)
document.documentElement.addEventListener('pointerleave', esconderDica)
