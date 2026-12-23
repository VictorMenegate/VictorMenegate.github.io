import { notificar } from './avisos.ts'
import { animar, fim, h, texto } from './dom.ts'
import { tela } from './nucleo.ts'
import borrado from './imagens/papel-desfocado.webp'

// Os dois utilitários da barra: recortar a tela e pegar uma cor.

export async function copiar(t: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(t)
    return true
  } catch {
    return false
  }
}

/** Cobre a tela, entrega os movimentos do ponteiro e some no fim. Esc cancela. */
function modoMira(classe: string, ao: { mover?: (x: number, y: number) => void; desce?: (x: number, y: number) => void; sobe: (x: number, y: number) => void }, filho?: Node): () => void {
  const e = h('div', { class: `mira ${classe}` }, filho ?? null)
  const sair = () => { e.remove(); removeEventListener('keydown', tecla, true) }
  const tecla = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); sair() } }
  e.addEventListener('pointerdown', (ev) => { e.setPointerCapture(ev.pointerId); ao.desce?.(ev.clientX, ev.clientY) })
  e.addEventListener('pointermove', (ev) => ao.mover?.(ev.clientX, ev.clientY))
  e.addEventListener('pointerup', (ev) => { const { clientX: x, clientY: y } = ev; sair(); ao.sobe(x, y) })
  addEventListener('keydown', tecla, true)
  document.body.append(e)
  return sair
}

export function recortar(): void {
  const caixa = h('div', { class: 'mira-caixa', hidden: true }, h('span', null))
  const rotulo = caixa.firstElementChild as HTMLElement
  let x0 = 0
  let y0 = 0
  let preso = false
  modoMira('recorte', {
    desce(x, y) { x0 = x; y0 = y; preso = true },
    mover(x, y) {
      if (!preso) return
      const l = Math.abs(x - x0)
      const a = Math.abs(y - y0)
      caixa.hidden = false
      caixa.style.cssText = `left:${Math.min(x, x0)}px;top:${Math.min(y, y0)}px;width:${l}px;height:${a}px`
      texto(rotulo, `${Math.round(l)} × ${Math.round(a)}`)
    },
    sobe(x, y) {
      const l = Math.round(Math.abs(x - x0))
      const a = Math.round(Math.abs(y - y0))
      if (l < 8 || a < 8) return
      const flash = h('div', { class: 'mira-flash', style: `left:${Math.min(x, x0)}px;top:${Math.min(y, y0)}px;width:${l}px;height:${a}px` })
      document.body.append(flash)
      void fim(animar(flash, [{ opacity: 0.85 }, { opacity: 0 }], 380, 'ease-out', { fill: 'both' })).then(() => flash.remove())
      notificar({ titulo: `Recorte de ${l} × ${a}`, texto: 'No projeto, vai para a área de transferência.', simbolo: 'screenshot_region' })
    },
  }, caixa)
}

// Cor --------------------------------------------------------------------------------------------

const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
let pixels: { dados: Uint8ClampedArray; l: number; a: number } | null = null

async function lerPapel(): Promise<void> {
  if (pixels) return
  const img = new Image()
  img.src = borrado
  await img.decode()
  const c = h('canvas', { width: img.naturalWidth, height: img.naturalHeight })
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return
  g.drawImage(img, 0, 0)
  pixels = { dados: g.getImageData(0, 0, c.width, c.height).data, l: c.width, a: c.height }
}

/** A cor de fundo que está debaixo do ponteiro; sem nenhuma, a do papel de parede. */
function corEm(x: number, y: number): string {
  for (const e of document.elementsFromPoint(x, y)) {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(getComputedStyle(e).backgroundColor)
    if (m && (m[4] === undefined || Number(m[4]) > 0.6) && !e.closest('.mira')) return hex(Number(m[1]), Number(m[2]), Number(m[3]))
  }
  if (!pixels) return '#0e3f6e'
  const px = Math.min(pixels.l - 1, Math.floor((x / tela.l) * pixels.l))
  const py = Math.min(pixels.a - 1, Math.floor((y / tela.a) * pixels.a))
  const i = (py * pixels.l + px) * 4
  return hex(pixels.dados[i] ?? 0, pixels.dados[i + 1] ?? 0, pixels.dados[i + 2] ?? 0)
}

interface ContaGotas { open(): Promise<{ sRGBHex: string }> }

export async function escolherCor(): Promise<void> {
  const Nativo = (window as unknown as { EyeDropper?: new () => ContaGotas }).EyeDropper
  if (Nativo && !tela.toque) {
    const t0 = performance.now()
    try {
      pronta((await new Nativo().open()).sRGBHex)
      return
    } catch {
      // Esc cancela de verdade. Recusa na mesma hora quer dizer que o navegador não deixa: usa a mira própria.
      if (performance.now() - t0 > 250) return
    }
  }
  await lerPapel().catch(() => undefined)
  const gota = h('div', { class: 'mira-cor', hidden: true }, h('i', null), h('span', null))
  modoMira('cor', {
    mover(x, y) {
      const c = corEm(x, y)
      gota.hidden = false
      gota.style.transform = `translate(${Math.min(x + 16, tela.l - 120)}px, ${Math.min(y + 16, tela.a - 50)}px)`
      ;(gota.firstElementChild as HTMLElement).style.background = c
      texto(gota.lastElementChild as HTMLElement, c)
    },
    sobe: (x, y) => pronta(corEm(x, y)),
  }, gota)
}

function pronta(c: string): void {
  void copiar(c).then((ok) => notificar({ titulo: c, texto: ok ? 'Cor copiada.' : 'A cor escolhida.', cor: c }))
}
