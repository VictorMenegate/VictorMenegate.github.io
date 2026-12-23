import { projeto, regiaoDe } from './projetos.ts'
import { escreverRota } from './rota.ts'
import { pincelada, semear } from './tinta.ts'

/** A prévia: uma foto da tela do projeto colada ao lado do planeta. No mouse acompanha o ponteiro; no toque aparece ao segurar e fica até tocar fora. */
const el = document.getElementById('previa') as HTMLAnchorElement
const pilha = el.querySelector<HTMLElement>('.previa-fotos')!, fala = el.querySelector('p')!
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
let id: string | null = null, espera = 0, troca = 0, aberta = false, lado = 0, tam: { w: number; h: number } | null = null
export const previaDe = () => id

function abre() {
  aberta = true; lado = 0; tam = null; el.classList.add('vista')
  const fotos = [...pilha.children]; let i = 0
  clearInterval(troca)
  if (!parado && fotos.length > 1) troca = window.setInterval(() => { for (const f of fotos) f.className = ''; fotos[i].className = 'atras'; i = (i + 1) % fotos.length; fotos[i].className = 'na-frente' }, 1700)
}

export function mostrarPrevia(novo: string, toque = false) {
  el.classList.toggle('toque', toque)
  if (novo === id) return
  id = novo; tam = null
  const p = projeto(novo)!
  el.href = escreverRota({ tela: 'projeto', id: novo }); el.tabIndex = -1; fala.textContent = p.faz
  el.style.setProperty('--fita', pincelada(regiaoDe(p).cor, 120, 30, semear(novo) + 7, 0.75))
  el.style.setProperty('--torto', `${(semear(novo) % 2 ? 1 : -1) * (.5 + semear(novo) % 5 / 10)}deg`)
  pilha.replaceChildren(...p.telas.map((t, i) => { const f = new Image(1360, 860); f.src = `/telas/${novo}/${t}.webp`; f.alt = ''; f.decoding = 'async'; f.className = i ? '' : 'na-frente'; return f }))
  clearTimeout(espera); clearInterval(troca)
  const primeira = pilha.firstElementChild as HTMLImageElement, atual = novo
  // de um planeta para o vizinho a troca é na hora; vindo do vazio, um respiro para não piscar no caminho do ponteiro
  espera = window.setTimeout(() => primeira.decode().catch(() => {}).then(() => { if (id === atual) abre() }), aberta || toque ? 0 : 110)
}

export function esconderPrevia() {
  if (!id) return
  id = null; clearTimeout(espera); clearInterval(troca); espera = window.setTimeout(() => { aberta = false }, 160)
  el.classList.remove('vista')
}

/** encosta a foto no planeta, do lado em que cabe */
export function porPrevia(l: { x: number; y: number; raio: number }) {
  const { w, h } = tam ??= { w: el.offsetWidth, h: el.offsetHeight }, m = 14, vao = 22, W = innerWidth, H = innerHeight
  let x: number, y: number
  if (W <= 760) {
    x = Math.max(m, Math.min(W - w - m, l.x - w / 2)); const cima = l.y - l.raio - vao - h
    y = cima >= m ? cima : Math.min(H - h - m, l.y + l.raio + 46)
    el.style.transformOrigin = `${l.x - x}px ${cima >= m ? '100%' : '0%'}`
  } else {
    // o lado escolhido fica até a prévia fechar, para a foto não pular com a paralaxe
    if (!lado) lado = l.x + l.raio + vao + w + m <= W ? 1 : -1
    x = lado > 0 ? l.x + l.raio + vao : l.x - l.raio - vao - w; x = Math.max(m, Math.min(W - w - m, x))
    y = Math.max(m + 48, Math.min(H - h - m, l.y - h * .5)); el.style.transformOrigin = lado > 0 ? '0% 50%' : '100% 50%'
  }
  el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
}
