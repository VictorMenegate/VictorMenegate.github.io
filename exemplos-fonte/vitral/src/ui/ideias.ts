// Ideias: um quadro de quatro raias. A ideia vira um chat com o texto na caixa, e anda de raia quando é arrastada.
import { celular, h, icone } from '../dom.ts'
import { app, chatAtivo, chatDe } from '../estado.ts'
import type { Icone } from '../icones.ts'
import { ideias, novaIdeia, type Ideia, type Raia } from '../time.ts'
import { chatDaIdeia, irPara, redesenhar, selecionar } from './acoes.ts'
import { abrirMenu, aviso } from './sobrepostos.ts'

const RAIAS: { id: Raia; nome: string; icone: Icone; vazia: string }[] = [
  { id: 'ideias', nome: 'Ideias', icone: 'lightbulb', vazia: 'Escreva aqui em cima o que você não quer esquecer.' },
  { id: 'proximas', nome: 'Próximas', icone: 'list-todo', vazia: 'Arraste para cá o que vem a seguir.' },
  { id: 'fazendo', nome: 'Fazendo', icone: 'circle-play', vazia: 'Ao abrir o chat de uma ideia, ela vem para cá.' },
  { id: 'feitas', nome: 'Feitas', icone: 'circle-check-big', vazia: 'Arraste para cá o que ficou pronto.' },
]
export const quadro = h('section', { class: 'quadro', hidden: true, 'aria-label': 'Ideias' })
let mexida = 0

export function desenharIdeias() {
  quadro.hidden = app.tela !== 'ideias'
  if (quadro.hidden) { quadro.replaceChildren(); return }
  if (!quadro.firstChild) quadro.append(
    h('header', null, celular() && h('button', { class: 'bi', type: 'button', 'aria-label': 'Mostrar a lista', onclick: () => { app.gaveta = true; redesenhar() } }, icone('menu', 16)), h('h2', null, 'Ideias'), h('span', { class: 'folga' }), h('button', { class: 'bi', type: 'button', title: 'Voltar às conversas', 'aria-label': 'Voltar às conversas', onclick: () => irPara('conversas') }, icone('x', 16))),
    h('div', { class: 'raias' }, RAIAS.map((r) => raia(r.id))))
  encher()
}
const campo = h('input', { type: 'text', placeholder: 'Anotar uma ideia', 'aria-label': 'Anotar uma ideia', autocomplete: 'off' })
campo.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') anotar(); else if (e.key === 'Escape') campo.blur() }
function anotar() { const t = campo.value.trim(); if (!t) return; mexida = novaIdeia(t[0]!.toUpperCase() + t.slice(1), chatAtivo()?.pasta?.projeto.nome ?? 'loja').id; campo.value = ''; encher(); mexida = 0 }

function raia(id: Raia) {
  const r = RAIAS.find((x) => x.id === id)!
  return h('section', { class: `raia r-${id}`, 'data-raia': id, 'aria-label': r.nome }, h('header', null, icone(r.icone, 15), h('h3', null, r.nome), h('span', { class: 'raia-n' })),
    id === 'ideias' && h('label', { class: 'anota' }, campo, h('button', { class: 'bi', type: 'button', title: 'Anotar (Enter)', 'aria-label': 'Anotar', onclick: anotar }, icone('plus', 15))), h('div', { class: 'raia-lista' }))
}
function encher() {
  for (const r of RAIAS) {
    const el = quadro.querySelector<HTMLElement>(`[data-raia="${r.id}"]`)!, l = ideias.filter((i) => i.raia === r.id)
    el.querySelector('.raia-n')!.textContent = l.length ? String(l.length) : ''
    el.querySelector('.raia-lista')!.replaceChildren(...(l.length ? l.map(cartao) : [h('p', { class: 'nada' }, r.vazia)]))
  }
}
function mover(i: Ideia, para: Raia) { i.raia = para; ideias.splice(ideias.indexOf(i), 1); ideias.unshift(i); mexida = i.id; encher(); mexida = 0 }

function cartao(i: Ideia) {
  const c = i.chat ? chatDe(i.chat) : undefined, abrir = () => (c && !c.arquivado ? selecionar(c.id) : chatDaIdeia(i))
  const mais = h('button', { class: 'bi', type: 'button', title: 'Mais opções', 'aria-label': `Opções de ${i.titulo}`, onclick: () => abrirMenu(mais, [
    ...RAIAS.filter((r) => r.id !== i.raia).map((r) => ({ titulo: `Mover para ${r.nome}`, icone: r.icone, fazer: () => mover(i, r.id) })),
    { titulo: 'Apagar', icone: 'trash' as const, perigo: true, separa: true, fazer: () => { const k = ideias.indexOf(i); ideias.splice(k, 1); encher(); aviso('Ideia apagada', { rotulo: 'Desfazer', fazer: () => { ideias.splice(k, 0, i); encher() } }) } }], { largura: 220, direita: true }) }, icone('ellipsis', 14))
  const el = h('article', { class: `cartao-ideia${mexida === i.id ? ' chegou' : ''}` }, h('h4', null, i.titulo), i.detalhe && h('p', null, i.detalhe),
    h('footer', null, h('span', { class: 'mono' }, i.pasta), h('span', { class: 'folga' }), mais, h('button', { class: 'b fantasma', type: 'button', title: c ? 'Abrir a conversa desta ideia' : 'Começar um chat com esta ideia', onclick: abrir }, icone(c ? 'message-circle' : 'send', 13), c ? 'Abrir' : 'Virar chat')))
  el.onpointerdown = (ini) => {
    if (ini.button || ini.pointerType === 'touch' || (ini.target as Element).closest('button')) return
    let previa: HTMLElement | null = null, alvo: HTMLElement | null = null
    const anda = (e: PointerEvent) => {
      if (!previa) { if (Math.hypot(e.clientX - ini.clientX, e.clientY - ini.clientY) < 6) return; previa = h('div', { class: 'arrasto' }, i.titulo); document.body.append(previa); document.body.classList.add('arrastando'); el.classList.add('saindo') }
      previa.style.transform = `translate(${Math.min(e.clientX + 12, innerWidth - previa.offsetWidth - 10)}px,${e.clientY + 10}px)`
      const r = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList.contains('raia')) as HTMLElement | undefined
      if (r !== alvo) { alvo?.classList.remove('alvo'); alvo = r ?? null; alvo?.classList.add('alvo') }
    }
    const fim = (e: Event) => {
      removeEventListener('pointermove', anda); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim)
      previa?.remove(); document.body.classList.remove('arrastando'); el.classList.remove('saindo'); alvo?.classList.remove('alvo')
      if (previa && alvo && e.type === 'pointerup' && alvo.dataset.raia !== i.raia) mover(i, alvo.dataset.raia as Raia)
    }
    addEventListener('pointermove', anda); addEventListener('pointerup', fim); addEventListener('pointercancel', fim)
  }
  return el
}
