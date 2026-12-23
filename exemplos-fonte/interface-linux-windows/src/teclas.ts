import { acoes } from './acoes.ts'
import { fecharBaloes } from './balao.ts'
import { alternarMidia } from './barra.ts'
import { alternarIniciar, bVoltar, fecharIniciar } from './comum.ts'
import { h, painel, simb } from './dom.ts'
import { abrir, ativa, fechar, focarLado, focarPasso, irParaArea, mandarPara, maximizar, trocarLado } from './janelas.ts'
import { fecharLateral, lateralAberta } from './lateral.ts'
import { AREAS, avisar, estado, ouvir, tela } from './nucleo.ts'
import { ATALHOS } from './programas/navegador.ts'
import { fecharSessao, sessaoAberta } from './sessao.ts'
import { fecharVisao, visaoAberta } from './visao.ts'
import type { Lado } from './arranjo.ts'

// O teclado. A tecla Super (Meta) só chega à página em alguns sistemas, então Alt faz o mesmo papel.
// No Mac o Command é do navegador: lá vale só o Option.

const mac = /Mac|iPhone|iPad/.test(navigator.platform)
export const NOME_ALT = mac ? 'Option' : 'Alt'

const LETRAS: Record<string, () => void> = {
  KeyN: () => acoes.lateral(),
  KeyM: () => alternarMidia(),
  KeyQ: () => { const j = ativa(); if (j) fechar(j) },
  KeyD: () => { const j = ativa(); if (j) maximizar(j) },
  KeyF: () => { const j = ativa(); if (j) maximizar(j, 'tela') },
  KeyT: () => { abrir('terminal') },
  KeyE: () => { abrir('arquivos') },
  KeyW: () => { abrir('navegador') },
  KeyX: () => { abrir('notas') },
  KeyL: () => acoes.bloquear(),
}
const SETAS: Record<string, Lado> = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'cima', ArrowDown: 'baixo' }

const emCampo = (): boolean => !!document.activeElement?.matches('input:not([type=range]), textarea, [contenteditable]')

/** Devolve verdadeiro quando a combinação é da interface. */
function atalho(e: KeyboardEvent): boolean {
  const meta = e.metaKey && !mac
  const digito = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
  if (digito) {
    const n = Number(digito[1]) - 1
    if (n >= AREAS) return false
    const j = ativa()
    if ((meta && e.altKey) || e.shiftKey) { if (j) mandarPara(j, n) } else irParaArea(n)
    return true
  }
  const lado = SETAS[e.key]
  if (lado) {
    if (e.ctrlKey) { if (lado === 'esq' || lado === 'dir') irParaArea(estado.area + (lado === 'dir' ? 1 : -1)); return true }
    if (e.shiftKey) { trocarLado(lado); return true }
    if (meta) { focarLado(lado); return true }
    // Alt com seta para o lado é o voltar do navegador: fica com ele.
    if (lado === 'cima' || lado === 'baixo') { focarPasso(lado === 'baixo' ? 1 : -1); return true }
    return false
  }
  if (e.key === 'PageUp' || e.key === 'PageDown') { irParaArea(estado.area + (e.key === 'PageDown' ? 1 : -1)); return true }
  if (e.key === 'Enter') { fecharVisao(); abrir('terminal'); return true }
  if (e.key === 'Delete') { acoes.sessao(); return true }
  if (e.key === 'Backspace' && e.ctrlKey) { acoes.desligar(); return true }
  if (e.key === 'Tab' && meta) { acoes.visao(); return true }
  if (e.code === 'Slash' || e.key === '/' || e.key === '?') { acoes.atalhos(); return true }
  // No Mac, Option com letra escreve acento: dentro de um campo a letra é da pessoa.
  const f = LETRAS[e.code]
  if (!f || (mac && emCampo()) || e.ctrlKey) return false
  if (e.code !== 'KeyN' && e.code !== 'KeyM') fecharVisao()
  f()
  return true
}

let sozinha = false
let espera = 0
function largar(): void {
  sozinha = false
  clearTimeout(espera)
  if (estado.super) { estado.super = false; avisar('super') }
}

