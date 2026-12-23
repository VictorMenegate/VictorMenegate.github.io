// O que flutua: menus, a paleta das pastas, os diálogos e os avisos.
import { h, icone, teclas } from '../dom.ts'
import type { Icone } from '../icones.ts'

export type ItemDeMenu = {
  titulo: string; texto?: string; icone?: Icone | 'shield' | HTMLElement; marcado?: boolean; atalho?: string; perigo?: boolean
  desligado?: string | false; info?: boolean; fazer?: () => void; separa?: boolean
}
let fecharMenu: (() => void) | null = null
export const menuAberto = () => Boolean(fecharMenu)
export const fecharMenus = () => fecharMenu?.()

/** Um menu preso a um elemento (ou a um ponto da tela). Setas, Enter e Esc funcionam. */
export function abrirMenu(ancora: Element | { x: number; y: number }, itens: ItemDeMenu[], op: { titulo?: string; acima?: boolean; direita?: boolean; aoFechar?: () => void; semFoco?: boolean; largura?: number } = {}) {
  const deQuem = ancora instanceof Element ? ancora : null
  if (deQuem && deQuem === dono) { fecharMenu?.(); return }
  fecharMenu?.()
  const voltar = document.activeElement as HTMLElement | null
  const linhas = itens.map((i) => {
    const b = h('button', { class: `item${i.perigo ? ' perigo' : ''}${i.separa ? ' separa' : ''}${i.marcado ? ' marcado' : ''}${i.texto ? ' duas' : ''}${i.info ? ' info' : ''}`, type: 'button', role: i.marcado === undefined ? 'menuitem' : 'menuitemradio', disabled: Boolean(i.desligado || i.info), title: i.desligado || undefined, 'aria-checked': i.marcado === undefined ? undefined : String(i.marcado) },
      i.icone && h('span', { class: 'item-ico' }, i.icone instanceof HTMLElement ? i.icone : icone(i.icone, 14)),
      h('span', { class: 'item-meio' }, h('span', { class: 'item-titulo' }, i.titulo), i.texto && h('span', { class: 'item-texto' }, i.texto)),
      i.atalho && h('span', { class: 'item-atalho' }, teclas(i.atalho)), i.marcado && icone('check', 14))
    b.onclick = () => { fechar(); i.fazer?.() }
    return b
  })
  const m = h('div', { class: 'menu', role: 'menu', 'aria-label': op.titulo ?? 'Menu', style: op.largura ? `width:${op.largura}px` : '' }, op.titulo && h('div', { class: 'rotulo' }, op.titulo), linhas)
  document.body.append(m)
  const r = deQuem ? deQuem.getBoundingClientRect() : { left: (ancora as { x: number }).x, right: (ancora as { x: number }).x, top: (ancora as { y: number }).y, bottom: (ancora as { y: number }).y }
  const { offsetWidth: w, offsetHeight: a } = m, folga = 8
  const x = Math.min(Math.max(folga, op.direita ? r.right - w : r.left), innerWidth - w - folga)
  const embaixo = r.bottom + 6 + a <= innerHeight - folga, y = op.acima && r.top - a - 6 >= folga ? r.top - a - 6 : embaixo ? r.bottom + 6 : Math.max(folga, r.top - a - 6)
  m.style.left = `${x}px`; m.style.top = `${y}px`; m.style.transformOrigin = `${op.direita ? 'right' : 'left'} ${y < r.top ? 'bottom' : 'top'}`
  deQuem?.setAttribute('aria-expanded', 'true')
  dono = deQuem
  const fora = (e: Event) => { if (!m.contains(e.target as Node) && !deQuem?.contains(e.target as Node)) fechar() }
  const tecla = (e: KeyboardEvent) => {
    const vivos = linhas.filter((l) => !l.disabled), i = vivos.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); voltar?.focus?.() }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); vivos[(i + (e.key === 'ArrowDown' ? 1 : -1) + vivos.length) % vivos.length]?.focus() }
    else if (e.key === 'Tab') fechar()
  }
  function fechar() {
    m.remove(); deQuem?.removeAttribute('aria-expanded'); dono = null; fecharMenu = null
    removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla, true); removeEventListener('resize', fechar); op.aoFechar?.()
  }
  fecharMenu = fechar
  setTimeout(() => { if (fecharMenu !== fechar) return; addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla, true); addEventListener('resize', fechar) })
  if (!op.semFoco) (linhas.find((_, i) => itens[i]!.marcado) ?? linhas.find((l) => !l.disabled))?.focus({ preventScroll: true })
}
let dono: Element | null = null

