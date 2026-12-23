import { tela } from './nucleo.ts'

// O vidro do projeto não desfoca o que está atrás: ele mostra o papel de parede já desfocado, uma vez só,
// recortado no lugar certo da tela. Aqui é igual, com uma imagem pequena esticada.

const PAPEL = { l: 1920, a: 1200 }
const raiz = document.documentElement

/** Refaz as contas de "cover" para o papel e o vidro casarem ponto a ponto. */
export function medirPapel(): void {
  const e = Math.max(tela.l / PAPEL.l, tela.a / PAPEL.a)
  const l = PAPEL.l * e
  const a = PAPEL.a * e
  raiz.style.setProperty('--papel-l', `${l}px`)
  raiz.style.setProperty('--papel-a', `${a}px`)
  raiz.style.setProperty('--papel-x', `${(tela.l - l) / 2}px`)
  raiz.style.setProperty('--papel-y', `${(tela.a - a) / 2}px`)
}

/** Alinha o fundo de um painel com o lugar dele na tela (medido sem as animações). */
export function alinharVidro(e: HTMLElement): void {
  let x = 0
  let y = 0
  let n: HTMLElement | null = e
  while (n) { x += n.offsetLeft + (n === e ? 0 : n.clientLeft); y += n.offsetTop + (n === e ? 0 : n.clientTop); n = n.offsetParent as HTMLElement | null }
  e.style.setProperty('--vx', `${x}px`)
  e.style.setProperty('--vy', `${y}px`)
}