addEventListener('keydown', (e) => {
  const mod = (e.key === 'Meta' && !mac) || e.key === 'Alt'
  if (mod) {
    // Sem isto o Alt sozinho leva o foco para o menu do navegador.
    if (e.key === 'Alt') e.preventDefault()
    if (e.repeat) return
    sozinha = !e.ctrlKey && !e.shiftKey && !(e.key === 'Alt' && e.metaKey) && !(e.key === 'Meta' && e.altKey)
    clearTimeout(espera)
    espera = window.setTimeout(() => { estado.super = true; avisar('super') }, 300)
    return
  }
  sozinha = false
  if (e.defaultPrevented) return
  const comMod = (e.altKey || (e.metaKey && !mac)) && !e.getModifierState('AltGraph')
  if (comMod) {
    if (estado.modo === 'ligada' && !sessaoAberta() && atalho(e)) { e.preventDefault(); e.stopPropagation() }
    return
  }
  if (e.key === 'Escape' && escapar()) { e.preventDefault(); return }
  if (e.ctrlKey || e.metaKey || visaoAberta() || sessaoAberta() || lateralAberta() || folhaP.aberto() || emCampo()) return
  const j = ativa()
  if (!j) return
  // Quem chegou num botão pelo Tab aperta aquele botão, e não a tecla da janela.
  if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches('button') && j.el.contains(document.activeElement)) return
  j.conteudo.tecla?.(e)
})
addEventListener('keyup', (e) => {
  if (e.key !== 'Alt' && e.key !== 'Meta') return
  const so = sozinha
  largar()
  if (!so) return
  e.preventDefault()
  if (sessaoAberta() || document.querySelector('.cobre')) return
  if (estado.modo === 'ligada') { fecharLateral(); acoes.visao() } else alternarIniciar()
})
addEventListener('blur', largar)
addEventListener('pointerdown', () => { sozinha = false }, true)

function escapar(): boolean {
  if (sessaoAberta()) { fecharSessao(); return true }
  if (fecharIniciar()) return true
  if (folhaP.aberto()) { folhaP.fechar(); return true }
  if (fecharBaloes()) return true
  if (visaoAberta()) { fecharVisao(); return true }
  if (lateralAberta()) { fecharLateral(); return true }
  const j = ativa()
  if (j?.cheia === 'tela') { maximizar(j, 'tela'); return true }
  return false
}

// No celular a lateral ocupa a tela inteira: a visão geral sai de trás dela.
const abreLateral = acoes.lateral
acoes.lateral = () => { if (tela.celular) fecharVisao(); abreLateral() }

// Fileira de teclas na tela ------------------------------------------------------------------------

function tecla(caps: string[], nome: string, acao: () => void, classe = ''): HTMLButtonElement {
  return h('button', { type: 'button', class: `k ${classe}`, 'aria-label': `${caps.join(' ')}: ${nome}`, 'data-dica': nome, onclick: (e: MouseEvent) => { acao(); if (e.detail) (e.currentTarget as HTMLElement).blur() } }, caps.map((c) => h('kbd', null, c)))
}
const kArea = h('kbd', null, '2')
const bArea = h('button', { type: 'button', class: 'k', 'data-dica': 'Trocar de área', onclick: (e: MouseEvent) => { irParaArea(estado.area === 1 ? 0 : 1); if (e.detail) (e.currentTarget as HTMLElement).blur() } }, h('kbd', null, 'Super'), kArea)
ouvir(['area', 'modo'], () => {
  const n = estado.area === 1 ? 1 : 2
  kArea.textContent = String(n)
  bArea.setAttribute('aria-label', `Super ${n}: ir para a área ${n}`)
})
export const fileira = h('nav', { id: 'teclas', 'aria-label': 'Teclas da interface' },
  h('span', { class: 'k-dica' }, 'No teclado, ', h('kbd', null, NOME_ALT), ' vale por Super'),
  h('div', { class: 'k-meio' },
    tecla(['Super'], 'Visão geral', () => acoes.visao(), 'k-super'), bArea,
    tecla(['Super', 'N'], 'Lateral', () => acoes.lateral()),
    tecla(['Super', 'Enter'], 'Abrir o terminal', () => { abrir('terminal') }, 'k-largo'),
    tecla(['Super', 'Q'], 'Fechar a janela', () => LETRAS['KeyQ']!(), 'k-largo'),
    tecla(['Super', '/'], 'Todos os atalhos', () => acoes.atalhos(), 'k-largo')),
  bVoltar)

// Folha de atalhos ---------------------------------------------------------------------------------

const folha = h('div', { id: 'folha', role: 'dialog', 'aria-label': 'Atalhos' },
  h('header', null, h('h2', null, 'Atalhos'), h('p', null, `Alt vale por Super quando o sistema segura a tecla.`.replace('Alt', NOME_ALT)), h('button', { type: 'button', class: 'bs', 'aria-label': 'Fechar', onclick: () => folhaP.fechar() }, simb('close', 20))),
  h('dl', null, ATALHOS.map(([k, v]) => h('div', null, h('dt', null, k.split(' ').map((x) => /^(a|setas)$/.test(x) ? ` ${x} ` : h('kbd', null, x))), h('dd', null, v)))))
const folhaP = painel(folha, { opacity: 0, transform: 'translate(-50%, -48%) scale(.95)' }, { entra: 280, sai: 150 })
export const folhaAtalhos = folha
acoes.atalhos = () => { if (folhaP.aberto()) folhaP.fechar(); else { fecharVisao(); fecharLateral(); folhaP.abrir() } }
addEventListener('pointerdown', (e) => { const t = e.target as Element; if (folhaP.aberto() && !folha.contains(t) && !t.closest('#teclas')) folhaP.fechar() }, true)
ouvir('modo', () => { if (estado.modo !== 'ligada') folhaP.fechar() })
