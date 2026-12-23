import { arrumar, caixa, focar, irParaArea, lugares, maximizar, porId, puxar, trocar, type Janela } from './janelas.ts'
import { avisar, estado, tela } from './nucleo.ts'

// Arrastar a janela pela barra de título e, no toque, deslizar para o lado para trocar de área.

const janelaDe = (t: EventTarget | null): Janela | undefined => {
  const e = (t as Element | null)?.closest?.('.janela[data-id]')
  return e ? porId(Number(e.getAttribute('data-id'))) : undefined
}
const ehControle = (t: EventTarget | null): boolean => !!(t as Element | null)?.closest?.('button, input, textarea, select, a, label, [role=menu]')

interface Arrasto { j: Janela; x0: number; y0: number; id: number; andou: boolean; alvo: Janela | null }
interface Deslize { x0: number; y0: number; id: number; t0: number; preso: boolean; dx: number }
let arrasto: Arrasto | null = null
let deslize: Deslize | null = null

/** Avisa quando a pessoa mexe em algo antes de a interface ligar sozinha. */
let aoMexer = (): void => {}
export const quandoMexer = (f: () => void): void => { aoMexer = f }

caixa.addEventListener('pointerdown', (e) => {
  const j = janelaDe(e.target)
  if (!j) return
  // No celular o foco muda o tamanho das janelas: espera o clique, para o alvo não fugir do dedo.
  if (!tela.celular || estado.modo === 'comum') focar(j, false)
  if (estado.modo === 'comum') aoMexer()
  if (e.button !== 0 || ehControle(e.target) || !(e.target as Element).closest('[data-alca]') || j.cheia) return
  arrasto = { j, x0: e.clientX, y0: e.clientY, id: e.pointerId, andou: false, alvo: null }
})

caixa.addEventListener('click', (e) => {
  const j = janelaDe(e.target)
  if (j && tela.celular && estado.modo === 'ligada') focar(j, false)
}, true)

caixa.addEventListener('dblclick', (e) => {
  const j = janelaDe(e.target)
  if (j && (e.target as Element).closest('[data-alca]') && !ehControle(e.target)) maximizar(j)
})

addEventListener('pointerdown', (e) => {
  if (estado.modo !== 'ligada' || deslize) return
  const t = e.target as Element
  const noFundo = t.closest('#fundo')
  if (e.pointerType === 'mouse' && !noFundo) return
  if (!noFundo && !t.closest('#janelas')) return
  if (t.closest('input[type=range]')) return
  deslize = { x0: e.clientX, y0: e.clientY, id: e.pointerId, t0: e.timeStamp, preso: false, dx: 0 }
})

addEventListener('pointermove', (e) => {
  if (deslize?.id === e.pointerId && !arrasto?.andou) {
    const dx = e.clientX - deslize.x0
    const dy = e.clientY - deslize.y0
    if (!deslize.preso) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) deslize = null
      else if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) { deslize.preso = true; arrasto = null }
    }
    if (deslize?.preso) {
      // Nas pontas (antes da 1 e depois da 5) o dedo sente resistência.
      const ponta = (dx > 0 && estado.area === 0) || (dx < 0 && estado.area === 4)
      deslize.dx = ponta ? dx * 0.22 : dx
      puxar(deslize.dx)
      return
    }
  }
  if (arrasto?.id !== e.pointerId) return
  const a = arrasto
  const dx = e.clientX - a.x0
  const dy = e.clientY - a.y0
  if (!a.andou) {
    if (Math.hypot(dx, dy) < 6) return
    if (tela.celular && estado.modo === 'ligada' && Math.abs(dy) <= Math.abs(dx)) return
    a.andou = true
    a.j.flip?.cancel()
    a.j.el.classList.add('arrastando')
    a.j.el.setPointerCapture(e.pointerId)
  }
  a.j.el.style.transform = estado.modo === 'comum' ? `translate(${dx}px, ${dy}px)` : `translate(${tela.celular ? 0 : dx}px, ${dy}px)`
  if (estado.modo !== 'ligada') return
  let alvo: Janela | null = null
  for (const [j, r] of lugares(estado.area)) if (j !== a.j && e.clientX >= r.x && e.clientX <= r.x + r.l && e.clientY >= r.y && e.clientY <= r.y + r.a) alvo = j
  if (alvo !== a.alvo) {
    a.alvo?.el.classList.remove('alvo')
    alvo?.el.classList.add('alvo')
    a.alvo = alvo
  }
})

const soltar = (e: PointerEvent): void => {
  if (deslize?.id === e.pointerId) {
    const d = deslize
    deslize = null
    if (d.preso) {
      const v = d.dx / Math.max(1, e.timeStamp - d.t0)
      const passa = Math.abs(d.dx) > tela.l * 0.28 || Math.abs(v) > 0.45
      irParaArea(estado.area + (passa && e.type === 'pointerup' ? (d.dx < 0 ? 1 : -1) : 0), 300)
      // O dedo que deslizou não pode virar clique no botão que estava embaixo.
      const engole = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
      addEventListener('click', engole, { capture: true, once: true })
      setTimeout(() => removeEventListener('click', engole, true), 60)
    }
  }
  if (arrasto?.id !== e.pointerId) return
  const a = arrasto
  arrasto = null
  if (!a.andou) return
  a.j.el.classList.remove('arrastando')
  a.alvo?.el.classList.remove('alvo')
  if (estado.modo === 'comum') {
    a.j.solta.x += e.clientX - a.x0
    a.j.solta.y = Math.max(0, a.j.solta.y + e.clientY - a.y0)
    a.j.mexida = true
    arrumar({ duracao: 160 })
    return
  }
  if (a.alvo && e.type === 'pointerup') trocar(a.j, a.alvo)
  arrumar()
  avisar('janelas')
}
addEventListener('pointerup', soltar)
addEventListener('pointercancel', soltar)