// ---------------------------------------------------------------- diálogos

export function dialogo(titulo: string, sub: string, corpo: Node[], classe = ''): { fechar: () => void; caixa: HTMLDialogElement } {
  fecharMenu?.()
  const fechar = () => { d.close() }
  const d = h('dialog', { class: `dialogo ${classe}`, 'aria-label': titulo },
    h('header', null, h('div', null, h('h2', null, titulo), h('p', null, sub)), h('button', { class: 'bi', type: 'button', title: 'Fechar', 'aria-label': 'Fechar', onclick: fechar }, icone('x', 16))), corpo)
  d.addEventListener('close', () => d.remove())
  d.addEventListener('pointerdown', (e) => { if (e.target === d) fechar() })
  d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); fechar() } })
  document.body.append(d); d.showModal()
  return { fechar, caixa: d }
}

export type Escolha = { chave: string; titulo: string; texto: string; icone: Icone; selo?: string }
/** A lista com busca do "Novo chat · Em qual pasta?". */
export function paleta(titulo: string, sub: string, dica: string, rotulo: string, opcoes: (busca: string) => Escolha[], escolher: (chave: string) => void) {
  let atual = 0, vistas: Escolha[] = []
  const campo = h('input', { type: 'text', placeholder: dica, 'aria-label': dica, spellcheck: false, autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'paleta-lista' })
  const lista = h('div', { class: 'paleta-lista', id: 'paleta-lista', role: 'listbox' })
  const desenhar = () => {
    vistas = opcoes(campo.value.trim()); atual = Math.min(atual, Math.max(0, vistas.length - 1))
    lista.replaceChildren(h('div', { class: 'rotulo' }, rotulo), ...vistas.map((o, i) => h('button', { class: `escolha${i === atual ? ' atual' : ''}`, type: 'button', role: 'option', 'aria-selected': String(i === atual), tabindex: -1, onclick: () => ir(o), onpointermove: () => { if (atual !== i) { atual = i; marcar() } } },
      icone(o.icone, 20), h('span', { class: 'item-meio' }, h('span', { class: 'item-titulo' }, o.titulo), h('span', { class: 'item-texto' }, o.texto)), o.selo && [h('span', { class: 'selo' }, o.selo), icone('check', 16)])),
      ...(vistas.length ? [] : [h('p', { class: 'nada' }, 'Nenhuma pasta com esse nome')]))
  }
  const marcar = () => [...lista.querySelectorAll('.escolha')].forEach((e, i) => { e.classList.toggle('atual', i === atual); e.setAttribute('aria-selected', String(i === atual)); if (i === atual) e.scrollIntoView({ block: 'nearest' }) })
  const ir = (o: Escolha) => { d.fechar(); escolher(o.chave) }
  const d = dialogo(titulo, sub, [h('div', { class: 'paleta' }, h('label', { class: 'paleta-busca' }, icone('search', 14), campo), lista,
    h('div', { class: 'paleta-pe' }, teclas('↑+↓'), 'escolher', h('i', null), teclas('Enter'), 'abrir'))])
  campo.oninput = () => { atual = 0; desenhar() }
  campo.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); atual = (atual + (e.key === 'ArrowDown' ? 1 : -1) + vistas.length) % Math.max(1, vistas.length); marcar() }
    else if (e.key === 'Enter' && vistas[atual]) { e.preventDefault(); ir(vistas[atual]!) }
  }
  desenhar(); campo.focus()
}

// ---------------------------------------------------------------- avisos

const pilha = h('div', { class: 'avisos', role: 'status', 'aria-live': 'polite' })
export function aviso(texto: string, acao?: { rotulo: string; fazer: () => void }) {
  if (!pilha.isConnected) document.body.append(pilha)
  const a = h('div', { class: 'aviso' }, h('span', null, texto), acao && h('button', { class: 'b fantasma', type: 'button', onclick: () => { a.remove(); acao.fazer() } }, acao.rotulo),
    h('button', { class: 'bi', type: 'button', 'aria-label': 'Fechar o aviso', onclick: () => a.remove() }, icone('x', 14)))
  pilha.append(a)
  while (pilha.children.length > 3) pilha.firstElementChild!.remove()
  setTimeout(() => a.remove(), acao ? 7000 : 4200)
  return a
}
