import { acoes } from './acoes.ts'
import { CURVA, animar, fim, h, painel, simb, texto } from './dom.ts'
import { abrir } from './janelas.ts'
import { estado } from './nucleo.ts'
import { dataLonga, hora } from './relogio.ts'
import type { Simbolo } from './simbolos.ts'

// A tela de sessão com os oito botões, e o que cada um faz neste exemplo.

type Pos = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
const OPCOES: [Simbolo, string, () => void][] = [
  ['lock', 'Bloquear', () => bloquear()],
  ['dark_mode', 'Dormir', () => apagar('Clique ou aperte uma tecla para acordar')],
  ['logout', 'Sair (Logout)', () => acoes.desligar()],
  ['browse_activity', 'Gerenciador de Tarefas', () => { abrir('tarefas') }],
  ['downloading', 'Hibernar', () => apagar('Hibernando. Clique para voltar de onde parou')],
  ['power_settings_new', 'Desligar', () => apagar('Desligado. Clique para ligar de novo', true)],
  ['restart_alt', 'Reiniciar', () => reiniciar()],
  ['settings_applications', 'Reiniciar na BIOS/Firmware', () => bios()],
]

let em: Pos = 0
const legenda = h('p', { class: 's-legenda' })
const botoes = OPCOES.map(([s, n], i) => h('button', { type: 'button', class: 's-b', 'aria-label': n, onclick: () => usar(i), onpointermove: () => { if (em !== i) escolher(i) }, onfocus: () => escolher(i) }, simb(s, 45)))
const conteudo = h('div', { class: 's-caixa' }, h('h2', null, 'Sessão'), h('p', null, h('span', { class: 's-tecla' }, 'Setas para navegar, Enter para selecionar'), h('span', { class: 's-tecla' }, 'Esc ou clique fora para cancelar'), h('span', { class: 's-toque' }, 'Toque fora para cancelar')), h('div', { class: 's-grade' }, botoes), legenda)
export const sessao = h('div', { id: 'sessao', role: 'dialog', 'aria-label': 'Sessão', 'aria-modal': 'true' }, conteudo)
const p = painel(sessao, { opacity: 0 }, { entra: 200, sai: 160, curvaEntra: CURVA.efeito })
export const sessaoAberta = p.aberto

function escolher(i: number): void {
  em = i as Pos
  botoes.forEach((b, n) => b.classList.toggle('sim', n === i))
  texto(legenda, OPCOES[i]![1])
}
function usar(i: number): void {
  fecharSessao()
  OPCOES[i]![2]()
}
export function abrirSessao(): void {
  if (p.aberto() || estado.modo !== 'ligada') return
  p.abrir()
  animar(conteudo, [{ transform: 'scale(.95)' }, { transform: 'none' }], 300, CURVA.entra)
  escolher(0)
  botoes[0]!.focus({ preventScroll: true })
}
export function fecharSessao(): void { p.fechar() }
acoes.sessao = () => { if (p.aberto()) fecharSessao(); else abrirSessao() }

sessao.addEventListener('pointerdown', (e) => { if (e.target === sessao || e.target === conteudo) fecharSessao() })
sessao.addEventListener('keydown', (e) => {
  const passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]
  if (passo === undefined) return
  e.preventDefault()
  e.stopPropagation()
  const n = em + passo
  if (n >= 0 && n < 8) botoes[n]!.focus()
})

// O que vem depois do botão ------------------------------------------------------------------------

/** Cobre a tela inteira e só sai com clique ou tecla. */
function cobrir(classe: string, conteudoCobre: Node[], sair?: () => void): HTMLElement {
  const e = h('div', { class: `cobre ${classe}`, role: 'button', tabIndex: 0, 'aria-label': 'Voltar' }, conteudoCobre)
  let foi = false
  const volta = (ev: Event) => {
    ev.preventDefault()
    ev.stopPropagation()
    if (foi || performance.now() - desde < 350) return
    foi = true
    removeEventListener('keydown', volta, true)
    sair?.()
    void fim(animar(e, [{ opacity: 1 }, { opacity: 0 }], 260, 'ease-out', { fill: 'both' })).then(() => e.remove())
  }
  const desde = performance.now()
  e.addEventListener('click', volta)
  addEventListener('keydown', volta, true)
  document.body.append(e)
  e.focus({ preventScroll: true })
  animar(e, [{ opacity: 0 }, { opacity: 1 }], 320, 'ease-out')
  return e
}

export function bloquear(): void {
  cobrir('trava', [h('strong', null, hora()), h('span', null, dataLonga()), h('p', null, simb('lock', 18), 'Clique ou aperte uma tecla para entrar')])
}
acoes.bloquear = bloquear

function apagar(t: string, desligando = false): void {
  if (desligando) acoes.desligar()
  cobrir('breu', [h('p', null, t)], desligando ? () => setTimeout(() => acoes.ligar(), 900) : undefined)
}

function reiniciar(): void {
  acoes.desligar()
  const e = h('div', { class: 'cobre breu' }, h('i', { class: 'giro' }), h('p', null, 'Reiniciando'))
  document.body.append(e)
  animar(e, [{ opacity: 0 }, { opacity: 1 }], 260, 'ease-out')
  setTimeout(() => {
    void fim(animar(e, [{ opacity: 1 }, { opacity: 0 }], 320, 'ease-out', { fill: 'both' })).then(() => e.remove())
    setTimeout(() => acoes.ligar(), 900)
  }, 1500)
}

function bios(): void {
  cobrir('firmware', [h('div', null, h('b', null, 'Firmware de brincadeira'), h('span', null, 'Memória .......... 16 GB'), h('span', null, 'Processador ...... 8 núcleos'), h('span', null, 'Disco ............ em ordem'), h('span', null, ' '), h('span', null, 'Nada para configurar por aqui.'), h('span', null, 'Aperte qualquer tecla para voltar.'))])
}
