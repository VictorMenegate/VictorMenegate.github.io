import { h } from '../dom.ts'
import { icone } from '../icones.ts'
import { fechar, maximizar, minimizar, type Janela } from '../janelas.ts'

// As partes que toda janela do Windows tem: a barra de título com a alça de arrastar e os três botões.

function risco(d: string): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', '0 0 10 10')
  s.setAttribute('aria-hidden', 'true')
  s.innerHTML = `<path d="${d}" fill="none" stroke="currentColor"/>`
  return s
}

export function botoesJanela(j: Janela): HTMLElement {
  const b = (nome: string, classe: string, d: string, f: () => void) =>
    h('button', { type: 'button', class: `wb ${classe}`, 'aria-label': nome, tabIndex: -1, onclick: f }, risco(d))
  return h('div', { class: 'wbs' },
    b('Minimizar', 'wb-min', 'M0 5.5h10', () => minimizar(j)),
    b('Maximizar', 'wb-max', 'M.5 2A1.5 1.5 0 0 1 2 .5h6A1.5 1.5 0 0 1 9.5 2v6A1.5 1.5 0 0 1 8 9.5H2A1.5 1.5 0 0 1 .5 8z', () => maximizar(j)),
    b('Fechar', 'wb-x', 'M0 0l10 10M10 0L0 10', () => fechar(j)))
}

export function barraTitulo(j: Janela, titulo: string | HTMLElement = j.titulo): HTMLElement {
  return h('header', { class: 'titulo', 'data-alca': '' }, icone(j.app, 16), h('span', { class: 'titulo-t' }, titulo), botoesJanela(j))
}

/** Menu suspenso simples dentro de uma janela. */
export interface Item { nome: string; tecla?: string; acao: () => void }

export function menu(nome: string, itens: () => Item[]): HTMLElement {
  const lista = h('div', { class: 'menu-lista', role: 'menu', hidden: true })
  const botao = h('button', { type: 'button', class: 'menu-b', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, nome)
  const caixa = h('div', { class: 'menu' }, botao, lista)
  const fecha = () => {
    lista.hidden = true
    botao.setAttribute('aria-expanded', 'false')
    removeEventListener('pointerdown', fora, true)
  }
  const fora = (e: Event) => { if (!caixa.contains(e.target as Node)) fecha() }
  // O campo de texto não perde a seleção quando o menu abre.
  caixa.addEventListener('mousedown', (e) => e.preventDefault())
  botao.addEventListener('click', () => {
    if (!lista.hidden) return fecha()
    lista.replaceChildren(...itens().map((i) => h('button', {
      type: 'button', class: 'menu-i', role: 'menuitem', onclick: () => { fecha(); i.acao() },
    }, h('span', null, i.nome), i.tecla ? h('kbd', null, i.tecla) : null)))
    lista.hidden = false
    botao.setAttribute('aria-expanded', 'true')
    addEventListener('pointerdown', fora, true)
  })
  caixa.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lista.hidden) { e.stopPropagation(); fecha() } })
  return caixa
}
